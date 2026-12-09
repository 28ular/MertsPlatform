import axios from "axios";

export const DEFAULT_API_URL =
  typeof window !== "undefined" ? `${window.location.origin}/api/v1` : "/api/v1";
export const API_URL = (import.meta.env.VITE_API_URL || DEFAULT_API_URL).replace(/\/+$/, "");
const apiOrigin =
  typeof window !== "undefined"
    ? new URL(API_URL, window.location.origin).origin
    : "";
const options = { baseURL: API_URL, withCredentials: true, timeout: 15000 };

export const api = axios.create(options);
export const publicApi = axios.create(options);
let sessionVersion = 0;
let refresh;

function persistTokens({ accessToken, refreshToken }) {
  localStorage.setItem("accessToken", accessToken);
  if (refreshToken) localStorage.setItem("refreshToken", refreshToken);
  else localStorage.removeItem("refreshToken");
}

export function saveSession(tokens) {
  sessionVersion += 1;
  persistTokens(tokens);
}

export function clearSession() {
  sessionVersion += 1;
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
}

api.interceptors.request.use((request) => {
  request.sessionVersion ??= sessionVersion;
  if (request.sessionVersion !== sessionVersion) throw new axios.CanceledError();
  const token = localStorage.getItem("accessToken");
  if (token) request.headers.set("Authorization", "Bearer " + token);
  return request;
});

api.interceptors.response.use(undefined, async (error) => {
  const request = error.config;
  const accessToken = localStorage.getItem("accessToken");
  const sentToken = request?.headers?.get("Authorization");
  if (error.response?.status !== 401 || !request || request.retried ||
      !accessToken || !sentToken || request.sessionVersion !== sessionVersion) {
    throw error;
  }

  request.retried = true;
  if (sentToken === "Bearer " + accessToken) {
    if (refresh?.version !== sessionVersion) {
      const operation = { version: sessionVersion };
      refresh = operation;
      operation.promise = publicApi
        .post("/auth/refresh", { refreshToken: localStorage.getItem("refreshToken") || undefined })
        .then(({ data }) => {
          if (operation.version !== sessionVersion) throw new axios.CanceledError();
          persistTokens(data);
        })
        .catch((refreshError) => {
          if (operation.version === sessionVersion && [401, 403].includes(refreshError.response?.status)) {
            clearSession();
          }
          throw refreshError;
        })
        .finally(() => {
          if (refresh === operation) refresh = undefined;
        });
    }
    await refresh.promise;
  }

  return api(request);
});

export function resolveAssetUrl(value) {
  if (typeof value !== "string" || !value) return "";
  if (/^(?:data:image\/|blob:)/i.test(value)) return value;
  try {
    const url = new URL(value, apiOrigin || undefined);
    return ["http:", "https:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}

export const resolveMediaUrl = resolveAssetUrl;
