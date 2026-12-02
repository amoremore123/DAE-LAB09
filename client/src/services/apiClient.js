import axios from "axios";

// The only place in the client that knows where the API lives and holds the tokens.
// Only the API address comes from the environment: Vite copies VITE_* values into
// the JavaScript the browser downloads, so no secret may ever go there.
const baseURL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8013/api/";
const REFRESH_KEY = "tienda-aura-refresh";

const apiClient = axios.create({ baseURL, timeout: 8000 });
// Bare client for the refresh call, so it never goes through the interceptors below.
const tokenClient = axios.create({ baseURL, timeout: 8000 });

// The access token stays in memory only. The refresh token is kept in the
// browser so the session survives a reload; it can only be traded for a new
// access token and is rotated on every use.
let accessToken = null;
let refreshing = null;

function readRefresh() {
  try {
    return window.localStorage.getItem(REFRESH_KEY);
  } catch {
    return null;
  }
}

export function setTokens({ access, refresh }) {
  accessToken = access;
  try {
    if (refresh) window.localStorage.setItem(REFRESH_KEY, refresh);
  } catch {
    /* Without storage the session lasts until the tab is reloaded. */
  }
}

export function clearTokens() {
  accessToken = null;
  try {
    window.localStorage.removeItem(REFRESH_KEY);
  } catch {
    /* Nothing to clear. */
  }
}

export function hasSession() {
  return Boolean(accessToken || readRefresh());
}

export function getRefreshToken() {
  return readRefresh();
}

// Obtain the token pair with the username and password.
export async function obtainTokens(username, password) {
  const { data } = await tokenClient.post("token/", { username, password });
  setTokens(data);
}

// One refresh at a time: parallel 401s wait for the same request.
function refreshAccess() {
  refreshing ??= tokenClient
    .post("token/refresh/", { refresh: readRefresh() })
    .then(({ data }) => setTokens(data))
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

// Every request carries the access token when there is one.
apiClient.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

// 401: try the refresh once and repeat the request. If the refresh is also
// rejected, close the session and let the app send the user to /login.
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (error.response?.status !== 401 || original?._retried || !readRefresh()) {
      return Promise.reject(error);
    }
    original._retried = true;
    try {
      await refreshAccess();
    } catch {
      clearTokens();
      window.dispatchEvent(new Event("auth:expired"));
      return Promise.reject(error);
    }
    return apiClient(original);
  },
);

function flatten(value) {
  if (Array.isArray(value)) return value.map(flatten).join(" ");
  if (value && typeof value === "object") return Object.values(value).map(flatten).join(" ");
  return String(value);
}

export function describeError(error) {
  const details = error.response?.data;
  if (typeof details?.detail === "string") return details.detail;
  if (details && typeof details === "object") {
    const messages = Object.entries(details).map(([field, value]) =>
      field === "non_field_errors" || field === "items" ? flatten(value) : `${field}: ${flatten(value)}`,
    );
    if (messages.length) return messages.join(" · ");
  }
  if (error.response) return `La API respondió con el código ${error.response.status}.`;
  return "No se pudo conectar con Django. Comprueba que el servidor esté activo.";
}

export default apiClient;
