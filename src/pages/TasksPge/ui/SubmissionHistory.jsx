import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getTaskSubmissions } from "../../../../api/getTasks.js";
import { resolveAssetUrl } from "../../../utils/resolveAssetUrl.js";
import cls from "../styles/task.module.scss";

const statuses = { SENT: "Отправлено", IN_REVIEW: "На проверке", REVISION: "На доработку", ACCEPTED: "Принято" };

function MentorAudio({ url }) {
  const src = resolveAssetUrl(url);
  const [failed, setFailed] = useState(false);
  if (!src || failed) return <p role="status">Аудио недоступно. Прочитайте текстовый отзыв ниже.</p>;
  return <audio className={cls.mentor_audio} controls preload="metadata" src={src}
    aria-label="Голосовой комментарий ментора" onError={() => setFailed(true)} />;
}

export function SubmissionHistory({ taskId }) {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["taskSubmissions", taskId],
    queryFn: () => getTaskSubmissions(taskId),
    retry: 1,
  });
  const submissions = [...(data || [])].sort((a, b) => b.version - a.version);
  return <section className={cls.submissions_card} aria-label="История попыток">
    <h2>История попыток</h2>
    {isPending && <p role="status">Загрузка попыток…</p>}
    {isError && <div role="alert"><p>Не удалось загрузить историю попыток.</p>
      <button type="button" className={cls.boost_btn} onClick={() => refetch()}>Повторить</button></div>}
    {!isPending && !isError && !submissions.length && <p>Пока нет отправленных решений.</p>}
    {submissions.map((submission, index) => <details key={submission.id} open={index === 0} className={cls.attempt}>
      <summary>Попытка {submission.version} · {statuses[submission.status]}{submission.score != null && ` · ${submission.score} баллов`}</summary>
      <div className={cls.attempt_content}>
        <time dateTime={submission.createdAt}>{new Date(submission.createdAt).toLocaleString("ru-RU")}</time>
        <a href={resolveAssetUrl(submission.solutionLink)} target="_blank" rel="noreferrer">Открыть решение</a>
        {submission.comment && <p>Ваш комментарий: {submission.comment}</p>}
        {submission.aiFeedback?.trim() && <section className={cls.ai_feedback}>
          <h3>🤖 Предварительный AI-разбор кода</h3>
          {submission.aiReviewedAt && <time dateTime={submission.aiReviewedAt}>{new Date(submission.aiReviewedAt).toLocaleString("ru-RU")}</time>}
          <p>{submission.aiFeedback}</p>
        </section>}
        <section>
          <h3>Комментарий ментора</h3>
          {submission.voiceFeedbackUrl && <MentorAudio key={submission.voiceFeedbackUrl} url={submission.voiceFeedbackUrl} />}
          <p>{submission.reviewerComment || "Текстовый отзыв пока не добавлен."}</p>
        </section>
      </div>
    </details>)}
  </section>;
}
