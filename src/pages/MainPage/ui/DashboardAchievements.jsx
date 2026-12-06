import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { FaArrowRight, FaMedal } from "react-icons/fa";
import { api, resolveAssetUrl } from "../../../App/api.js";
import { useAchievements } from "../../../hooks/useAchievements.js";
import cls from "../styles/main.module.scss";

const number = new Intl.NumberFormat("ru-RU");

function AchievementIcon({ url }) {
  const src = resolveAssetUrl(url);
  const [failedUrl, setFailedUrl] = useState("");

  return (
    <span className={cls.icon} aria-hidden="true">
      {src && src !== failedUrl ? (
        <img src={src} alt="" width="24" height="24" loading="lazy" onError={() => setFailedUrl(src)} />
      ) : <FaMedal />}
    </span>
  );
}

function getHighlights(catalog, awards, stats) {
  const recent = awards.filter(({ achievement }) => achievement.isActive)
    .slice(0, 3).map(({ achievement }) => ({ ...achievement, note: "Получено", unlocked: true }));
  if (recent.length === 3) return recent;

  const awardedIds = new Set(awards.map(({ achievementId }) => achievementId));
  const progress = {
    TOTAL_SCORE: stats.totalScore,
    ACCEPTED_TASKS: stats.tasksAcceptedCount,
    STREAK_DAYS: stats.streakCount,
  };
  const locked = [];

  for (const achievement of catalog) {
    if (awardedIds.has(achievement.id)) continue;
    if (achievement.isUnlocked ?? achievement.isUnlockedByMe) {
      recent.push({ ...achievement, note: "Получено", unlocked: true });
      continue;
    }
    // Порог STREAK_MASTER на сервере переопределяется настройкой платформы.
    const current = progress[achievement.triggerType];
    if (achievement.code !== "STREAK_MASTER" && current != null && achievement.threshold > 0) {
      locked.push({ ...achievement, current });
    }
  }

  const goals = locked.sort((a, b) => (
    b.current / b.threshold - a.current / a.threshold || a.threshold - b.threshold
  )).slice(0, Math.max(0, 3 - recent.length)).map((item) => ({
    ...item,
    note: `${number.format(Math.min(item.current, item.threshold))} из ${number.format(item.threshold)}`,
  }));

  return [...recent, ...goals].slice(0, 3);
}

export function DashboardAchievements({ stats }) {
  const catalog = useAchievements();
  const awards = useQuery({
    queryKey: ["achievements", "awarded"],
    queryFn: async ({ signal }) => (await api.get("/users/me/achievements", { signal })).data,
    retry: 1,
  });
  const achievements = getHighlights(catalog.data ?? [], awards.data ?? [], stats);
  let emptyMessage = "Достижений пока нет.";
  if (catalog.isPending || awards.isPending) emptyMessage = "Загружаем достижения…";
  else if (catalog.isError || awards.isError) emptyMessage = "Не удалось загрузить достижения.";

  return (
    <section className={`${cls.card} ${cls.panel}`} aria-labelledby="dashboard-achievements">
      <div className={cls.sectionHead}>
        <h2 id="dashboard-achievements">Достижения</h2>
        <Link to="/achievements">Все <FaArrowRight aria-hidden="true" /></Link>
      </div>
      {achievements.length ? (
        <ul className={cls.rows}>
          {achievements.map((item) => (
            <li className={cls.row} key={item.id}>
              <AchievementIcon url={item.iconUrl} />
              <span className={cls.rowCopy}>
                <strong>{item.title}</strong>
                <small className={item.unlocked ? cls.unlocked : undefined}>{item.note}</small>
              </span>
            </li>
          ))}
        </ul>
      ) : <p className={cls.empty} role="status">{emptyMessage}</p>}
    </section>
  );
}
