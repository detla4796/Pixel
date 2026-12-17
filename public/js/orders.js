import { getOrders } from "./api.js";
import { showMessage } from "./messages.js";

const dateFormat = new Intl.DateTimeFormat("ru-RU");

const orderList = document.getElementById("orderList");
const addOrderButton = document.getElementById("addOrderButton");
const ordersToolbar = document.getElementById("ordersToolbar");

let canEditOrders = false;
let onOrderSelected = null;
let lastLoadId = 0;

export function initOrders(handlers) {
  onOrderSelected = handlers.onOrderSelected;
  addOrderButton.addEventListener("click", handlers.onAddOrder);
  document
    .getElementById("ordersBackButton")
    .addEventListener("click", handlers.onBack);
}

export function configureOrders(roleInterface) {
  canEditOrders = roleInterface.canEditOrders;
  addOrderButton.hidden = !roleInterface.canEditOrders;
  ordersToolbar.hidden = !roleInterface.canEditOrders;
}

function createElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) {
    element.className = className;
  }
  element.textContent = text;
  return element;
}

function formatDate(text) {
  const [year, month, day] = text.split("-").map(Number);
  return dateFormat.format(new Date(year, month - 1, day));
}

function createOrderCard(order) {
  const card = createElement("article", "order-card");
  const info = createElement("div", "order-info");
  info.append(
    createElement("div", "order-title", `Заказ ${order.article}`),
    createElement("div", null, `Статус заказа: ${order.status}`),
    createElement("div", null, `Адрес пункта выдачи: ${order.address}`),
    createElement("div", null, `Дата заказа: ${formatDate(order.orderDate)}`),
  );
  card.append(
    info,
    createElement(
      "div",
      "order-issue-date",
      `Дата выдачи: ${formatDate(order.issueDate)}`,
    ),
  );
  if (canEditOrders) {
    card.classList.add("product-card-clickable");
    card.addEventListener("click", () => onOrderSelected(order.id));
  }
  return card;
}

export function clearOrders() {
  lastLoadId += 1;
  orderList.replaceChildren();
}

export async function showOrders() {
  clearOrders();
  const loadId = lastLoadId;
  try {
    const orders = await getOrders();
    if (loadId === lastLoadId) {
      orderList.replaceChildren(...orders.map(createOrderCard));
    }
  } catch (error) {
    if (loadId === lastLoadId) {
      await showMessage("Ошибка загрузки заказов", error.message, "error");
    }
  }
}
