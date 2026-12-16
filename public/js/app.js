import { initAuth, resetLoginForm } from "./auth.js";
import {
  initProducts,
  showProducts,
  clearProducts,
  configureToolbar,
  resetToolbar,
} from "./products.js";
import { initProductForm, openProductForm } from "./productForm.js";
import { showScreen } from "./navigation.js";
import { getInterface } from "./roles.js";
import { setUser, getUser } from "./session.js";

const loginWindowTitle = "Пиксель — Авторизация";

function openLogin() {
  clearProducts();
  resetToolbar();
  setUser(null);
  showScreen("loginScreen", loginWindowTitle);
  resetLoginForm();
}

function openProducts(user) {
  setUser(user);
  const roleInterface = getInterface(user.role);
  configureToolbar(roleInterface);
  showScreen("productsScreen", roleInterface.windowTitle);
  showProducts();
}

function closeProductForm(listChanged) {
  showScreen("productsScreen", getInterface(getUser().role).windowTitle);
  if (listChanged) {
    showProducts();
  }
}

initAuth(openProducts);
initProducts({
  onProductSelected: (productId) => openProductForm(productId),
  onAddProduct: () => openProductForm(),
});
initProductForm(closeProductForm);
document.getElementById("logoutButton").addEventListener("click", openLogin);
openLogin();
