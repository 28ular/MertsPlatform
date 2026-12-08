import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { FaBookOpen, FaCheck, FaCoins, FaFire, FaFlagCheckered, FaStar, FaTrophy } from "react-icons/fa";
import { getSchedule, getStudentGeekCoins } from "../../../api/academyApi.js";
import { Loader } from "../../../components/Loader.jsx";
import { AnimatedNumber, StaggerItem, TAP_SCALE } from "../../../components/MotionPrimitives.jsx";
import { useMe } from "../../../hooks/useMe.js";
import { useTasks } from "../../../hooks/useTasks.js";
import taskStyles from "../../TasksPge/styles/task.module.scss";
import { TaskCard } from "../../TasksPge/ui/TaskCard.jsx";
import { getTaskStatus } from "../../TasksPge/ui/taskStatus.js";
import cls from "../styles/main.module.scss";
import { MainHero, MainStudyInfo } from "./MainStudyInfo.jsx";
import { getMainWidgets } from "./mainWidgets.js";

const taskPriority = { REVISION: 0, NONE: 1, SENT: 2, IN_REVIEW: 2 };
const formatNumber = new Intl.NumberFormat("ru-RU");

function QuickStart({ telegram }) {
  return (
    <section className={`${cls.panel} ${cls.quick_start}`} aria-labelledby="main-quick-start">
      <h2 id="main-quick-start">Быстрый старт</h2>
      <ol>
        <li>
          <Link to="/profile">
            {telegram ? <FaCheck aria-hidden="true" /> : <span aria-hidden="true">1</span>}
            <span>{telegram ? "Telegram-бот привязан" : "Привязать Telegram-бота"}</span>
          </Link>
        </li>
        <li><Link to="/lessons"><span aria-hidden="true">2</span>Открыть первый видеоурок текущего месяца</Link></li>
        <li><Link to="/tasks"><span aria-hidden="true">3</span>Сдать первое домашнее задание</Link></li>
      </ol>
    </section>
  );
}

function Summary({ totalScore, tasksAcceptedCount, streakCount, shields, coins }) {
  return (
    <div className={cls.summary} role="group" aria-label="Сводка обучения">
      <StaggerItem index={0} className={cls.panel}>
        <span><FaStar aria-hidden="true" /> Всего баллов</span>
        <strong><AnimatedNumber value={totalScore} /></strong>
      </StaggerItem>
      <StaggerItem index={1} className={cls.panel}>
        <span><FaCheck aria-hidden="true" /> Принято ДЗ</span>
        <strong><AnimatedNumber value={tasksAcceptedCount} /></strong>
      </StaggerItem>
      <StaggerItem index={2} className={cls.panel}>
        <span><FaFire aria-hidden="true" /> Ударный режим</span>
        <strong><AnimatedNumber value={streakCount} suffix=" дн." /></strong>
        <span aria-label={`Щитов заморозки — ${shields}`}>🛡️ {formatNumber.format(shields)}</span>
      </StaggerItem>
      <StaggerItem index={3} whileTap={TAP_SCALE}>
        <Link className={cls.panel} to="/shop">
          <span><FaCoins aria-hidden="true" /> Баланс монет</span>
          <strong><AnimatedNumber value={coins} /></strong>
        </Link>
      </StaggerItem>
    </div>
  );
}

function CurrentTasks({ tasks, monthTasks, priorityTasks, boosters }) {
  return (
    <section aria-labelledby="main-current-tasks">
      <div className={cls.section_title}>
        <h2 id="main-current-tasks">Актуальные ДЗ</h2>
        <Link to="/tasks">Все задания</Link>
      </div>
      {tasks.isPending && <p className={cls.panel} role="status">Загружаем задания…</p>}
      {tasks.isError && !tasks.data && (
        <div className={cls.panel}>
          <p role="status">Не удалось загрузить задания.</p>
          <button className={cls.retry} type="button" onClick={() => tasks.refetch()}>Повторить</button>
        </div>
      )}
      {priorityTasks.length > 0 && (
        <div className={taskStyles.TaskS}>
          <div className={taskStyles.task_list}>
            {priorityTasks.slice(0, 3).map((task, idx) => (
              <StaggerItem key={task.id} index={idx}>
                <TaskCard task={task} boosters={boosters} heading="h3" />
              </StaggerItem>
            ))}
          </div>
        </div>
      )}
      {tasks.data && priorityTasks.length === 0 && (
        <Link className={`${cls.panel} ${cls.empty_tasks}`} to="/tasks">
          {monthTasks.length ? "Все задания текущего месяца приняты" : "В текущем месяце пока нет заданий"}
        </Link>
      )}
    </section>
  );
}

