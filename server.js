const express = require("express");
const path = require("path");
const config = require("./config.json");
const db = require("./db");
const photos = require("./photos");
const { AppError } = require("./errors");

const app = express();

app.use(express.json({ limit: "2mb" }));
app.use(express.static(path.join(__dirname, "public")));

function handle(action) {
  return async (request, response) => {
    try {
      await action(request, response);
    } catch (error) {
      sendError(response, error);
    }
  };
}

function sendError(response, error) {
  if (error instanceof AppError) {
    response.status(error.status).json({ message: error.message });
    return;
  }
  console.error(error);
  response.status(500).json({
    message:
      "Не удалось выполнить операцию с базой данных. Проверьте подключение к SQL Server.",
  });
}

function parseId(value, subject = "товара") {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(400, `Некорректный идентификатор ${subject}.`);
  }
  return id;
}

function hasAtMostTwoDecimals(value) {
  return Math.abs(value * 100 - Math.round(value * 100)) < 1e-6;
}

function parseText(value, name, maxLength) {
  const text = String(value ?? "").trim();
  if (text === "") {
    throw new AppError(400, `Поле «${name}» не заполнено.`);
  }
  if (text.length > maxLength) {
    throw new AppError(
      400,
      `Поле «${name}» не должно быть длиннее ${maxLength} символов.`,
    );
  }
  return text;
}

function parseProduct(body, isNew) {
  const data = body ?? {};
  const product = {
    article: isNew ? parseText(data.article, "Артикул", 20) : null,
    name: parseText(data.name, "Наименование", 100),
    categoryId: Number(data.categoryId),
    description: parseText(data.description, "Описание", 500),
    manufacturer: parseText(data.manufacturer, "Производитель", 100),
    supplierId: Number(data.supplierId),
    price: Number(data.price),
    unit: parseText(data.unit, "Единица измерения", 20),
    stockQuantity: Number(data.stockQuantity),
    discount: Number(data.discount),
  };
  if (!Number.isInteger(product.categoryId) || product.categoryId <= 0) {
    throw new AppError(400, "Выберите категорию.");
  }
  if (!Number.isInteger(product.supplierId) || product.supplierId <= 0) {
    throw new AppError(400, "Выберите поставщика.");
  }
  if (
    !Number.isFinite(product.price) ||
    product.price < 0 ||
    product.price > 99999999.99 ||
    !hasAtMostTwoDecimals(product.price)
  ) {
    throw new AppError(
      400,
      "Цена должна быть неотрицательным числом с точностью до сотых.",
    );
  }
  if (
    !Number.isInteger(product.stockQuantity) ||
    product.stockQuantity < 0 ||
    product.stockQuantity > 2147483647
  ) {
    throw new AppError(
      400,
      "Количество на складе должно быть целым неотрицательным числом.",
    );
  }
  if (
    !Number.isFinite(product.discount) ||
    product.discount < 0 ||
    product.discount > 100 ||
    !hasAtMostTwoDecimals(product.discount)
  ) {
    throw new AppError(
      400,
      "Скидка должна быть числом от 0 до 100 с точностью до сотых.",
    );
  }
  return product;
}

function parseDate(value, name) {
  const text = String(value ?? "").trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (match === null) {
    throw new AppError(
      400,
      `Поле «${name}» должно содержать дату в формате ГГГГ-ММ-ДД.`,
    );
  }
  const date = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])),
  );
  const isReal =
    date.getUTCFullYear() === Number(match[1]) &&
    date.getUTCMonth() === Number(match[2]) - 1 &&
    date.getUTCDate() === Number(match[3]);
  if (!isReal || Number(match[1]) < 1900 || Number(match[1]) > 2999) {
    throw new AppError(400, `В поле «${name}» указана несуществующая дата.`);
  }
  return text;
}

function parseOrder(body) {
  const data = body ?? {};
  const order = {
    article: parseText(data.article, "Артикул заказа", 20),
    statusId: Number(data.statusId),
    address: parseText(data.address, "Адрес пункта выдачи", 200),
    orderDate: parseDate(data.orderDate, "Дата заказа"),
    issueDate: parseDate(data.issueDate, "Дата выдачи"),
  };
  if (!Number.isInteger(order.statusId) || order.statusId <= 0) {
    throw new AppError(400, "Выберите статус заказа.");
  }
  if (order.issueDate < order.orderDate) {
    throw new AppError(400, "Дата выдачи не может быть раньше даты заказа.");
  }
  return order;
}

