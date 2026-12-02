import apiClient from "./apiClient.js";

export async function login(username, password) {
  const { data } = await apiClient.post("auth/login/", { username, password });
  return data; // { token, user }
}

export async function me() {
  const { data } = await apiClient.get("auth/me/");
  return data;
}

export function logout() {
  return apiClient.post("auth/logout/");
}

const authService = { login, me, logout };
export default authService;
