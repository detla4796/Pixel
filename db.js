const sql = require("mssql/msnodesqlv8");
const config = require("./config.json");
const { AppError } = require("./errors");

let poolPromise = null;

function getPool() {
  if (poolPromise === null) {
    const pool = new sql.ConnectionPool({
      connectionString: config.connectionString,
    });
    poolPromise = pool.connect().catch((error) => {
      poolPromise = null;
      throw error;
    });
  }
  return poolPromise;
}

async function runQuery(request, text) {
  try {
    return await request.query(text);
  } catch (error) {
    console.error("Ошибка в запросе:", text);
    throw error;
  }
}

async function inTransaction(work) {
  const pool = await getPool();
  const transaction = new sql.Transaction(pool);
  await transaction.begin();
  try {
    const result = await work(transaction);
    await transaction.commit();
    return result;
  } catch (error) {
    try {
      await transaction.rollback();
    } catch (rollbackError) {
      console.error(rollbackError);
    }
    throw translateError(error);
  }
}

function translateError(error) {
  if (error instanceof AppError) {
    return error;
  }
  if (error.number === 2627 || error.number === 2601) {
    return new AppError(409, "Товар с таким артикулом уже существует.");
  }
  if (error.number === 547) {
    return new AppError(
      409,
      "Операция нарушает ограничения базы данных. Возможно, товар входит в заказ.",
    );
  }
  return error;
}

const productSelect = `
  select
    p.ProductId, p.Article, p.ProductName, p.CategoryId, c.CategoryName, p.Description,
    m.ManufacturerName, p.SupplierId, s.SupplierName, p.Price, p.Unit, p.StockQuantity, p.Discount, p.PhotoPath,
    cast(round(p.Price * (100 - p.Discount) / 100, 2) as decimal(10, 2)) as FinalPrice,
    case when exists (select 1 from OrderItems oi where oi.ProductId = p.ProductId) then 1 else 0 end as InOrders
  from Products p
  join Categories c on c.CategoryId = p.CategoryId
  join Manufacturers m on m.ManufacturerId = p.ManufacturerId
  join Suppliers s on s.SupplierId = p.SupplierId
`;

function toProduct(row) {
  return {
    id: Number(row.ProductId),
    article: row.Article,
    name: row.ProductName,
    categoryId: Number(row.CategoryId),
    category: row.CategoryName,
    description: row.Description,
    manufacturer: row.ManufacturerName,
    supplierId: Number(row.SupplierId),
    supplier: row.SupplierName,
    price: Number(row.Price),
    finalPrice: Number(row.FinalPrice),
    unit: row.Unit,
    stockQuantity: Number(row.StockQuantity),
    discount: Number(row.Discount),
    photoPath: row.PhotoPath,
    inOrders: Number(row.InOrders) === 1,
  };
}

function toLookupItem(row) {
  return { id: Number(row.id), name: row.name };
}

async function findUserByLogin(login) {
  const pool = await getPool();
  const request = pool.request().input("login", sql.NVarChar(50), login);
  const result = await runQuery(
    request,
    `
    select u.UserId, u.FullName, u.Login, u.Password, r.RoleName
    from Users u
    join Roles r on r.RoleId = u.RoleId
    where u.Login = @login
  `,
  );
  return result.recordset[0] ?? null;
}

async function getProducts() {
  const pool = await getPool();
  const result = await runQuery(
    pool.request(),
    `${productSelect} order by p.ProductId`,
  );
  return result.recordset.map(toProduct);
}

async function getProductById(id) {
  const pool = await getPool();
  const request = pool.request().input("id", sql.Int, id);
  const result = await runQuery(
    request,
    `${productSelect} where p.ProductId = @id`,
  );
  return result.recordset.length > 0 ? toProduct(result.recordset[0]) : null;
}

async function getCategories() {
  const pool = await getPool();
  const result = await runQuery(
    pool.request(),
    "select CategoryId as id, CategoryName as name from Categories order by CategoryName",
  );
  return result.recordset.map(toLookupItem);
}

async function getSuppliers() {
  const pool = await getPool();
  const result = await runQuery(
    pool.request(),
    "select SupplierId as id, SupplierName as name from Suppliers order by SupplierName",
  );
  return result.recordset.map(toLookupItem);
}

async function findOrCreateManufacturer(transaction, name) {
  const found = await runQuery(
    new sql.Request(transaction).input("name", sql.NVarChar(100), name),
    "select ManufacturerId from Manufacturers where ManufacturerName = @name",
  );
  if (found.recordset.length > 0) {
    return Number(found.recordset[0].ManufacturerId);
  }
  const inserted = await runQuery(
    new sql.Request(transaction).input("name", sql.NVarChar(100), name),
    "insert into Manufacturers (ManufacturerName) output inserted.ManufacturerId values (@name)",
  );
  return Number(inserted.recordset[0].ManufacturerId);
}