function RoadmapProgress({ roadmap }) {
  if (!roadmap) return <p>Карта навыков временно недоступна</p>;
  if (!roadmap.branches.length) return <p>Для карты пока нет уроков</p>;

  return (
    <ul className={cls.branches}>
      {roadmap.branches.map(({ name, nodes }) => {
        const completed = nodes.filter(({ status }) => status === "COMPLETED").length;
        const total = nodes.length;
        return (
          <li key={name}>
            <span>{name}</span>
            <span>{completed} из {total}</span>
            <progress aria-label={name} max={total || 1} value={completed} />
          </li>
        );
      })}
    </ul>
  );
}

function LearningWidgets({ widgets, month }) {
  if (widgets.isPending) return <p className={cls.panel} role="status">Загружаем прогресс обучения…</p>;

  const { lessons, roadmap, personalRank, groupRank, hackathon } = widgets.data;
  const nodes = roadmap?.month === month ? roadmap.branches.flatMap(({ nodes }) => nodes) : [];
  const lessonStates = new Map(nodes.map(({ lessonId, status }) => [lessonId, status]));
  const lesson = lessons?.find(({ id }) => lessonStates.get(id) === "ACTIVE")
    ?? lessons?.find(({ id }) => lessonStates.get(id) !== "COMPLETED");
  let lessonText = "Уроки временно недоступны";
  if (lessons) {
    if (lesson) lessonText = lesson.order == null ? lesson.title : `Урок №${lesson.order} · ${lesson.title}`;
    else lessonText = lessons.length ? "Все уроки месяца пройдены" : "В текущем месяце пока нет уроков";
  }

  return (
    <div className={cls.widgets}>
      <div>
        <Link className={cls.panel} to="/lessons">
          <h2><FaBookOpen aria-hidden="true" /> Ближайший урок</h2>
          <p>{lessonText}</p>
        </Link>
        <Link className={cls.panel} to="/roadmap">
          <h2>Карта навыков</h2>
          <RoadmapProgress roadmap={roadmap} />
        </Link>
      </div>
      <div>
        <section className={cls.panel} aria-labelledby="main-ranking">
          <h2 id="main-ranking"><FaTrophy aria-hidden="true" /> Позиция в рейтинге</h2>
          <Link className={cls.rank} to="/leaderboard">
            <span>Личный рейтинг</span><Rank rank={personalRank} />
          </Link>
          <Link className={cls.rank} to="/leaderboard?tab=groups">
            <span>Битва групп</span><Rank rank={groupRank} />
          </Link>
        </section>
        {hackathon && (
          <Link className={cls.panel} to={`/hackathons/${encodeURIComponent(hackathon.id)}`}>
            <h2><FaFlagCheckered aria-hidden="true" /> Активный хакатон</h2>
            <p>{hackathon.title}</p>
          </Link>
        )}
      </div>
    </div>
  );
}

function Rank({ rank }) {
  if (rank === undefined) return <span>Недоступно</span>;
  return <strong>{rank === null ? "Без места" : `${formatNumber.format(rank)} место`}</strong>;
}

