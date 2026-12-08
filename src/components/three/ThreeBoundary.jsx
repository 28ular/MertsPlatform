import { Component, Suspense, useCallback, useEffect, useState } from "react";
import cls from "./three.module.scss";

let webglSupportCache = null;

function canUseWebGL() {
  if (webglSupportCache !== null) return webglSupportCache;
  if (typeof window === "undefined" || typeof document === "undefined") {
    webglSupportCache = false;
    return false;
  }
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    if (!gl) {
      webglSupportCache = false;
      return false;
    }
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    webglSupportCache = true;
    return true;
  } catch {
    webglSupportCache = false;
    return false;
  }
}

function useCanRender3D() {
  const [allowed, setAllowed] = useState(() => {
    if (typeof window === "undefined") return false;
    return canUseWebGL() && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setAllowed(canUseWebGL() && !mq.matches);
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return allowed;
}

class ThreeErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    // WebGL/lazy fallback is rendered automatically.
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export function ThreeStage({ fallback, children, className = "" }) {
  const canRender3D = useCanRender3D();
  const [contextLost, setContextLost] = useState(false);
  const handleContextLost = useCallback(() => setContextLost(true), []);

  if (!canRender3D || contextLost) {
    return <div className={[cls.stageWrap, className].filter(Boolean).join(" ")}>{fallback}</div>;
  }

  return (
    <div className={[cls.stageWrap, className].filter(Boolean).join(" ")}>
      <ThreeErrorBoundary fallback={fallback}>
        <Suspense fallback={fallback}>{children(handleContextLost)}</Suspense>
      </ThreeErrorBoundary>
    </div>
  );
}

export function HeroMertsFallback() {
  return (
    <div className={cls.heroFallback} data-testid="hero-3d-fallback" aria-hidden="true">
      <div className={cls.heroGlow} />
      <div className={cls.heroRingOuter} />
      <div className={cls.heroRingInner} />
      <div className={cls.heroCrystal}>
        <span>M</span>
      </div>
    </div>
  );
}

export function Coin3DFallback() {
  return (
    <div className={cls.coinFallback} data-testid="coin-3d-fallback" aria-hidden="true">
      <span>M</span>
    </div>
  );
}
