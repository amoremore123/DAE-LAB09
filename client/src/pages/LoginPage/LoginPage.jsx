import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "../../hooks/useAuth.js";
import { describeError } from "../../services/apiClient.js";
import "./LoginPage.css";

export default function LoginPage() {
  const { login, isAuthenticated, sessionExpired } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from ?? "/";
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  if (isAuthenticated && !sending) return <Navigate to={from} replace />;

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSending(true);
    setError("");
    try {
      const user = await login(form.username.trim(), form.password);
      toast.success(`Bienvenida, ${user.full_name}`);
      navigate(from, { replace: true });
    } catch (failure) {
      setError(failure.response?.status === 401
        ? "Usuario o contraseña incorrectos."
        : describeError(failure));
      setSending(false);
    }
  }

  return (
    <section className="page login" aria-labelledby="login-heading">
      <p className="eyebrow">TIENDA AURA</p>
      <h1 id="login-heading">Ingresar</h1>
      {sessionExpired && (
        <p className="notice notice--error">Tu sesión expiró. Ingresa de nuevo para continuar.</p>
      )}
      {location.state?.from && !sessionExpired && (
        <p className="notice">Ingresa para continuar con {location.state.from === "/cart" ? "tu pedido" : "esa pantalla"}.</p>
      )}
      <form onSubmit={handleSubmit}>
        <label>
          Usuario
          <input name="username" autoComplete="username" value={form.username} onChange={handleChange} required />
        </label>
        <label>
          Contraseña
          <input name="password" type="password" autoComplete="current-password" value={form.password} onChange={handleChange} required />
        </label>
        {error && <p className="notice notice--error" role="alert">{error}</p>}
        <button type="submit" className="btn btn--primary" disabled={sending || !form.username || !form.password}>
          {sending ? "Ingresando…" : "Ingresar"}
        </button>
      </form>
    </section>
  );
}
