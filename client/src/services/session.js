// Browser persistence of the signed-in identity. Storage can be unavailable
// (private mode, blocked site data), so every access is guarded.
const SESSION_KEY = "tienda-aura-session";

export function loadSession() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(SESSION_KEY) ?? "null");
    return saved?.token && saved?.user ? saved : null;
  } catch {
    return null;
  }
}

export function saveSession(session) {
  try {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    /* The session still lives in memory for this tab. */
  }
}

export function clearSession() {
  try {
    window.localStorage.removeItem(SESSION_KEY);
  } catch {
    /* Nothing to clear. */
  }
}

export function getToken() {
  return loadSession()?.token ?? null;
}
