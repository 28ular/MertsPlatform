import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { getStudentGeekCoins, transferGeekCoins } from "../../api/academyApi.js";
import { Loader } from "../../components/Loader.jsx";
import cls from "./academy.module.scss";

export function GeekCoinsPage() {
  const queryClient = useQueryClient();
  const { data, isPending } = useQuery({ queryKey: ["student-geekcoins"], queryFn: getStudentGeekCoins });
  const [qrToken, setQrToken] = useState("");
  const [amount, setAmount] = useState(200);
  const [comment, setComment] = useState("");
  const [sending, setSending] = useState(false);
  const [scanning, setScanning] = useState(false);
  const inputRef = useRef(null);

  if (isPending) return <Loader />;

  const limit = data?.transfersLimit ?? 4;
  const used = data?.transfersUsed ?? 0;
  const remaining = data?.remainingTransfers ?? 0;
  const nominals = data?.allowedNominals ?? [150, 200, 250, 300, 400];

  async function startCameraScan() {
    if (!navigator.mediaDevices?.getUserMedia || typeof window.BarcodeDetector === "undefined") {
      toast.info("Браузер не поддерживает автоскан QR с камеры — введите QR-код ментора вручную.");
      inputRef.current?.focus();
      return;
    }
    setScanning(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      const video = document.createElement("video");
      video.srcObject = stream;
      await video.play();
      const detector = new window.BarcodeDetector({ formats: ["qr_code"] });
      const results = await detector.detect(video);
      stream.getTracks().forEach((t) => t.stop());
      if (results?.[0]?.rawValue) {
        setQrToken(results[0].rawValue);
        toast.success("QR-код считан");
      } else {
        toast.info("QR-код не обнаружен. Введите код вручную.");
        inputRef.current?.focus();
      }
    } catch {
      toast.info("Нет доступа к камере — введите QR-код вручную.");
      inputRef.current?.focus();
    } finally {
      setScanning(false);
    }
  }

  async function handleTransfer(e) {
    e.preventDefault();
    if (!qrToken.trim() || sending) return;
    setSending(true);
    try {
      await transferGeekCoins({
        qrToken: qrToken.trim(),
        amount: Number(amount),
        comment: comment.trim(),
        idempotencyKey: `ui-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      });
      setQrToken("");
      setComment("");
      toast.success(`Отправлено ${amount} GeekCoins!`);
      queryClient.invalidateQueries({ queryKey: ["student-geekcoins"] });
    } catch (err) {
      toast.error(err?.response?.data?.message || "Не удалось перевести Гиккоины");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className={cls.page}>
      <div className={cls.stack}>
        <section className={cls.panel}>
          <div className={`${cls.row} ${cls.spread}`}>
            <div>
              <h1>Кошелёк Гиккоинов и QR</h1>
              <p className={cls.muted}>{data?.expiresNote || "Неиспользованные GeekCoins сгорают при переходе на следующий месяц."}</p>
            </div>
            <span className={cls.badge}>Месяц: {data?.yearMonth}</span>
          </div>

          <div className={cls.grid} style={{ marginTop: "16px" }}>
            {Array.from({ length: limit }).map((_, idx) => {
              const available = idx < remaining;
              return (
                <div
                  key={idx}
                  className={cls.panel}
                  style={{
                    textAlign: "center",
                    opacity: available ? 1 : 0.45,
                    borderColor: available ? "rgba(139,92,246,.55)" : "rgba(139,92,246,.15)",
                  }}
                >
                  <div style={{ fontSize: "1.5rem", fontWeight: 700, color: available ? "#fde68a" : "#64748b" }}>
                    {data?.nominalAmount ?? 200} GC
                  </div>
                  <div className={cls.muted}>{available ? "Доступен" : "Использован"}</div>
                </div>
              );
            })}
          </div>
          <p className={cls.muted} style={{ marginTop: "10px" }}>
            Осталось переводов в этом месяце: <strong>{remaining} из {limit}</strong> (использовано {used}).
          </p>
        </section>

        <section className={cls.panel}>
          <div className={`${cls.row} ${cls.spread}`}>
            <h2>Отправить благодарность ментору по QR</h2>
            <button type="button" className={`${cls.button} ${cls.secondary}`} onClick={startCameraScan} disabled={scanning}>
              {scanning ? "Сканируем…" : "Сканировать камерой"}
            </button>
          </div>
          <form className={cls.form} style={{ marginTop: "12px" }} onSubmit={handleTransfer}>
            <label>
              QR-токен ментора
              <input
                ref={inputRef}
                type="text"
                placeholder="Например: GC-…"
                value={qrToken}
                onChange={(e) => setQrToken(e.target.value)}
                required
                data-testid="geekcoin-qr-input"
              />
            </label>
            <label>
              Номинал благодарности
              <select value={amount} onChange={(e) => setAmount(Number(e.target.value))}>
                {nominals.map((n) => <option key={n} value={n}>{n} GeekCoins</option>)}
              </select>
            </label>
            <label>
              Комментарий
              <input
                type="text"
                placeholder="Спасибо за помощь с ДЗ!"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                maxLength={300}
              />
            </label>
            <button type="submit" className={cls.button} disabled={sending || remaining <= 0} data-testid="send-geekcoin-btn">
              {sending ? "Отправляем…" : "Отправить благодарность"}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
