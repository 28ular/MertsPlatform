/* eslint-disable react-refresh/only-export-components */
import { useEffect, useMemo, useRef } from "react";
import { animate, motion, useReducedMotion } from "framer-motion";

export const MOTION_EASE = [0.22, 1, 0.36, 1];
export const TAP_SCALE = { scale: 0.98 };
export const TAB_SPRING = { type: "spring", stiffness: 420, damping: 32 };

const MOTION_TAGS = {
  div: motion.div,
  li: motion.li,
  tr: motion.tr,
  article: motion.article,
};

export function StaggerItem({ index = 0, children, className, style, as = "div", ...rest }) {
  const Component = MOTION_TAGS[as] || motion.div;
  return (
    <Component
      className={className}
      style={style}
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: 0.24, delay: Math.min(index, 12) * 0.045, ease: MOTION_EASE }}
      {...rest}
    >
      {children}
    </Component>
  );
}

export function AnimatedNumber({ value, suffix = "", maximumFractionDigits = 0 }) {
  const reducedMotion = useReducedMotion();
  const spanRef = useRef(null);
  const prevRef = useRef(0);
  const formatter = useMemo(
    () => new Intl.NumberFormat("ru-RU", { maximumFractionDigits }),
    [maximumFractionDigits],
  );
  const isNumeric = typeof value === "number" && Number.isFinite(value);

  useEffect(() => {
    if (!isNumeric) return undefined;
    const node = spanRef.current;
    if (!node) return undefined;

    if (reducedMotion) {
      prevRef.current = value;
      node.textContent = formatter.format(value) + suffix;
      return undefined;
    }

    const from = prevRef.current;
    const controls = animate(from, value, {
      duration: 0.55,
      ease: MOTION_EASE,
      onUpdate(latest) {
        const display = maximumFractionDigits > 0 ? latest : Math.round(latest);
        node.textContent = formatter.format(display) + suffix;
      },
      onComplete() {
        prevRef.current = value;
        node.textContent = formatter.format(value) + suffix;
      },
    });

    return () => controls.stop();
  }, [isNumeric, value, suffix, formatter, maximumFractionDigits, reducedMotion]);

  if (!isNumeric) {
    return <span>{value ?? "—"}</span>;
  }

  return (
    <span ref={spanRef} style={{ fontVariantNumeric: "tabular-nums" }}>
      {formatter.format(value) + suffix}
    </span>
  );
}
