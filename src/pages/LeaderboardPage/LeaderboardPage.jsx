import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { getLeaderboard, getGroupLeaderboard } from "../../../api/community.js";
import { useMe } from "../../hooks/useMe.js";
import { Avatar } from "../../components/Avatar.jsx";
import cls from "../community.module.scss";

export function LeaderboardPage() {
  const [params, setParams] = useSearchParams();
  const { data: me } = useMe();
  const month = params.get("month") || String(me?.user.currentMonth || 1);
  const groups = params.get("tab") === "groups";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["leaderboard", groups, month, page],
    queryFn: () => groups ? getGroupLeaderboard(month) : getLeaderboard(month, page),
    retry: 1,
  });
  function change(key, value) {
    setParams((old) => { old.set(key, value); if (key !== "page") old.delete("page"); return old; });
  }
  const entries = groups ? data : data?.leaderboard;
  return <div className={cls.page}>
    <div className={cls.heading}>
      <h1>Рейтинг</h1>
      <label>Месяц обучения <select aria-label="Месяц рейтинга" value={month} onChange={(event) => change("month", event.target.value)}>
        {Array.from({ length: 24 }, (_, i) => <option key={i + 1} value={i + 1}>Месяц {i + 1}</option>)}
        <option value="all">За всё время</option>
      </select></label>
    </div>
    <div className={cls.tabs} aria-label="Виды рейтинга">
      <button aria-pressed={!groups} className={!groups ? cls.active : ""} onClick={() => change("tab", "personal")}>Личный рейтинг</button>
      <button aria-pressed={groups} className={groups ? cls.active : ""} onClick={() => change("tab", "groups")}>Битва групп</button>
    </div>
    {isPending && <p role="status">Загружаем рейтинг…</p>}
    {isError && <div className={cls.empty} role="alert"><p>Не удалось загрузить рейтинг.</p><button onClick={() => refetch()}>Повторить</button></div>}
    {entries?.length === 0 && <p className={cls.empty}>За этот месяц пока нет результатов.</p>}
    <div className={cls.ranking}>
      {entries?.map((entry) => <article className={cls.card} key={groups ? entry.groupNumber : entry.id}>
        {groups ? <>
          <h2>#{entry.rank} · Группа {entry.groupNumber || "Без группы"}</h2>
          <p className={cls.average}>{new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 }).format(entry.averageScore)}<small>Средний балл</small></p>
          <dl className={cls.metrics}>
            <div><dt>Общий опыт</dt><dd>{entry.totalScore}</dd></div>
            <div><dt>Студентов</dt><dd>{entry.studentsCount}</dd></div>
            <div><dt>Активных студентов</dt><dd>{entry.activeStudentsCount}</dd></div>
            <div><dt>Принятых ДЗ</dt><dd>{entry.acceptedTasksCount}</dd></div>
          </dl>
        </> : <>
          <div className={cls.person}><Avatar user={entry} size={48} /><h2>#{entry.rank} · {entry.name || entry.login}</h2></div>
          <p>Группа {entry.groupNumber || "не указана"}</p>
          <dl className={cls.metrics}>
            <div><dt>Баллы</dt><dd>{entry.totalScore}</dd></div>
            <div><dt>Принятых ДЗ</dt><dd>{entry.tasksAcceptedCount}</dd></div>
            <div><dt>Отправленных ДЗ</dt><dd>{entry.tasksSentCount}</dd></div>
            <div><dt>Стрик</dt><dd>🔥 {entry.streakCount}</dd></div>
          </dl>
        </>}
      </article>)}
    </div>
    {!groups && data?.totalPages > 1 && <div className={cls.pagination}>
      <button disabled={page <= 1} onClick={() => change("page", String(page - 1))}>Назад</button>
      <span>Страница {page} из {data.totalPages}</span>
      <button disabled={page >= data.totalPages} onClick={() => change("page", String(page + 1))}>Далее</button>
    </div>}
  </div>;
}
