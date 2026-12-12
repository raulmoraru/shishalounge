'use client';
import { Suspense, memo, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, Loader, PerformanceMonitor, useProgress } from '@react-three/drei';
import * as THREE from 'three';
import CameraRig from './CameraRig';
import RoomEnvironment from './models/RoomEnvironment';
import AvatarPlaceholder from './models/AvatarPlaceholder';
import ShishaPlaceholder from './models/ShishaPlaceholder';
import LaptopPlaceholder from './models/LaptopPlaceholder';
import Cats from './cats/Cats';
import { usePortfolioStore } from '@/store/usePortfolioStore';
import { useQuality, type Quality } from '@/store/useQuality';
import Tier from './Tier';

/** Per tier: frame-rate cap, resolution range, shadow map size and how often it is redrawn (every Nth frame, 0 = never). */
const TIER: Record<Quality, { fps: number; dprMax: number; dprMin: number; shadowSize: number; shadowEvery: number }> = {
  high: { fps: 60, dprMax: 1.75, dprMin: 1, shadowSize: 1024, shadowEvery: 1 },
  medium: { fps: 60, dprMax: 1.25, dprMin: 0.85, shadowSize: 512, shadowEvery: 2 },
  low: { fps: 30, dprMax: 1, dprMin: 0.7, shadowSize: 0, shadowEvery: 0 },
};
const deviceDpr = () => (typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1);

/**
 * The render loop. The canvas runs with frameloop "never" and this drives it with advance() at the tier's frame-rate cap
 * instead of the display's refresh rate: a 120 Hz screen no longer renders twice the frames anyone can use, and Lite
 * holds a steady 30. Paused while a dialog covers the room. (Calling invalidate() from our own rAF in "demand" mode lags a frame and halves the rate.)
 */
