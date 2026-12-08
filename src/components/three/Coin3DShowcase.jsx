import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

function createCoinTextures() {
  const size = 256;
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext("2d");

  const grad = ctx.createRadialGradient(90, 76, 18, 128, 128, 128);
  grad.addColorStop(0, "#fef08a");
  grad.addColorStop(0.45, "#f59e0b");
  grad.addColorStop(0.82, "#b45309");
  grad.addColorStop(1, "#6d28d9");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = "rgba(254, 243, 199, 0.72)";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(128, 128, 106, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "rgba(139, 92, 246, 0.45)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(128, 128, 94, 0, Math.PI * 2);
  ctx.stroke();

  ctx.font = "bold 124px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(59, 7, 100, 0.55)";
  ctx.fillText("M", 131, 136);
  ctx.fillStyle = "#fef9c3";
  ctx.fillText("M", 128, 132);

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext("2d");
  bctx.fillStyle = "#808080";
  bctx.fillRect(0, 0, size, size);
  bctx.strokeStyle = "#ffffff";
  bctx.lineWidth = 8;
  bctx.beginPath();
  bctx.arc(128, 128, 106, 0, Math.PI * 2);
  bctx.stroke();
  bctx.font = "bold 124px Arial, sans-serif";
  bctx.textAlign = "center";
  bctx.textBaseline = "middle";
  bctx.fillStyle = "#ffffff";
  bctx.fillText("M", 128, 132);

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.needsUpdate = true;

  return { colorMap, bumpMap };
}

function MertsCoinMesh({ hovered, spinImpulse }) {
  const groupRef = useRef(null);
  const velocityRef = useRef(0.95);
  const lastImpulseRef = useRef(spinImpulse);
  const { colorMap, bumpMap } = useMemo(() => createCoinTextures(), []);

  useEffect(() => () => {
    colorMap.dispose();
    bumpMap.dispose();
  }, [colorMap, bumpMap]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (spinImpulse !== lastImpulseRef.current) {
      lastImpulseRef.current = spinImpulse;
      velocityRef.current = Math.min(velocityRef.current + 8.5, 16);
    }

    const target = hovered ? 2.8 : 0.95;
    velocityRef.current = THREE.MathUtils.lerp(velocityRef.current, target, dt * 3.5);

    if (groupRef.current) {
      groupRef.current.rotation.y += velocityRef.current * dt;
      groupRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 1.6) * 0.12;
    }
  });

  return (
    <group ref={groupRef}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[1.08, 1.08, 0.2, 48]} />
        <meshStandardMaterial color="#d97706" emissive="#4c1d95" emissiveIntensity={0.22} metalness={0.86} roughness={0.24} />
      </mesh>
      <mesh position={[0, 0, 0.09]}>
        <torusGeometry args={[1.05, 0.055, 16, 48]} />
        <meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0, -0.09]}>
        <torusGeometry args={[1.05, 0.055, 16, 48]} />
        <meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0, 0.105]}>
        <circleGeometry args={[1.01, 48]} />
        <meshStandardMaterial map={colorMap} bumpMap={bumpMap} bumpScale={0.04} metalness={0.82} roughness={0.22} />
      </mesh>
      <mesh position={[0, 0, -0.105]} rotation={[0, Math.PI, 0]}>
        <circleGeometry args={[1.01, 48]} />
        <meshStandardMaterial map={colorMap} bumpMap={bumpMap} bumpScale={0.04} metalness={0.82} roughness={0.22} />
      </mesh>
    </group>
  );
}

export default function Coin3DShowcase({ hovered = false, spinImpulse = 0, onContextLost }) {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 0, 3.3], fov: 38 }}
      gl={{ alpha: true, antialias: true }}
      style={{ width: "100%", height: "100%", background: "transparent" }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener("webglcontextlost", (event) => {
          event.preventDefault();
          onContextLost?.();
        });
      }}
    >
      <ambientLight intensity={0.65} color="#fef3c7" />
      <directionalLight position={[3, 4, 5]} intensity={2.1} color="#fde68a" />
      <pointLight position={[-3, -2, 3]} intensity={2.4} color="#a855f7" />
      <MertsCoinMesh hovered={hovered} spinImpulse={spinImpulse} />
    </Canvas>
  );
}