function bindProductFields(request, product, manufacturerId) {
  return request
    .input("name", sql.NVarChar(100), product.name)
    .input("categoryId", sql.Int, product.categoryId)
    .input("description", sql.NVarChar(500), product.description)
    .input("manufacturerId", sql.Int, manufacturerId)
    .input("supplierId", sql.Int, product.supplierId)
    .input("price", sql.Decimal(10, 2), product.price)
    .input("unit", sql.NVarChar(20), product.unit)
    .input("stockQuantity", sql.Int, product.stockQuantity)
    .input("discount", sql.Decimal(5, 2), product.discount);
}

async function createProduct(product, photoPath) {
  return inTransaction(async (transaction) => {
    const duplicate = await runQuery(
      new sql.Request(transaction).input(
        "article",
        sql.NVarChar(20),
        product.article,
      ),
      "select 1 as Found from Products where Article = @article",
    );
    if (duplicate.recordset.length > 0) {
      throw new AppError(
        409,
        `Товар с артикулом «${product.article}» уже существует.`,
      );
    }
    const manufacturerId = await findOrCreateManufacturer(
      transaction,
      product.manufacturer,
    );
    const nextId = await runQuery(
      new sql.Request(transaction),
      "select isnull(max(ProductId), 0) + 1 as NextId from Products with (tablockx)",
    );
    const id = Number(nextId.recordset[0].NextId);
    const request = bindProductFields(
      new sql.Request(transaction),
      product,
      manufacturerId,
    )
      .input("id", sql.Int, id)
      .input("article", sql.NVarChar(20), product.article)
      .input("photoPath", sql.NVarChar(260), photoPath);
    await runQuery(
      request,
      `
      insert into Products (ProductId, Article, ProductName, CategoryId, Description, ManufacturerId, SupplierId, Price, Unit, StockQuantity, Discount, PhotoPath)
      values (@id, @article, @name, @categoryId, @description, @manufacturerId, @supplierId, @price, @unit, @stockQuantity, @discount, @photoPath)
    `,
    );
    return id;
  });
}

async function updateProduct(id, product, newPhotoPath) {
  return inTransaction(async (transaction) => {
    const current = await runQuery(
      new sql.Request(transaction).input("id", sql.Int, id),
      "select PhotoPath from Products where ProductId = @id",
    );
    if (current.recordset.length === 0) {
      throw new AppError(404, "Товар не найден. Возможно, он был удалён.");
    }
    const manufacturerId = await findOrCreateManufacturer(
      transaction,
      product.manufacturer,
    );
    const request = bindProductFields(
      new sql.Request(transaction),
      product,
      manufacturerId,
    )
      .input("id", sql.Int, id)
      .input("photoPath", sql.NVarChar(260), newPhotoPath);
    await runQuery(
      request,
      `
      update Products
      set ProductName = @name, CategoryId = @categoryId, Description = @description, ManufacturerId = @manufacturerId,
        SupplierId = @supplierId, Price = @price, Unit = @unit, StockQuantity = @stockQuantity, Discount = @discount,
        PhotoPath = isnull(@photoPath, PhotoPath)
      where ProductId = @id
    `,
    );
    return current.recordset[0].PhotoPath;
  });
}

async function deleteProduct(id) {
  return inTransaction(async (transaction) => {
    const found = await runQuery(
      new sql.Request(transaction).input("id", sql.Int, id),
      "select 1 as Found from Products where ProductId = @id",
    );
    if (found.recordset.length === 0) {
      throw new AppError(404, "Товар не найден. Возможно, он уже был удалён.");
    }
    const inOrders = await runQuery(
      new sql.Request(transaction).input("id", sql.Int, id),
      "select count(*) as Total from OrderItems where ProductId = @id",
    );
    if (Number(inOrders.recordset[0].Total) > 0) {
      throw new AppError(
        409,
        "Товар входит в состав заказов, поэтому его нельзя удалить.",
      );
    }
    await runQuery(
      new sql.Request(transaction).input("id", sql.Int, id),
      "delete from Products where ProductId = @id",
    );
  });
}

async function isPhotoUsed(photoPath) {
  const pool = await getPool();
  const request = pool
    .request()
    .input("photoPath", sql.NVarChar(260), photoPath);
  const result = await runQuery(
    request,
    "select count(*) as Total from Products where PhotoPath = @photoPath",
  );
  return Number(result.recordset[0].Total) > 0;
}

module.exports = {
  findUserByLogin,
  getProducts,
  getProductById,
  getCategories,
  getSuppliers,
  createProduct,
  updateProduct,
  deleteProduct,
  isPhotoUsed,
};