async function removeUnusedPhoto(photoPath) {
  if (!photoPath) {
    return;
  }
  try {
    if (!(await db.isPhotoUsed(photoPath))) {
      await photos.deletePhoto(photoPath);
    }
  } catch (error) {
    console.error(error);
  }
}

app.post(
  "/api/login",
  handle(async (request, response) => {
    const { login, password } = request.body ?? {};
    if (typeof login !== "string" || typeof password !== "string") {
      throw new AppError(400, "Введите логин и пароль.");
    }
    const user = await db.findUserByLogin(login);
    if (user === null || user.Login !== login || user.Password !== password) {
      throw new AppError(401, "Неверный логин или пароль.");
    }
    response.json({ fullName: user.FullName, role: user.RoleName });
  }),
);

app.get(
  "/api/categories",
  handle(async (request, response) => {
    response.json(await db.getCategories());
  }),
);

app.get(
  "/api/suppliers",
  handle(async (request, response) => {
    response.json(await db.getSuppliers());
  }),
);

app.get(
  "/api/products",
  handle(async (request, response) => {
    response.json(await db.getProducts());
  }),
);

app.get(
  "/api/products/:id",
  handle(async (request, response) => {
    const product = await db.getProductById(parseId(request.params.id));
    if (product === null) {
      throw new AppError(404, "Товар не найден. Возможно, он был удалён.");
    }
    response.json(product);
  }),
);

app.post(
  "/api/products",
  handle(async (request, response) => {
    const product = parseProduct(request.body, true);
    const photoPath = request.body.photo
      ? await photos.savePhoto(product.article, request.body.photo)
      : null;
    try {
      const id = await db.createProduct(product, photoPath);
      response.status(201).json({ id });
    } catch (error) {
      if (photoPath !== null) {
        await photos.deletePhoto(photoPath);
      }
      throw error;
    }
  }),
);

app.put(
  "/api/products/:id",
  handle(async (request, response) => {
    const id = parseId(request.params.id);
    const product = parseProduct(request.body, false);
    const existing = await db.getProductById(id);
    if (existing === null) {
      throw new AppError(404, "Товар не найден. Возможно, он был удалён.");
    }
    const newPhotoPath = request.body.photo
      ? await photos.savePhoto(existing.article, request.body.photo)
      : null;
    let oldPhotoPath;
    try {
      oldPhotoPath = await db.updateProduct(id, product, newPhotoPath);
    } catch (error) {
      if (newPhotoPath !== null) {
        await photos.deletePhoto(newPhotoPath);
      }
      throw error;
    }
    if (newPhotoPath !== null) {
      await removeUnusedPhoto(oldPhotoPath);
    }
    response.json({ id });
  }),
);

app.delete(
  "/api/products/:id",
  handle(async (request, response) => {
    await db.deleteProduct(parseId(request.params.id));
    response.status(204).end();
  }),
);

app.get(
  "/api/order-statuses",
  handle(async (request, response) => {
    response.json(await db.getOrderStatuses());
  }),
);

app.get(
  "/api/orders",
  handle(async (request, response) => {
    response.json(await db.getOrders());
  }),
);

app.get(
  "/api/orders/:id",
  handle(async (request, response) => {
    const order = await db.getOrderById(parseId(request.params.id, "заказа"));
    if (order === null) {
      throw new AppError(404, "Заказ не найден. Возможно, он был удалён.");
    }
    response.json(order);
  }),
);

app.post(
  "/api/orders",
  handle(async (request, response) => {
    const id = await db.createOrder(parseOrder(request.body));
    response.status(201).json({ id });
  }),
);

app.put(
  "/api/orders/:id",
  handle(async (request, response) => {
    const id = parseId(request.params.id, "заказа");
    await db.updateOrder(id, parseOrder(request.body));
    response.json({ id });
  }),
);

app.delete(
  "/api/orders/:id",
  handle(async (request, response) => {
    await db.deleteOrder(parseId(request.params.id, "заказа"));
    response.status(204).end();
  }),
);

app.use((error, request, response, next) => {
  if (error.type === "entity.too.large") {
    response
      .status(413)
      .json({ message: "Размер отправленных данных слишком большой." });
    return;
  }
  console.error(error);
  response.status(400).json({ message: "Некорректный запрос." });
});

app.listen(config.port, () => {
  console.log(`Приложение запущено: http://localhost:${config.port}`);
});
