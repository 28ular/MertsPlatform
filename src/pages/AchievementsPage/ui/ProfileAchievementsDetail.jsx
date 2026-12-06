import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router-dom";
import { api, resolveMediaUrl } from "../../../App/api.js";
import { Avatar } from "../../../components/Avatar.jsx";
import { Loader } from "../../../components/Loader";
import cls from "../styles/achievements.module.scss";
import {
  FaCheckCircle,
  FaLock,
  FaStar,
  FaTrophy,
  FaUsers,
} from "react-icons/fa";
import { IoClose, IoTimeOutline } from "react-icons/io5";

export const ProfileAchievementsDetail = ({ achievementId, onClose }) => {
  const { id: paramId } = useParams();
  const navigate = useNavigate();
  const id = achievementId || paramId;

  const { data, isPending, isError } = useQuery({
    queryKey: ["achievement", id],
    enabled: Boolean(id),
    queryFn: async () => {
      const { data } = await api.get("/achievements/" + encodeURIComponent(id));
      return data.achievement || data;
    },
  });

  const handleClose = () => {
    if (onClose) onClose();
    else navigate("/profile");
  };

  if (!id) return null;

  return (
    <div className={cls.detail_modal_overlay} onClick={handleClose}>
      <div
        className={cls.achievement_detail_wrapper}
        data-aos="zoom-in"
        onClick={(e) => e.stopPropagation()}
      >
        {isPending ? (
          <div className={cls.achievement_detail_card}>
            <Loader />
          </div>
        ) : isError ? (
          <div className={cls.achievement_detail_card}>
            <button className={cls.detail_close_btn} onClick={handleClose} aria-label="Закрыть">
              <IoClose aria-hidden="true" />
            </button>
            <p role="alert">Не удалось загрузить достижение.</p>
          </div>
        ) : (
          <div
            className={`${cls.achievement_detail_card} ${
              data?.isUnlockedByMe ? cls.unlocked : cls.locked
            }`}
          >
            <button className={cls.detail_close_btn} onClick={handleClose} aria-label="Закрыть">
              <IoClose aria-hidden="true" />
            </button>

            <div className={cls.detail_top}>
              <div className={cls.detail_icon}>
                {typeof data?.iconUrl === "string" &&
                (data.iconUrl.startsWith("http") ||
                  data.iconUrl.startsWith("/")) ? (
                  <img src={resolveMediaUrl(data.iconUrl)} alt={data.title || ""} />
                ) : data?.iconUrl ? (
                  <span>{data.iconUrl}</span>
                ) : (
                  <FaTrophy />
                )}
              </div>

              <div className={cls.detail_title_block}>
                {data?.category && (
                  <span className={cls.detail_category}>{data.category}</span>
                )}
                <h1>{data?.title || "Достижение"}</h1>
                {data?.code && (
                  <span className={cls.detail_code}>#{data.code}</span>
                )}
              </div>

              <div className={cls.detail_badges}>
                <span className={cls.detail_points}>
                  <FaStar /> +{data?.points || 0} баллов
                </span>
                <span
                  className={`${cls.detail_status} ${
                    data?.isUnlockedByMe
                      ? cls.status_unlocked
                      : cls.status_locked
                  }`}
                >
                  {data?.isUnlockedByMe ? (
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

            <div className={cls.detail_body}>
              <div className={cls.detail_section}>
                <h3>Описание</h3>
                <p>{data?.description}</p>
              </div>

              <div className={cls.detail_section}>
                <h3>Условие получения</h3>
                <p>{data?.criteria}</p>
              </div>
            </div>

            {data.recentAchievers?.length > 0 && (
              <div className={cls.detail_section}>
                <h3>Недавно получили</h3>
                <ul className={cls.recent_achievers}>
                  {data.recentAchievers.map((user) => (
                    <li key={user.id}>
                      <Avatar src={user.avatarUrl} frame={user.avatarFrame} size={32} />
                      <span>{user.name || user.login}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className={cls.detail_footer}>
              <div className={cls.detail_stat}>
                <FaUsers /> Получили студентов:{" "}
                <b>{data?.unlockedCount || 0}</b>
              </div>
              {data.unlockedAt && (
                <div className={cls.detail_stat}>
                  <IoTimeOutline /> Получено{" "}
                  <b>{new Date(data.unlockedAt).toLocaleDateString("ru-RU")}</b>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
