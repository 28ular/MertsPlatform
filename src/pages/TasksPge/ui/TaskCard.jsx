import { Link } from "react-router-dom";
import {
  IoCalendarOutline,
  IoCheckmark,
  IoCodeSlash,
  IoColorPaletteOutline,
  IoStar,
  IoStatsChart,
} from "react-icons/io5";
import { FaArrowRight } from "react-icons/fa";
import { DeadlineBoost } from "./DeadlineBoost.jsx";
import { getTaskStatus, STATUS_META } from "./taskStatus.js";
import cls from "../styles/task.module.scss";

const getTaskIcon = (topic = "") => {
  const lower = topic.toLowerCase();
  if (lower.includes("дизайн") || lower.includes("ui") || lower.includes("ux")) {
    return <IoColorPaletteOutline aria-hidden="true" />;
  }
  if (lower.includes("аналит") || lower.includes("data")) {
    return <IoStatsChart aria-hidden="true" />;
  }
  return <IoCodeSlash aria-hidden="true" />;
};

const deadlineFormat = new Intl.DateTimeFormat("ru-RU", {
  dateStyle: "short",
  timeStyle: "short",
});

export function TaskCard({ task, boosters, heading: Heading = "h2" }) {
  const submission = task.mySubmission ?? task.submission;
  const meta = STATUS_META[getTaskStatus(task)];
  const isPrimary = meta.filter === "NONE" || meta.filter === "REVISION";
  const deadline = task.personalDeadline ?? task.deadline;

  return (
    <article className={cls.task_card}>
      <div className={cls.card_icon_box}>{getTaskIcon(task.topic)}</div>

      <div className={cls.card_main}>
        <div className={cls.card_badges}>
          {task.order != null && <span className={cls.topic_badge}>Задание №{task.order}</span>}
          {task.topic && <span className={cls.topic_badge}>{task.topic}</span>}
        </div>
        <Heading>{task.title}</Heading>
        <p>{task.description}</p>

        <div className={cls.card_meta}>
          {task.maxScore != null && (
            <span className={cls.meta_item}>
              <IoStar aria-hidden="true" /> Макс. {task.maxScore}
            </span>
          )}
          {deadline && (
            <time className={cls.meta_item} dateTime={deadline}>
              <IoCalendarOutline aria-hidden="true" /> До {deadlineFormat.format(new Date(deadline))}
            </time>
          )}
          {submission?.score != null && (
            <span className={cls.earned_badge}>Оценка: {submission.score}</span>
          )}
        </div>
      </div>

      <span className={`${cls.status_pill} ${cls[`pill_${meta.key}`]} ${cls.card_status}`}>
        {meta.key === "accepted" ? <IoCheckmark aria-hidden="true" /> : <span className={cls.status_dot} />}
        {meta.label}
      </span>

      <div className={cls.card_actions}>
        <DeadlineBoost task={task} boosters={boosters} compact />
        <Link
          className={isPrimary ? cls.btn_primary : cls.btn_secondary}
          to={`/tasks/${encodeURIComponent(task.id)}`}
          aria-label={`${meta.action} «${task.title}»`}
        >
          {meta.action}
          <FaArrowRight aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
