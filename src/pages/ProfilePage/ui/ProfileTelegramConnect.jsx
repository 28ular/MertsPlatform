import { useEffect, useState } from "react";
import {
  connectTelegram,
  disconnectTelegram,
} from "../../../../api/sendProfile.js";
import cls from "../styles/profile.module.scss";
import ui from "../../LearningModules/learning.module.scss";

export const ProfileTelegramConnect = ({
  isConnected,
  telegramUsername,
  refetch,
  report,
}) => {
  const [loading, setLoading] = useState(false);
  const [isPolling, setIsPolling] = useState(false);
  useEffect(() => {
    if (isConnected || !isPolling) return;

    let attempts = 0;
    const intervalId = setInterval(async () => {
      attempts += 1;
      await refetch?.();
      if (attempts >= 40) {
        setIsPolling(false);
      }
    }, 3000);

    const handleFocus = () => {
      refetch?.();
    };
    window.addEventListener("focus", handleFocus);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener("focus", handleFocus);
    };
  }, [isPolling, isConnected, refetch]);

  const handleConnect = async () => {
    setLoading(true);
    const win = window.open("", "_blank");
    try {
      const res = await connectTelegram();
      if (res?.link) {
        if (win) {
          win.opener = null;
          win.location.href = res.link;
        } else {
          window.location.href = res.link;
        }
        setIsPolling(true);
      } else {
        win?.close();
        report("error", "Не удалось получить ссылку");
      }
    } catch (e) {
      win?.close();
      report("error", e?.response?.data?.message || "Ошибка при привязке Telegram");
    } finally {
      setLoading(false);
    }
  };

  const handleDisconnect = async () => {
    setLoading(true);
    try {
      await disconnectTelegram();
      setIsPolling(false);
      await refetch?.();
      report("success", "Telegram отвязан");
    } catch (e) {
      report("error", e?.response?.data?.message || "Ошибка при отвязке Telegram");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className={cls.dialog_section}>
      <h3>Telegram</h3>
      <div className={ui.row}>
        {isConnected && <span>Подключён {telegramUsername && `(@${telegramUsername.replace(/^@/, "")})`}</span>}
        <button type="button" className={`${ui.button} ${ui.secondary}`} disabled={loading}
          onClick={isConnected ? handleDisconnect : handleConnect}>
          {loading ? "Обрабатываем…" : isConnected ? "Отвязать Telegram" : "Подключить Telegram"}
        </button>
      </div>
      {!isConnected && isPolling && (
        <p role="status">Нажмите «Запустить» в боте Telegram и вернитесь сюда.</p>
      )}
    </section>
  );
};
