import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { DeadlineBoost } from "./DeadlineBoost.jsx";
import cls from "../styles/task.module.scss";
import {
  IoBookOutline,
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

const STATUS_META = {
  SENT: { label: "Отправлено", key: "review" },
  IN_REVIEW: { label: "На проверке", key: "review" },
  REVISION: { label: "На доработку", key: "revision" },
  ACCEPTED: { label: "Принято", key: "accepted" },
};

const FILTERS = [
  { id: "ALL", label: "Все" },
  { id: "NEW", label: "К выполнению" },
  { id: "REVIEW", label: "На проверке" },
  { id: "REVISION", label: "На доработку" },
  { id: "ACCEPTED", label: "Принято" },
];

const getTaskIcon = (topic = "") => {
  const lower = topic.toLowerCase();
  if (lower.includes("дизайн") || lower.includes("ui") || lower.includes("ux")) {
    return <IoColorPaletteOutline />;
  }
  if (lower.includes("аналит") || lower.includes("data")) {
    return <IoStatsChart />;
  }
  return <IoCodeSlash />;
};

const getTaskStatus = (t) => (t?.mySubmission || t?.submission)?.status || "NONE";

export const TaskS = ({ datas, currentMonth }) => {
  const searchRef = useRef(null);
  const [params, setParams] = useSearchParams();
  const filter = params.get("status") || "ALL";
  const setFilter = (value) => setParams((old) => { old.set("status", value); return old; });
  const [query, setQuery] = useState("");
  const tasks = useMemo(() => [...(Array.isArray(datas) ? datas : datas?.tasks || [])].sort((a, b) => a.order - b.order), [datas]);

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
    const res = { ALL: tasks.length, NEW: 0, REVIEW: 0, REVISION: 0, ACCEPTED: 0 };
    tasks.forEach((t) => {
      const status = getTaskStatus(t);
      if (status === "NONE") res.NEW += 1;
      else if (status === "SENT" || status === "IN_REVIEW") res.REVIEW += 1;
      else if (status === "REVISION") res.REVISION += 1;
      else if (status === "ACCEPTED") res.ACCEPTED += 1;
    });
    return res;
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tasks.filter((t) => {
      const status = getTaskStatus(t);
      const matchesFilter =
        filter === "ALL" ||
        (filter === "NEW" && status === "NONE") ||
        (filter === "REVIEW" && (status === "SENT" || status === "IN_REVIEW")) ||
        status === filter;

      if (!matchesFilter) return false;
      if (!q) return true;

      return (
        t?.title?.toLowerCase().includes(q) ||
        t?.description?.toLowerCase().includes(q) ||
        t?.topic?.toLowerCase().includes(q)
      );
    });
  }, [tasks, filter, query]);

  return (
    <div className={cls.TaskS}>
      <div className={cls.header_row}>
        <div className={cls.header_left}>
          <div className={cls.header_icon}>
            <IoClipboardOutline />
          </div>
          <div>
            <h1>Задания</h1>
            <p>Выполняй задания, получай баллы и развивайся!</p>
          </div>
        </div>

        <div className={cls.search_box}>
          <IoSearch className={cls.search_icon} />
          <input
            ref={searchRef}
            type="text"
            placeholder="Поиск по заданиям…"
            aria-label="Поиск по заданиям"
            name="search"
            autoComplete="off"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <span className={cls.shortcut_badge}>⌘ K</span>
        </div>
      </div>

      <label className={cls.month_filter}>
        Месяц обучения{currentMonth != null && ` · текущий: ${currentMonth}`}
        <select aria-label="Месяц обучения" value={params.get("month") === "all" ? "all" : "current"}
          onChange={(event) => setParams((old) => { old.set("month", event.target.value); return old; })}>
          <option value="current">Текущий месяц{currentMonth != null ? ` (${currentMonth})` : ""}</option>
          <option value="all">Все месяцы</option>
        </select>
      </label>
      <div className={cls.filters_bar} aria-label="Статусы заданий">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            aria-pressed={filter === f.id}
            className={filter === f.id ? cls.active_btn : cls.filter_btn}
            onClick={() => setFilter(f.id)}
          >
            <span>{f.label}</span>
            <span className={cls.filter_count}>{counts[f.id]}</span>
          </button>
        ))}
      </div>

      {filteredTasks.length === 0 ? (
        <div className={cls.empty_filter}>
          <p>В этой категории пока нет заданий</p>
        </div>
      ) : (
        <div className={cls.task_list}>
          {filteredTasks.map((t) => {
            const id = t?.id;
            if (!id || id === "undefined") return null;
            const path = `/tasks/${encodeURIComponent(id)}`;
            const submission = t?.mySubmission || t?.submission;
            const meta = STATUS_META[submission?.status] || {
              label: "Новая",
              key: "new",
            };
            const isPrimaryAction = ["NONE", "REVISION"].includes(getTaskStatus(t));
            const dateValue = t.personalDeadline ?? t.deadline;

            return (
              <div
                key={t.id}
                className={`${cls.task_card} ${cls[`card_${meta.key}`]}`}
              >
                <div className={cls.card_icon_wrap}>
                  <div className={cls.card_icon_box}>{getTaskIcon(t?.topic)}</div>
                </div>

                <div className={cls.card_main}>
                  <span className={cls.task_order}>Задание {t.order} · Месяц {t.month}</span>
                  {t.isBonus && <span className={cls.topic_badge}>Бонусное ДЗ</span>}
                  {t?.topic && (
                    <span className={cls.topic_badge}>{t.topic}</span>
                  )}
                  <h3>{t?.title}</h3>
                  <p>{t?.description}</p>

                  <div className={cls.card_meta}>
                    {t?.topic && (
                      <span className={cls.meta_item}>
                        <IoBookOutline /> {t.topic}
                      </span>
                    )}
                    {dateValue && (
                      <span className={cls.meta_item}>
                        <IoCalendarOutline />{" "}
                        {t?.deadline ? "До " : ""}
                        {new Date(dateValue).toLocaleDateString("ru-RU")}
                      </span>
                    )}
                  </div>
                </div>

                <div
                  className={cls.card_right}
                >
                  <div className={cls.card_right_top}>
                    {t?.maxScore != null && (
                      <span className={cls.score_inline}>
                        <IoStar className={cls.star_icon} /> {t.maxScore} баллов
                      </span>
                    )}

                    <span
                      className={`${cls.status_pill} ${cls[`pill_${meta.key}`]}`}
                    >
                      {meta.key === "accepted" ? (
                        <IoCheckmark />
                      ) : (
                        <span className={cls.status_dot} />
                      )}
                      {meta.label}
                    </span>

                    <Link to={path}
                      className={
                        isPrimaryAction ? cls.btn_primary : cls.btn_secondary
                      }
                    >
                      {submission?.status === "REVISION"
                        ? "Доработать"
                        : submission?.status === "ACCEPTED"
                          ? "Просмотр"
                          : getTaskStatus(t) !== "NONE"
                            ? "Открыть"
                            : "Выполнить"}
                      <FaArrowRight />
                    </Link>
                  </div>

                  {t.maxScore != null && <meter className={cls.score_meter} min="0" max={Math.max(1, t.maxScore)}
                    value={submission?.score ?? 0} aria-label={`Баллы: ${submission?.score ?? 0} из ${t.maxScore}`} />}
                  <DeadlineBoost task={t} />
                  {submission?.score != null && (
                    <span className={cls.earned_badge}>+{submission.score}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
