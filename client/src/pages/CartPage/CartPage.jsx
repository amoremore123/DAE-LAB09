import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "../../hooks/useAuth.js";
import { useCart } from "../../hooks/useCart.js";
import orderService from "../../services/orderService.js";
import { describeError } from "../../services/apiClient.js";
import { formatPrice } from "../../utils/money.js";
import "./CartPage.css";

export default function CartPage() {
  const { items, total, update, remove, clear } = useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState("");

  async function placeOrder() {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: "/cart" } });
      return;
    }
    setPlacing(true);
    setError("");
    try {
      const order = await orderService.create(items);
      clear();
      toast.success(`Pedido #${order.id} creado por ${formatPrice(order.total)}`);
      navigate("/orders", { state: { created: order.id } });
    } catch (failure) {
      setError(describeError(failure));
    } finally {
      setPlacing(false);
    }
  }

  if (!items.length) {
    return (
      <section className="page cart">
        <h1>Tu carrito</h1>
        <p>Tu carrito está vacío.</p>
        <Link className="btn btn--dark" to="/">Ir al catálogo</Link>
      </section>
    );
  }

  return (
    <section className="page cart" aria-labelledby="cart-heading">
      <h1 id="cart-heading">Tu carrito</h1>
      <table className="cart__table">
        <thead>
          <tr><th scope="col">Producto</th><th scope="col">Precio</th><th scope="col">Cantidad</th><th scope="col">Subtotal</th><th scope="col"><span className="sr-only">Acciones</span></th></tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td>
                <div className="cart__product">
                  {item.image && <img src={item.image} alt="" />}
                  <div><Link to={`/products/${item.id}`}><strong>{item.name}</strong></Link><small>{item.category}</small></div>
                </div>
              </td>
              <td>{formatPrice(item.price)}</td>
              <td>
                <input
                  type="number"
                  min="1"
                  max={item.stock}
                  value={item.quantity}
                  aria-label={`Cantidad de ${item.name}`}
                  onChange={(event) => update(item.id, Number(event.target.value) || 1)}
                />
              </td>
              <td>{formatPrice(Number(item.price) * item.quantity)}</td>
              <td><button type="button" className="cart__remove" onClick={() => remove(item.id)}>Quitar</button></td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="cart__summary">
        <p className="cart__total">Total provisional: <strong>{formatPrice(total)}</strong></p>
        <p className="notice">
          Este total se calcula en tu navegador con los precios que mostraba el catálogo.
          Es provisional: el servidor vuelve a calcularlo con los precios y el stock reales
          al confirmar el pedido.
        </p>
        {error && <p className="notice notice--error" role="alert">{error}</p>}
        <div className="cart__actions">
          <button type="button" className="btn" onClick={clear} disabled={placing}>Vaciar carrito</button>
          <button type="button" className="btn btn--primary" onClick={placeOrder} disabled={placing}>
            {placing ? "Creando pedido…" : isAuthenticated ? "Confirmar pedido" : "Ingresar para confirmar"}
          </button>
        </div>
      </div>
    </section>
  );
}
