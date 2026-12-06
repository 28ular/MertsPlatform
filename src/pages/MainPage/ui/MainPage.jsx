import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { FaArrowRight, FaCheckCircle, FaCoins, FaFire, FaPlay, FaShieldAlt, FaStar, FaTrophy } from "react-icons/fa";
import { IoCalendarOutline, IoClipboardOutline } from "react-icons/io5";
import { getGroupLeaderboard } from "../../../../api/community.js";
import { Avatar } from "../../../components/Avatar.jsx";
import { useLess } from "../../../hooks/useLess.js";
import { useMe } from "../../../hooks/useMe.js";
import { useTasks } from "../../../hooks/useTasks.js";
import taskStyles from "../../TasksPge/styles/task.module.scss";
import { deadlineFormat, getTaskDeadline, getTaskMeta } from "../../TasksPge/ui/taskDisplay.js";
import cls from "../styles/main.module.scss";
import { DashboardAchievements } from "./DashboardAchievements.jsx";

const number = new Intl.NumberFormat("ru-RU");
const taskPriority = { REVISION: 0, NONE: 1, REVIEW: 2 };
const groupRankingUrl = "/leaderboard?tab=groups";

const taskUrl = (task) => `/tasks/${encodeURIComponent(task.id)}`;
const lessonUrl = (lesson) => lesson ? `/lessons?lesson=${encodeURIComponent(lesson.id)}` : "/lessons";
const normalizeGroup = (value) => value.replaceAll(" ", "").toLowerCase();

function deadlineTime(task) {
  const time = Date.parse(getTaskDeadline(task));
  return Number.isFinite(time) ? time : Infinity;
}

function compareDeadlines(a, b) {
  return deadlineTime(a) - deadlineTime(b) || a.order - b.order;
}

function TaskCard({ task }) {
  const status = getTaskMeta(task);
  const deadline = getTaskDeadline(task);

  return (
    <Link className={`${cls.card} ${cls.taskCard}`} to={taskUrl(task)}>
      <div className={cls.taskTop}>
        <span className={cls.icon}><IoClipboardOutline aria-hidden="true" /></span>
        <span className={`${taskStyles.status_pill} ${taskStyles[`pill_${status.key}`]}`}>
          <span className={taskStyles.status_dot} aria-hidden="true" />
          {status.label}
        </span>
      </div>
      <h3>{task.title}</h3>
      <div className={cls.taskBottom}>
        <span className={cls.deadline}>
          <IoCalendarOutline aria-hidden="true" />
          {Number.isFinite(deadlineTime(task)) ? (
            <time dateTime={deadline}>До {deadlineFormat.format(new Date(deadline))}</time>
          ) : "Без срока"}
        </span>
        <FaArrowRight aria-hidden="true" />
      </div>
    </Link>
  );
}

function Hero({ profile, nextTask, latestLesson }) {
  const { user, stats, availableCoins, streakFreezes } = profile;
  const nextTitle = nextTask?.title ?? latestLesson?.title;
  let action = "Все уроки";
  if (latestLesson) action = "Продолжить урок";
  if (nextTask) action = getTaskMeta(nextTask).action + " ДЗ";

  return (
    <header className={`${cls.card} ${cls.hero}`}>
      <div>
        <div className={cls.identity}>
          <Avatar src={user.avatarUrl} frame={user.activeAvatarFrame ?? user.avatarFrame} size={68} />
          <div>
            <h1>{user.name || user.login}</h1>
            <p className={cls.studentMeta}>
              <span>{user.groupNumber ? `Группа ${user.groupNumber}` : "Без группы"}</span>
              <span>{user.currentMonth}-й месяц обучения</span>
            </p>
          </div>
        </div>
        <ul className={cls.activity} aria-label="Активность и баланс">
          <li><FaFire aria-hidden="true" /> Стрик <strong>{number.format(stats.streakCount)}</strong></li>
          <li><FaShieldAlt aria-hidden="true" /> Щиты <strong>{number.format(streakFreezes)}</strong></li>
          <li>
            <Link to="/shop"><FaCoins aria-hidden="true" /> Монеты <strong>{number.format(availableCoins)}</strong></Link>
          </li>
        </ul>
      </div>
      <div className={cls.heroAction}>
        {nextTitle && <p>{nextTitle}</p>}
        <Link className={cls.primary} to={nextTask ? taskUrl(nextTask) : lessonUrl(latestLesson)}>
          {action} <FaArrowRight aria-hidden="true" />
        </Link>
      </div>
    </header>
  );
}

function Stats({ stats, group, groupMessage }) {
  const metrics = [
    ["Всего баллов", stats.totalScore, FaStar],
    ["Принято ДЗ", stats.tasksAcceptedCount, FaCheckCircle],
    ["Дней подряд", stats.streakCount, FaFire],
    ["Очки группы", group?.totalScore, FaTrophy],
  ];

  return (
    <dl className={cls.stats} aria-label="Статистика обучения">
      {metrics.map(([label, value, Icon]) => (
        <div key={label} className={`${cls.card} ${cls.stat}`}>
          <dt><span className={cls.icon}><Icon aria-hidden="true" /></span>{label}</dt>
          {value == null ? <dd className={cls.statMessage}>{groupMessage}</dd> : <dd>{number.format(value)}</dd>}
        </div>
      ))}
    </dl>
  );
}

