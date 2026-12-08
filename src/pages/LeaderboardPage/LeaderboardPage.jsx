import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { useSearchParams } from "react-router-dom";
import { FaTrophy } from "react-icons/fa";
import { getGroupLeaderboard, getLeaderboard } from "../../../api/community.js";
import { Avatar } from "../../components/Avatar.jsx";
import { StaggerItem, TAB_SPRING, TAP_SCALE } from "../../components/MotionPrimitives.jsx";
import achievements from "../AchievementsPage/styles/achievements.module.scss";
import cls from "../community.module.scss";

const tabs = [["personal", "Личный рейтинг"], ["groups", "Битва групп"]];
const score = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 });

function PersonalRanking({ students }) {
  return (
    <div className={cls.tableScroll} role="region" aria-label="Таблица личного рейтинга" tabIndex={0}>
      <table className={cls.rankingTable} aria-label="Личный рейтинг">
        <thead>
          <tr>
            <th scope="col">Место</th>
            <th scope="col">Студент</th>
            <th scope="col">Группа</th>
            <th scope="col">Баллы</th>
            <th scope="col">Принято ДЗ</th>
            <th scope="col">Сдано ДЗ</th>
            <th scope="col">Стрик</th>
          </tr>
        </thead>
        <tbody>
          {students.map((student, idx) => (
            <StaggerItem key={student.id} as="tr" index={idx}>
              <td>{student.rank}</td>
              <th scope="row">
                <div className={cls.student}>
                  <Avatar src={student.avatarUrl} frame={student.avatarFrame} size={40} alt="" />
                  <span>{student.name || student.login}</span>
                </div>
              </th>
              <td>{student.groupNumber || "—"}</td>
              <td>{score.format(student.totalScore)}</td>
              <td>{student.tasksAcceptedCount}</td>
              <td>{student.tasksSentCount}</td>
              <td>{student.streakCount}</td>
            </StaggerItem>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function GroupRanking({ groups }) {
  return (
    <div className={`${achievements.achievements_grid} ${cls.grid}`}>
      {groups.map((group, idx) => (
        <StaggerItem key={group.groupNumber} index={idx}>
          <article className={`${achievements.achievement_card} ${cls.card} ${cls.staticCard}`}>
            <div className={achievements.achievement_top}>
              <div className={achievements.achievement_icon} aria-hidden="true"><FaTrophy /></div>
              <div className={achievements.achievement_meta}>
                <span className={achievements.achievement_points}>{group.rank} место</span>
              </div>
            </div>
            <div className={achievements.achievement_body}>
              <h3>{group.groupNumber ? `Группа ${group.groupNumber}` : "Без группы"}</h3>
              <dl className={cls.metrics}>
                <div><dt>Средний балл</dt><dd>{score.format(group.averageScore)}</dd></div>
                <div><dt>Общий балл</dt><dd>{score.format(group.totalScore)}</dd></div>
                <div><dt>Студентов</dt><dd>{group.studentsCount}</dd></div>
                <div><dt>Активных студентов</dt><dd>{group.activeStudentsCount}</dd></div>
                <div><dt>Принято ДЗ</dt><dd>{group.acceptedTasksCount}</dd></div>
              </dl>
            </div>
          </article>
        </StaggerItem>
      ))}
    </div>
  );
}

export function LeaderboardPage() {
  const [params, setParams] = useSearchParams();
  const showGroups = params.get("tab") === "groups";
  const requestedPage = Number(params.get("page"));
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const personal = useQuery({
    queryKey: ["leaderboard", page],
    queryFn: ({ signal }) => getLeaderboard(page, signal),
    enabled: !showGroups,
    retry: 1,
  });
  const groups = useQuery({
    queryKey: ["leaderboardGroups"],
    queryFn: getGroupLeaderboard,
    enabled: showGroups,
    retry: 1,
  });
  const query = showGroups ? groups : personal;
  const entries = showGroups ? groups.data : personal.data?.leaderboard;
  const currentPage = personal.data?.page ?? page;
  const totalPages = personal.data?.totalPages;

  function setPage(nextPage) {
    setParams(nextPage === 1 ? {} : { page: String(nextPage) });
  }

  return (
    <section className={`${achievements.achievements_wrapper} ${cls.page}`} aria-labelledby="ranking-title">
      <header className={achievements.achievements_header}>
        <h2 id="ranking-title"><FaTrophy aria-hidden="true" /> Рейтинг</h2>
      </header>
      <div className={`${achievements.filterbuttons} ${cls.tabs}`} role="group" aria-label="Виды рейтинга">
        {tabs.map(([key, label]) => {
          const active = key === (showGroups ? "groups" : "personal");
          return (
            <motion.button
              type="button"
              key={key}
              whileTap={TAP_SCALE}
              aria-pressed={active}
              className={active ? `${achievements.active} ${cls.tabActive}` : undefined}
              onClick={() => {
                if (!active) setParams(key === "groups" ? { tab: key } : {});
              }}
            >
              {active && (
                <motion.span
                  layoutId="leaderboard-tab-pill"
                  className={cls.tabPill}
                  transition={TAB_SPRING}
                  aria-hidden="true"
                />
              )}
              <span className={cls.tabLabel}>{label}</span>
            </motion.button>
          );
        })}
      </div>

      {query.isPending && <p className={achievements.achievements_empty} role="status">Загружаем рейтинг…</p>}
      {query.isError && (
        <div className={achievements.achievements_empty} role="alert">
          <p>Не удалось загрузить рейтинг.</p>
          <button className={cls.retry} type="button" onClick={() => query.refetch()}>Повторить</button>
        </div>
      )}
      {entries?.length === 0 && <p className={achievements.achievements_empty}>Результатов пока нет</p>}
      {entries?.length > 0 && (showGroups ? <GroupRanking groups={entries} /> : <PersonalRanking students={entries} />)}
      {!showGroups && totalPages > 1 && (
        <nav className={cls.pagination} aria-label="Страницы рейтинга">
          <button type="button" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>Назад</button>
          <span>Страница {currentPage} из {totalPages}</span>
          <button type="button" disabled={currentPage >= totalPages} onClick={() => setPage(currentPage + 1)}>Далее</button>
        </nav>
      )}
    </section>
  );
}
