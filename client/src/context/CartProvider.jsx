import { useEffect, useMemo, useReducer } from "react";
import { cartCount, cartReducer, cartTotal, loadCart, saveCart } from "../utils/cart.js";
import { CartContext } from "./CartContext.js";

// The cart lives above the router: every screen reads and changes the same copy,
// and localStorage keeps it across reloads.
export default function CartProvider({ children }) {
  const [items, dispatch] = useReducer(cartReducer, undefined, loadCart);

  useEffect(() => {
    saveCart(items);
  }, [items]);

  const value = useMemo(() => ({
    items,
    count: cartCount(items),
    total: cartTotal(items),
    add: (product, quantity = 1) => dispatch({ type: "add", product, quantity }),
    update: (id, quantity) => dispatch({ type: "update", id, quantity }),
    remove: (id) => dispatch({ type: "remove", id }),
    clear: () => dispatch({ type: "clear" }),
  }), [items]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
