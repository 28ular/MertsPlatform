import { FaUser } from "react-icons/fa";
import cls from "../../src/pages/ProfilePage/styles/profile.module.scss";
import { useMe } from "../hooks/useMe.js";
import { resolveMediaUrl } from "../App/api.js";

export const ProfileImgMobile = () => {
  const { data } = useMe();
  const user = data?.user || data;
  const avatarUrl = resolveMediaUrl(user?.avatarUrl || user?.avatar);

  if (!avatarUrl) {
    return <FaUser />;
  }

  return (
    <img
      src={avatarUrl}
      alt="Профиль"
      className={cls.profile_mobile}
      style={{ objectFit: "cover" }}
    />
  );
};
