import { getProducts } from "./api.js";
import { showMessage } from "./messages.js";

const fallbackPhoto = "picture.png";
const bigDiscountThreshold = 20;
const priceFormat = new Intl.NumberFormat("ru-RU", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const discountFormat = new Intl.NumberFormat("ru-RU", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const productList = document.getElementById("productList");
let lastLoadId = 0;

function createElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) {
    element.className = className;
  }
  if (text !== undefined) {
    element.textContent = text;
  }
  return element;
}

function createPhotoArea(product) {
  const area = createElement("div", "product-photo-area");
  const image = createElement("img", "product-photo");
  image.alt = product.name;
  image.addEventListener(
    "error",
    () => {
      image.src = fallbackPhoto;
    },
    { once: true },
  );
  image.src = product.photoPath ? product.photoPath : fallbackPhoto;
  area.append(image);
  return area;
}

function createPriceLine(product) {
  const line = createElement("div");
  line.append("Цена: ");
  if (product.discount > 0) {
    line.append(
      createElement(
        "span",
        "product-old-price",
        priceFormat.format(product.price),
      ),
    );
    line.append(" ");
  }
  line.append(
    createElement(
      "span",
      "product-final-price",
      priceFormat.format(product.finalPrice),
    ),
  );
  line.append(` руб.; единица измерения: ${product.unit}`);
  return line;
}

function createInfoArea(product) {
  const area = createElement("div", "product-info");
  area.append(
    createElement(
      "div",
      "product-title",
      `${product.category} | ${product.name}`,
    ),
    createElement("div", null, `Описание: ${product.description}`),
    createElement(
      "div",
      null,
      `Производитель: ${product.manufacturer}; поставщик: ${product.supplier}`,
    ),
    createPriceLine(product),
    createElement(
      "div",
      null,
      `Количество на складе: ${product.stockQuantity}`,
    ),
  );
  return area;
}

function createDiscountArea(product) {
  const area = createElement("div", "product-discount-area");
  area.append(
    createElement("div", null, "Действующая скидка"),
    createElement(
      "div",
      "product-discount-value",
      `${discountFormat.format(product.discount)}%`,
    ),
  );
  return area;
}

function createProductCard(product) {
  const card = createElement("article", "product-card");
  // серый цвет остатка приоритетнее цвета скидки
  if (product.stockQuantity <= 0) {
    card.classList.add("product-card-out-of-stock");
  } else if (product.discount > bigDiscountThreshold) {
    card.classList.add("product-card-big-discount");
  }
  card.append(
    createPhotoArea(product),
    createInfoArea(product),
    createDiscountArea(product),
  );
  return card;
}

export function clearProducts() {
  lastLoadId += 1;
  productList.replaceChildren();
}

export async function showProducts() {
  clearProducts();
  const loadId = lastLoadId;
  try {
    const products = await getProducts();
    if (loadId === lastLoadId) {
      productList.append(...products.map(createProductCard));
    }
  } catch (error) {
    if (loadId === lastLoadId) {
      await showMessage("Ошибка загрузки товаров", error.message, "error");
    }
  }
}
