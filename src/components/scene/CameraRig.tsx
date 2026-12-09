'use client';
import { useEffect, useRef, type ComponentRef } from 'react';
import { CameraControls } from '@react-three/drei';
import { Box3, Vector3 } from 'three';
import { useThree } from '@react-three/fiber';
import { usePortfolioStore, type CameraTarget } from '@/store/usePortfolioStore';

type Pose = [number, number, number, number, number, number]; // pos xyz, target xyz

function poseFor(target: CameraTarget, portrait: boolean): Pose {
  switch (target) {
    case 'laptop': return [0.95, 1.25, 2.7, 0.95, 0.8, 1.3];
    case 'shisha': return [-0.7, 1.3, 3.0, -1.25, 1.08, 0.7];
    case 'poster': return [0, 1.9, 2.6, 0, 1.9, -1.27];
    default: return portrait ? [0, 1.6, 8.8, 0, 0.9 - 0.35, 0.3] : [0.7, 1.3, 2.5, 0.18, 0.9, 0.06];
  }
}

export default function CameraRig() {
  const ref = useRef<ComponentRef<typeof CameraControls>>(null);
  const size = useThree((s) => s.size);
  const portrait = size.width < size.height;
  const target = usePortfolioStore((s) => s.cameraTarget);
  const resetView = usePortfolioStore((s) => s.resetView);
  const viewNonce = usePortfolioStore((s) => s.viewNonce);

  const first = useRef(true);
  useEffect(() => {
    // first render snaps straight to the lounge framing (no intro swoop); later changes animate
    ref.current?.setLookAt(...poseFor(target, portrait), !first.current);
    first.current = false;
  }, [target, portrait, viewNonce]);

  // keep the camera inside the room so the walls are always in view, never the void around it
  useEffect(() => {
    ref.current?.setBoundary(portrait
      ? new Box3(new Vector3(-3.8, 0.35, -1.0), new Vector3(3.8, 3.7, 9.4))
      : new Box3(new Vector3(-3.5, 0.35, -0.9), new Vector3(3.5, 3.6, 5.6)));
  }, [portrait]);

  useEffect(() => {
    // Esc re-frames the lounge, also after a manual orbit (the nonce re-runs the framing effect above)
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') resetView(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [resetView]);

  return (
    <CameraControls
      ref={ref}
      makeDefault
      minPolarAngle={Math.PI * 0.25}
      maxPolarAngle={Math.PI * 0.52}
      minAzimuthAngle={-0.8}
      maxAzimuthAngle={0.8}
      minDistance={1.2}
      maxDistance={portrait ? 10 : 5.2}
      dollySpeed={0.4}
      smoothTime={0.45}
    />
  );
}
