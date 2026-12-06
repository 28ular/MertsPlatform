import { Avatar } from "./Avatar.jsx";

export function ProfileImgMobile({ user }) {
  return <Avatar src={user?.avatarUrl || user?.avatar} frame={user?.activeAvatarFrame ?? user?.avatarFrame} />;
}