function StudentPulseBar({ user }) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const scheduleQ = useQuery({ queryKey: ["schedule-home"], queryFn: () => getSchedule(), enabled: Boolean(user), retry: 0 });
  const gcQ = useQuery({ queryKey: ["student-geekcoins"], queryFn: getStudentGeekCoins, enabled: Boolean(user), retry: 0 });

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const nextLesson = scheduleQ.data?.nextLesson;
  let countdown = "Нет запланированных занятий";
  if (nextLesson?.startsAt) {
    const diff = Math.max(0, new Date(nextLesson.startsAt).getTime() - nowMs);
    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    countdown = `${d}д ${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  const gcRemaining = gcQ.data?.remainingTransfers ?? 4;
  const gcLimit = gcQ.data?.transfersLimit ?? 4;
  const gcNominal = gcQ.data?.nominalAmount ?? 200;

  return (
    <div className={cls.summary} role="group" aria-label="Учебные сервисы">
      <StaggerItem index={0} whileTap={TAP_SCALE}>
        <Link className={cls.panel} to="/schedule" data-testid="home-next-lesson">
          <span>Ближайший урок</span>
          <strong>{countdown}</strong>
          <span style={{ fontSize: "0.82rem", color: "#c4b5fd" }}>{nextLesson?.title || "Открыть расписание"}</span>
        </Link>
      </StaggerItem>
      <StaggerItem index={1} whileTap={TAP_SCALE}>
        <Link className={cls.panel} to="/geekcoins" data-testid="home-geekcoins">
          <span>Месячные Гиккоины</span>
          <strong>{gcRemaining} из {gcLimit} · {gcNominal} GC</strong>
          <span style={{ fontSize: "0.82rem", color: "#c4b5fd" }}>Перевести по QR</span>
        </Link>
      </StaggerItem>
      <StaggerItem index={2} whileTap={TAP_SCALE}>
        <Link className={cls.panel} to="/requests" data-testid="home-help">
          <span>Нужна помощь с ДЗ?</span>
          <strong>Менторство</strong>
          <span style={{ fontSize: "0.82rem", color: "#c4b5fd" }}>Создать запрос</span>
        </Link>
      </StaggerItem>
      <StaggerItem index={3} whileTap={TAP_SCALE}>
        <Link className={cls.panel} to="/tabel" data-testid="home-tabel">
          <span>Табель и скидка</span>
          <strong>Успеваемость</strong>
          <span style={{ fontSize: "0.82rem", color: "#c4b5fd" }}>Открыть табель</span>
        </Link>
      </StaggerItem>
    </div>
  );
}

export function MainList() {
  const profile = useMe();
  const tasks = useTasks();
  const user = profile.data?.user;
  const month = user?.currentMonth ?? 1;
  const widgets = useQuery({
    queryKey: ["mainWidgets", user?.id, month, user?.groupNumber],
    queryFn: ({ signal }) => getMainWidgets(user, month, signal),
    enabled: Boolean(user),
  });

  if (profile.isPending) return <Loader />;

  const login = user?.login ?? "";
  const displayName = user?.name?.trim() || login.split("@")[0] || "Студент";
  const stats = profile.data?.stats;
  const totalScore = user?.totalScore ?? stats?.totalScore ?? 0;
  const tasksAcceptedCount = user?.tasksAcceptedCount ?? stats?.tasksAcceptedCount ?? 0;
  const streakCount = user?.streakCount ?? stats?.streakCount ?? 0;
  const showQuickStart = user && totalScore === 0 && tasksAcceptedCount === 0 && streakCount === 0;
  const monthTasks = (tasks.data ?? []).filter((task) => task.month === month);
  const priorityTasks = monthTasks
    .filter((task) => Object.hasOwn(taskPriority, getTaskStatus(task)))
    .sort((a, b) => taskPriority[getTaskStatus(a)] - taskPriority[getTaskStatus(b)] || a.order - b.order);
  const nextTask = priorityTasks.find((task) => ["REVISION", "NONE"].includes(getTaskStatus(task)));
  const continueTo = nextTask ? `/tasks/${encodeURIComponent(nextTask.id)}` : "/lessons";

  return (
    <div className={cls.main}>
      <h1>Здравствуйте, {displayName} <span aria-hidden="true">👋</span></h1>
      <MainHero name={displayName} continueTo={continueTo} />
      {profile.isError && !user && (
        <div className={cls.panel}>
          <p role="status">Не удалось загрузить профиль.</p>
          <button className={cls.retry} type="button" onClick={() => profile.refetch()}>Повторить</button>
        </div>
      )}
      {showQuickStart && <QuickStart telegram={Boolean(user.telegram)} />}
      {user && (
        <Summary
          totalScore={totalScore}
          tasksAcceptedCount={tasksAcceptedCount}
          streakCount={streakCount}
          shields={profile.data.streakFreezes ?? user.streakFreezes ?? 0}
          coins={profile.data.availableCoins ?? user.availableCoins ?? 0}
        />
      )}
      {user && <StudentPulseBar user={user} />}
      <CurrentTasks
        tasks={tasks}
        monthTasks={monthTasks}
        priorityTasks={priorityTasks}
        boosters={profile.data?.deadlineBoosters}
      />
      {user && <LearningWidgets widgets={widgets} month={month} />}
      <MainStudyInfo />
    </div>
  );
}
