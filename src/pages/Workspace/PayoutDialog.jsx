import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { payoutMentor } from "../../api/academyApi.js";
import cls from "../Academy/academy.module.scss";

export function PayoutDialog({ dialogRef, mentor, onDone }) {
  const queryClient = useQueryClient();
  const [prevMentor, setPrevMentor] = useState(mentor);
  const [payoutAll, setPayoutAll] = useState(true);
  const [amount, setAmount] = useState(mentor?.balance ? String(mentor.balance) : "");
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);

  if (mentor !== prevMentor) {
    setPrevMentor(mentor);
    setPayoutAll(true);
    setAmount(mentor?.balance ? String(mentor.balance) : "");
    setComment("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!mentor || saving) return;
    setSaving(true);
    try {
      const payload = payoutAll
        ? { payoutAll: true, comment }
        : { amount: Number(amount), payoutAll: false, comment };
      const res = await payoutMentor(mentor.mentorId || mentor.id, payload);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["mentor-account"] }),
        queryClient.invalidateQueries({ queryKey: ["workspace-mentors"] }),
        queryClient.invalidateQueries({ queryKey: ["workspace-overview"] }),
      ]);
      toast.success(`Выплата зафиксирована: ${res.transaction?.amount ?? ""} GC`);
      dialogRef.current?.close();
      onDone?.(res);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Не удалось зафиксировать выплату.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <dialog ref={dialogRef} className={cls.modal} aria-labelledby="payout-dialog-title">
      <form className={cls.form} onSubmit={handleSubmit}>
        <div className={`${cls.row} ${cls.spread}`}>
          <h2 id="payout-dialog-title">Зафиксировать выплату</h2>
          <button type="button" className={`${cls.button} ${cls.secondary}`} onClick={() => dialogRef.current?.close()}>
            Закрыть
          </button>
        </div>

        <p className={cls.muted}>
          Ментор: <strong>{mentor?.mentorName || mentor?.name || mentor?.mentorLogin || mentor?.login}</strong> ·
          Доступно: <strong>{mentor?.balance ?? 0} GC</strong>
        </p>

        <label style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer" }}>
          <input
            type="checkbox"
            checked={payoutAll}
            onChange={(e) => setPayoutAll(e.target.checked)}
          />
          <span>Выплатить весь остаток ({mentor?.balance ?? 0} GC)</span>
        </label>

        {!payoutAll && (
          <label>
            Сумма выплаты (GC)
            <input
              type="number"
              min={1}
              max={Math.max(1, mentor?.balance ?? 1)}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </label>
        )}

        <label>
          Комментарий к выплате
          <input
            type="text"
            placeholder="Например: Зарплата за месяц"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={300}
          />
        </label>

        <div className={cls.row}>
          <button
            type="submit"
            className={cls.button}
            disabled={saving || (mentor?.balance ?? 0) <= 0}
            data-testid="confirm-payout-btn"
          >
            {saving ? "Сохраняем…" : "Подтвердить выплату"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
