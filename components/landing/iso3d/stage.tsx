"use client";

import { ContactShadows, Environment } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { EffectComposer, N8AO, SMAA } from "@react-three/postprocessing";
import { Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import * as THREE from "three";
import { HDRI } from "./kit";
import { SCENES3D, type Scene3DKey } from "./scenes";

/** Fits the orthographic camera to the canvas and aims it at the room's open corner. */
function Rig() {
  const { camera, size } = useThree();
  useLayoutEffect(() => {
    const cam = camera as THREE.OrthographicCamera;
    cam.position.set(10, 8.6, 10);
    cam.lookAt(0, 0.55, 0);
    cam.zoom = Math.min(size.width / 6.7, size.height / 5.3);
    cam.updateProjectionMatrix();
  }, [camera, size]);
  return null;
}

/** Entrance + hover animation, rendering on demand only while something is moving. */
function Turntable({ hover, started, children }: { hover: boolean; started: boolean; children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null);
  const born = useRef(0);
  const { invalidate } = useThree();
  useEffect(() => invalidate(), [hover, started, invalidate]);
  useFrame((state, dt) => {
    const grp = g.current;
    if (!grp) return;
    if (started) born.current = Math.min(1, born.current + Math.min(dt, 0.05) * 1.4);
    const e = 1 - Math.pow(1 - born.current, 3);
    const targetRot = hover ? 0.22 : 0;
    const lift = hover ? 0.18 : 0;
    grp.rotation.y = THREE.MathUtils.damp(grp.rotation.y, targetRot, 5, dt);
    grp.userData.lift = THREE.MathUtils.damp(grp.userData.lift ?? 0, lift, 5, dt);
    grp.position.y = grp.userData.lift - (1 - e) * 0.5;
    grp.scale.setScalar(0.92 + 0.08 * e);
    const moving = (started && born.current < 1) || Math.abs(grp.rotation.y - targetRot) > 0.0005 || Math.abs(grp.userData.lift - lift) > 0.0005;
    if (moving) state.invalidate();
  });
  return <group ref={g}>{children}</group>;
}

/**
 * Compiles every shader up-front (three compiles asynchronously and skips unfinished objects,
 * which a demand-driven canvas would never repaint), then reveals the room.
 */
function Ready({ onReady }: { onReady: () => void }) {
  const { gl, scene, camera, invalidate } = useThree();
  useEffect(() => {
    let alive = true;
    const done = () => {
      if (!alive) return;
      onReady();
      // repaint for a moment in case textures finish uploading after compile
      let n = 0;
      const id = setInterval(() => {
        invalidate();
        if (++n > 20) clearInterval(id);
      }, 100);
    };
    gl.compileAsync(scene, camera).then(done, done);
    return () => {
      alive = false;
    };
  }, [gl, scene, camera, invalidate, onReady]);
  return null;
}

export default function Stage({ scene, hover }: { scene: Scene3DKey; hover: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);
  const Scene = SCENES3D[scene];
  const markReady = useCallback(() => setReady(true), []);

  // Mount the WebGL canvas only once the card approaches the viewport.
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e?.isIntersecting && setVisible(true), { rootMargin: "300px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={host} className="relative h-full w-full">
      {!ready && (
        <div className="absolute inset-0 grid place-items-center">
          <div className="h-[62%] w-[62%] animate-pulse rounded-[36px] bg-gradient-to-br from-[#efe9e1] to-[#e2d9cc]" style={{ transform: "scaleY(0.58) rotate(45deg)" }} />
        </div>
      )}
      {visible && (
        <Canvas
          className="!absolute inset-0"
          orthographic
          shadows="soft"
          frameloop="demand"
          dpr={[1, 2]}
          gl={{ antialias: false, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1.05, powerPreference: "high-performance" }}
          camera={{ near: 0.1, far: 100, position: [10, 8.6, 10], zoom: 50 }}
          style={{ opacity: ready ? 1 : 0, transition: "opacity 500ms ease" }}
        >
          <Rig />
          <hemisphereLight args={["#fffaf2", "#d8cbb8", 0.4]} />
          <directionalLight
            position={[5.5, 9, 3.5]}
            intensity={2.6}
            color="#fff1dc"
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-bias={-0.0004}
            shadow-normalBias={0.03}
            shadow-radius={6}
            shadow-camera-left={-5}
            shadow-camera-right={5}
            shadow-camera-top={5}
            shadow-camera-bottom={-5}
          />
          <Suspense fallback={null}>
            <Environment files={HDRI} environmentIntensity={0.65} />
            <Turntable hover={hover} started={ready}>
              <Scene />
              <ContactShadows position={[0, 0.025, 0]} scale={5.2} resolution={512} blur={2.4} opacity={0.5} far={1.6} color="#3b2a1c" frames={1} />
            </Turntable>
            <EffectComposer multisampling={0} enableNormalPass={false}>
              <N8AO aoRadius={0.6} distanceFalloff={0.6} intensity={2.6} quality="medium" color="#3a2c20" halfRes={false} />
              <SMAA />
            </EffectComposer>
            <Ready onReady={markReady} />
          </Suspense>
        </Canvas>
      )}
    </div>
  );
}
