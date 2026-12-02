import apiClient, { clearTokens, getRefreshToken, obtainTokens } from "./apiClient.js";

// Trades the password for the token pair, then asks who we are.
export async function login(username, password) {
  await obtainTokens(username, password);
  return me();
}

export async function me() {
  const { data } = await apiClient.get("auth/me/");
  return data;
}

// Revokes the refresh token on the server and forgets both tokens here.
export async function logout() {
  try {
    await apiClient.post("auth/logout/", { refresh: getRefreshToken() });
  } finally {
    clearTokens();
  }
}

const authService = { login, me, logout };
export default authService;
