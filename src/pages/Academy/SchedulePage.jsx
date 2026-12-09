import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import {
  createScheduleSession,
  deleteScheduleSession,
  getActiveRole,
  getWorkspaceGroups,
  qrCheckin,
  scheduleQueryOptions,
} from "../../api/academyApi.js";
import { Loader } from "../../components/Loader.jsx";
import { useMe } from "../../hooks/useMe.js";
import cls from "./academy.module.scss";

function formatCountdown(targetIso, nowMs) {
  if (!targetIso) return null;
  const diff = Math.max(0, new Date(targetIso).getTime() - nowMs);
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const s = Math.floor((diff % 60000) / 1000);
  return `${d} дн : ${String(h).padStart(2, "0")} ч : ${String(m).padStart(2, "0")} м : ${String(s).padStart(2, "0")} с`;
}

function LessonCountdown({ startsAt }) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return <strong style={{ fontSize: "1.05rem", fontVariantNumeric: "tabular-nums" }}>{formatCountdown(startsAt, nowMs)}</strong>;
}

export function SchedulePage() {
  const queryClient = useQueryClient();
  const { data: profile, isPending: profilePending } = useMe();
  const activeRole = getActiveRole(profile);
  const canEdit = ["OWNER", "CURATOR", "SENIOR_MENTOR"].includes(activeRole);

  const [qrInput, setQrInput] = useState("");
  const [form, setForm] = useState({
    groupId: "",
    title: "",
    month: 1,
    lessonNumber: 1,
    startsAt: "",
    room: "",
    floor: "",
    lessonType: "OFFLINE",
    streamUrl: "",
  });

  const scheduleQ = useQuery(scheduleQueryOptions(profile));
  const groupsQ = useQuery({
    queryKey: ["workspace-groups"],
    queryFn: getWorkspaceGroups,
    enabled: canEdit,
  });

  if (profilePending || (profile?.user && scheduleQ.isPending)) return <Loader />;

  const sessions = scheduleQ.data?.sessions || [];
  const nextLesson = scheduleQ.data?.nextLesson;

  async function handleCheckin(e) {
    e.preventDefault();
    if (!qrInput.trim()) return;
    try {
      const res = await qrCheckin(qrInput.trim());
      setQrInput("");
      toast.success(res.message || "Посещаемость отмечена");
      queryClient.invalidateQueries({ queryKey: ["tabel"] });
    } catch (err) {
      toast.error(err?.response?.data?.message || "Неверный QR-токен занятия");
    }
  }

  async function handleCreate(e) {
    e.preventDefault();
    try {
      await createScheduleSession({
        ...form,
        month: Number(form.month),
        lessonNumber: Number(form.lessonNumber),
        startsAt: new Date(form.startsAt).toISOString(),
      });
      setForm((p) => ({ ...p, title: "", room: "", floor: "", streamUrl: "" }));
      toast.success("Занятие добавлено");
      queryClient.invalidateQueries({ queryKey: ["schedule"] });
    } catch (err) {
      toast.error(err?.response?.data?.message || "Ошибка создания занятия");
    }
  }

  async function handleDelete(id) {
    try {
      await deleteScheduleSession(id);
      toast.success("Занятие удалено");
      queryClient.invalidateQueries({ queryKey: ["schedule"] });
    } catch {
      toast.error("Не удалось удалить занятие");
    }
  }

  return (
    <div className={cls.page}>
      <div className={cls.stack}>
        <section className={cls.panel}>
          <div className={`${cls.row} ${cls.spread}`}>
            <div>
              <h1>Расписание занятий</h1>
              <p className={cls.muted}>Ближайшие уроки, аудитории, ссылки на стрим и QR-отметка посещаемости.</p>
            </div>
            {nextLesson && (
              <div className={cls.panel} style={{ padding: "12px 16px" }}>
                <div className={cls.muted}>До начала урока «{nextLesson.title}»</div>
                <LessonCountdown startsAt={nextLesson.startsAt} />
                {nextLesson.streamUrl && (
                  <div style={{ marginTop: "8px" }}>
                    <a href={nextLesson.streamUrl} target="_blank" rel="noreferrer" className={cls.button}>
                      Перейти на стрим
                    </a>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        <section className={cls.panel}>
          <h2>Отметка посещаемости по QR занятия</h2>
          <form className={cls.row} style={{ marginTop: "10px" }} onSubmit={handleCheckin}>
            <input
              type="text"
              placeholder="Введите или вставьте QR-токен занятия (SCH-…)"
              value={qrInput}
              onChange={(e) => setQrInput(e.target.value)}
              style={{ flex: 1, minWidth: "200px", minHeight: "44px", padding: "8px 12px", borderRadius: "10px", background: "#111827", color: "#fff", border: "1px solid rgba(139,92,246,.35)" }}
            />
            <button type="submit" className={cls.button} data-testid="schedule-qr-btn">Отметиться</button>
          </form>
        </section>

        <section className={cls.panel}>
          <h2>Занятия</h2>
          <div className={cls.tableWrap} style={{ marginTop: "10px" }}>
            <table className={cls.table}>
              <thead>
                <tr>
                  <th>Дата и время</th>
                  <th>Занятие</th>
                  <th>Формат</th>
                  <th>Аудитория</th>
                  <th>Стрим / QR</th>
                  {canEdit && <th>Действие</th>}
                </tr>
              </thead>
              <tbody>
                {sessions.length === 0 ? (
                  <tr><td colSpan={canEdit ? 6 : 5} className={cls.muted}>Занятий пока нет</td></tr>
                ) : (
                  sessions.map((s) => (
                    <tr key={s.id}>
                      <td>{new Date(s.startsAt).toLocaleString("ru-RU", { dateStyle: "short", timeStyle: "short" })}</td>
                      <td><strong>{s.title}</strong> (М{s.month} · У{s.lessonNumber})</td>
                      <td><span className={cls.badge}>{s.lessonType === "ONLINE" ? "Онлайн" : "Оффлайн"}</span></td>
                      <td>{s.room ? `Ауд. ${s.room}${s.floor ? ` (${s.floor} эт.)` : ""}` : "—"}</td>
                      <td>
                        {s.streamUrl ? (
                          <a href={s.streamUrl} target="_blank" rel="noreferrer" style={{ color: "#c4b5fd" }}>Стрим</a>
                        ) : (
                          <code>{s.qrToken}</code>
                        )}
                      </td>
                      {canEdit && (
                        <td>
                          <button type="button" className={`${cls.button} ${cls.danger}`} onClick={() => handleDelete(s.id)}>
                            Удалить
                          </button>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {canEdit && (
          <section className={cls.panel}>
            <h2>Добавить занятие</h2>
            <form className={cls.form} style={{ marginTop: "10px" }} onSubmit={handleCreate}>
              <div className={cls.grid}>
                <label>
                  Группа
                  <select value={form.groupId} onChange={(e) => setForm((p) => ({ ...p, groupId: e.target.value }))} required>
                    <option value="">Выберите группу…</option>
                    {(groupsQ.data || []).map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                  </select>
                </label>
                <label>Название <input value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} required /></label>
                <label>Месяц <input type="number" min={1} max={24} value={form.month} onChange={(e) => setForm((p) => ({ ...p, month: e.target.value }))} /></label>
                <label>Урок № <input type="number" min={1} max={12} value={form.lessonNumber} onChange={(e) => setForm((p) => ({ ...p, lessonNumber: e.target.value }))} /></label>
                <label>Начало <input type="datetime-local" value={form.startsAt} onChange={(e) => setForm((p) => ({ ...p, startsAt: e.target.value }))} required /></label>
                <label>
                  Формат
                  <select value={form.lessonType} onChange={(e) => setForm((p) => ({ ...p, lessonType: e.target.value }))}>
                    <option value="OFFLINE">Оффлайн</option>
                    <option value="ONLINE">Онлайн</option>
                  </select>
                </label>
                <label>Аудитория <input value={form.room} onChange={(e) => setForm((p) => ({ ...p, room: e.target.value }))} /></label>
                <label>Этаж <input value={form.floor} onChange={(e) => setForm((p) => ({ ...p, floor: e.target.value }))} /></label>
                <label>Ссылка на стрим <input type="url" value={form.streamUrl} onChange={(e) => setForm((p) => ({ ...p, streamUrl: e.target.value }))} /></label>
              </div>
              <button type="submit" className={cls.button}>Создать занятие</button>
            </form>
          </section>
        )}
      </div>
    </div>
  );
}
