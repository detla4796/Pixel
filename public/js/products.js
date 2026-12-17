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

const discountRanges = {
  all: () => true,
  low: (discount) => discount < 10,
  middle: (discount) => discount >= 10 && discount < 20,
  high: (discount) => discount >= 20,
};

const sorters = {
  "": null,
  "price-asc": (a, b) => a.price - b.price,
  "price-desc": (a, b) => b.price - a.price,
  "stock-asc": (a, b) => a.stockQuantity - b.stockQuantity,
  "stock-desc": (a, b) => b.stockQuantity - a.stockQuantity,
};

const productList = document.getElementById("productList");
const toolbar = document.getElementById("toolbar");
const searchInput = document.getElementById("searchInput");
const sortSelect = document.getElementById("sortSelect");
const discountFilter = document.getElementById("discountFilter");
const addProductButton = document.getElementById("addProductButton");
const ordersButton = document.getElementById("ordersButton");

let allProducts = [];
let canEdit = false;
let onProductSelected = null;
let lastLoadId = 0;

export function initProducts(handlers) {
  onProductSelected = handlers.onProductSelected;
  searchInput.addEventListener("input", renderProducts);
  sortSelect.addEventListener("change", renderProducts);
  discountFilter.addEventListener("change", renderProducts);
  addProductButton.addEventListener("click", handlers.onAddProduct);
  ordersButton.addEventListener("click", handlers.onOpenOrders);
}

export function configureToolbar(roleInterface) {
  canEdit = roleInterface.canEdit;
  toolbar.hidden = !roleInterface.canSearch;
  addProductButton.hidden = !roleInterface.canEdit;
  ordersButton.hidden = !roleInterface.canViewOrders;
}

export function resetToolbar() {
  searchInput.value = "";
  sortSelect.value = "";
  discountFilter.value = "all";
}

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
  if (product.stockQuantity <= 0) {
    card.classList.add("product-card-out-of-stock");
  } else if (product.discount > bigDiscountThreshold) {
    card.classList.add("product-card-big-discount");
  }
  if (canEdit) {
    card.classList.add("product-card-clickable");
    card.addEventListener("click", () => onProductSelected(product.id));
  }
  card.append(
    createPhotoArea(product),
    createInfoArea(product),
    createDiscountArea(product),
  );
  return card;
}

function matchesSearch(product, words) {
  const text = [
    product.article,
    product.name,
    product.category,
    product.description,
    product.manufacturer,
    product.supplier,
    product.unit,
  ]
    .join(" ")
    .toLowerCase();
  return words.every((word) => text.includes(word));
}

function getVisibleProducts() {
  const words = searchInput.value
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter((word) => word !== "");
  const inRange = discountRanges[discountFilter.value];
  const visible = allProducts.filter(
    (product) => matchesSearch(product, words) && inRange(product.discount),
  );
  const sorter = sorters[sortSelect.value];
  if (sorter !== null) {
    visible.sort(sorter);
  }
  return visible;
}

function renderProducts() {
  productList.replaceChildren(...getVisibleProducts().map(createProductCard));
}

export function clearProducts() {
  lastLoadId += 1;
  allProducts = [];
  productList.replaceChildren();
}

export async function showProducts() {
  clearProducts();
  const loadId = lastLoadId;
  try {
    const products = await getProducts();
    if (loadId === lastLoadId) {
      allProducts = products;
      renderProducts();
    }
  } catch (error) {
    if (loadId === lastLoadId) {
      await showMessage("Ошибка загрузки товаров", error.message, "error");
    }
  }
}
