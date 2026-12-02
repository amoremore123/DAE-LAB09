// Browser copy of who is signed in (name, staff flag), so the header can show
// it after a reload. The tokens are not here: they live in apiClient.js.
// Storage can be unavailable (private mode, blocked site data), so every access is guarded.
const USER_KEY = "tienda-aura-user";

export function loadUser() {
  try {
    return JSON.parse(window.localStorage.getItem(USER_KEY) ?? "null");
  } catch {
    return null;
  }
}

export function saveUser(user) {
  try {
    window.localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    /* The user still lives in memory for this tab. */
  }
}

export function clearUser() {
  try {
    window.localStorage.removeItem(USER_KEY);
  } catch {
    /* Nothing to clear. */
  }
}
