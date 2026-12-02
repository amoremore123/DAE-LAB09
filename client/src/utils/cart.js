export const CART_KEY = "tienda-aura-cart";

export function cartReducer(items, action) {
  switch (action.type) {
    case "add": {
      const { product, quantity = 1 } = action;
      const existing = items.find((item) => item.id === product.id);
      const wanted = (existing?.quantity ?? 0) + quantity;
      const next = Math.min(wanted, product.stock);
      if (next < 1) return items;
      const line = {
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.image,
        stock: product.stock,
        category: product.category?.name ?? "",
        quantity: next,
      };
      return existing
        ? items.map((item) => (item.id === product.id ? line : item))
        : [...items, line];
    }
    case "update":
      return items
        .map((item) =>
          item.id === action.id
            ? { ...item, quantity: Math.max(1, Math.min(action.quantity, item.stock)) }
            : item,
        );
    case "remove":
      return items.filter((item) => item.id !== action.id);
    case "clear":
      return [];
    default:
      return items;
  }
}

export function loadCart() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(CART_KEY) ?? "[]");
    return Array.isArray(saved) ? saved.filter((item) => item?.id && item.quantity > 0) : [];
  } catch {
    return [];
  }
}

export function saveCart(items) {
  try {
    window.localStorage.setItem(CART_KEY, JSON.stringify(items));
  } catch {
    /* The cart keeps working in memory. */
  }
}

export function cartCount(items) {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

// Provisional: computed with the prices the catalog showed. The server recalculates.
export function cartTotal(items) {
  return items.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
}
