import { useState } from "react";
import { FaUser } from "react-icons/fa";
import { resolveAssetUrl } from "../utils/resolveAssetUrl.js";
import cls from "./avatar.module.scss";

export function Avatar({ user, size = 40, frame = user?.activeAvatarFrame ?? user?.avatarFrame, label = "" }) {
  const [failed, setFailed] = useState("");
  const src = resolveAssetUrl(user?.avatarUrl);
  return <span className={`${cls.avatar} ${cls[frame] || ""}`} style={{ "--avatar-size": `${size}px` }}
    data-frame={frame || "none"} role={label ? "img" : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : true}>
    {src && failed !== src
      ? <img src={src} alt="" width={size} height={size} onError={() => setFailed(src)} />
      : <FaUser aria-hidden="true" />}
  </span>;
}
