import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Sparkles } from "@react-three/drei";
import * as THREE from "three";

function MertsCrystalCore() {
  const rootRef = useRef(null);
  const crystalRef = useRef(null);
  const cageRef = useRef(null);
  const ring1Ref = useRef(null);
  const ring2Ref = useRef(null);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    if (rootRef.current) {
      rootRef.current.position.y = Math.sin(t * 1.4) * 0.14;
      const targetX = -state.pointer.y * 0.32;
      const targetY = state.pointer.x * 0.42;
      rootRef.current.rotation.x = THREE.MathUtils.lerp(rootRef.current.rotation.x, targetX, dt * 4);
      rootRef.current.rotation.y = THREE.MathUtils.lerp(rootRef.current.rotation.y, targetY, dt * 4);
    }

    if (crystalRef.current) {
      crystalRef.current.rotation.y += dt * 0.52;
      crystalRef.current.rotation.x += dt * 0.22;
    }

    if (cageRef.current) {
      cageRef.current.rotation.y -= dt * 0.34;
      cageRef.current.rotation.z += dt * 0.18;
    }

    if (ring1Ref.current) {
      ring1Ref.current.rotation.z += dt * 0.55;
    }

    if (ring2Ref.current) {
      ring2Ref.current.rotation.z -= dt * 0.42;
    }
  });

  return (
    <group ref={rootRef}>
      <mesh ref={crystalRef}>
        <icosahedronGeometry args={[1.05, 0]} />
        <meshPhysicalMaterial
          color="#8b5cf6"
          emissive="#4c1d95"
          emissiveIntensity={0.48}
          roughness={0.18}
          metalness={0.65}
          clearcoat={0.9}
          clearcoatRoughness={0.15}
          flatShading
        />
      </mesh>

      <mesh ref={cageRef}>
        <icosahedronGeometry args={[1.26, 0]} />
        <meshBasicMaterial color="#c4b5fd" wireframe transparent opacity={0.32} />
      </mesh>

      <mesh>
        <octahedronGeometry args={[0.46, 0]} />
        <meshBasicMaterial color="#ede9fe" transparent opacity={0.72} />
      </mesh>

      <group ref={ring1Ref} rotation={[Math.PI / 3, 0.32, 0]}>
        <mesh>
          <torusGeometry args={[1.68, 0.028, 16, 72]} />
          <meshStandardMaterial
            color="#a78bfa"
            emissive="#6d28d9"
            emissiveIntensity={0.65}
            metalness={0.75}
            roughness={0.22}
          />
        </mesh>
        <mesh position={[1.68, 0, 0]}>
          <sphereGeometry args={[0.075, 16, 16]} />
          <meshStandardMaterial color="#f5f3ff" emissive="#c4b5fd" emissiveIntensity={1.2} />
        </mesh>
      </group>

      <group ref={ring2Ref} rotation={[-Math.PI / 4, -0.48, 0.4]}>
        <mesh>
          <torusGeometry args={[1.96, 0.018, 16, 72]} />
          <meshStandardMaterial
            color="#c4b5fd"
            emissive="#8b5cf6"
            emissiveIntensity={0.55}
            metalness={0.7}
            roughness={0.25}
          />
        </mesh>
        <mesh position={[-1.96, 0, 0]}>
          <sphereGeometry args={[0.065, 16, 16]} />
          <meshStandardMaterial color="#fde68a" emissive="#8b5cf6" emissiveIntensity={0.9} />
        </mesh>
      </group>
    </group>
  );
}

export default function HeroMertsScene({ onContextLost }) {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 0, 5.2], fov: 42 }}
      gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
      style={{ width: "100%", height: "100%", background: "transparent" }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener("webglcontextlost", (event) => {
          event.preventDefault();
          onContextLost?.();
        });
      }}
    >
      <ambientLight intensity={0.5} color="#e9d5ff" />
      <directionalLight position={[4, 5, 5]} intensity={1.8} color="#f5f3ff" />
      <pointLight position={[-4, -2, 3]} intensity={2.5} color="#8b5cf6" />
      <pointLight position={[3, -3, -2]} intensity={1.8} color="#6d28d9" />
      <MertsCrystalCore />
      <Sparkles count={42} scale={4.2} size={2.2} speed={0.35} opacity={0.75} color="#c4b5fd" />
      <OrbitControls
        enableZoom={false}
        enablePan={false}
        enableDamping
        dampingFactor={0.07}
        rotateSpeed={0.75}
      />
    </Canvas>
  );
}