function Homework({ tasks, query, hasMonthTasks }) {
  return (
    <section className={cls.section} aria-labelledby="dashboard-tasks">
      <div className={cls.sectionHead}>
        <h2 id="dashboard-tasks">Актуальные задания</h2>
        <Link to="/tasks">Все задания <FaArrowRight aria-hidden="true" /></Link>
      </div>
      {query.isPending && <p className={cls.empty} role="status">Загружаем задания…</p>}
      {query.isError && !query.data && (
        <p className={cls.empty} role="alert">
          Не удалось загрузить задания. <button type="button" onClick={() => query.refetch()}>Повторить</button>
        </p>
      )}
      {query.data && tasks.length === 0 && (
        <p className={cls.empty}>{hasMonthTasks ? "Все задания месяца приняты." : "В этом месяце пока нет заданий."}</p>
      )}
      {tasks.length > 0 && <div className={cls.taskGrid}>{tasks.map((task) => <TaskCard key={task.id} task={task} />)}</div>}
    </section>
  );
}

function Lessons({ lessons, query }) {
  return (
    <section className={`${cls.card} ${cls.panel}`} aria-labelledby="dashboard-lessons">
      <div className={cls.sectionHead}>
        <h2 id="dashboard-lessons">Последние видеоуроки</h2>
        <Link to="/lessons">Все уроки <FaArrowRight aria-hidden="true" /></Link>
      </div>
      {query.isPending && <p className={cls.empty} role="status">Загружаем уроки…</p>}
      {query.isError && !query.data && (
        <p className={cls.empty} role="alert">
          Не удалось загрузить уроки. <button type="button" onClick={() => query.refetch()}>Повторить</button>
        </p>
      )}
      {query.data && lessons.length === 0 && <p className={cls.empty}>В этом месяце пока нет уроков.</p>}
      {lessons.length > 0 && (
        <ul className={cls.rows}>
          {lessons.map((lesson) => (
            <li key={lesson.id}>
              <Link className={cls.row} to={lessonUrl(lesson)}>
                <span className={cls.icon}><FaPlay aria-hidden="true" /></span>
                <span className={cls.rowCopy}>
                  {lesson.order != null && <small>Урок {number.format(lesson.order)}</small>}
                  <strong>{lesson.title}</strong>
                </span>
                <FaArrowRight className={cls.rowArrow} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function GroupBattle({ group, message }) {
  return (
    <section className={`${cls.card} ${cls.panel}`} aria-labelledby="dashboard-groups">
      <div className={cls.sectionHead}>
        <h2 id="dashboard-groups">Битва групп</h2>
        <Link to={groupRankingUrl}>Рейтинг <FaArrowRight aria-hidden="true" /></Link>
      </div>
      {group ? (
        <div className={cls.group}>
          <span className={cls.icon}><FaTrophy aria-hidden="true" /></span>
          <div className={cls.rowCopy}>
            <strong>Группа {group.groupNumber}</strong>
            <small>Баллы группы · {number.format(group.totalScore)}</small>
          </div>
          <span className={cls.groupRank}>{number.format(group.rank)}-е место</span>
        </div>
      ) : <p className={cls.empty}>{message}</p>}
    </section>
  );
}

export function MainPage() {
  const profile = useMe();
  const tasks = useTasks();
  const lessons = useLess();
  const groupNumber = profile.data?.user.groupNumber;
  const groups = useQuery({
    queryKey: ["leaderboardGroups"],
    queryFn: getGroupLeaderboard,
    enabled: Boolean(groupNumber),
    retry: 1,
  });

  if (profile.isPending) return <p className={cls.pageStatus} role="status">Загружаем профиль…</p>;
  if (!profile.data) {
    return (
      <p className={cls.pageStatus} role="alert">
        Не удалось загрузить профиль. <button type="button" onClick={() => profile.refetch()}>Повторить</button>
      </p>
    );
  }

  const { user, stats } = profile.data;
  const monthTasks = (tasks.data ?? []).filter((task) => task.month === user.currentMonth);
  const priorityTasks = monthTasks.filter((task) => getTaskMeta(task).filter !== "ACCEPTED").sort((a, b) => (
    taskPriority[getTaskMeta(a).filter] - taskPriority[getTaskMeta(b).filter]
    || compareDeadlines(a, b)
  ));
  const nextTask = priorityTasks.filter((task) => taskPriority[getTaskMeta(task).filter] < taskPriority.REVIEW)
    .sort(compareDeadlines)[0];
  const latestLessons = (lessons.data ?? []).filter((lesson) => lesson.month === user.currentMonth)
    .sort((a, b) => b.order - a.order || Date.parse(b.createdAt) - Date.parse(a.createdAt)).slice(0, 3);
  const group = groupNumber
    ? groups.data?.find((entry) => normalizeGroup(entry.groupNumber) === normalizeGroup(groupNumber))
    : undefined;
  let groupMessage = "Группа вне рейтинга";
  if (!groupNumber) groupMessage = "Без группы";
  else if (groups.isPending) groupMessage = "Загружаем рейтинг…";
  else if (groups.isError) groupMessage = "Рейтинг недоступен";

  return (
    <div className={cls.dashboard}>
      <Hero profile={profile.data} nextTask={nextTask} latestLesson={latestLessons[0]} />
      <Stats stats={stats} group={group} groupMessage={groupMessage} />
      <Homework tasks={priorityTasks.slice(0, 3)} query={tasks} hasMonthTasks={monthTasks.length > 0} />
      <div className={cls.studyGrid}>
        <Lessons lessons={latestLessons} query={lessons} />
        <div className={cls.sidebar}>
          <GroupBattle group={group} message={groupMessage} />
          <DashboardAchievements stats={stats} />
        </div>
      </div>
    </div>
  );
}
