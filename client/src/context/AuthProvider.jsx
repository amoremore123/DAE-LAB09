import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { hasSession } from "../services/apiClient.js";
import authService from "../services/authService.js";
import { clearUser, loadUser, saveUser } from "../services/session.js";
import { AuthContext } from "./AuthContext.js";

function initialUser() {
  if (hasSession()) return loadUser();
  clearUser();
  return null;
}

export default function AuthProvider({ children }) {
  // Read once from the browser: no extra request to know who is signed in.
  const [user, setUser] = useState(initialUser);
  const [sessionExpired, setSessionExpired] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  // The API client fires this when the refresh token is rejected too.
  useEffect(() => {
    const onExpired = () => {
      clearUser();
      setUser(null);
      setSessionExpired(true);
      toast.error("Tu sesión expiró. Vuelve a ingresar.");
      navigate("/login", { replace: true, state: { from: location.pathname } });
    };
    window.addEventListener("auth:expired", onExpired);
    return () => window.removeEventListener("auth:expired", onExpired);
  }, [navigate, location.pathname]);

  const login = useCallback(async (username, password) => {
    const signedIn = await authService.login(username, password);
    saveUser(signedIn);
    setUser(signedIn);
    setSessionExpired(false);
    return signedIn;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      /* The token may already be invalid; close the session anyway. */
    }
    clearUser();
    setUser(null);
  }, []);

  const value = useMemo(() => ({
    user,
    isAuthenticated: Boolean(user),
    sessionExpired,
    login,
    logout,
  }), [user, sessionExpired, login, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
