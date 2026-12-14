//нужно будет в 3 модуле
const icons = {
  error: "✖",
  warning: "⚠",
  info: "ℹ",
};

export function showMessage(title, text, type) {
  return new Promise((resolve) => {
    const overlay = document.getElementById("messageOverlay");
    const button = document.getElementById("messageButton");
    document.getElementById("messageIcon").textContent =
      icons[type] ?? icons.info;
    document.getElementById("messageTitle").textContent = title;
    document.getElementById("messageText").textContent = text;
    button.onclick = () => {
      overlay.hidden = true;
      resolve();
    };
    overlay.hidden = false;
    button.focus();
  });
}
