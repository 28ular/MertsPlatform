import { clearSession, publicApi } from "../src/App/api.js";

export async function logout() {
  const refreshToken = localStorage.getItem("refreshToken");
  sessionStorage.setItem("telegramAutoLoginSuppressed", "1");
  clearSession();
  await publicApi.post("/auth/logout", { refreshToken: refreshToken || undefined });
}
