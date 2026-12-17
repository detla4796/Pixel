async function request(url, options) {
  let response;
  try {
    response = await fetch(url, options);
  } catch {
    throw new Error(
      "Не удалось связаться с сервером приложения. Проверьте, что он запущен.",
    );
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.message ?? "Произошла неизвестная ошибка.");
    error.status = response.status;
    throw error;
  }
  return data;
}

function sendJson(method, url, body) {
  return request(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function login(loginValue, passwordValue) {
  return sendJson("POST", "/api/login", {
    login: loginValue,
    password: passwordValue,
  });
}

export function getProducts() {
  return request("/api/products");
}

export function getProduct(id) {
  return request(`/api/products/${id}`);
}

export function getCategories() {
  return request("/api/categories");
}

export function getSuppliers() {
  return request("/api/suppliers");
}

export function createProduct(product) {
  return sendJson("POST", "/api/products", product);
}

export function updateProduct(id, product) {
  return sendJson("PUT", `/api/products/${id}`, product);
}

export function deleteProduct(id) {
  return request(`/api/products/${id}`, { method: "DELETE" });
}

export function getOrders() {
  return request("/api/orders");
}

export function getOrder(id) {
  return request(`/api/orders/${id}`);
}

export function getOrderStatuses() {
  return request("/api/order-statuses");
}

export function createOrder(order) {
  return sendJson("POST", "/api/orders", order);
}

export function updateOrder(id, order) {
  return sendJson("PUT", `/api/orders/${id}`, order);
}

export function deleteOrder(id) {
  return request(`/api/orders/${id}`, { method: "DELETE" });
}
