import { Avatar } from "../../../components/Avatar.jsx";
import { useQuery } from "@tanstack/react-query";
import { isAssetUrl, resolveAssetUrl } from "../../../utils/resolveAssetUrl.js";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../../../App/api";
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

  const validId = Boolean(id && id !== "undefined");
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["achievement", id],
    enabled: validId,
    queryFn: async ({ signal }) => {
      const response = await api.get(`/achievements/${encodeURIComponent(id)}`, { signal });
      return response.data.achievement ?? response.data;
    },
  });

  const handleClose = () => {
    if (onClose) {
      onClose();
    } else {
      navigate("/profile");
    }
  };

  if (!validId) return null;

  const unlocked = Boolean(data?.isUnlocked ?? data?.isUnlockedByMe);
  const iconUrl = isAssetUrl(data?.iconUrl) && resolveAssetUrl(data.iconUrl);

  return (
    <div className={cls.detail_modal_overlay} onClick={handleClose}>
      <div
        className={cls.achievement_detail_wrapper}
        role="dialog"
        aria-modal="true"
        aria-label="Достижение"
        onKeyDown={(event) => { if (event.key === "Escape") handleClose(); }}
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className={cls.detail_close_btn} aria-label="Закрыть" onClick={handleClose}>
          <IoClose aria-hidden="true" />
        </button>
        {isPending ? (
          <div className={cls.achievement_detail_card}>
            <Loader />
          </div>
        ) : isError ? (
          <div className={cls.achievement_detail_card}>
            <p role="alert">Не удалось загрузить достижение.</p>
            <button type="button" onClick={() => refetch()}>Повторить</button>
          </div>
        ) : (
          <div
            className={`${cls.achievement_detail_card} ${
              unlocked ? cls.unlocked : cls.locked
            }`}
          >
            <div className={cls.detail_top}>
              <div className={cls.detail_icon}>
                {iconUrl ? (
                  <img src={iconUrl} alt="" width="52" height="52" />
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
                    unlocked
                      ? cls.status_unlocked
                      : cls.status_locked
                  }`}
                >
                  {unlocked ? (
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

            {data.recentAchievers?.length > 0 && <section className={cls.detail_section}>
              <h3>Недавно получили</h3>
              <ul className={cls.recent_achievers}>
                {data.recentAchievers.map((person) => <li key={person.id}>
                  <Avatar user={person} size={40} />
                  <span>{person.name || person.login}</span>
                  {person.awardedAt && <time dateTime={person.awardedAt}>{new Date(person.awardedAt).toLocaleDateString("ru-RU")}</time>}
                </li>)}
              </ul>
            </section>}
            <div className={cls.detail_footer}>
              <div className={cls.detail_stat}>
                <FaUsers /> Получили студентов:{" "}
                <b>{data?.unlockedCount || 0}</b>
              </div>
              {data.unlockedAt && <div className={cls.detail_stat}>
                <IoTimeOutline /> Получен в:{" "}
                <b>{new Date(data.unlockedAt).toLocaleDateString("ru-RU")}</b>
              </div>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
