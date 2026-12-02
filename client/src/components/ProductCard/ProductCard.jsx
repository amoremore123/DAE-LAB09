import { Link } from "react-router-dom";
import { formatPrice } from "../../utils/money.js";
import "./ProductCard.css";

export default function ProductCard({ product, onAddToCart, inCart = 0, canManage = false, onDelete, deleting = false }) {
  const { id, name, description, price, stock, image, category } = product;
  const soldOut = stock === 0;
  const reachedStock = inCart >= stock;
  return (
    <article className="product-card">
      <Link to={`/products/${id}`} aria-label={`Ver ${name}`}>
        {image
          ? <img src={image} alt={name} loading="lazy" />
          : <div className="product-card__placeholder" aria-hidden="true">Sin imagen</div>}
      </Link>
      <div className="product-card__body">
        <span className="product-card__category" title={category.description}>
          {category.name}
        </span>
        <h3><Link to={`/products/${id}`}>{name}</Link></h3>
        <p>{description}</p>
        <div className="product-card__meta">
          <strong>{formatPrice(price)}</strong>
          <span>{soldOut ? "Agotado" : `${stock} en stock`}</span>
        </div>
        <button
          type="button"
          className="btn btn--primary product-card__add"
          onClick={() => onAddToCart(product)}
          disabled={soldOut || reachedStock}
        >
          {soldOut ? "Agotado" : inCart ? `En el carrito (${inCart}) · Agregar` : "Agregar al carrito"}
        </button>
        {canManage && (
          <div className="product-card__actions">
            <Link to={`/products/${id}/edit`}>Editar</Link>
            <button type="button" onClick={() => onDelete(product)} disabled={deleting}>
              {deleting ? "Eliminando…" : "Eliminar"}
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
