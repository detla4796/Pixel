import { login } from "./api.js";
import { showMessage } from "./messages.js";
import { guestRole } from "./roles.js";

const loginForm = document.getElementById("loginForm");
const loginInput = document.getElementById("loginInput");
const passwordInput = document.getElementById("passwordInput");

export function initAuth(onUserEntered) {
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const loginValue = loginInput.value.trim();
    const passwordValue = passwordInput.value;
    if (loginValue === "" || passwordValue === "") {
      await showMessage(
        "Ошибка авторизации",
        "Введите логин и пароль.",
        "warning",
      );
      return;
    }
    try {
      const user = await login(loginValue, passwordValue);
      onUserEntered(user);
    } catch (error) {
      await showMessage("Ошибка авторизации", error.message, "error");
    }
  });
  document.getElementById("guestButton").addEventListener("click", () => {
    onUserEntered({ fullName: null, role: guestRole });
  });
}

export function resetLoginForm() {
  loginForm.reset();
  loginInput.focus();
}
