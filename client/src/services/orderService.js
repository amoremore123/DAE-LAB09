import apiClient from "./apiClient.js";

const RESOURCE = "orders/";

// Only ids and quantities travel: the server sets prices, total and stock.
export async function create(cartItems) {
  const items = cartItems.map(({ id, quantity }) => ({ product_id: id, quantity }));
  const { data } = await apiClient.post(RESOURCE, { items });
  return data;
}

export async function listMine(signal) {
  const { data } = await apiClient.get(RESOURCE, { signal });
  return data;
}

const orderService = { create, listMine };
export default orderService;
