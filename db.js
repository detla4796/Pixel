const sql = require("mssql/msnodesqlv8");
const config = require("./config.json");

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

async function findUserByLogin(login) {
  const pool = await getPool();
  const result = await pool.request().input("login", sql.NVarChar(50), login)
    .query(`
        select u.UserId, u.FullName, u.Login, u.Password, r.RoleName
        from Users u
        join Roles r on r.RoleId = u.RoleId
        where u.Login = @login
    `);
  return result.recordset[0] ?? null;
}

async function getProducts() {
  const pool = await getPool();
  const result = await pool.request().query(`
        select p.ProductId, p.Article, p.ProductName, c.CategoryName, p.Description, m.ManufacturerName, s.SupplierName, p.Price, p.Unit, p.StockQuantity, p.Discount, p.PhotoPath, cast(round(p.Price * (100 - p.Discount) / 100, 2) as decimal(10, 2)) as FinalPrice
        from Products p
        join Categories c on c.CategoryId = p.CategoryId
        join Manufacturers m on m.ManufacturerId = p.ManufacturerId
        join Suppliers s on s.SupplierId = p.SupplierId
        order by p.ProductId
    `);
  return result.recordset.map(toProduct);
}

function toProduct(row) {
  return {
    id: Number(row.ProductId),
    article: row.Article,
    name: row.ProductName,
    category: row.CategoryName,
    description: row.Description,
    manufacturer: row.ManufacturerName,
    supplier: row.SupplierName,
    price: Number(row.Price),
    finalPrice: Number(row.FinalPrice),
    unit: row.Unit,
    stockQuantity: Number(row.StockQuantity),
    discount: Number(row.Discount),
    photoPath: row.PhotoPath,
  };
}

module.exports = { findUserByLogin, getProducts };
