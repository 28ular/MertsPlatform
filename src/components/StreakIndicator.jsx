import { FaShieldAlt } from "react-icons/fa";
import cls from "./streak.module.scss";

export function StreakIndicator({ count, shields = 0 }) {
  return (
    <span className={cls.streak}>
      <span>{count}</span>
      {shields > 0 && (
        <span className={cls.shield} aria-label={"Щитов заморозки: " + shields}>
          <FaShieldAlt aria-hidden="true" />{shields}
        </span>
      )}
    </span>
  );
}
