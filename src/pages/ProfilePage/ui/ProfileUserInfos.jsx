import { Link } from "react-router-dom";
import { AnimatedNumber, StaggerItem, TAP_SCALE } from "../../../components/MotionPrimitives.jsx";
import { StreakIndicator } from "../../../components/StreakIndicator.jsx";
import cls from "../styles/profile.module.scss";

export function ProfileUserInfos({ profile }) {
  const { user, stats } = profile;
  const totalScore = stats?.totalScore ?? user.totalScore;
  const tasksAcceptedCount = stats?.tasksAcceptedCount ?? user.tasksAcceptedCount;
  const streak = stats?.streakCount ?? user.streakCount;
  const balance = profile.availableCoins ?? user.availableCoins;

  return (
    <div className={cls.infos_items}>
      <StaggerItem index={0} className={cls.infos_item}>
        <p>Всего баллов</p>
        <span>{typeof totalScore === "number" ? <AnimatedNumber value={totalScore} /> : "—"}</span>
      </StaggerItem>
      <StaggerItem index={1} className={cls.infos_item}>
        <p>Принятых заданий</p>
        <span>{typeof tasksAcceptedCount === "number" ? <AnimatedNumber value={tasksAcceptedCount} /> : "—"}</span>
      </StaggerItem>
      <StaggerItem index={2} className={cls.infos_item}>
        <p>Ударный режим</p>
        <StreakIndicator count={streak ?? "—"} shields={profile.streakFreezes ?? user.streakFreezes} />
      </StaggerItem>
      <StaggerItem index={3} className={cls.infos_item}>
        <p>Текущий месяц</p>
        <span>{user.currentMonth ?? "—"}</span>
      </StaggerItem>
      <StaggerItem index={4} whileTap={TAP_SCALE}>
        <Link className={cls.infos_item} to="/shop">
          <p>Баланс магазина</p>
          <span>{typeof balance === "number" ? <AnimatedNumber value={balance} /> : "—"}</span>
        </Link>
      </StaggerItem>
    </div>
  );
}
