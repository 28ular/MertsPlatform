import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";
import { FaArrowRight } from "react-icons/fa";
import { IoCloudUploadOutline } from "react-icons/io5";
import { submitTask, validateGithub } from "../../../../api/getTasks.js";
import cls from "../styles/task.module.scss";

const githubErrors = {
  GITHUB_INVALID_URL: "Укажите ссылку на репозиторий: https://github.com/owner/repo.",
  GITHUB_NOT_FOUND: "Репозиторий не найден. Проверьте ссылку и откройте публичный доступ.",
  GITHUB_REPO_PRIVATE: "Репозиторий приватный. Сделайте его публичным и повторите проверку.",
  GITHUB_REPO_EMPTY: "Репозиторий пустой. Добавьте код и первый коммит.",
  GITHUB_NO_RECENT_COMMITS: "Нет свежих коммитов. Отправьте последние изменения в репозиторий.",
};

function validationError(err) {
  const code = err.response?.data?.code;
  if (code === "GITHUB_RATE_LIMIT" || err.response?.status === 429) {
    return { kind: "warning", message: "Лимит запросов к GitHub исчерпан. Можно попробовать отправить решение; сервер проверит его повторно." };
  }
  return { kind: "error", message: githubErrors[code] || "Не удалось проверить репозиторий. Повторите проверку позже." };
}

export function SolutionForm({ taskId, submission }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const input = useRef(null);
  const request = useRef(0);
  const [solutionLink, setSolutionLink] = useState(submission?.solutionLink || "");
  const [comment, setComment] = useState("");
  const [validation, setValidation] = useState(null);
  const [loading, setLoading] = useState(false);

  async function check(link) {
    const current = ++request.current;
    setValidation({ kind: "checking", message: "Проверяем репозиторий…" });
    let result;
    try {
      const data = await validateGithub(link);
      result = data.valid
        ? { kind: "success", message: "Репозиторий доступен. Проверка пройдена." }
        : { kind: "error", message: "Репозиторий не прошёл проверку. Проверьте ссылку и доступ." };
    } catch (err) {
      result = validationError(err);
    }
    if (current !== request.current) return false;
    setValidation(result);
    return result.kind !== "error";
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    try {
      if (!await check(solutionLink.trim())) {
        input.current.focus();
        return;
      }
      await submitTask(taskId, { solutionLink: solutionLink.trim(), comment: comment.trim() });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["tasks"] }),
        queryClient.invalidateQueries({ queryKey: ["task", taskId] }),
        queryClient.invalidateQueries({ queryKey: ["taskSubmissions", taskId] }),
      ]);
      toast.success("Решение отправлено на проверку!");
      navigate("/tasks");
    } catch (err) {
      let result;
      if (err.response?.status === 400) {
        result = validationError(err);
        if (!err.response.data.code) result = { kind: "error", message: "Решение не отправлено. Проверьте ссылку и комментарий, затем повторите попытку." };
        if (result.kind === "warning") result.message = "Решение не отправлено: лимит GitHub исчерпан. Повторите отправку позже.";
      } else {
        result = { kind: "error", message: "Не удалось отправить решение. Обновите задание и повторите попытку." };
      }
      setValidation(result);
      input.current.focus();
    } finally {
      setLoading(false);
    }
  }

  let submitLabel = submission?.status === "REVISION" ? "Отправить доработку" : "Отправить задание";
  if (loading) submitLabel = "Проверка и отправка…";

  return <form className={cls.modal_form} onSubmit={handleSubmit}>
    <div className={cls.upload_box}>
      <IoCloudUploadOutline className={cls.upload_big_icon} aria-hidden="true" />
      <label htmlFor="solution-link" className={cls.upload_hint}>Ссылка на GitHub-репозиторий</label>
      <input ref={input} id="solution-link" name="solutionLink" type="url" autoComplete="off" spellCheck={false}
        placeholder="https://github.com/owner/repo" required maxLength={500} readOnly={loading}
        aria-describedby="github-validation" aria-invalid={validation?.kind === "error"}
        value={solutionLink} onChange={(event) => {
          request.current += 1;
          setSolutionLink(event.target.value);
          setValidation(null);
        }} onBlur={() => { if (solutionLink.trim() && !loading) check(solutionLink.trim()); }} />
      <p id="github-validation" aria-live="polite" className={cls[`validation_${validation?.kind || "idle"}`]}>
        {validation?.message}
      </p>
    </div>
    <div className={cls.field_group}>
      <label htmlFor="solution-comment">Комментарий (необязательно)</label>
      <textarea id="solution-comment" name="comment" autoComplete="off" rows={4} readOnly={loading}
        placeholder="Напишите комментарий к работе…" value={comment} onChange={(event) => setComment(event.target.value)} />
    </div>
    <button type="submit" disabled={loading} className={cls.submit_btn}>
      {submitLabel}
      <FaArrowRight aria-hidden="true" />
    </button>
  </form>;
}
