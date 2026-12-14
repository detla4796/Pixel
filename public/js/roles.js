export const guestRole = "Гость";

const interfaces = {
  Гость: { windowTitle: "Пиксель - Список товаров (гость)" },
  Клиент: { windowTitle: "Пиксель - Список товаров (клиент)" },
  Менеджер: { windowTitle: "Пиксель - Список товаров (менеджер)" },
  Администратор: { windowTitle: "Пиксель - Список товаров (администратор)" },
};

export function getInterface(roleName) {
  return interfaces[roleName] ?? interfaces[guestRole];
}
