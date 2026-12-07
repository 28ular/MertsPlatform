import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import {
  claimHelpRequest,
  createHelpRequest,
  getActiveRole,
  getHelpRequests,
  resolveHelpRequest,
} from "../../api/academyApi.js";
import { Loader } from "../../components/Loader.jsx";
import { useMe } from "../../hooks/useMe.js";
import cls from "./academy.module.scss";

export function HelpRequestsPage() {
  const queryClient = useQueryClient();
  const { data: profile } = useMe();
  const activeRole = getActiveRole(profile);
  const isStaff = activeRole !== "STUDENT";

  const { data: requests = [], isPending } = useQuery({
    queryKey: ["help-requests"],
    queryFn: getHelpRequests,
  });

  const [form, setForm] = useState({ title: "", description: "", rewardAmount: 200 });
  const [submitting, setSubmitting] = useState(false);

  if (isPending) return <Loader />;

  async function handleCreate(e) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      await createHelpRequest({
        title: form.title.trim(),
        description: form.description.trim(),
        rewardAmount: Number(form.rewardAmount),
      });
      setForm({ title: "", description: "", rewardAmount: 200 });
      toast.success("Запрос помощи отправлен менторам");
      queryClient.invalidateQueries({ queryKey: ["help-requests"] });
    } catch (err) {
      toast.error(err?.response?.data?.message || "Не удалось создать запрос");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleClaim(id) {
    try {
      await claimHelpRequest(id);
      toast.success("Запрос взят в работу");
      queryClient.invalidateQueries({ queryKey: ["help-requests"] });
    } catch (err) {
      toast.error(err?.response?.data?.message || "Ошибка");
    }
  }

  async function handleResolve(hr) {
    try {
      await resolveHelpRequest(hr.id, {
        payGeekCoins: Boolean(hr.mentorId),
        amount: hr.rewardAmount,
        idempotencyKey: `hr-${hr.id}`,
      });
      toast.success(hr.mentorId ? "Запрос закрыт, Гиккоины переведены ментору!" : "Запрос закрыт");
      queryClient.invalidateQueries({ queryKey: ["help-requests"] });
      queryClient.invalidateQueries({ queryKey: ["student-geekcoins"] });
    } catch (err) {
      toast.error(err?.response?.data?.message || "Не удалось закрыть запрос");
    }
  }

  return (
    <div className={cls.page}>
      <div className={cls.stack}>
        <section className={cls.panel}>
          <h1>Запросы помощи менторам</h1>
          <p className={cls.muted}>Создайте заявку по сложному заданию и поблагодарите ментора Гиккоинами после решения.</p>
        </section>

        {!isStaff && (
          <section className={cls.panel}>
            <h2>Новый запрос помощи</h2>
            <form className={cls.form} style={{ marginTop: "10px" }} onSubmit={handleCreate}>
              <label>
                Тема вопроса
                <input
                  value={form.title}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="Например: Не проходит тест миграции"
                  required
                  data-testid="help-title-input"
                />
              </label>
              <label>
                Описание проблемы
                <textarea
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Опишите ошибку или прикрепите ссылку на репозиторий…"
                />
              </label>
              <label>
                Вознаграждение (GeekCoins)
                <select value={form.rewardAmount} onChange={(e) => setForm((p) => ({ ...p, rewardAmount: e.target.value }))}>
                  {[150, 200, 250, 300, 400].map((n) => <option key={n} value={n}>{n} GC</option>)}
                </select>
              </label>
              <button type="submit" className={cls.button} disabled={submitting} data-testid="create-help-btn">
                {submitting ? "Отправка…" : "Создать запрос"}
              </button>
            </form>
          </section>
        )}

        <section className={cls.panel}>
          <h2>Активные и завершённые запросы</h2>
          <div className={cls.stack} style={{ marginTop: "12px" }}>
            {requests.length === 0 ? (
              <p className={cls.muted}>Запросов пока нет.</p>
            ) : (
              requests.map((hr) => (
                <div key={hr.id} className={cls.panel} style={{ padding: "14px" }}>
                  <div className={`${cls.row} ${cls.spread}`}>
                    <div>
                      <strong>{hr.title}</strong>{" "}
                      <span className={`${cls.badge} ${hr.status === "RESOLVED" ? cls.badgeSuccess : ""}`}>
                        {hr.status}
                      </span>{" "}
                      <span className={cls.badge}>{hr.rewardAmount} GC</span>
                      {hr.description && <p className={cls.muted} style={{ marginTop: "6px" }}>{hr.description}</p>}
                    </div>
                    <div className={cls.row}>
                      {isStaff && hr.status === "OPEN" && (
                        <button type="button" className={cls.button} onClick={() => handleClaim(hr.id)}>
                          Взять в работу
                        </button>
                      )}
                      {!isStaff && (hr.status === "OPEN" || hr.status === "IN_PROGRESS") && (
                        <button type="button" className={cls.button} onClick={() => handleResolve(hr)}>
                          {hr.mentorId ? `Закрыть и передать ${hr.rewardAmount} GC` : "Закрыть запрос"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
