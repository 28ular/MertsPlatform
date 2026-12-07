import { Link } from "react-router-dom";
import { FaTrophy, FaCheck } from "react-icons/fa";
import { resolveMediaUrl } from "../../../App/api.js";
import { useAchievements } from "../../../hooks/useAchievements.js";
import cls from "../styles/tgconachievs.module.scss";
import ui from "../../LearningModules/learning.module.scss";

export function ProfileAchievementPreview() {
  const { data: achievements = [], isPending, isError } = useAchievements();
  const unlockedAchievements = achievements.filter((a) => Boolean(a?.isUnlocked ?? a?.isUnlockedByMe));
  const previewAchievements = unlockedAchievements.slice(0, 3);

  return (
    <section className={`${ui.panel} ${cls.achievs_card}`}>
      <div className={cls.achievs_header}>
        <h2>
          <FaTrophy aria-hidden="true" /> Мои достижения ({unlockedAchievements.length})
        </h2>
        <Link className={`${ui.button} ${ui.secondary}`} to="/achievements">
          Все достижения каталога →
        </Link>
      </div>

      {isPending && <p className={ui.muted}>Загружаем достижения…</p>}
      {isError && <p role="alert">Не удалось загрузить достижения.</p>}
      {!isPending && !isError && previewAchievements.length === 0 && (
        <p className={cls.achievs_empty}>
          У вас пока нет полученных достижений
        </p>
      )}
      {previewAchievements.length > 0 && (
        <div className={cls.achievs_grid}>
          {previewAchievements.map((item) => {
            const isUrl =
              typeof item?.iconUrl === "string" &&
              (item.iconUrl.startsWith("http") ||
                item.iconUrl.startsWith("/"));

            return (
              <div
                key={item?.id || item?.code}
                className={cls.achiev_item}
              >
                <div className={cls.achiev_icon}>
                  {isUrl ? (
                    <img src={resolveMediaUrl(item.iconUrl)} alt="" width="26" height="26" loading="lazy" />
                  ) : item?.iconUrl ? (
                    <span>{item.iconUrl}</span>
                  ) : (
                    <FaTrophy aria-hidden="true" />
                  )}
                </div>
                <div className={cls.achiev_info}>
                  <h3>{item?.title || "Достижение"}</h3>
                  <p>{item?.description || item?.criteria || ""}</p>
                  <div className={cls.achiev_meta}>
                    {item?.points != null && (
                      <span className={cls.achiev_pts}>
                        +{item.points} pts
                      </span>
                    )}
                    {item?.unlockedAt && (
                      <span className={cls.achiev_date}>
                        <FaCheck aria-hidden="true" />{" "}
                        {new Date(item.unlockedAt).toLocaleDateString(
                          "ru-RU",
                        )}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
