//нужно будет в 3 модуле
const icons = {
  error: "✖",
  warning: "⚠",
  info: "ℹ",
};

function openMessage(title, text, type, confirmText, cancelText) {
  return new Promise((resolve) => {
    const overlay = document.getElementById("messageOverlay");
    const confirmButton = document.getElementById("messageButton");
    const cancelButton = document.getElementById("messageCancelButton");
    document.getElementById("messageIcon").textContent =
      icons[type] ?? icons.info;
    document.getElementById("messageTitle").textContent = title;
    document.getElementById("messageText").textContent = text;
    confirmButton.textContent = confirmText;
    cancelButton.hidden = cancelText === null;
    cancelButton.textContent = cancelText ?? "";
    const close = (result) => {
      overlay.hidden = true;
      resolve(result);
    };
    confirmButton.onclick = () => close(true);
    cancelButton.onclick = () => close(false);
    overlay.hidden = false;
    (cancelText === null ? confirmButton : cancelButton).focus();
  });
}

export async function showMessage(title, text, type) {
  await openMessage(title, text, type, "OK", null);
}

export function confirmAction(title, text, confirmText) {
  return openMessage(title, text, "warning", confirmText, "Отмена");
}
