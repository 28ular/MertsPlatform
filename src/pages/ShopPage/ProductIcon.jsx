import { useState } from "react";
import { FaGift, FaHourglassHalf, FaShieldAlt, FaUserCircle } from "react-icons/fa";
import { resolveMediaUrl } from "../../App/api.js";

const icons = {
  PHYSICAL: FaGift,
  STREAK_FREEZE: FaShieldAlt,
  DEADLINE_EXTEND: FaHourglassHalf,
  AVATAR_FRAME: FaUserCircle,
};

export function ProductIcon({ product, size, className }) {
  const [failedUrl, setFailedUrl] = useState("");
  const src = resolveMediaUrl(product.imageUrl);
  const Icon = icons[product.itemType] || FaGift;

  return (
    <span className={className} aria-hidden="true">
      {src && src !== failedUrl ? (
        <img src={src} alt="" width={size} height={size} onError={() => setFailedUrl(src)} />
      ) : (
        <Icon />
      )}
    </span>
  );
}
