async function request(url, options) {
  let response;
  try {
    response = await fetch(url, options);
  } catch {
    throw new Error("Не удалось связаться с сервером приложения.");
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message ?? "Произошла неизвестная ошибка.");
  }
  return data;
}

export function login(loginValue, passwordValue) {
  return request("/api/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ login: loginValue, password: passwordValue }),
  });
}

export function getProducts() {
  return request("/api/products");
}
