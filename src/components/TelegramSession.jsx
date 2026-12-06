import telegramSdk from "@twa-dev/sdk";
import { useEffect, useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { publicApi } from "../App/api.js";
import { useAuth } from "../store/authStore.js";

export function TelegramSession() {
  const navigate = useNavigate();
  const webApp = window.Telegram?.WebApp ?? telegramSdk;
  const initData = webApp?.initData;
  const [status, setStatus] = useState(() =>
    initData && !useAuth.getState().accessToken ? "checking" : "idle",
  );
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!initData) return;
    webApp.ready();
    webApp.expand();
  }, [webApp, initData]);

  useEffect(() => {
    if (!initData || useAuth.getState().accessToken) return;
    const controller = new AbortController();
    publicApi.post("/auth/telegram-webapp", { initData }, { signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        if (data.linked === true && data.accessToken && data.refreshToken && data.user) {
          useAuth.getState().setSession(data);
          setStatus("idle");
          navigate("/lessons", { replace: true });
        } else {
          setStatus(data.linked === false ? "link" : "error");
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus("error");
      });
    return () => controller.abort();
  }, [initData, attempt, navigate]);

  const retry = () => {
    setStatus("checking");
    setAttempt((value) => value + 1);
  };

  return <Outlet context={{ initData, status, retry, finishLink: () => setStatus("idle") }} />;
}
