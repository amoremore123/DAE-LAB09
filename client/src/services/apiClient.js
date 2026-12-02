import axios from "axios";
import { clearSession, getToken } from "./session.js";

// The only place in the client that knows where the API lives.
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://127.0.0.1:8013/api/",
  timeout: 8000,
});

// Every request carries the token when there is one.
apiClient.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Token ${token}`;
  return config;
});

// A rejected token closes the session everywhere (header, cart checkout, orders).
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && getToken()) {
      clearSession();
      window.dispatchEvent(new Event("auth:expired"));
    }
    return Promise.reject(error);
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
