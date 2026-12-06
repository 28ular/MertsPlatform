import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { applyDeadlineBoost } from "../../../../api/getTasks.js";
import { useMe } from "../../../hooks/useMe.js";
import { useAuth } from "../../../store/authStore.js";
import cls from "../styles/task.module.scss";

const errors = {
  TASK_HAS_NO_DEADLINE: "У этого задания нет дедлайна. Купон не списан.",
  TASK_ALREADY_ACCEPTED: "Работа уже принята. Продление не требуется.",
  NO_DEADLINE_BOOSTERS: "Купоны продления закончились.",
};

export function DeadlineBoost({ task }) {
  const { data: user } = useMe();
  const queryClient = useQueryClient();
  const dialog = useRef(null);
  const trigger = useRef(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const status = task.mySubmission?.status;
  const available = user?.deadlineBoosters > 0 && task.deadline && status !== "ACCEPTED";

  function close() {
    dialog.current.close();
    trigger.current?.focus();
  }

  async function apply() {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const result = await applyDeadlineBoost(task.id);
      queryClient.setQueryData(["me"], (old) => old && { ...old, deadlineBoosters: result.deadlineBoosters });
      useAuth.setState((state) => ({
        user: state.user && { ...state.user, deadlineBoosters: result.deadlineBoosters },
      }));
      queryClient.setQueriesData({ queryKey: ["tasks"] }, (old) => old?.map((item) =>
        item.id === task.id ? { ...item, personalDeadline: result.extendedUntil } : item));
      queryClient.setQueryData(["task", task.id], (old) => old && { ...old, personalDeadline: result.extendedUntil });
      close();
      toast.success("Дедлайн продлён на +24ч. Списан 1 купон.");
    } catch (err) {
      const message = errors[err.response?.data?.code] || "Не удалось продлить дедлайн. Попробуйте ещё раз.";
      setError(message);
      toast.error(message);
      if ([400, 409].includes(err.response?.status)) {
        queryClient.invalidateQueries({ queryKey: ["me"] });
        queryClient.invalidateQueries({ queryKey: ["task", task.id] });
        queryClient.invalidateQueries({ queryKey: ["tasks"] });
      }
    } finally {
      setPending(false);
    }
  }

  return <>
    {available && <button ref={trigger} type="button" className={cls.boost_btn}
      onClick={() => { setError(""); dialog.current.showModal(); }}>
      Продлить дедлайн на +24ч
    </button>}
    <dialog ref={dialog} className={cls.boost_dialog} aria-labelledby={`boost-title-${task.id}`}
      onCancel={(event) => { event.preventDefault(); if (!pending) close(); }}>
      <h2 id={`boost-title-${task.id}`}>Продлить дедлайн на +24ч?</h2>
      <p>Будет списан 1 купон. Доступно: {user?.deadlineBoosters ?? 0}.</p>
      {error && <p role="alert" className={cls.validation_error}>{error}</p>}
      <div className={cls.dialog_actions}>
        <button type="button" onClick={close} disabled={pending}>Отмена</button>
        <button type="button" onClick={apply} disabled={pending || !available}>
          {pending ? "Продление…" : "Списать 1 купон"}
        </button>
      </div>
    </dialog>
  </>;
}
