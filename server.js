const express = require("express");
const path = require("path");
const config = require("./config.json");
const db = require("./db");

const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.post("/api/login", async (request, response) => {
  const { login, password } = request.body ?? {};
  if (typeof login !== "string" || typeof password !== "string") {
    response.status(400).json({ message: "Введите логин и пароль." });
    return;
  }
  try {
    const user = await db.findUserByLogin(login);
    if (user === null || user.Login !== login || user.Password !== password) {
      response.status(401).json({ message: "Неверный логин или пароль." });
      return;
    }
    response.json({ fullName: user.FullName, role: user.RoleName });
  } catch (error) {
    sendDatabaseError(response, error);
  }
});

app.get("/api/products", async (request, response) => {
  try {
    response.json(await db.getProducts());
  } catch (error) {
    sendDatabaseError(response, error);
  }
});

app.use((error, request, response, next) => {
  console.error(error);
  response.status(400).json({ message: "Некорректный запрос." });
});

function sendDatabaseError(response, error) {
  console.error(error);
  response.status(500).json({
    message: "Не удалось получить данные из базы данных.",
  });
}

app.listen(config.port, () => {
  console.log(`http://localhost:${config.port}`);
});
