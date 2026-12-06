import axios from "axios";
import { useAuth } from "../store/authStore.js";
import { apiUrl } from "../utils/resolveAssetUrl.js";

const options = {
  baseURL: apiUrl,
  headers: { "Content-Type": "application/json" },
  withCredentials: true,
  timeout: 15000,
};

export const publicApi = axios.create(options);
export const api = axios.create(options);
let refresh;

api.interceptors.request.use((config) => {
  const { accessToken, sessionId } = useAuth.getState();
  config._sessionId ??= sessionId;
  if (config._sessionId !== sessionId) throw new axios.CanceledError();
  if (accessToken) config.headers.set("Authorization", `Bearer ${accessToken}`);
  return config;
});

api.interceptors.response.use(undefined, async (error) => {
  const request = error.config;
  const session = useAuth.getState();
  const sentToken = request?.headers?.get("Authorization");
  if (error.response?.status !== 401 || !request || request._retry || !sentToken ||
      !session.accessToken || request._sessionId !== session.sessionId) {
    throw error;
  }

  request._retry = true;
  if (sentToken === `Bearer ${session.accessToken}`) {
    if (refresh?.sessionId !== session.sessionId) {
      const operation = { sessionId: session.sessionId };
      refresh = operation;
      operation.promise = publicApi.post("/auth/refresh", { refreshToken: session.refreshToken || undefined })
        .then(({ data }) => {
          if (useAuth.getState().sessionId !== session.sessionId) throw new axios.CanceledError();
          session.setSession(data, true);
        })
        .catch((refreshError) => {
          if (useAuth.getState().sessionId === session.sessionId &&
              [401, 403].includes(refreshError.response?.status)) {
            session.clearSession();
          }
          throw refreshError;
        })
        .finally(() => { if (refresh === operation) refresh = undefined; });
    }
    await refresh.promise;
  }

  if (!useAuth.getState().accessToken) throw error;
  return api(request);
});
