import { useRef } from "react";
import { FaEnvelope, FaPen, FaShieldAlt } from "react-icons/fa";
import { RiTelegram2Line } from "react-icons/ri";
import { FaPeopleGroup } from "react-icons/fa6";
import { ROLE_LABELS, normalizeRole } from "../../../api/academyApi.js";
import { ProfileServicesBlock } from "../../Academy/ProfileServicesBlock.jsx";
import { resolveMediaUrl } from "../../../App/api.js";
import { Avatar } from "../../../components/Avatar.jsx";
import { Loader } from "../../../components/Loader.jsx";
import { useMe } from "../../../hooks/useMe.js";
import { ProfileEditDialog } from "./ProfileEditDialog.jsx";
import { ProfileUserInfos } from "./ProfileUserInfos.jsx";
import { ProfileAchievementPreview } from "./ProfileAchievementPreview.jsx";
import { PortfolioSettings } from "./PortfolioSettings.jsx";
import cls from "../styles/profile.module.scss";
import ui from "../../LearningModules/learning.module.scss";

export function ProfilePage() {
  const dialog = useRef(null);
  const { data, isPending, refetch } = useMe();
  const user = data?.user;

  if (isPending) return <Loader />;
  if (!user) return <p role="alert">Не удалось загрузить профиль.</p>;

  const banner = resolveMediaUrl(user.bannerUrl);
  const telegramUsername = data.telegramUsername ?? user.telegramUsername;
  const isTelegramConnected = Boolean(data.isTelegramConnected ?? user.isTelegramConnected);
  const telegramStatus = isTelegramConnected
    ? telegramUsername || "Подключён"
    : "Не привязан";
  const shields = user.streakFreezes ?? data.streakFreezes ?? 0;

  function openEditor() {
    dialog.current.showModal();
  }

  return (
    <div className={cls.profile}>
      <header>
        <div className={cls.banner}>
          {banner && <img src={banner} alt="" width="1600" height="400" />}
        </div>
        <div className={cls.profile_header}>
          <div className={cls.identity}>
            <button className={cls.avatar_button} type="button" aria-label="Редактировать профиль с аватара"
              aria-haspopup="dialog" onClick={openEditor}>
              <Avatar src={user.avatarUrl} frame={user.activeAvatarFrame ?? user.avatarFrame}
                size={84} className={cls.avatar} />
              <span className={cls.avatar_edit}><FaPen aria-hidden="true" /></span>
            </button>
            <div>
              <h1>{user.name || user.login}</h1>
              <span className={ui.tag}>{ROLE_LABELS[normalizeRole(user.role)] || "Ученик"}</span>
            </div>
          </div>
          <ul className={cls.contacts}>
            {user.email && <li><FaEnvelope aria-hidden="true" /> <span>{user.email}</span></li>}
            <li><RiTelegram2Line aria-hidden="true" /> <span>Telegram · {telegramStatus}</span></li>
            <li><FaPeopleGroup aria-hidden="true" /> <span>{user.groupNumber || "Без группы"}</span></li>
            <li><FaShieldAlt aria-hidden="true" /> <span>Щиты стрика · {shields}</span></li>
          </ul>
          <button className={ui.button} type="button" aria-haspopup="dialog" onClick={openEditor}>
            Редактировать
          </button>
        </div>
      </header>
      <ProfileUserInfos profile={data} />
      <div className={cls.cards}>
        <div className={cls.card_stack}>
          <PortfolioSettings key={user.id} user={user} />
          <section className={ui.panel}>
            <h2>Уведомления в Telegram</h2>
            <p className={ui.muted}>Получайте уведомления о проверке ДЗ и новых достижениях.</p>
            <div className={cls.telegram_summary}>
              <span>{telegramStatus}</span>
              <button className={`${ui.button} ${ui.secondary}`} type="button" aria-haspopup="dialog" onClick={openEditor}>
                Настроить Telegram
              </button>
            </div>
          </section>
        </div>
        <ProfileAchievementPreview />
      </div>
      <ProfileEditDialog key={user.id} dialog={dialog} user={user} refetch={refetch}
        isTelegramConnected={isTelegramConnected} telegramUsername={telegramUsername} />
      <ProfileServicesBlock />
    </div>
  );
}
