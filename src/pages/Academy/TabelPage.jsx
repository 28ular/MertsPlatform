import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import {
  getActiveRole,
  getDiscountRegulations,
  getTabel,
  setAttendance,
  setControlWork,
  setStandUp,
} from "../../api/academyApi.js";
import { Loader } from "../../components/Loader.jsx";
import { useMe } from "../../hooks/useMe.js";
import cls from "./academy.module.scss";

const ATT_LABELS = { "1": "1", ONLINE: "Онлайн", "0": "0" };

export function TabelPage() {
  const queryClient = useQueryClient();
  const { data: profile } = useMe();
  const activeRole = getActiveRole(profile);
  const isStaff = activeRole !== "STUDENT";

  const [selectedMonth, setSelectedMonth] = useState("");
  const [staffForm, setStaffForm] = useState({
    userId: "",
    month: 1,
    lessonNumber: 1,
    attStatus: "1",
    standUp: 0,
    workNumber: 1,
    cwScore: 0,
    cwComment: "",
  });

  const tabelQ = useQuery({
    queryKey: ["tabel", selectedMonth],
    queryFn: () => getTabel(selectedMonth ? { month: Number(selectedMonth) } : {}),
  });
  const rulesQ = useQuery({
    queryKey: ["discount-regulations"],
    queryFn: getDiscountRegulations,
  });

  if (tabelQ.isPending || rulesQ.isPending) return <Loader />;

  const months = tabelQ.data?.months || [];
  const rules = [...(rulesQ.data || [])].sort((a, b) => b.amountSom - a.amountSom);
  const current = months[months.length - 1];

  const currentDiscount = current?.discountSom ?? 0;
  const ascRules = [...rules].sort((a, b) => a.amountSom - b.amountSom);
  const nextTier = ascRules.find((r) => r.amountSom > currentDiscount) || rules[0];
  const progressPct = nextTier
    ? Math.min(
        100,
        Math.round(
          (((current?.homework?.total || 0) / Math.max(1, nextTier.minHwPoint)) * 40 +
            ((current?.controlWorks?.total || 0) / Math.max(1, nextTier.minTestPoint)) * 40 +
            ((current?.attendance?.total || 0) / Math.max(1, nextTier.minAttendanceCount)) * 20)
        )
      )
    : 0;

  async function submitAttendance(e) {
    e.preventDefault();
    try {
      await setAttendance({
        userId: staffForm.userId,
        month: Number(staffForm.month),
        lessonNumber: Number(staffForm.lessonNumber),
        status: staffForm.attStatus,
      });
      toast.success("Посещаемость сохранена");
      queryClient.invalidateQueries({ queryKey: ["tabel"] });
    } catch {
      toast.error("Ошибка сохранения посещаемости");
    }
  }

  async function submitStandUp(e) {
    e.preventDefault();
    try {
      await setStandUp({
        userId: staffForm.userId,
        month: Number(staffForm.month),
        score: Number(staffForm.standUp),
      });
      toast.success("StandUp сохранён");
      queryClient.invalidateQueries({ queryKey: ["tabel"] });
    } catch {
      toast.error("Ошибка сохранения StandUp");
    }
  }

  async function submitControlWork(e) {
    e.preventDefault();
    try {
      await setControlWork({
        userId: staffForm.userId,
        month: Number(staffForm.month),
        workNumber: Number(staffForm.workNumber),
        score: Number(staffForm.cwScore),
        comment: staffForm.cwComment,
      });
      toast.success("Контрольная работа сохранена");
      queryClient.invalidateQueries({ queryKey: ["tabel"] });
    } catch {
      toast.error("Ошибка сохранения контрольной");
    }
  }

  return (
    <div className={cls.page}>
      <div className={cls.stack}>
        <section className={cls.panel}>
          <div className={`${cls.row} ${cls.spread}`}>
            <div>
              <h1>Табель успеваемости и скидки</h1>
              <p className={cls.muted}>Посещаемость, баллы ДЗ, StandUp, контрольные работы и регламент скидок.</p>
            </div>
            <label style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span className={cls.muted}>Месяц:</span>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                style={{ minHeight: "40px", borderRadius: "10px", background: "#111827", color: "#fff", border: "1px solid rgba(139,92,246,.35)", padding: "4px 10px" }}
              >
                <option value="">Все месяцы</option>
                {[1, 2, 3, 4, 5, 6].map((m) => <option key={m} value={m}>Месяц №{m}</option>)}
              </select>
            </label>
          </div>
        </section>

        {current && (
          <section className={cls.panel} data-testid="discount-progress">
            <div className={`${cls.row} ${cls.spread}`}>
              <h2>Скидка за месяц №{current.month}: <strong>{currentDiscount} сом</strong></h2>
              {nextTier && (
                <span className={cls.badge}>
                  Следующий порог: {nextTier.amountSom} сом (ДЗ {nextTier.minHwPoint}+ · КР {nextTier.minTestPoint}+ · Посещ. {nextTier.minAttendanceCount}+)
                </span>
              )}
            </div>
            <div className={cls.progressTrack} style={{ marginTop: "12px" }} role="progressbar" aria-valuenow={progressPct} aria-valuemin={0} aria-valuemax={100}>
              <div className={cls.progressFill} style={{ width: `${progressPct}%` }} />
            </div>
            <p className={cls.muted} style={{ marginTop: "8px" }}>
              Текущие показатели: ДЗ {current.homework.total}/80 · Контрольные {current.controlWorks.total}/100 · Посещений {current.attendance.total} · Прогресс {progressPct}%
            </p>
          </section>
        )}

        <section className={cls.panel}>
          <h2>Посещение</h2>
          <div className={cls.tableWrap} style={{ marginTop: "10px" }}>
            <table className={cls.table}>
              <thead>
                <tr>
                  <th>Месяц</th>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <th key={n}>Урок №{n}</th>)}
                  <th>Итого</th>
                </tr>
              </thead>
              <tbody>
                {months.map((m) => (
                  <tr key={m.month}>
                    <td><strong>Месяц №{m.month}</strong></td>
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                      <td key={n}>{ATT_LABELS[m.attendance.lessons[String(n)]] ?? "0"}</td>
                    ))}
                    <td><strong>{m.attendance.total}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className={cls.panel}>
          <h2>Баллы за домашние задания</h2>
          <div className={cls.tableWrap} style={{ marginTop: "10px" }}>
            <table className={cls.table}>
              <thead>
                <tr>
                  <th>Месяц</th>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <th key={n}>Урок №{n}</th>)}
                  <th>Итого</th>
                  <th>StandUp</th>
                </tr>
              </thead>
              <tbody>
                {months.map((m) => (
                  <tr key={m.month}>
                    <td><strong>Месяц №{m.month}</strong></td>
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                      <td key={n}>{m.homework.lessons[String(n)] ?? "—"}</td>
                    ))}
                    <td><strong>{m.homework.total}</strong></td>
                    <td><strong>{m.homework.standUp}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className={cls.panel}>
          <h2>Баллы за контрольные работы</h2>
          <div className={cls.tableWrap} style={{ marginTop: "10px" }}>
            <table className={cls.table}>
              <thead>
                <tr>
                  <th>Месяц</th>
                  <th>Контрольная №1</th>
                  <th>Комментарий 1</th>
                  <th>Контрольная №2</th>
                  <th>Комментарий 2</th>
                  <th>Общий балл</th>
                  <th>Скидка</th>
                </tr>
              </thead>
              <tbody>
                {months.map((m) => (
                  <tr key={m.month}>
                    <td><strong>Месяц №{m.month}</strong></td>
                    <td>{m.controlWorks.work1}</td>
                    <td>{m.controlWorks.comment1 || "—"}</td>
                    <td>{m.controlWorks.work2}</td>
                    <td>{m.controlWorks.comment2 || "—"}</td>
                    <td><strong>{m.controlWorks.total}</strong></td>
                    <td><span className={`${cls.badge} ${m.discountSom > 0 ? cls.badgeSuccess : ""}`}>{m.discountSom} сом</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className={cls.panel}>
          <h2>Регламент скидок</h2>
          <div className={cls.tableWrap} style={{ marginTop: "10px" }}>
            <table className={cls.table}>
              <thead>
                <tr>
                  <th>Сумма скидки (сом)</th>
                  <th>Баллы за ДЗ</th>
                  <th>Баллы за контрольные</th>
                  <th>Мин. посещений</th>
                </tr>
              </thead>
              <tbody>
                {rules.map((r) => (
                  <tr key={r.id}>
                    <td><strong>{r.amountSom}</strong></td>
                    <td>{r.minHwPoint}–{r.maxHwPoint}</td>
                    <td>{r.minTestPoint}–{r.maxTestPoint}</td>
                    <td>{r.minAttendanceCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {isStaff && (
          <section className={cls.panel}>
            <h2>Выставить оценки и посещаемость (Staff)</h2>
            <div className={cls.grid} style={{ marginTop: "10px" }}>
              <label>ID ученика <input placeholder="UUID ученика" value={staffForm.userId} onChange={(e) => setStaffForm((p) => ({ ...p, userId: e.target.value }))} style={{ minHeight: "40px", borderRadius: "10px", background: "#111827", color: "#fff", border: "1px solid rgba(139,92,246,.35)", padding: "6px 10px" }} /></label>
              <label>Месяц <input type="number" min={1} max={24} value={staffForm.month} onChange={(e) => setStaffForm((p) => ({ ...p, month: e.target.value }))} style={{ minHeight: "40px", borderRadius: "10px", background: "#111827", color: "#fff", border: "1px solid rgba(139,92,246,.35)", padding: "6px 10px" }} /></label>
            </div>
            <div className={cls.row} style={{ marginTop: "12px" }}>
              <form className={cls.row} onSubmit={submitAttendance}>
                <input type="number" min={1} max={12} value={staffForm.lessonNumber} onChange={(e) => setStaffForm((p) => ({ ...p, lessonNumber: e.target.value }))} style={{ width: "70px", minHeight: "40px", borderRadius: "10px", background: "#111827", color: "#fff", border: "1px solid rgba(139,92,246,.35)", padding: "6px" }} />
                <select value={staffForm.attStatus} onChange={(e) => setStaffForm((p) => ({ ...p, attStatus: e.target.value }))} style={{ minHeight: "40px", borderRadius: "10px", background: "#111827", color: "#fff", border: "1px solid rgba(139,92,246,.35)", padding: "6px" }}>
                  <option value="1">Оффлайн (1)</option>
                  <option value="ONLINE">Онлайн</option>
                  <option value="0">Пропуск (0)</option>
                </select>
                <button type="submit" className={cls.button}>Посещение</button>
              </form>
              <form className={cls.row} onSubmit={submitStandUp}>
                <input type="number" min={0} max={20} value={staffForm.standUp} onChange={(e) => setStaffForm((p) => ({ ...p, standUp: e.target.value }))} style={{ width: "70px", minHeight: "40px", borderRadius: "10px", background: "#111827", color: "#fff", border: "1px solid rgba(139,92,246,.35)", padding: "6px" }} />
                <button type="submit" className={`${cls.button} ${cls.secondary}`}>StandUp</button>
              </form>
              <form className={cls.row} onSubmit={submitControlWork}>
                <select value={staffForm.workNumber} onChange={(e) => setStaffForm((p) => ({ ...p, workNumber: e.target.value }))} style={{ minHeight: "40px", borderRadius: "10px", background: "#111827", color: "#fff", border: "1px solid rgba(139,92,246,.35)", padding: "6px" }}>
                  <option value={1}>КР №1</option>
                  <option value={2}>КР №2</option>
                </select>
                <input type="number" min={0} max={100} value={staffForm.cwScore} onChange={(e) => setStaffForm((p) => ({ ...p, cwScore: e.target.value }))} style={{ width: "70px", minHeight: "40px", borderRadius: "10px", background: "#111827", color: "#fff", border: "1px solid rgba(139,92,246,.35)", padding: "6px" }} />
                <button type="submit" className={`${cls.button} ${cls.secondary}`}>Контрольная</button>
              </form>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
