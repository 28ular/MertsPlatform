import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  IoCalendarOutline,
  IoCheckmark,
  IoClipboardOutline,
  IoCodeSlash,
  IoColorPaletteOutline,
  IoSearch,
  IoStar,
  IoStatsChart,
} from "react-icons/io5";
import { FaArrowRight } from "react-icons/fa";
import { useMe } from "../../../hooks/useMe.js";
import { DeadlineBoost } from "./DeadlineBoost.jsx";
import cls from "../styles/task.module.scss";

const STATUS_META = {
  NONE: { label: "Новая", key: "new", filter: "NONE", action: "Выполнить" },
  SENT: { label: "Отправлено", key: "review", filter: "REVIEW", action: "Открыть" },
  IN_REVIEW: { label: "На проверке", key: "review", filter: "REVIEW", action: "Открыть" },
  REVISION: { label: "На доработку", key: "revision", filter: "REVISION", action: "Доработать" },
  ACCEPTED: { label: "Принято", key: "accepted", filter: "ACCEPTED", action: "Просмотр" },
};

const FILTERS = [
  { id: "ALL", label: "Все" },
  { id: "NONE", label: "Новые" },
  { id: "REVIEW", label: "На проверке" },
  { id: "REVISION", label: "На доработку" },
  { id: "ACCEPTED", label: "Принятые" },
];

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

const getTaskMeta = (task) =>
  STATUS_META[(task.mySubmission ?? task.submission)?.status] ?? STATUS_META.NONE;

const deadlineFormat = new Intl.DateTimeFormat("ru-RU", {
  dateStyle: "short",
  timeStyle: "short",
});

export const TaskS = ({ tasks }) => {
  const { data: profile } = useMe();
  const searchRef = useRef(null);
  const [filter, setFilter] = useState("ALL");
  const [query, setQuery] = useState("");

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const counts = useMemo(() => {
    const result = { ALL: tasks.length, NONE: 0, REVIEW: 0, REVISION: 0, ACCEPTED: 0 };
    tasks.forEach((task) => {
      result[getTaskMeta(task).filter] += 1;
    });
    return result;
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const search = query.trim().toLowerCase();
    return tasks.filter((task) => {
      if (filter !== "ALL" && getTaskMeta(task).filter !== filter) return false;
      if (!search) return true;
      return [task.title, task.description, task.topic].some((text) =>
        text?.toLowerCase().includes(search),
      );
    });
  }, [tasks, filter, query]);

  return (
    <div className={cls.TaskS}>
      <div className={cls.header_row}>
        <div className={cls.header_left}>
          <div className={cls.header_icon}>
            <IoClipboardOutline aria-hidden="true" />
          </div>
          <div>
            <h1>Задания</h1>
            <p>Выполняй задания, получай баллы и развивайся!</p>
          </div>
        </div>

        <div className={cls.search_box}>
          <IoSearch className={cls.search_icon} aria-hidden="true" />
          <input
            ref={searchRef}
            type="search"
            name="taskSearch"
            aria-label="Поиск по заданиям"
            placeholder="Поиск по заданиям…"
            autoComplete="off"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <span className={cls.shortcut_badge} aria-hidden="true">⌘&nbsp;K</span>
        </div>
      </div>

      <div className={cls.filters_bar}>
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={filter === item.id}
            className={filter === item.id ? cls.active_btn : cls.filter_btn}
            onClick={() => setFilter(item.id)}
          >
            <span>{item.label}</span>
            <span className={cls.filter_count}>{counts[item.id]}</span>
          </button>
        ))}
      </div>

      {filteredTasks.length === 0 ? (
        <div className={cls.empty_filter}>
          <p>В этой категории пока нет заданий</p>
        </div>
      ) : (
        <div className={cls.task_list}>
          {filteredTasks.map((task) => {
            const submission = task.mySubmission ?? task.submission;
            const meta = getTaskMeta(task);
            const isPrimary = meta.filter === "NONE" || meta.filter === "REVISION";
            const deadline = task.personalDeadline ?? task.deadline;

            return (
              <article key={task.id} className={cls.task_card}>
                <div className={cls.card_icon_box}>{getTaskIcon(task.topic)}</div>

                <div className={cls.card_main}>
                  <div className={cls.card_badges}>
                    {task.order != null && <span className={cls.topic_badge}>Задание №{task.order}</span>}
                    {task.topic && <span className={cls.topic_badge}>{task.topic}</span>}
                  </div>
                  <h2>{task.title}</h2>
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
                  <DeadlineBoost task={task} boosters={profile?.deadlineBoosters} compact />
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
          })}
        </div>
      )}
    </div>
  );
};
