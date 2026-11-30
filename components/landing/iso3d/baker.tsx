"use client";

/**
 * Offline-quality renders of the isometric rooms, produced in the browser with a GPU path tracer
 * (three-gpu-pathtracer): true global illumination, soft area shadows, colour bleeding and glossy
 * reflections — the same light transport an offline renderer uses. Dev-only: /dev/bake writes the
 * results to public/renders/<scene>.webp, which the landing cards display.
 */
import { Environment } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import * as THREE from "three";
import { WebGLPathTracer } from "three-gpu-pathtracer";
import { HDRI } from "./kit";
import { SCENES3D, type Scene3DKey } from "./scenes";

export const BAKE_W = 1200;
export const BAKE_H = 900;

function Rig() {
  const { camera } = useThree();
  useLayoutEffect(() => {
    const cam = camera as THREE.OrthographicCamera;
    cam.position.set(10, 8.6, 10);
    cam.lookAt(0, 0.55, 0);
    cam.zoom = Math.min(BAKE_W / 7.9, BAKE_H / 6.1);
    cam.updateProjectionMatrix();
  }, [camera]);
  return null;
}

function Tracer({ samples, onProgress, onDone }: { samples: number; onProgress: (n: number) => void; onDone: (dataUrl: string) => void }) {
  const { gl, scene, camera } = useThree();
  const pt = useRef<WebGLPathTracer | null>(null);
  const done = useRef(false);

  useEffect(() => {
    let alive = true;
    scene.background = new THREE.Color("#ffffff");
    const tracer = new WebGLPathTracer(gl);
    tracer.bounces = 5;
    tracer.transmissiveBounces = 4;
    tracer.filterGlossyFactor = 0.5;
    tracer.minSamples = 1;
    tracer.renderDelay = 0;
    tracer.fadeDuration = 0;
    tracer.dynamicLowRes = false;
    tracer.tiles.set(1, 1);
    const start = () => {
      if (!alive || pt.current) return;
      try {
        scene.updateMatrixWorld(true);
        camera.updateMatrixWorld(true);
        tracer.setScene(scene, camera);
        pt.current = tracer;
      } catch (e) {
        console.error("[bake] setScene failed", e instanceof Error ? `${e.message}\n${e.stack}` : String(e));
      }
    };
    // Wait for shaders/textures to be GPU-ready, but never longer than 3 s (background tabs throttle the poll).
    Promise.race([gl.compileAsync(scene, camera), new Promise((r) => setTimeout(r, 3000))]).then(start, start);
    return () => {
      alive = false;
      tracer.dispose?.();
    };
  }, [gl, scene, camera]);

  // Priority 1 takes over rendering from R3F: every frame adds one path-traced sample.
  useFrame(() => {
    const tracer = pt.current;
    if (!tracer || done.current) return;
    tracer.renderSample();
    onProgress(Math.floor(tracer.samples));
    if (tracer.samples >= samples) {
      done.current = true;
      // Composite onto white (empty pixels are transparent) and encode.
      const out = document.createElement("canvas");
      out.width = gl.domElement.width;
      out.height = gl.domElement.height;
      const ctx = out.getContext("2d")!;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, out.width, out.height);
      ctx.drawImage(gl.domElement, 0, 0);
      onDone(out.toDataURL("image/webp", 0.9));
    }
  }, 1);
  return null;
}

export function BakeCanvas({ scene, samples = 320, onProgress, onDone }: { scene: Scene3DKey; samples?: number; onProgress: (n: number) => void; onDone: (dataUrl: string) => void }) {
  const Scene = SCENES3D[scene];
  return (
    <Canvas
      orthographic
      frameloop="always"
      dpr={1}
      style={{ width: BAKE_W, height: BAKE_H }}
      gl={{ antialias: false, preserveDrawingBuffer: true, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1.0 }}
      camera={{ near: 0.1, far: 100, position: [10, 8.6, 10], zoom: 100 }}
    >
      <Rig />
      {/* Key light: a large warm soft-box above the open corner gives long, soft, directional shadows. */}
      <rectAreaLight position={[3.5, 6.5, 5]} rotation={[-Math.PI / 2.6, Math.PI / 5, 0]} width={6} height={6} intensity={3.2} color="#fff3e2" />
      <Suspense fallback={null}>
        <Environment files={HDRI} environmentIntensity={0.85} />
        <Scene />
        <Tracer samples={samples} onProgress={onProgress} onDone={onDone} />
      </Suspense>
    </Canvas>
  );
}

/** Drives /dev/bake: renders each requested scene in turn and uploads the result. */
export function BakeRunner({ scenes, samples }: { scenes: Scene3DKey[]; samples: number }) {
  const [i, setI] = useState(0);
  const [progress, setProgress] = useState(0);
  const [log, setLog] = useState<string[]>([]);
  const started = useRef(0);
  useEffect(() => {
    started.current = performance.now();
  }, []);
  const scene = scenes[i];

  const save = async (dataUrl: string) => {
    const res = await fetch("/api/dev/bake", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ scene, dataUrl }) });
    const secs = ((performance.now() - started.current) / 1000).toFixed(0);
    setLog((l) => [...l, `${scene}: ${res.ok ? "saved" : `failed (${res.status})`} in ${secs}s`]);
    started.current = performance.now();
    setProgress(0);
    setI((x) => x + 1);
  };

  return (
    <div className="space-y-4">
      <p className="text-sm" id="bake-status">
        {scene ? `Rendering ${scene} (${i + 1}/${scenes.length}) — ${progress}/${samples} samples` : `All ${scenes.length} renders done.`}
      </p>
      <ul className="text-xs text-muted" id="bake-log">
        {log.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
      {scene && (
        <div className="inline-block overflow-hidden rounded-[12px] bg-white" style={{ width: BAKE_W, height: BAKE_H }}>
          <BakeCanvas key={scene} scene={scene} samples={samples} onProgress={setProgress} onDone={save} />
        </div>
      )}
    </div>
  );
}
