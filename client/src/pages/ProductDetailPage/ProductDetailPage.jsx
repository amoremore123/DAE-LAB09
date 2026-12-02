import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";
import { useCart } from "../../hooks/useCart.js";
import productService from "../../services/productService.js";
import { describeError } from "../../services/apiClient.js";
import { formatPrice } from "../../utils/money.js";
import "./ProductDetailPage.css";

export default function ProductDetailPage() {
  const { id } = useParams();
  return <ProductDetail key={id} id={id} />;
}

function ProductDetail({ id }) {
  const cart = useCart();
  const [product, setProduct] = useState(null);
  const [error, setError] = useState("");
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    const controller = new AbortController();
    productService.get(id, controller.signal).then(setProduct).catch((failure) => {
      if (!controller.signal.aborted) setError(describeError(failure));
    });
    return () => controller.abort();
  }, [id]);

  if (error) return <p className="page notice notice--error" role="alert">{error}</p>;
  if (!product) return <p className="page" role="status">Cargando producto…</p>;

  const inCart = cart.items.find((item) => item.id === product.id)?.quantity ?? 0;
  const available = product.stock - inCart;

  function handleAdd() {
    cart.add(product, quantity);
    toast.success(`${quantity} × ${product.name} agregado al carrito`);
    setQuantity(1);
  }

  return (
    <section className="page product-detail" aria-labelledby="detail-heading">
      <Link to="/" className="product-detail__back">← Volver al catálogo</Link>
      <div className="product-detail__grid">
        {product.image && <img src={product.image} alt={product.name} />}
        <div>
          <span className="product-card__category">{product.category.name}</span>
          <h1 id="detail-heading">{product.name}</h1>
          <p className="product-detail__description">{product.description}</p>
          <p className="product-detail__category-note">{product.category.description}</p>
          <p className="product-detail__price">{formatPrice(product.price)}</p>
          <p>{product.stock === 0 ? "Agotado" : `${product.stock} unidades en stock`}
            {inCart > 0 && ` · ${inCart} ya en tu carrito`}</p>
          <div className="product-detail__buy">
            <label>
              Cantidad
              <input
                type="number"
                min="1"
                max={Math.max(available, 1)}
                value={quantity}
                onChange={(event) => setQuantity(Math.max(1, Math.min(Number(event.target.value) || 1, available)))}
                disabled={available < 1}
              />
            </label>
            <button type="button" className="btn btn--primary" onClick={handleAdd} disabled={available < 1}>
              Agregar al carrito
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
