import { Link } from "react-router-dom";
import { useMe } from "../hooks/useMe.js";
import cls from "./indicators.module.scss";

export function UserIndicators() {
  const { data } = useMe();
  if (!data) return null;
  return <div className={cls.indicators}>
    <Link to="/shop" aria-label={`Баланс: ${data.availableCoins} монет. Открыть магазин`}>🪙 {data.availableCoins}</Link>
    <span aria-label={`Стрик: ${data.stats?.streakCount ?? data.user.streakCount}`}>🔥 {data.stats?.streakCount ?? data.user.streakCount}</span>
    <details className={cls.shield}>
      <summary title="Щиты сохраняют стрик при пропуске дня" aria-label={`Щиты стрика: ${data.streakFreezes}`}>🛡 {data.streakFreezes}</summary>
      <p>Щит автоматически сохраняет стрик при пропуске дня. Доступно: {data.streakFreezes}.</p>
    </details>
  </div>;
}
