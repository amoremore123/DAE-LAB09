import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth.js";

// UX only: the server enforces the same rule with IsAuthenticated / IsStaffOrReadOnly.
export default function ProtectedRoute({ children, staffOnly = false }) {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (staffOnly && !user.is_staff) {
    return <p className="page notice notice--error">Esta pantalla es solo para el personal de la tienda.</p>;
  }
  return children;
}
