import { useState } from "react";
import { FaUser } from "react-icons/fa";
import cls from "../pages/ProfilePage/styles/profile.module.scss";
import { useMe } from "../hooks/useMe.js";
import { useAuth } from "../store/authStore.js";
import { resolveAssetUrl } from "../utils/resolveAssetUrl.js";

export function ProfileImgMobile() {
  const [failed, setFailed] = useState("");
  const { data } = useMe();
  const sessionUser = useAuth((state) => state.user);
  const url = resolveAssetUrl((data?.user ?? sessionUser)?.avatarUrl);
  if (!url || failed === url) return <FaUser aria-hidden="true" />;
  return <img src={url} alt="" width="24" height="24" className={cls.profile_mobile}
    onError={() => setFailed(url)} />;
}
