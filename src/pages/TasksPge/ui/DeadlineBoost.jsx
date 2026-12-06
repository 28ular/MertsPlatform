import { useId, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { applyDeadlineBoost } from "../../../../api/getTasks.js";
import cls from "../styles/task.module.scss";

const ERROR_MESSAGES = {
  TASK_HAS_NO_DEADLINE: "У этого задания нет дедлайна.",
  TASK_ALREADY_ACCEPTED: "Работа уже принята.",
  NO_DEADLINE_BOOSTERS: "Купоны продления закончились.",
};

export function DeadlineBoost({ task, boosters, compact = false }) {
  const queryClient = useQueryClient();
  const titleId = useId();
  const dialog = useRef(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const status = (task.mySubmission ?? task.submission)?.status;
  const available = boosters > 0 && task.deadline && status !== "ACCEPTED";

  function openDialog() {
    setError("");
    dialog.current.showModal();
  }

  async function apply() {
    if (pending || !available) return;
    setPending(true);
    setError("");
    const taskKey = ["task", task.id];

    try {
      const { deadlineBoosters, extendedUntil } = await applyDeadlineBoost(task.id);
      await Promise.all([
        queryClient.cancelQueries({ queryKey: ["me"] }),
        queryClient.cancelQueries({ queryKey: ["tasks"] }),
        queryClient.cancelQueries({ queryKey: taskKey }),
      ]);
      queryClient.setQueryData(["me"], (profile) => profile && {
        ...profile,
        deadlineBoosters,
        user: profile.user && { ...profile.user, deadlineBoosters },
      });
      queryClient.setQueryData(["tasks"], (tasks) => tasks?.map((item) =>
        item.id === task.id ? { ...item, personalDeadline: extendedUntil } : item,
      ));
      queryClient.setQueryData(taskKey, (item) => item && {
        ...item,
        personalDeadline: extendedUntil,
      });
      dialog.current?.close();
      toast.success("Дедлайн продлён на 24 часа.");
    } catch (err) {
      setError(ERROR_MESSAGES[err.response?.data?.code] || "Не удалось подтвердить продление. Проверьте срок и остаток купонов.");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["me"] }),
        queryClient.invalidateQueries({ queryKey: ["tasks"] }),
        queryClient.invalidateQueries({ queryKey: taskKey }),
      ]);
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      {available && (
        <button type="button" className={cls.boost_btn} aria-label="Продлить дедлайн на +24ч" onClick={openDialog}>
          {compact ? "+24ч" : "Продлить дедлайн на +24ч"}
        </button>
      )}
      <dialog
        ref={dialog}
        className={cls.boost_dialog}
        aria-labelledby={titleId}
        onCancel={(event) => { if (pending) event.preventDefault(); }}
      >
        <h2 id={titleId}>Продлить дедлайн на 24 часа?</h2>
        <p>Спишется 1 купон. Доступно {boosters ?? 0}.</p>
        {error && <p role="alert" className={cls.validation_error}>{error}</p>}
        <div className={cls.dialog_actions}>
          <button type="button" className={cls.boost_btn} onClick={() => dialog.current.close()} disabled={pending}>
            Отмена
          </button>
          <button type="button" className={cls.submit_btn} onClick={apply} disabled={pending || !available}>
            {pending ? "Продлеваем…" : "Списать 1 купон"}
          </button>
        </div>
      </dialog>
    </>
  );
}
