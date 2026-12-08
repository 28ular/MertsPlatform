import { useEffect, useRef } from "react";
import { Avatar } from "./Avatar.jsx";
import cls from "./frame3d.module.scss";

const KNOWN_FRAMES = new Set(["gold", "neon", "flame", "cyber"]);

function isMotionDisabled() {
  if (typeof window === "undefined") return true;
  return (
    window.matchMedia("(pointer: coarse)").matches ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function Frame3DPreview({
  avatarUrl,
  frame = null,
  size = 92,
  title,
  subtitle,
  compact = false,
  icon = null,
}) {
  const stageRef = useRef(null);
  const rafRef = useRef(0);
  const safeFrame = KNOWN_FRAMES.has(frame) ? frame : "none";

  useEffect(() => () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
  }, []);

  function reset() {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    const el = stageRef.current;
    if (!el) return;
    el.style.setProperty("--fx", "0deg");
    el.style.setProperty("--fy", "0deg");
    el.style.setProperty("--sx", "50%");
    el.style.setProperty("--sy", "50%");
  }

  function handleMove(event) {
    if (event.pointerType === "touch" || isMotionDisabled()) return;
    const el = stageRef.current;
    if (!el) return;
    const { clientX, clientY } = event;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = 0;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      const py = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
      const rx = (0.5 - py) * 24;
      const ry = (px - 0.5) * 24;
      el.style.setProperty("--fx", `${rx.toFixed(2)}deg`);
      el.style.setProperty("--fy", `${ry.toFixed(2)}deg`);
      el.style.setProperty("--sx", `${(px * 100).toFixed(1)}%`);
      el.style.setProperty("--sy", `${(py * 100).toFixed(1)}%`);
    });
  }

  return (
    <div
      ref={stageRef}
      className={[cls.stage, compact ? cls.compact : ""].filter(Boolean).join(" ")}
      data-frame={safeFrame}
      data-testid="frame-3d-preview"
      onPointerMove={handleMove}
      onPointerLeave={reset}
      onPointerCancel={reset}
    >
      <div className={cls.scene} style={{ "--preview-size": `${size}px` }}>
        <div className={cls.layerAura} aria-hidden="true" />
        <div className={cls.layerCore}>
          {icon ? icon : <Avatar src={avatarUrl} frame={null} size={size} />}
        </div>
        {safeFrame !== "none" && <div className={cls.layerRing} aria-hidden="true" />}
        <div className={cls.layerSheen} aria-hidden="true" />
      </div>
      {(title || subtitle) && (
        <div className={cls.caption}>
          {title && <strong>{title}</strong>}
          {subtitle && <span>{subtitle}</span>}
        </div>
      )}
    </div>
  );
}
