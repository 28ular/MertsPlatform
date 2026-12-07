import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { getLessonQuiz, submitLessonQuiz } from "../../api/academyApi.js";
import cls from "./academy.module.scss";

export function LessonQuizCard({ lessonId }) {
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [sending, setSending] = useState(false);

  const quizQ = useQuery({
    queryKey: ["lesson-quiz", lessonId],
    queryFn: () => getLessonQuiz(lessonId),
    enabled: Boolean(lessonId),
    retry: 0,
  });

  if (quizQ.isPending || quizQ.isError || !quizQ.data) return null;
  const quiz = quizQ.data;
  const questions = quiz.questions || [];

  async function handleSubmit(e) {
    e.preventDefault();
    if (sending) return;
    setSending(true);
    try {
      const arr = questions.map((q) => Number(answers[q.id] ?? 0));
      const res = await submitLessonQuiz(lessonId, arr);
      setResult(res);
      toast.success(res.passed ? `Квиз пройден: ${res.score}%` : `Результат: ${res.score}%`);
    } catch {
      toast.error("Не удалось отправить ответы квиза");
    } finally {
      setSending(false);
    }
  }

  return (
    <section className={cls.panel} style={{ marginTop: "16px" }} data-testid="lesson-quiz">
      <div className={`${cls.row} ${cls.spread}`}>
        <h2>Квиз по уроку: {quiz.title}</h2>
        <span className={cls.badge}>Порог: {quiz.passingScore}%</span>
      </div>
      <form className={cls.stack} style={{ marginTop: "12px" }} onSubmit={handleSubmit}>
        {questions.map((q, idx) => (
          <fieldset key={q.id} style={{ border: "1px solid rgba(139,92,246,.2)", borderRadius: "12px", padding: "12px" }}>
            <legend style={{ fontWeight: 700, padding: "0 6px" }}>{idx + 1}. {q.question}</legend>
            <div className={cls.stack} style={{ gap: "6px", marginTop: "6px" }}>
              {(q.options || []).map((opt, optIdx) => (
                <label key={optIdx} style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer" }}>
                  <input
                    type="radio"
                    name={`q-${q.id}`}
                    checked={Number(answers[q.id] ?? -1) === optIdx}
                    onChange={() => setAnswers((p) => ({ ...p, [q.id]: optIdx }))}
                  />
                  <span>{opt}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}
        <div className={cls.row}>
          <button type="submit" className={cls.button} disabled={sending}>
            {sending ? "Проверяем…" : "Проверить ответы"}
          </button>
          {result && (
            <span className={`${cls.badge} ${result.passed ? cls.badgeSuccess : cls.badgeWarning}`}>
              Результат: {result.score}/{result.maxScore} ({result.passed ? "Зачёт" : "Незачёт"})
            </span>
          )}
        </div>
      </form>
    </section>
  );
}
