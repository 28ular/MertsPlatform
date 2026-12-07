import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../../App/api.js";
import { useMe } from "../../../hooks/useMe.js";
import cls from "../../LearningModules/learning.module.scss";

const prompts = ["Объясни тему простыми словами", "С чего начать ДЗ?", "Помоги найти ошибку в логике"];

function TutorChat({ lessonId, userId, history, onReply }) {
  const queryClient = useQueryClient();
  const quotaKey = ["tutor-quota", userId];
  const quota = useQuery({
    queryKey: quotaKey,
    retry: false,
    refetchInterval: 60_000,
    queryFn: async ({ signal }) => (await api.get("/tutor/quota", { signal })).data,
  });
  const remaining = quota.data?.remainingToday;
  const [message, setMessage] = useState("");
  const [code, setCode] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    const question = message.trim();
    if (!question || sending || remaining === 0) return;
    setSending(true);
    setError("");
    try {
      const { data } = await api.post(`/lessons/${encodeURIComponent(lessonId)}/tutor/ask`, { message: question, codeSnippet: code });
      await queryClient.cancelQueries({ queryKey: quotaKey });
      queryClient.setQueryData(quotaKey, { remainingToday: data.remainingToday });
      onReply({ question, reply: data.reply });
      setMessage("");
      setCode("");
    } catch (reason) {
      const payload = reason.response?.data;
      if (Number.isInteger(payload?.remainingToday)) {
        await queryClient.cancelQueries({ queryKey: quotaKey });
        queryClient.setQueryData(quotaKey, { remainingToday: payload.remainingToday });
      }
      setError(typeof payload?.message === "string" ? payload.message : "Не удалось получить ответ. Попробуйте ещё раз.");
    } finally {
      setSending(false);
    }
  }

  return <div className={cls.tutorChat}>
    <p className={cls.muted} role="status">
      {remaining !== undefined ? `Осталось ${remaining}/20 вопросов сегодня` : quota.isPending ? "Проверяем лимит…" : "Лимит временно недоступен"}
    </p>
    {remaining === 0 && <p>Новый лимит откроется в полночь по Бишкеку.</p>}
    {history.length > 0 && <ol className={cls.chatHistory} aria-live="polite">
      {history.map(({ question, reply }, index) => <li key={index}>
        <p><strong>Вы</strong><br />{question}</p>
        <p className={cls.tutorReply}><strong>Наставник</strong><br />{reply}</p>
      </li>)}
    </ol>}
    <div className={cls.row}>
      {prompts.map((prompt) => <button key={prompt} type="button" className={`${cls.button} ${cls.secondary}`}
        disabled={sending || remaining === 0} onClick={() => setMessage(prompt)}>{prompt}</button>)}
    </div>
    <form className={cls.form} onSubmit={submit}>
      <label>Вопрос<textarea name="message" value={message} onChange={(event) => setMessage(event.target.value)} rows="2" maxLength={2000} required disabled={sending} /></label>
      <details>
        <summary>Приложить фрагмент кода</summary>
        <label>Фрагмент кода<textarea name="codeSnippet" value={code} onChange={(event) => setCode(event.target.value)} rows="4" maxLength={4000}
          spellCheck={false} disabled={sending} /></label>
      </details>
      {error && <p role="alert">{error}</p>}
      <button className={cls.button} disabled={sending || remaining === 0 || !message.trim()}>{sending ? "Отправляем…" : "Задать вопрос"}</button>
    </form>
  </div>;
}

export function LessonTutor({ lessonId }) {
  const { data } = useMe();
  const user = data?.user;
  const [opened, setOpened] = useState(false);
  const [threads, setThreads] = useState({});
  const threadId = `${user?.id}:${lessonId}`;
  if (user?.role !== "STUDENT") return null;
  return <details className={`${cls.panel} ${cls.tutor}`} onToggle={(event) => {
    if (event.currentTarget.open) setOpened(true);
  }}>
    <summary>AI-Наставник по уроку</summary>
    {opened && <TutorChat key={threadId} lessonId={lessonId} userId={user.id} history={threads[threadId] ?? []}
      onReply={(turn) => setThreads((items) => ({ ...items, [threadId]: [...(items[threadId] ?? []), turn] }))} />}
  </details>;
}
