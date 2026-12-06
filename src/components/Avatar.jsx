import { useState } from "react";
import { FaUser } from "react-icons/fa";
import { resolveMediaUrl } from "../App/api.js";
import cls from "./avatar.module.scss";

export function Avatar({ src, frame, size = 40, className = "", alt = "" }) {
  const [failedUrl, setFailedUrl] = useState("");
  const url = resolveMediaUrl(src);
  const knownFrame = ["gold", "neon", "flame", "cyber"].includes(frame) ? frame : null;

  return (
    <span
      className={[cls.avatar, className].filter(Boolean).join(" ")}
      style={{ "--avatar-size": size + "px" }}
      data-frame={knownFrame || "none"}
      role={alt ? "img" : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
    >
      {url && failedUrl !== url ? (
        <img src={url} alt="" width={size} height={size} onError={() => setFailedUrl(url)} />
      ) : <FaUser aria-hidden="true" />}
    </span>
  );
}
