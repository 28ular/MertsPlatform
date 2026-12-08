import { useEffect, useRef } from "react";
import cls from "./tilt3d.module.scss";

function isTiltDisabled(disabled) {
  if (disabled || typeof window === "undefined") return true;
  if (window.matchMedia("(pointer: coarse)").matches) return true;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return true;
  return false;
}

export function Tilt3DCard({
  as: Tag = "div",
  className = "",
  style,
  children,
  maxTilt = 6,
  disabled = false,
  onPointerMove,
  onPointerLeave,
  onPointerCancel,
  ...rest
}) {
  const cardRef = useRef(null);
  const rafRef = useRef(0);

  useEffect(() => () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
  }, []);

  function resetTilt() {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    const el = cardRef.current;
    if (!el) return;
    el.style.setProperty("--tilt-rx", "0deg");
    el.style.setProperty("--tilt-ry", "0deg");
    el.style.setProperty("--glare-opacity", "0");
  }

  function handlePointerMove(event) {
    onPointerMove?.(event);
    if (event.pointerType === "touch" || isTiltDisabled(disabled)) return;
    const el = cardRef.current;
    if (!el) return;

    const { clientX, clientY } = event;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = 0;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      const py = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
      const rx = (0.5 - py) * (maxTilt * 2);
      const ry = (px - 0.5) * (maxTilt * 2);
      el.style.setProperty("--tilt-rx", `${rx.toFixed(2)}deg`);
      el.style.setProperty("--tilt-ry", `${ry.toFixed(2)}deg`);
      el.style.setProperty("--glare-x", `${(px * 100).toFixed(1)}%`);
      el.style.setProperty("--glare-y", `${(py * 100).toFixed(1)}%`);
      el.style.setProperty("--glare-opacity", "1");
    });
  }

  function handlePointerLeave(event) {
    onPointerLeave?.(event);
    resetTilt();
  }

  function handlePointerCancel(event) {
    onPointerCancel?.(event);
    resetTilt();
  }

  return (
    <Tag
      ref={cardRef}
      className={[cls.tiltCard, className].filter(Boolean).join(" ")}
      style={style}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerCancel={handlePointerCancel}
      {...rest}
    >
      {children}
    </Tag>
  );
}
