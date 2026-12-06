import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { FaArrowRight } from "react-icons/fa";
import { IoCloudUploadOutline } from "react-icons/io5";
import { submitTask, validateGithub } from "../../../../api/getTasks.js";
import cls from "../styles/task.module.scss";

const ERROR_MESSAGES = {
  GITHUB_INVALID_URL: "Укажите ссылку на репозиторий в формате https://github.com/owner/repo.",
  GITHUB_NOT_FOUND: "Репозиторий не найден. Проверьте ссылку и публичный доступ.",
  GITHUB_REPO_PRIVATE: "Откройте публичный доступ к репозиторию.",
  GITHUB_REPO_EMPTY: "Добавьте код и первый коммит в репозиторий.",
  GITHUB_NO_RECENT_COMMITS: "Отправьте свежие изменения в репозиторий.",
  GITHUB_RATE_LIMIT: "Лимит запросов к GitHub исчерпан. Повторите попытку позже.",
};

export function SolutionForm({ taskId, submission }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const linkInput = useRef(null);
  const [solutionLink, setSolutionLink] = useState(submission?.solutionLink ?? "");
  const [comment, setComment] = useState(submission?.comment ?? "");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const isRevision = submission?.status === "REVISION";

  async function handleSubmit(event) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError("");
    const link = solutionLink.trim();

    try {
      const check = await validateGithub(link);
      if (!check.valid) {
        setError("Репозиторий не прошёл проверку. Проверьте ссылку и доступ.");
        linkInput.current?.focus();
        return;
      }
      await submitTask(taskId, { solutionLink: link, comment: comment.trim() });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["tasks"] }),
        queryClient.invalidateQueries({ queryKey: ["task", taskId] }),
        queryClient.invalidateQueries({ queryKey: ["me"] }),
        queryClient.invalidateQueries({ queryKey: ["achievements"] }),
      ]);
      toast.success(isRevision ? "Доработка отправлена на проверку!" : "Задание отправлено на проверку!");
      navigate("/tasks");
    } catch (err) {
      const { data, status } = err.response ?? {};
      const message = ERROR_MESSAGES[data?.code] || data?.message;
      setError(
        status === 429
          ? ERROR_MESSAGES.GITHUB_RATE_LIMIT
          : typeof message === "string" && message
            ? message
            : "Не удалось отправить решение. Проверьте ссылку и попробуйте ещё раз.",
      );
      linkInput.current?.focus();
    } finally {
      setPending(false);
    }
  }

  let submitLabel = isRevision ? "Отправить доработку" : "Отправить задание";
  if (pending) submitLabel = "Проверяем и отправляем…";

  return (
    <form className={cls.modal_form} onSubmit={handleSubmit}>
      <div className={cls.upload_box}>
        <IoCloudUploadOutline className={cls.upload_big_icon} aria-hidden="true" />
        <label htmlFor="solution-link" className={cls.upload_hint}>Ссылка на GitHub-репозиторий</label>
        <input
          ref={linkInput}
          id="solution-link"
          name="solutionLink"
          type="url"
          placeholder="https://github.com/owner/repo"
          autoComplete="off"
          spellCheck={false}
          maxLength={500}
          required
          readOnly={pending}
          aria-invalid={Boolean(error)}
          aria-describedby="solution-error"
          value={solutionLink}
          onChange={(e) => {
            setSolutionLink(e.target.value);
            setError("");
          }}
        />
        <p id="solution-error" className={cls.validation_error} aria-live="polite">{error}</p>
      </div>

      <div className={cls.field_group}>
        <label htmlFor="solution-comment">Комментарий (необязательно)</label>
        <textarea
          id="solution-comment"
          name="comment"
          autoComplete="off"
          rows={4}
          placeholder="Напишите комментарий к работе…"
          maxLength={10000}
          readOnly={pending}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />
      </div>

      <button type="submit" disabled={pending} className={cls.submit_btn}>
        {submitLabel}
        <FaArrowRight aria-hidden="true" />
      </button>
    </form>
  );
}
