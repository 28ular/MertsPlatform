import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { FaUser } from "react-icons/fa";
import { RiTelegram2Line } from "react-icons/ri";
import { FaPeopleGroup } from "react-icons/fa6";
import { toast } from "react-toastify";
import { uploadAvatar } from "../../../../api/sendProfile.js";
import { Avatar } from "../../../components/Avatar.jsx";
import { Loader } from "../../../components/Loader.jsx";
import { useMe } from "../../../hooks/useMe.js";
import { ProfileBanner } from "./ProfileBanner.jsx";
import { ProfileUserInfos } from "./ProfileUserInfos.jsx";
import { ProfileTelegramConnect } from "./ProfileTelegramConnect.jsx";
import { PortfolioSettings } from "./PortfolioSettings.jsx";
import { AvatarFrames } from "./AvatarFrames.jsx";
import cls from "../styles/profile.module.scss";

export function ProfilePage() {
  const queryClient = useQueryClient();
  const [uploading, setUploading] = useState(false);
  const { data, isPending, isError, refetch } = useMe();
  const user = data?.user;

  if (isPending) return <Loader />;
  if (isError || !user) return <p role="alert">Не удалось загрузить профиль.</p>;

  async function changeAvatar(event) {
    const file = event.currentTarget.files[0];
    event.currentTarget.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const { avatarUrl } = await uploadAvatar(file);
      await queryClient.cancelQueries({ queryKey: ["me"] });
      queryClient.setQueryData(["me"], (current) => current?.user?.id === user.id ? {
        ...current, user: { ...current.user, avatarUrl },
      } : current);
    } catch {
      toast.error("Не удалось загрузить фото. Попробуйте ещё раз.");
    } finally {
      setUploading(false);
    }
  }

  const telegramUsername = data.telegramUsername ?? user.telegramUsername;
  return (
    <>
      <ProfileBanner banner={user.bannerUrl} refetch={refetch} />
      <div className={cls.profile}>
        <div className={cls.profile_info}>
          <div className={cls.profile_infos} data-aos="fade-up">
            <div className={cls.profile_avatar}>
              <Avatar src={user.avatarUrl} frame={user.activeAvatarFrame ?? user.avatarFrame}
                size={160} className={cls.profile_avatar_image} alt="Ваш аватар" />
              <label className={cls.profiel_change}>
                {uploading ? "Загрузка…" : "Выбрать фото"}
                <input type="file" accept="image/*" onChange={changeAvatar}
                  className={cls.file} disabled={uploading} />
              </label>
            </div>
            <div className={cls.profile_statistic_info}>
              <div className={cls.profile_student}>Студент</div>
            </div>
            <div className={cls.profile_custom}>
              <div className={cls.profile_custom_infos}>
                <div className={cls.custom_info}>
                  <div className={cls.custom_info_content}>
                    <FaUser aria-hidden="true" />{user.name || user.login}
                  </div>
                  <div className={cls.custom_info_content}>
                    <RiTelegram2Line aria-hidden="true" />{telegramUsername || "Не привязан"}
                  </div>
                  <div className={cls.custom_info_content}>
                    <FaPeopleGroup aria-hidden="true" />{user.groupNumber || "—"}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <ProfileUserInfos profile={data} />
      <AvatarFrames user={user} />
      <PortfolioSettings key={user.id} user={user} />
      <ProfileTelegramConnect
        isConnected={Boolean(data.isTelegramConnected ?? user.isTelegramConnected)}
        telegramUsername={telegramUsername}
        refetch={refetch}
      />
    </>
  );
}