function FrameLoop({ fps }: { fps: number }) {
  const advance = useThree((s) => s.advance);
  const get = useThree((s) => s.get);
  useEffect(() => {
    // continue from the scene clock: restarting at 0 (on a tier / fps change) would hand every useFrame a large negative delta
    let raf = 0, last = -1, elapsed = get().clock.elapsedTime;
    const step = 1000 / fps;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      // a dialog covers the whole room (dimmed backdrop): hold the last frame instead of rendering behind it
      if (usePortfolioStore.getState().activeModal !== 'none') { last = now; return; }
      if (last < 0) last = now - step;
      const gap = now - last;
      // 2 ms of slack so a 60 Hz display at a 60 cap never skips a vsync on jitter
      if (gap < step - 2) return;
      // keep the cadence unless we fell far behind (tab hidden, long task)
      last = gap < step * 2 ? last + step : now;
      // scene time advances by the real gap, capped so a hidden tab doesn't fast-forward animations on return
      elapsed += Math.min(gap, 100) / 1000;
      advance(elapsed);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [fps, advance, get]);
  return null;
}

/** Shadows are redrawn every frame on high, every other frame on medium (half the shadow pass for a barely visible lag). */
function ShadowThrottle({ every }: { every: number }) {
  const gl = useThree((s) => s.gl);
  const n = useRef(0);
  useEffect(() => {
    gl.shadowMap.autoUpdate = every === 1;
    gl.shadowMap.needsUpdate = true;
    return () => { gl.shadowMap.autoUpdate = true; };
  }, [gl, every]);
  useFrame(() => {
    if (every > 1 && ++n.current % every === 0) gl.shadowMap.needsUpdate = true;
  });
  return null;
}

/** Mirrors asset-loading progress into the app store for the view-switch overlay (which must not import drei itself). */
function ProgressBridge() {
  const progress = useProgress((p) => p.progress);
  const active = useProgress((p) => p.active);
  useEffect(() => { usePortfolioStore.setState({ loadProgress: { progress, active } }); }, [progress, active]);
  return null;
}

/** Flags the scene as ready once every asset is in and a few frames have been drawn (the view-switch overlay waits on it). */
function ReadySignal() {
  const frames = useRef(0);
  const active = useProgress((p) => p.active);
  useFrame(() => {
    if (active || frames.current > 3) return;
    if (++frames.current > 3) usePortfolioStore.getState().setSceneReady(true);
  });
  useEffect(() => () => usePortfolioStore.getState().setSceneReady(false), []);
  return null;
}

/**
 * Holds the render loop until every asset has mounted, then compiles all shaders with compileAsync (KHR_parallel_shader_compile).
 * Without this the first frame compiles them synchronously: a ~4 s freeze of the whole page (overlay animations included).
 */
function Precompile({ onDone }: { onDone: () => void }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const active = useProgress((p) => p.active);
  const started = useRef(false);
  useEffect(() => {
    if (active || started.current) return;
    started.current = true;
    // a beat for the separately-suspended models (avatar, shisha) to attach once their cached GLBs resolve
    const t = setTimeout(() => {
      gl.compileAsync(scene, camera).catch(() => {}).finally(onDone);
    }, 150);
    return () => clearTimeout(t);
  }, [active, gl, scene, camera, onDone]);
  return null;
}

/**
 * Adaptive resolution: starts at the tier's best, a sustained low frame rate steps it down, and once it is at the tier's
 * floor the tier itself drops (auto mode). The scene's React tree is memoised, so a change only re-renders the canvas shell.
 */
function AdaptiveResolution({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const tier = useQuality((s) => s.tier);
  const cfg = TIER[tier];
  const dpr = useRef(value);
  dpr.current = value;
  const lastChange = useRef(0);
  const apply = (v: number) => { dpr.current = v; onChange(v); };
  useEffect(() => { apply(Math.min(Math.max(dpr.current, cfg.dprMin), cfg.dprMax, deviceDpr())); lastChange.current = performance.now(); }, [cfg]); // eslint-disable-line react-hooks/exhaustive-deps
  const settled = () => {
    const now = performance.now();
    if (now - lastChange.current < 4000) return false; // let a change settle (and its shaders compile) before judging again
    lastChange.current = now;
    return true;
  };
  return (
    <PerformanceMonitor
      bounds={() => (cfg.fps <= 30 ? [22, 29] : [40, 57])} flipflops={6}
      onDecline={() => {
        if (!settled()) return;
        if (dpr.current > cfg.dprMin + 0.01) apply(Math.max(cfg.dprMin, dpr.current - 0.25));
        else useQuality.getState().degrade();
      }}
      onIncline={() => { if (dpr.current < Math.min(cfg.dprMax, deviceDpr()) - 0.01 && settled()) apply(Math.min(cfg.dprMax, deviceDpr(), dpr.current + 0.25)); }}
    />
  );
}

/** Everything in the room. Memoised: tier and resolution changes reach the parts that care through their own hooks. */
const SceneContent = memo(function SceneContent({ onReady }: { onReady: () => void }) {
  return (
    <Suspense fallback={null}>
      <Environment resolution={128} environmentIntensity={0.4}>
        <Lightformer form="rect" intensity={2.5} color="#ffb36b" position={[0, 4, 4]} scale={[10, 2, 1]} />
        <Lightformer form="rect" intensity={2} color="#2dd4bf" position={[-5, 1.5, 1]} rotation-y={Math.PI / 2} scale={[6, 2, 1]} />
        <Lightformer form="rect" intensity={1.6} color="#a855f7" position={[5, 2, -1]} rotation-y={-Math.PI / 2} scale={[6, 3, 1]} />
      </Environment>
      <CameraRig />
      <RoomEnvironment />
      {/* own boundaries: a model loading must not hide (and unmount the Html of) its siblings */}
      <Suspense fallback={null}><AvatarPlaceholder /></Suspense>
      <Suspense fallback={null}><ShishaPlaceholder /></Suspense>
      <LaptopPlaceholder />
      <Cats />
      <ReadySignal />
      <Precompile onDone={onReady} />
    </Suspense>
  );
});

export default function SceneCanvas() {
  const [running, setRunning] = useState(false);
  const [startLoop] = useState(() => () => setRunning(true));
  const transitioning = usePortfolioStore((s) => s.viewTransition !== null);
  const tier = useQuality((s) => s.tier);
  const cfg = TIER[tier];
  // anti-aliasing is fixed when the WebGL context is created: decided once, from the tier at mount
  const [antialias] = useState(() => { useQuality.getState().init(); return useQuality.getState().tier === 'high'; });
  const [dpr, setDpr] = useState(() => Math.min(deviceDpr(), TIER[useQuality.getState().tier].dprMax));
  return (
    <div className="absolute inset-0">
      <Canvas
        frameloop="never"
        dpr={dpr}
        // zoomed in on something: a click on empty space (walls, floor, furniture without an action) goes back to the lounge.
        // R3F only reports a miss for a real click (pointer moved <= 2 px), so orbiting with a drag never triggers it, and
        // clicks on 3D HTML (the laptop screen) don't count: they don't land on the canvas itself.
        onPointerMissed={(e) => {
          const s = usePortfolioStore.getState();
          if (s.cameraTarget !== 'lounge' && (e.target as HTMLElement | null)?.tagName === 'CANVAS') s.resetView();
        }}
        shadows
        camera={{ fov: 45, position: [0.7, 1.3, 2.5], near: 0.1, far: 60 }}
        gl={{ antialias, powerPreference: 'high-performance', stencil: false, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.15 }}
      >
        <AdaptiveResolution value={dpr} onChange={setDpr} />
        <ProgressBridge />
        {running && <FrameLoop fps={cfg.fps} />}
        <ShadowThrottle every={cfg.shadowEvery} />
        <color attach="background" args={['#130e1f']} />
        <fog attach="fog" args={['#130e1f', 9, 24]} />
        {/* Lite drops the accent lights: a little more ambient keeps the room from going murky */}
        <ambientLight intensity={tier === 'low' ? 0.8 : tier === 'medium' ? 0.62 : 0.55} color="#b8a5ff" />
        <hemisphereLight args={['#9b8cff', '#3a2418', 0.6]} />
        {/* keyed by map size: three only allocates the shadow map once per light */}
        <directionalLight
          key={cfg.shadowSize} position={[-3, 5, 4]} intensity={0.5} color="#a78bfa"
          castShadow={cfg.shadowSize > 0} shadow-mapSize={[cfg.shadowSize || 512, cfg.shadowSize || 512]}
        />
        <directionalLight position={[2, 4, 6]} intensity={0.55} color="#ffd9b0" />
        {/* the shisha's own coal light covers this corner on lower tiers */}
        <Tier min="high"><pointLight position={[-1.25, 1.7, 0.7]} intensity={2.2} distance={4} color="#ff6a00" /></Tier>
        <Tier min="medium"><pointLight position={[0.65, 1.0, 1.7]} intensity={1.4} distance={3} color="#38bdf8" /></Tier>
        <SceneContent onReady={startLoop} />
      </Canvas>
      {/* DOM loader: a 3D <Html> fallback unmounts during render and trips a React dev warning */}
      {/* during a 3D/2D switch the transition overlay shows progress itself */}
      {!transitioning && <Loader containerStyles={{ background: '#130e1f' }} barStyles={{ background: '#2dd4bf' }} dataStyles={{ color: '#94a3b8', fontSize: '12px' }} dataInterpolation={(p) => `Lighting the coals… ${p.toFixed(0)}%`} />}
    </div>
  );
}
