export const guestRole = "Гость";

const interfaces = {
  Гость: {
    windowTitle: "Пиксель - Список товаров",
    canSearch: false,
    canEdit: false,
    canViewOrders: false,
    canEditOrders: false,
  },
  Клиент: {
    windowTitle: "Пиксель - Список товаров",
    canSearch: false,
    canEdit: false,
    canViewOrders: false,
    canEditOrders: false,
  },
  Менеджер: {
    windowTitle: "Пиксель - Список товаров",
    ordersWindowTitle: "Пиксель - Заказы",
    canSearch: true,
    canEdit: false,
    canViewOrders: true,
    canEditOrders: false,
  },
  Администратор: {
    windowTitle: "Пиксель - Список товаров",
    ordersWindowTitle: "Пиксель - Заказы",
    canSearch: true,
    canEdit: true,
    canViewOrders: true,
    canEditOrders: true,
  },
};

export function getInterface(roleName) {
  return interfaces[roleName] ?? interfaces[guestRole];
}
