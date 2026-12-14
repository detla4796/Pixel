import { initAuth, resetLoginForm } from "./auth.js";
import { showProducts, clearProducts } from "./products.js";
import { showScreen } from "./navigation.js";
import { getInterface } from "./roles.js";

const loginWindowTitle = "Пиксель - Авторизация";

function openLogin() {
  clearProducts();
  document.getElementById("userName").textContent = "";
  showScreen("loginScreen", loginWindowTitle);
  resetLoginForm();
}

function openProducts(user) {
  document.getElementById("userName").textContent = user.fullName ?? "";
  showScreen("productsScreen", getInterface(user.role).windowTitle);
  showProducts();
}

initAuth(openProducts);
document.getElementById("logoutButton").addEventListener("click", openLogin);
openLogin();
