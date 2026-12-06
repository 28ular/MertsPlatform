import cls from "../styles/profile.module.scss";

export function ProfileUserInfos({ data }) {
  const { user, stats, availableCoins } = data;
  const entries = [
    ["Всего баллов", stats?.totalScore ?? user.totalScore],
    ["Принятых заданий", stats?.tasksAcceptedCount ?? user.tasksAcceptedCount],
    ["Ударный режим", stats?.streakCount ?? user.streakCount],
    ["Монеты", availableCoins],
    ["Текущий месяц", user.currentMonth],
  ];
  return (
    <dl className={cls.infos} aria-label="Статистика профиля">
      {entries.map(([label, value]) => (
        <div key={label}><dt>{label}</dt><dd>{value ?? "—"}</dd></div>
      ))}
    </dl>
  );
}
