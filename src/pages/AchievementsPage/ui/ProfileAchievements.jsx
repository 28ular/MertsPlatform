import { useState } from "react";
import { motion } from "framer-motion";
import cls from "../styles/achievements.module.scss";
import { useAchievements } from "../../../hooks/useAchievements.js";
import { Loader } from "../../../components/Loader.jsx";
import { StaggerItem, TAB_SPRING, TAP_SCALE } from "../../../components/MotionPrimitives.jsx";
import { Tilt3DCard } from "../../../components/Tilt3DCard.jsx";
import { FaTrophy, FaLock, FaCheckCircle, FaStar } from "react-icons/fa";
import { toast } from "react-toastify";
import { ProfileAchievementsDetail } from "./ProfileAchievementsDetail.jsx";
import { resolveMediaUrl } from "../../../App/api.js";

const isAchUnlocked = (a) => Boolean(a?.isUnlocked ?? a?.isUnlockedByMe);
const FILTER_TABS = [
  ["all", "Все"],
  ["locker", "Закрытые"],
  ["unlocker", "Открытые"],
];

export const ProfileAchievements = () => {
  const { data: achievements = [], isPending, isError } = useAchievements();
  const [selectedId, setSelectedId] = useState(null);
  const [filterTitle, setFilterTitle] = useState("all");

  if (isPending) return <Loader />;

  if (isError) {
    return (
      <div className={cls.achievements_wrapper}>
        <p className={cls.achievements_empty}>Ошибка при загрузке ачивок</p>
      </div>
    );
  }

  const unlockedCount = achievements.filter(isAchUnlocked).length;

  const filterAchievments = achievements?.filter((i) =>
    filterTitle === "locker"
      ? !isAchUnlocked(i)
      : filterTitle === "unlocker"
        ? isAchUnlocked(i)
        : true,
  );

  return (
    <>
      <div className={cls.achievements_wrapper}>
        <div className={cls.achievements_header}>
          <h2>
            <FaTrophy /> Достижения
          </h2>
          <span className={cls.achievements_count}>
            Открыто: {unlockedCount} из {achievements.length}
          </span>
        </div>
        <div className={cls.filterbuttons}>
          {FILTER_TABS.map(([id, label]) => {
            const active = filterTitle === id;
            return (
              <motion.button
                key={id}
                type="button"
                whileTap={TAP_SCALE}
                aria-pressed={active}
                className={active ? cls.active : ""}
                onClick={() => setFilterTitle(id)}
              >
                {active && (
                  <motion.span
                    layoutId="achievements-tab-pill"
                    className={cls.tab_pill}
                    transition={TAB_SPRING}
                    aria-hidden="true"
                  />
                )}
                <span className={cls.tab_label}>{label}</span>
              </motion.button>
            );
          })}
        </div>

        {achievements.length === 0 ? (
          <p className={cls.achievements_empty}>Ачивок пока нет</p>
        ) : (
          <div className={cls.achievements_grid}>
            {filterAchievments.map((item, idx) => {
              const isUnlocked = isAchUnlocked(item);
              const isUrl =
                typeof item?.iconUrl === "string" &&
                (item.iconUrl.startsWith("http") ||
                  item.iconUrl.startsWith("/"));
              const resolvedIcon = isUrl ? resolveMediaUrl(item.iconUrl) : item?.iconUrl;
              const openCard = () => {
                if (isUnlocked) {
                  setSelectedId(item?.id);
                } else {
                  toast.warning(
                    "Почти у цели! Условия для этой ачивки пока не выполнены",
                    { autoClose: 2500, style: { width: "550px" } },
                  );
                }
              };

              return (
                <StaggerItem key={item?.id || item?.code} index={idx} whileTap={TAP_SCALE}>
                  <Tilt3DCard
                    as="article"
                    role="button"
                    tabIndex={0}
                    onClick={openCard}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        openCard();
                      }
                    }}
                    className={`${cls.achievement_card} ${
                      isUnlocked ? cls.unlocked : cls.locked
                    }`}
                  >
                    <div className={cls.achievement_top}>
                      <div className={cls.achievement_icon}>
                        {isUrl ? (
                          <img src={resolvedIcon} alt={item?.title} />
                        ) : item?.iconUrl ? (
                          <span>{item.iconUrl}</span>
                        ) : (
                          <FaTrophy />
                        )}
                      </div>
                      <div className={cls.achievement_meta}>
                        {item?.points != null && (
                          <span className={cls.achievement_points}>
                            <FaStar /> +{item.points}
                          </span>
                        )}
                        <span
                          className={`${cls.achievement_status} ${
                            isUnlocked ? cls.status_unlocked : cls.status_locked
                          }`}
                        >
                          {isUnlocked ? (
                            <>
                              <FaCheckCircle /> Получено
                            </>
                          ) : (
                            <>
                              <FaLock /> Закрыто
                            </>
                          )}
                        </span>
                      </div>
                    </div>

                    <div className={cls.achievement_body}>
                      <h3>{item?.title || "Без названия"}</h3>
                      <p>{item?.description || item?.criteria || ""}</p>
                    </div>
                  </Tilt3DCard>
                </StaggerItem>
              );
            })}
          </div>
        )}
      </div>

      {selectedId && (
        <ProfileAchievementsDetail
          achievementId={selectedId}
          onClose={() => setSelectedId(null)}
        />
      )}
    </>
  );
};
