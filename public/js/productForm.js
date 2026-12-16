import {
  getProduct,
  getCategories,
  getSuppliers,
  createProduct,
  updateProduct,
  deleteProduct,
} from "./api.js";
import { showMessage, confirmAction } from "./messages.js";
import { showScreen } from "./navigation.js";

const fallbackPhoto = "picture.png";
const photoMaxWidth = 300;
const photoMaxHeight = 200;

const form = document.getElementById("productForm");
const idRow = document.getElementById("idRow");
const idInput = document.getElementById("idInput");
const articleInput = document.getElementById("articleInput");
const nameInput = document.getElementById("nameInput");
const categorySelect = document.getElementById("categorySelect");
const descriptionInput = document.getElementById("descriptionInput");
const manufacturerInput = document.getElementById("manufacturerInput");
const supplierSelect = document.getElementById("supplierSelect");
const priceInput = document.getElementById("priceInput");
const unitInput = document.getElementById("unitInput");
const stockInput = document.getElementById("stockInput");
const discountInput = document.getElementById("discountInput");
const formPhoto = document.getElementById("formPhoto");
const photoInput = document.getElementById("photoInput");
const saveButton = document.getElementById("saveProductButton");
const deleteButton = document.getElementById("deleteProductButton");

let editedProduct = null;
let newPhotoData = null;
let isOpening = false;
let onFormClosed = null;

export function initProductForm(closeHandler) {
  onFormClosed = closeHandler;
  form.addEventListener("submit", saveProduct);
  deleteButton.addEventListener("click", removeProduct);
  document
    .getElementById("productFormBackButton")
    .addEventListener("click", () => onFormClosed(false));
  document
    .getElementById("choosePhotoButton")
    .addEventListener("click", () => photoInput.click());
  photoInput.addEventListener("change", choosePhoto);
  formPhoto.addEventListener("error", () => {
    formPhoto.src = fallbackPhoto;
  });
}

function fillSelect(select, items, placeholder) {
  select.replaceChildren(new Option(placeholder, ""));
  items.forEach((item) => {
    select.append(new Option(item.name, item.id));
  });
}

function fillForm(product) {
  editedProduct = product;
  newPhotoData = null;
  idRow.hidden = product === null;
  idInput.value = product?.id ?? "";
  articleInput.readOnly = product !== null;
  articleInput.value = product?.article ?? "";
  nameInput.value = product?.name ?? "";
  categorySelect.value = product?.categoryId ?? "";
  descriptionInput.value = product?.description ?? "";
  manufacturerInput.value = product?.manufacturer ?? "";
  supplierSelect.value = product?.supplierId ?? "";
  priceInput.value = product === null ? "" : product.price.toFixed(2);
  unitInput.value = product?.unit ?? "";
  stockInput.value = product?.stockQuantity ?? "";
  discountInput.value = product === null ? "" : product.discount.toFixed(2);
  formPhoto.src = product?.photoPath ? product.photoPath : fallbackPhoto;
  deleteButton.hidden = product === null;
  document.getElementById("productFormTitle").textContent =
    product === null ? "Добавление товара" : "Редактирование товара";
}

