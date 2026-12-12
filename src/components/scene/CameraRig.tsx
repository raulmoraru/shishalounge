'use client';
import { useEffect, useMemo, useRef, type ComponentRef } from 'react';
import { CameraControls } from '@react-three/drei';
import { Box3, MathUtils, Vector3 } from 'three';
import { useThree } from '@react-three/fiber';
import { usePortfolioStore, type CameraTarget } from '@/store/usePortfolioStore';

type Pose = [number, number, number, number, number, number]; // pos xyz, target xyz

/**
 * The room's interior, from RoomEnvironment: side walls at x = ±4.2 (inner faces ±4.15), floor y = 0, ceiling y = 4.05,
 * back wall inner face z = -1.25, and the side walls end at z = 8.7 (the room is open towards +z, behind the camera).
 */
const ROOM = { x: 4.15, yMin: 0, yMax: 4.05, zBack: -1.25, zFront: 8.7 };
const INSET = 0.5;
/** Hard limit for the camera itself (camera-controls pulls it in along its view ray when an orbit or dolly would leave). */
const CAMERA_BOX = new Box3(
  new Vector3(-ROOM.x + INSET, ROOM.yMin + 0.45, ROOM.zBack + 0.05),
  new Vector3(ROOM.x - INSET, ROOM.yMax - INSET, ROOM.zFront - INSET),
);
/** Panning (right-drag / two-finger) keeps the orbit centre around the furniture, never at a wall. */
const TARGET_BOX = new Box3(new Vector3(-2.9, 0.3, -1.2), new Vector3(2.9, 2.6, 4.5));
const FOV = 45; // SceneCanvas camera
/** Half the width the lounge framing has to show: couch, shisha table and the coffee table. */
const LOUNGE_HALF_W = 1.75;

const halfHFov = (aspect: number) => Math.atan(Math.tan(MathUtils.degToRad(FOV / 2)) * aspect);
/** How far the camera can back off from `targetZ` before it reaches the open front of the room (minus a 0.5 m margin). */
const roomDepthFrom = (targetZ: number) => CAMERA_BOX.max.z - targetZ;

function poseFor(target: CameraTarget, aspect: number): Pose {
  switch (target) {
    case 'laptop': return [0.95, 1.25, 2.7, 0.95, 0.8, 1.3];
    case 'shisha': return [-0.7, 1.3, 3.0, -1.25, 1.08, 0.7];
    case 'poster': return [0, 1.9, 2.6, 0, 1.9, -1.2];
    case 'moto': return [-0.45, 1.5, 2.95, -2.9, 1.0, 0.6];
    default: {
      if (aspect >= 1) return [0.7, 1.3, 2.5, 0.18, 0.9, 0.06];
      // portrait: back off just far enough to fit the lounge's width, but never past the room's open front
      const t = new Vector3(0, 0.55, 0.3);
      const dir = new Vector3(0, 1.05, 8.5).normalize();
      const fit = LOUNGE_HALF_W / Math.tan(halfHFov(aspect));
      const d = MathUtils.clamp(fit, 3.5, roomDepthFrom(t.z) - 0.05);
      const p = t.clone().addScaledVector(dir, d);
      return [p.x, p.y, p.z, t.x, t.y, t.z];
    }
  }
}

export default function CameraRig() {
  const ref = useRef<ComponentRef<typeof CameraControls>>(null);
  const size = useThree((s) => s.size);
  const aspect = size.width / Math.max(1, size.height);
  const portrait = aspect < 1;
  // re-frame only when the shape class changes or the aspect moves a lot (not on every pixel of a window drag)
  const aspectKey = Math.round(aspect * 10) / 10;
  const target = usePortfolioStore((s) => s.cameraTarget);
  const resetView = usePortfolioStore((s) => s.resetView);
  const viewNonce = usePortfolioStore((s) => s.viewNonce);

  /** Aspect-aware limits: wider screens see more sideways, so they get less orbit and less dolly-out. */
  const limits = useMemo(() => {
    const hh = halfHFov(aspectKey || 1);
    // never swing so far that the edge of the view looks out of the open front of the room
    const az = Math.min(0.8, Math.PI / 2 - hh - 0.08);
    // swinging the camera towards +x (looking left) only reveals more of the long left wall, never the open front,
    // so that side may turn a bit further, enough to spot the moto corner (clicking it flies there)
    const azLeftWall = Math.min(1.0, az + 0.3);
    const ultrawide = aspectKey >= 2.1;
    const base = portrait ? LOUNGE_HALF_W / Math.tan(halfHFov(aspectKey)) + 0.8 : ultrawide ? 4.4 : 5.2;
    const maxDistance = Math.min(base, roomDepthFrom(0.06));
    return { az, azLeftWall, maxDistance };
  }, [aspectKey, portrait]);

  const first = useRef(true);
  useEffect(() => {
    // first render snaps straight to the lounge framing (no intro swoop); later changes animate
    ref.current?.setLookAt(...poseFor(target, aspectKey || 1), !first.current);
    first.current = false;
  }, [target, aspectKey, viewNonce]);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    c.boundaryEnclosesCamera = true;
    c.boundaryFriction = 0;
    c.setBoundary(CAMERA_BOX);
    // keep the orbit centre in the furniture zone while panning
    const clampTarget = () => {
      const tg = c.getTarget(new Vector3());
      const safe = TARGET_BOX.clampPoint(tg, new Vector3());
      if (safe.distanceToSquared(tg) > 1e-6) void c.moveTo(safe.x, safe.y, safe.z, false);
    };
    c.addEventListener('control', clampTarget);
    return () => c.removeEventListener('control', clampTarget);
  }, []);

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
      minPolarAngle={0.35}
      // just under the horizon (never peek from under the floor); the wall board is framed dead level, so it gets a hair more
      maxPolarAngle={target === 'poster' ? Math.PI / 2 + 0.02 : Math.PI / 2 - 0.06}
      minAzimuthAngle={-limits.az}
      maxAzimuthAngle={limits.azLeftWall}
      minDistance={1.2}
      maxDistance={limits.maxDistance}
      dollySpeed={0.4}
      smoothTime={0.45}
    />
  );
}
