import { useCallback, useEffect, useMemo, useState } from "react";
import authService from "../services/authService.js";
import { clearSession, loadSession, saveSession } from "../services/session.js";
import { AuthContext } from "./AuthContext.js";

export default function AuthProvider({ children }) {
  // Read once from the browser: no extra request to know who is signed in.
  const [session, setSession] = useState(loadSession);

  useEffect(() => {
    const onExpired = () => setSession(null);
    window.addEventListener("auth:expired", onExpired);
    return () => window.removeEventListener("auth:expired", onExpired);
  }, []);

  const login = useCallback(async (username, password) => {
    const data = await authService.login(username, password);
    saveSession(data);
    setSession(data);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      /* The token may already be invalid; close the session anyway. */
    }
    clearSession();
    setSession(null);
  }, []);

  const value = useMemo(() => ({
    user: session?.user ?? null,
    token: session?.token ?? null,
    isAuthenticated: Boolean(session),
    login,
    logout,
  }), [session, login, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
