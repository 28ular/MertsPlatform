import { api } from "../src/App/api.js";
import { useAuth } from "../src/store/authStore.js";

export const logout = async () => {
  const session = useAuth.getState();
  try {
    if (session.accessToken || session.refreshToken) {
      await api.post("/auth/logout", { refreshToken: session.refreshToken || undefined });
    }
  } finally {
    session.clearSession();
  }
};
