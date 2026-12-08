import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { IoClipboardOutline, IoSearch } from "react-icons/io5";
import { StaggerItem, TAB_SPRING, TAP_SCALE } from "../../../components/MotionPrimitives.jsx";
import { useMe } from "../../../hooks/useMe.js";
import { TaskCard } from "./TaskCard.jsx";
import { getTaskStatus, STATUS_META } from "./taskStatus.js";
import cls from "../styles/task.module.scss";

const FILTERS = [
  { id: "ALL", label: "Все" },
  { id: "NONE", label: "Новые" },
  { id: "REVIEW", label: "На проверке" },
  { id: "REVISION", label: "На доработку" },
  { id: "ACCEPTED", label: "Принятые" },
];

const getTaskMeta = (task) => STATUS_META[getTaskStatus(task)];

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
        {FILTERS.map((item) => {
          const active = filter === item.id;
          return (
            <motion.button
              key={item.id}
              type="button"
              whileTap={TAP_SCALE}
              aria-pressed={active}
              className={active ? cls.active_btn : cls.filter_btn}
              onClick={() => setFilter(item.id)}
            >
              {active && (
                <motion.span
                  layoutId="tasks-filter-pill"
                  className={cls.active_pill}
                  transition={TAB_SPRING}
                  aria-hidden="true"
                />
              )}
              <span className={cls.filter_label}>{item.label}</span>
              <span className={cls.filter_count}>{counts[item.id]}</span>
            </motion.button>
          );
        })}
      </div>

      {filteredTasks.length === 0 ? (
        <div className={cls.empty_filter}>
          <p>В этой категории пока нет заданий</p>
        </div>
      ) : (
        <div className={cls.task_list}>
          {filteredTasks.map((task, idx) => (
            <StaggerItem key={task.id} index={idx}>
              <TaskCard task={task} boosters={profile?.deadlineBoosters} />
            </StaggerItem>
          ))}
        </div>
      )}
    </div>
  );
};
