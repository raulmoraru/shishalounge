'use client';
import { Suspense, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer, Loader, PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import CameraRig from './CameraRig';
import RoomEnvironment from './models/RoomEnvironment';
import AvatarPlaceholder from './models/AvatarPlaceholder';
import ShishaPlaceholder from './models/ShishaPlaceholder';
import LaptopPlaceholder from './models/LaptopPlaceholder';
import { usePortfolioStore } from '@/store/usePortfolioStore';

export default function SceneCanvas() {
  // adaptive resolution: full sharpness by default; only steps down toward 1x if the frame rate stays very low
  const [dpr, setDpr] = useState(() => (typeof window === 'undefined' ? 1.5 : Math.min(window.devicePixelRatio || 1, 2)));
  return (
    <div className="absolute inset-0">
      <Canvas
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
        gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.15 }}
      >
        <PerformanceMonitor bounds={() => [30, 60]} flipflops={4} onDecline={() => setDpr((d) => Math.max(1, d - 0.25))} onIncline={() => setDpr((d) => Math.min(Math.min(typeof window === 'undefined' ? 2 : window.devicePixelRatio || 1, 2), d + 0.25))} />
        <color attach="background" args={['#130e1f']} />
        <fog attach="fog" args={['#130e1f', 9, 24]} />
        <ambientLight intensity={0.55} color="#b8a5ff" />
        <hemisphereLight args={['#9b8cff', '#3a2418', 0.6]} />
        <directionalLight position={[-3, 5, 4]} intensity={0.5} color="#a78bfa" castShadow shadow-mapSize={[1024, 1024]} />
        <directionalLight position={[2, 4, 6]} intensity={0.55} color="#ffd9b0" />
        <pointLight position={[-1.25, 1.7, 0.7]} intensity={2.2} distance={4} color="#ff6a00" />
        <pointLight position={[0.65, 1.0, 1.7]} intensity={1.4} distance={3} color="#38bdf8" />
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
        </Suspense>
      </Canvas>
      {/* DOM loader: a 3D <Html> fallback unmounts during render and trips a React dev warning */}
      <Loader containerStyles={{ background: '#130e1f' }} barStyles={{ background: '#2dd4bf' }} dataStyles={{ color: '#94a3b8', fontSize: '12px' }} dataInterpolation={(p) => `Lighting the coals… ${p.toFixed(0)}%`} />
    </div>
  );
}
