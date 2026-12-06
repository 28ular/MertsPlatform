import { create } from "zustand";

export const useAuth = create((set) => ({
  accessToken: localStorage.getItem("accessToken"),
  refreshToken: localStorage.getItem("refreshToken"),
  user: null,
  sessionId: 0,
  setSession({ accessToken, refreshToken, user }, rotating = false) {
    localStorage.setItem("accessToken", accessToken);
    if (refreshToken) localStorage.setItem("refreshToken", refreshToken);
    else localStorage.removeItem("refreshToken");
    set((state) => ({
      accessToken, refreshToken,
      user: user ?? (rotating ? state.user : null),
      sessionId: rotating ? state.sessionId : state.sessionId + 1,
    }));
  },
  updateUserMedia(field, value) {
    set((state) => ({ user: { ...state.user, [field]: value } }));
  },
  clearSession() {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    set((state) => ({ accessToken: null, refreshToken: null, user: null, sessionId: state.sessionId + 1 }));
  },
}));
