import { Avatar } from "./Avatar.jsx";
import { useMe } from "../hooks/useMe.js";
import { useAuth } from "../store/authStore.js";

export function ProfileImgMobile() {
  const { data } = useMe();
  const sessionUser = useAuth((state) => state.user);
  return <Avatar user={data?.user ?? sessionUser} size={24} />;
}
