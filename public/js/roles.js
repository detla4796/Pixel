export const guestRole = "Гость";

const interfaces = {
  Гость: {
    windowTitle: "Пиксель - Список товаров",
    canSearch: false,
    canEdit: false,
  },
  Клиент: {
    windowTitle: "Пиксель - Список товаров",
    canSearch: false,
    canEdit: false,
  },
  Менеджер: {
    windowTitle: "Пиксель - Список товаров",
    canSearch: true,
    canEdit: false,
  },
  Администратор: {
    windowTitle: "Пиксель - Список товаров",
    canSearch: true,
    canEdit: true,
  },
};

export function getInterface(roleName) {
  return interfaces[roleName] ?? interfaces[guestRole];
}
