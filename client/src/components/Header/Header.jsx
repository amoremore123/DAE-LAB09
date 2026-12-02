import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth.js";
import { useCart } from "../../hooks/useCart.js";

export default function Header() {
  const { user, isAuthenticated, logout } = useAuth();
  const { count } = useCart();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/");
  }

  return (
    <header className="header">
      <NavLink className="brand" to="/">
        <span className="brand-mark">a</span>tienda aura
        <span className="brand-dot">.</span>
      </NavLink>
      <nav aria-label="Navegación principal">
        <NavLink to="/" end>Catálogo</NavLink>
        <NavLink to="/orders">Mis pedidos</NavLink>
        <NavLink to="/cart" className="cart-link" aria-label={`Carrito, ${count} artículos`}>
          Carrito<span className="cart-badge">{count}</span>
        </NavLink>
      </nav>
      {isAuthenticated ? (
        <span className="header-user">
          Hola, <strong>{user.full_name}</strong>
          <button type="button" onClick={handleLogout}>Salir</button>
        </span>
      ) : (
        <NavLink className="header-user" to="/login">Ingresar</NavLink>
      )}
    </header>
  );
}