export async function openProductForm(productId = null) {
  if (isOpening) {
    return;
  }
  isOpening = true;
  try {
    const [categories, suppliers] = await Promise.all([
      getCategories(),
      getSuppliers(),
    ]);
    const product = productId === null ? null : await getProduct(productId);
    fillSelect(categorySelect, categories, "Выберите категорию");
    fillSelect(supplierSelect, suppliers, "Выберите поставщика");
    fillForm(product);
    showScreen(
      "productFormScreen",
      product === null
        ? "Пиксель — Добавление товара"
        : "Пиксель — Редактирование товара",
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
  const name = nameInput.value.trim();
  const description = descriptionInput.value.trim();
  const manufacturer = manufacturerInput.value.trim();
  const unit = unitInput.value.trim();
  const priceText = priceInput.value.trim();
  const stockText = stockInput.value.trim();
  const discountText = discountInput.value.trim();

  if (editedProduct === null && article === "") {
    return fail("Введите артикул товара.", articleInput);
  }
  if (name === "") {
    return fail("Введите наименование товара.", nameInput);
  }
  if (categorySelect.value === "") {
    return fail("Выберите категорию товара.", categorySelect);
  }
  if (description === "") {
    return fail("Введите описание товара.", descriptionInput);
  }
  if (manufacturer === "") {
    return fail("Введите производителя товара.", manufacturerInput);
  }
  if (supplierSelect.value === "") {
    return fail("Выберите поставщика товара.", supplierSelect);
  }
  if (!/^\d{1,8}([.,]\d{1,2})?$/.test(priceText)) {
    return fail(
      "Цена должна быть неотрицательным числом не более чем с двумя знаками после запятой.",
      priceInput,
    );
  }
  if (unit === "") {
    return fail("Введите единицу измерения.", unitInput);
  }
  if (!/^\d{1,9}$/.test(stockText)) {
    return fail(
      "Количество на складе должно быть целым неотрицательным числом.",
      stockInput,
    );
  }
  if (
    !/^\d{1,3}([.,]\d{1,2})?$/.test(discountText) ||
    Number(discountText.replace(",", ".")) > 100
  ) {
    return fail(
      "Скидка должна быть числом от 0 до 100 с точностью до сотых.",
      discountInput,
    );
  }
  return {
    product: {
      article,
      name,
      categoryId: Number(categorySelect.value),
      description,
      manufacturer,
      supplierId: Number(supplierSelect.value),
      price: Number(priceText.replace(",", ".")),
      unit,
      stockQuantity: Number(stockText),
      discount: Number(discountText.replace(",", ".")),
    },
  };
}

async function saveProduct(event) {
  event.preventDefault();
  const result = validateForm();
  if (result.error) {
    await showMessage("Некорректные данные", result.error, "warning");
    result.field.focus();
    return;
  }
  const payload = { ...result.product };
  if (newPhotoData !== null) {
    payload.photo = newPhotoData;
  }
  saveButton.disabled = true;
  try {
    if (editedProduct === null) {
      await createProduct(payload);
    } else {
      await updateProduct(editedProduct.id, payload);
    }
    onFormClosed(true);
  } catch (error) {
    await showMessage("Не удалось сохранить товар", error.message, "error");
  } finally {
    saveButton.disabled = false;
  }
}

async function removeProduct() {
  if (editedProduct.inOrders) {
    await showMessage(
      "Удаление невозможно",
      "Товар входит в состав заказов, поэтому его нельзя удалить.",
      "warning",
    );
    return;
  }
  const confirmed = await confirmAction(
    "Удаление товара",
    `Товар «${editedProduct.name}» будет удалён без возможности восстановления. Продолжить?`,
    "Удалить",
  );
  if (!confirmed) {
    return;
  }
  try {
    await deleteProduct(editedProduct.id);
    onFormClosed(true);
  } catch (error) {
    const title =
      error.status === 409 ? "Удаление невозможно" : "Не удалось удалить товар";
    await showMessage(
      title,
      error.message,
      error.status === 409 ? "warning" : "error",
    );
  }
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Не удалось открыть файл как изображение."));
    };
    image.src = url;
  });
}

async function resizeImage(file) {
  const image = await loadImage(file);
  if (image.naturalWidth === 0 || image.naturalHeight === 0) {
    throw new Error("Не удалось определить размер изображения.");
  }
  const scale = Math.min(
    1,
    photoMaxWidth / image.naturalWidth,
    photoMaxHeight / image.naturalHeight,
  );
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/png");
}

async function choosePhoto() {
  const file = photoInput.files[0];
  photoInput.value = "";
  if (!file) {
    return;
  }
  if (!file.type.startsWith("image/")) {
    await showMessage(
      "Некорректный файл",
      "Выберите файл с изображением.",
      "warning",
    );
    return;
  }
  try {
    newPhotoData = await resizeImage(file);
    formPhoto.src = newPhotoData;
  } catch (error) {
    await showMessage("Не удалось загрузить фото", error.message, "error");
  }
}
