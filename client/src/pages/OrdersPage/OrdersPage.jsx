import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth.js";
import orderService from "../../services/orderService.js";
import { describeError } from "../../services/apiClient.js";
import { formatPrice } from "../../utils/money.js";
import "./OrdersPage.css";

const dateFormat = new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeStyle: "short" });

export default function OrdersPage() {
  const { user } = useAuth();
  const location = useLocation();
  const createdId = location.state?.created;
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    orderService.listMine(controller.signal).then(setOrders).catch((failure) => {
      if (!controller.signal.aborted) setError(describeError(failure));
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, []);

  return (
    <section className="page orders" aria-labelledby="orders-heading">
      <p className="eyebrow">CUENTA DE {user.username.toUpperCase()}</p>
      <h1 id="orders-heading">Mis pedidos</h1>
      {createdId && <p className="notice notice--ok">Pedido #{createdId} creado. Queda pendiente de pago.</p>}
      {loading && <p role="status">Cargando pedidos…</p>}
      {error && <p className="notice notice--error" role="alert">{error}</p>}
      {!loading && !error && !orders.length && <p>Todavía no tienes pedidos.</p>}
      <div className="orders__list">
        {orders.map((order) => (
          <article key={order.id} className={`orders__card${order.id === createdId ? " orders__card--new" : ""}`}>
            <header>
              <div>
                <h2>Pedido #{order.id}</h2>
                <small>{dateFormat.format(new Date(order.created_at))}</small>
              </div>
              <span className="status-pill">{order.status_display}</span>
            </header>
            <ul>
              {order.items.map((item) => (
                <li key={item.id}>
                  <span>{item.quantity} × {item.product_name}</span>
                  <span>{formatPrice(item.unit_price)} c/u</span>
                  <strong>{formatPrice(item.subtotal)}</strong>
                </li>
              ))}
            </ul>
            <footer>Total confirmado por el servidor: <strong>{formatPrice(order.total)}</strong></footer>
          </article>
        ))}
      </div>
    </section>
  );
}
