import { initAuth, resetLoginForm } from "./auth.js";
import {
  initProducts,
  showProducts,
  clearProducts,
  configureToolbar,
  resetToolbar,
} from "./products.js";
import { initProductForm, openProductForm } from "./productForm.js";
import {
  initOrders,
  showOrders,
  clearOrders,
  configureOrders,
} from "./orders.js";
import { initOrderForm, openOrderForm } from "./orderForm.js";
import { showScreen } from "./navigation.js";
import { getInterface } from "./roles.js";
import { setUser, getUser } from "./session.js";

const loginWindowTitle = "Пиксель — Авторизация";

function openLogin() {
  clearProducts();
  clearOrders();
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

function openOrders() {
  const roleInterface = getInterface(getUser().role);
  configureOrders(roleInterface);
  showScreen("ordersScreen", roleInterface.ordersWindowTitle);
  showOrders();
}

function closeOrders() {
  clearOrders();
  showScreen("productsScreen", getInterface(getUser().role).windowTitle);
}

function closeOrderForm(listChanged) {
  showScreen("ordersScreen", getInterface(getUser().role).ordersWindowTitle);
  if (listChanged) {
    showOrders();
  }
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
  onOpenOrders: openOrders,
});
initProductForm(closeProductForm);
initOrders({
  onOrderSelected: (orderId) => openOrderForm(orderId),
  onAddOrder: () => openOrderForm(),
  onBack: closeOrders,
});
initOrderForm(closeOrderForm);
document.getElementById("logoutButton").addEventListener("click", openLogin);
openLogin();
