import {
  getOrder,
  getOrderStatuses,
  createOrder,
  updateOrder,
  deleteOrder,
} from "./api.js";
import { showMessage, confirmAction } from "./messages.js";
import { showScreen } from "./navigation.js";

const form = document.getElementById("orderForm");
const articleInput = document.getElementById("orderArticleInput");
const statusSelect = document.getElementById("orderStatusSelect");
const addressInput = document.getElementById("orderAddressInput");
const orderDateInput = document.getElementById("orderDateInput");
const issueDateInput = document.getElementById("issueDateInput");
const saveButton = document.getElementById("saveOrderButton");
const deleteButton = document.getElementById("deleteOrderButton");

let editedOrder = null;
let isOpening = false;
let onFormClosed = null;

export function initOrderForm(closeHandler) {
  onFormClosed = closeHandler;
  form.addEventListener("submit", saveOrder);
  deleteButton.addEventListener("click", removeOrder);
  document
    .getElementById("orderFormBackButton")
    .addEventListener("click", () => onFormClosed(false));
}

function fillForm(order, statuses) {
  editedOrder = order;
  statusSelect.replaceChildren(new Option("Выберите статус", ""));
  statuses.forEach((status) => {
    statusSelect.append(new Option(status.name, status.id));
  });
  articleInput.value = order?.article ?? "";
  statusSelect.value = order?.statusId ?? "";
  addressInput.value = order?.address ?? "";
  orderDateInput.value = order?.orderDate ?? "";
  issueDateInput.value = order?.issueDate ?? "";
  deleteButton.hidden = order === null;
  document.getElementById("orderFormTitle").textContent =
    order === null ? "Добавление заказа" : "Редактирование заказа";
}

export async function openOrderForm(orderId = null) {
  if (isOpening) {
    return;
  }
  isOpening = true;
  try {
    const statuses = await getOrderStatuses();
    // при редактировании берём актуальные значения из БД
    const order = orderId === null ? null : await getOrder(orderId);
    fillForm(order, statuses);
    showScreen(
      "orderFormScreen",
      order === null
        ? "Пиксель — Добавление заказа"
        : "Пиксель — Редактирование заказа",
    );
  } catch (error) {
    await showMessage("Ошибка загрузки данных", error.message, "error");
  } finally {
    isOpening = false;
  }
}

function fail(message, field) {
  return { error: message, field };
}

function validateForm() {
  const article = articleInput.value.trim();
  const address = addressInput.value.trim();
  if (article === "") {
    return fail("Введите артикул заказа.", articleInput);
  }
  if (statusSelect.value === "") {
    return fail("Выберите статус заказа.", statusSelect);
  }
  if (address === "") {
    return fail("Введите адрес пункта выдачи.", addressInput);
  }
  if (orderDateInput.value === "") {
    return fail("Укажите дату заказа.", orderDateInput);
  }
  if (issueDateInput.value === "") {
    return fail("Укажите дату выдачи.", issueDateInput);
  }
  if (issueDateInput.value < orderDateInput.value) {
    return fail(
      "Дата выдачи не может быть раньше даты заказа.",
      issueDateInput,
    );
  }
  return {
    order: {
      article,
      statusId: Number(statusSelect.value),
      address,
      orderDate: orderDateInput.value,
      issueDate: issueDateInput.value,
    },
  };
}

async function saveOrder(event) {
  event.preventDefault();
  const result = validateForm();
  if (result.error) {
    await showMessage("Некорректные данные", result.error, "warning");
    result.field.focus();
    return;
  }
  saveButton.disabled = true;
  try {
    if (editedOrder === null) {
      await createOrder(result.order);
    } else {
      await updateOrder(editedOrder.id, result.order);
    }
    onFormClosed(true);
  } catch (error) {
    await showMessage("Не удалось сохранить заказ", error.message, "error");
  } finally {
    saveButton.disabled = false;
  }
}

async function removeOrder() {
  const confirmed = await confirmAction(
    "Удаление заказа",
    `Заказ «${editedOrder.article}» и все его позиции будут удалены без возможности восстановления. Товары останутся в каталоге. Продолжить?`,
    "Удалить",
  );
  if (!confirmed) {
    return;
  }
  try {
    await deleteOrder(editedOrder.id);
    onFormClosed(true);
  } catch (error) {
    await showMessage("Не удалось удалить заказ", error.message, "error");
  }
}
