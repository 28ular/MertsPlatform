import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { resolveMediaUrl } from "../../App/api.js";
import {
  applyReferral,
  createFeedback,
  getFeedback,
  getProfileDocuments,
  getReferrals,
} from "../../api/academyApi.js";
import cls from "./academy.module.scss";

export function ProfileServicesBlock() {
  const queryClient = useQueryClient();
  const docsQ = useQuery({ queryKey: ["profile-documents"], queryFn: getProfileDocuments, retry: 0 });
  const refQ = useQuery({ queryKey: ["referrals"], queryFn: getReferrals, retry: 0 });
  const fbQ = useQuery({ queryKey: ["feedback"], queryFn: getFeedback, retry: 0 });

  const [refCodeInput, setRefCodeInput] = useState("");
  const [fbForm, setFbForm] = useState({ category: "SUGGESTION", subject: "", message: "" });

  async function handleApplyRef(e) {
    e.preventDefault();
    if (!refCodeInput.trim()) return;
    try {
      await applyReferral(refCodeInput.trim());
      setRefCodeInput("");
      toast.success("Реферальный код применён!");
      queryClient.invalidateQueries({ queryKey: ["referrals"] });
    } catch (err) {
      toast.error(err?.response?.data?.message || "Не удалось применить код");
    }
  }

  async function handleSendFeedback(e) {
    e.preventDefault();
    try {
      await createFeedback(fbForm);
      setFbForm({ category: "SUGGESTION", subject: "", message: "" });
      toast.success("Обращение отправлено");
      queryClient.invalidateQueries({ queryKey: ["feedback"] });
    } catch {
      toast.error("Ошибка отправки обращения");
    }
  }

  const docs = docsQ.data || [];
  const referralCode = refQ.data?.referralCode;
  const rewards = refQ.data?.rewards || [];
  const feedbacks = fbQ.data || [];

  return (
    <div className={cls.stack} style={{ marginTop: "20px" }}>
      <section className={cls.panel}>
        <h2>Документы и сертификаты</h2>
        {docs.length === 0 ? (
          <p className={cls.muted} style={{ marginTop: "6px" }}>Выданных документов пока нет.</p>
        ) : (
          <div className={cls.row} style={{ marginTop: "10px" }}>
            {docs.map((d) => (
              <a
                key={d.id}
                href={resolveMediaUrl(d.fileUrl) || d.fileUrl}
                target="_blank"
                rel="noreferrer"
                className={`${cls.button} ${cls.secondary}`}
              >
                {d.title} ({d.docType})
              </a>
            ))}
          </div>
        )}
      </section>

      <section className={cls.panel}>
        <div className={`${cls.row} ${cls.spread}`}>
          <div>
            <h2>Реферальная программа (+1000 монет)</h2>
            <p className={cls.muted}>Поделитесь кодом с другом — после подтверждения вы получите 1000 монет.</p>
          </div>
          {referralCode && <span className={cls.badge}>Ваш код: {referralCode}</span>}
        </div>
        <form className={cls.row} style={{ marginTop: "10px" }} onSubmit={handleApplyRef}>
          <input
            placeholder="Ввести код пригласившего (MP-…)"
            value={refCodeInput}
            onChange={(e) => setRefCodeInput(e.target.value)}
            style={{ flex: 1, minWidth: "180px", minHeight: "44px", padding: "8px 12px", borderRadius: "10px", background: "#111827", color: "#fff", border: "1px solid rgba(139,92,246,.35)" }}
          />
          <button type="submit" className={cls.button}>Применить код</button>
        </form>
        {rewards.length > 0 && (
          <div className={cls.stack} style={{ marginTop: "10px", gap: "6px" }}>
            {rewards.map((r) => (
              <div key={r.id} className={cls.muted}>
                Приглашён {r.referredUserId} · +{r.rewardCoins} монет · {r.status}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className={cls.panel}>
        <h2>Жалобы, предложения и заявки</h2>
        <form className={cls.form} style={{ marginTop: "10px" }} onSubmit={handleSendFeedback}>
          <label>
            Категория
            <select value={fbForm.category} onChange={(e) => setFbForm((p) => ({ ...p, category: e.target.value }))}>
              <option value="SUGGESTION">Предложение</option>
              <option value="COMPLAINT">Жалоба</option>
              <option value="MENTOR_APPLICATION">Заявка в менторы</option>
            </select>
          </label>
          <label>
            Тема
            <input value={fbForm.subject} onChange={(e) => setFbForm((p) => ({ ...p, subject: e.target.value }))} required />
          </label>
          <label>
            Сообщение
            <textarea value={fbForm.message} onChange={(e) => setFbForm((p) => ({ ...p, message: e.target.value }))} required />
          </label>
          <button type="submit" className={cls.button}>Отправить обращение</button>
        </form>
        {feedbacks.length > 0 && (
          <div className={cls.stack} style={{ marginTop: "12px", gap: "8px" }}>
            {feedbacks.slice(0, 5).map((f) => (
              <div key={f.id} className={cls.msgBubble}>
                <strong>{f.subject}</strong> <span className={cls.badge}>{f.status}</span>
                {f.staffReply && <div className={cls.muted} style={{ marginTop: "4px" }}>Ответ: {f.staffReply}</div>}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
