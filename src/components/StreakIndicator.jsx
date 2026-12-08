import { FaShieldAlt } from "react-icons/fa";
import { AnimatedNumber } from "./MotionPrimitives.jsx";
import cls from "./streak.module.scss";

export function StreakIndicator({ count, shields = 0 }) {
  return (
    <span className={cls.streak}>
      {typeof count === "number" ? <AnimatedNumber value={count} /> : <span>{count}</span>}
      {shields > 0 && (
        <span className={cls.shield} aria-label={"Щитов заморозки: " + shields}>
          <FaShieldAlt aria-hidden="true" />{shields}
        </span>
      )}
    </span>
  );
}
