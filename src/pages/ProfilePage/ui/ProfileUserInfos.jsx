import { Link } from "react-router-dom";
import { StreakIndicator } from "../../../components/StreakIndicator.jsx";
import cls from "../styles/profile.module.scss";

export function ProfileUserInfos({ profile }) {
  const { user, stats } = profile;
  const streak = stats?.streakCount ?? user.streakCount;
  const balance = profile.availableCoins ?? user.availableCoins;

  return (
    <div className={cls.infos} data-aos="fade-up" data-aos-delay="200">
      <div className={cls.infos_items}>
        <div className={cls.infos_item}>
          <p>Всего баллов</p>
          <span>{stats?.totalScore ?? user.totalScore ?? "—"}</span>
        </div>
        <div className={cls.infos_item}>
          <p>Принятых заданий</p>
          <span>{stats?.tasksAcceptedCount ?? user.tasksAcceptedCount ?? "—"}</span>
        </div>
        <div className={cls.infos_item}>
          <p>Ударный режим</p>
          <StreakIndicator count={streak ?? "—"} shields={profile.streakFreezes ?? user.streakFreezes} />
        </div>
        <div className={cls.infos_item}>
          <p>Текущий месяц</p>
          <span>{user.currentMonth ?? "—"}</span>
        </div>
        <Link className={cls.infos_item} to="/shop">
          <p>Баланс магазина</p>
          <span>{balance ?? "—"}</span>
        </Link>
      </div>
    </div>
  );
}
