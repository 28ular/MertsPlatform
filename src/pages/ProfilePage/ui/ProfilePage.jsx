import cls from "../styles/profile.module.scss";
import { FaUser } from "react-icons/fa";
import { RiTelegram2Line } from "react-icons/ri";
import { FaPeopleGroup } from "react-icons/fa6";
import { ProfileBanner } from "./ProfileBanner.jsx";
import { useMe } from "../../../hooks/useMe.js";
import { toast } from "react-toastify";
import { Loader } from "../../../components/Loader.jsx";
import { ProfileUserInfos } from "./ProfileUserInfos.jsx";
import { ProfileTelegramConnect } from "./ProfileTelegramConnect.jsx";
import { uploadAvatar } from "../../../../api/sendProfile.js";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../../store/authStore.js";
import { resolveAssetUrl } from "../../../utils/resolveAssetUrl.js";

const roleLabels = { STUDENT: "Студент", ADMIN: "Администратор" };

export function ProfilePage() {
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(false);
  const [failedAvatar, setFailedAvatar] = useState("");
  const { data, isPending, isError, refetch } = useMe();
  if (isPending) return <Loader />;
  if (isError || !data?.user) return (
    <div className={cls.profile}>
      <p role="alert">Не удалось загрузить профиль.</p>
      <button type="button" onClick={() => refetch()}>Повторить</button>
    </div>
  );

  const { user } = data;
  const avatar = resolveAssetUrl(user.avatarUrl);
  const telegramUsername = data.telegramUsername ?? user.telegramUsername;

  function updateMedia(field, response) {
    const value = response[field] ?? response.user?.[field];
    if (typeof value !== "string") return;
    queryClient.setQueryData(["me"], (current) => current && ({
      ...current, user: { ...current.user, [field]: value },
    }));
    useAuth.getState().updateUserMedia(field, value);
  }

  async function changeAvatar(event) {
    const file = event.currentTarget.files[0];
    if (!file) return;
    setLoading(true);
    try {
      updateMedia("avatarUrl", await uploadAvatar(file));
    } catch {
      toast.error("Не удалось обновить фотографию.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={cls.profile}>
      <ProfileBanner banner={user.bannerUrl} onUpload={(response) => updateMedia("bannerUrl", response)} />
      <section className={cls.identity} aria-label="Данные профиля">
        <div className={cls.avatar_controls}>
          {avatar && avatar !== failedAvatar
            ? <img src={avatar} width="96" height="96" alt="" onError={() => setFailedAvatar(avatar)} />
            : <FaUser aria-hidden="true" />}
          <label className={cls.upload}>
            {loading ? "Загрузка…" : "Выбрать фото"}
            <input type="file" accept="image/*" onChange={changeAvatar} disabled={loading} />
          </label>
        </div>
        <div className={cls.identity_text}>
          <h1>{user.name || user.login || "Профиль"}</h1>
          <p>{roleLabels[user.role] || user.role}</p>
          <p><FaPeopleGroup aria-hidden="true" /> {user.groupNumber || "Без группы"}</p>
          {telegramUsername && <p><RiTelegram2Line aria-hidden="true" /> @{telegramUsername.replace(/^@/, "")}</p>}
        </div>
      </section>
      <ProfileUserInfos data={data} />
      <ProfileTelegramConnect
        isConnected={Boolean(data.isTelegramConnected ?? user.isTelegramConnected)}
        telegramUsername={telegramUsername}
        refetch={refetch}
      />
    </div>
  );
}
