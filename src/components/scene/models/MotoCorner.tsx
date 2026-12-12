'use client';
// The motorcycle corner on the left wall: a blue floor mat where the bike will stand, a black carbon helmet with two red
// pinstripes on a wall bracket, and a black-and-white one-piece leather race suit on a hanger. Primitives only; the
// motorcycle (MotoR1, generated from a photo of the real bike) stands on the mat (MOTO_BAY).
import { Suspense, useEffect, useMemo, useState } from 'react';
import { useCursor } from '@react-three/drei';
import type { ThreeEvent } from '@react-three/fiber';
import { usePortfolioStore } from '@/store/usePortfolioStore';
import { fromCanvas } from './holdState';
import MotoR1 from './MotoR1';
import Tier from '../Tier';
import { BackSide, BufferGeometry, Object3D, CanvasTexture, ExtrudeGeometry, RepeatWrapping, Shape, SphereGeometry, SRGBColorSpace } from 'three';

/** Floor area kept free for the motorcycle (x/z, metres). The cats walk around it. */
export const MOTO_BAY = { x: -3.5, z: 0.55, w: 1.3, d: 2.7 }; // back part of the left wall, where the camera can see it
const WALL_X = -4.15; // inner face of the left wall

/** 2x2 twill carbon weave, tiled. */
function useCarbon() {
  return useMemo(() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d')!;
    const S = 8;
    for (let y = 0; y < 64; y += S) for (let x = 0; x < 64; x += S) {
      const twill = ((x / S + y / S) % 4) < 2;
      const grd = twill ? g.createLinearGradient(x, y, x + S, y) : g.createLinearGradient(x, y, x, y + S);
      grd.addColorStop(0, '#0c0d10'); grd.addColorStop(0.5, '#34363c'); grd.addColorStop(1, '#0c0d10');
      g.fillStyle = grd; g.fillRect(x, y, S, S);
    }
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace;
    t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(10, 5); t.anisotropy = 8;
    return t;
  }, []);
}

const smooth = (e0: number, e1: number, x: number) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };

/** Unit sphere -> full-face helmet: taller, narrower at the bottom, a chin bar pushed forward and down, flatter brow. */
function toHelmet(geo: BufferGeometry) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    let X = x * (1 - 0.14 * Math.max(0, -y)), Y = y * (y < 0 ? 1.18 : 1), Z = z;
    if (z > 0) { const k = z * smooth(0.15, -0.65, y); Z += 0.34 * k; Y -= 0.1 * k; }
    if (y > 0.25 && z > 0.2) Z *= 1 - 0.05 * smooth(0.25, 0.7, y);
    if (z < 0) Y -= 0.06 * smooth(0, -0.9, z) * smooth(0.2, -0.5, y); // the back of the shell drops a little lower
    p.setXYZ(i, X, Y, Z);
  }
  geo.computeVertexNormals();
  // average normals across the sphere's UV seam so it doesn't show as a crease
  const n = geo.attributes.normal, groups = new Map<string, number[]>();
  for (let i = 0; i < p.count; i++) { const k = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`; const g = groups.get(k); if (g) g.push(i); else groups.set(k, [i]); }
  for (const ids of groups.values()) {
    if (ids.length < 2) continue;
    let x = 0, y = 0, z = 0;
    for (const i of ids) { x += n.getX(i); y += n.getY(i); z += n.getZ(i); }
    const l = Math.hypot(x, y, z) || 1;
    for (const i of ids) n.setXYZ(i, x / l, y / l, z / l);
  }
  return geo;
}

/** Full-face helmet; local front is +z. */
function Helmet() {
  const carbon = useCarbon();
  const geo = useMemo(() => ({
    shell: toHelmet(new SphereGeometry(1, 72, 48, 0, Math.PI * 2, 0, 2.3)),
    liner: toHelmet(new SphereGeometry(0.965, 40, 24, 0, Math.PI * 2, 0, 2.3)),
    // eye port: a patch of the same surface, lifted a touch
    visor: toHelmet(new SphereGeometry(1.014, 56, 18, Math.PI / 2 - 0.82, 1.64, 1.16, 0.5)),
    // two pinstripes along each side, rising towards the back
    stripes: [0.98, 1.06].flatMap((th) => [Math.PI - 1.0, -1.0].map((ph) => toHelmet(new SphereGeometry(1.009, 48, 1, ph, 2.0, th, 0.032).rotateX(0.2)))),
  }), []);
  useEffect(() => () => { geo.shell.dispose(); geo.liner.dispose(); geo.visor.dispose(); geo.stripes.forEach((g) => g.dispose()); }, [geo]);
  return (
    <group scale={[0.142, 0.15, 0.17]}>
      <mesh geometry={geo.shell} castShadow><meshPhysicalMaterial map={carbon} roughness={0.32} metalness={0.15} clearcoat={1} clearcoatRoughness={0.05} /></mesh>
      <mesh geometry={geo.liner}><meshStandardMaterial color="#141416" roughness={1} side={BackSide} /></mesh>
      <mesh geometry={geo.visor}><meshPhysicalMaterial color="#05080d" roughness={0.03} metalness={0.6} clearcoat={1} /></mesh>
      {geo.stripes.map((g, i) => <mesh key={i} geometry={g}><meshPhysicalMaterial color="#d3111a" roughness={0.3} clearcoat={1} clearcoatRoughness={0.05} /></mesh>)}
      {/* visor pivot plates */}
      {[-1, 1].map((s) => <mesh key={s} position={[s * 0.97, 0.05, 0.12]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.12, 0.12, 0.05, 24]} /><meshStandardMaterial color="#0d0d0f" roughness={0.35} metalness={0.6} /></mesh>)}
      {/* chin vent and rear spoiler */}
      <mesh position={[0, -0.62, 1.12]} rotation={[0.5, 0, 0]}><boxGeometry args={[0.3, 0.08, 0.04]} /><meshStandardMaterial color="#0b0b0c" roughness={0.6} /></mesh>
      <mesh position={[0, 0.3, -0.98]} rotation={[-0.45, 0, 0]} scale={[0.46, 0.05, 0.16]} castShadow><sphereGeometry args={[1, 24, 12]} /><meshPhysicalMaterial map={carbon} roughness={0.32} clearcoat={1} /></mesh>
    </group>
  );
}

const SUIT = { x0: -0.45, w: 0.9, h: 1.9 };
/** Front silhouette of a one-piece suit on a hanger (right half; mirrored), metres, y = 0 at the ankles. */
const HALF: [number, number][] = [
  [0, 1.83], [0.055, 1.86], [0.12, 1.83], [0.22, 1.78], [0.27, 1.73], [0.295, 1.62], [0.305, 1.45], [0.31, 1.22],
  [0.305, 1.0], [0.3, 0.93], [0.225, 0.92], [0.215, 1.0], [0.21, 1.25], [0.2, 1.47], [0.185, 1.5], [0.178, 1.35],
  [0.165, 1.18], [0.172, 1.0], [0.178, 0.8], [0.17, 0.6], [0.158, 0.42], [0.148, 0.2], [0.14, 0.02], [0.13, 0], [0.045, 0],
  [0.04, 0.02], [0.034, 0.4], [0.026, 0.7], [0.012, 0.82], [0, 0.84],
];

/** Leather panels painted in suit coordinates (the extruded front face maps x/y straight to the texture). */
function useSuitTexture() {
  return useMemo(() => {
    const W = 512, H = 1080, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d')!;
    const X = (x: number) => ((x - SUIT.x0) / SUIT.w) * W, Y = (y: number) => (1 - y / SUIT.h) * H;
    const poly = (pts: [number, number][], fill: string) => { g.fillStyle = fill; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.closePath(); g.fill(); };
    const both = (pts: [number, number][], fill: string) => { poly(pts, fill); poly(pts.map(([x, y]) => [-x, y]), fill); };
    g.fillStyle = '#111113'; g.fillRect(0, 0, W, H);
    const WHITE = '#ecebe7';
    // white shoulders + upper arms, chest yoke, torso side panels, a stripe down the outside of each leg
    both([[0.17, 1.9], [0.4, 1.9], [0.4, 1.3], [0.29, 1.28], [0.2, 1.45], [0.17, 1.62]], WHITE);
    poly([[-0.2, 1.74], [0.2, 1.74], [0.17, 1.64], [0.06, 1.6], [-0.06, 1.6], [-0.17, 1.64]], WHITE);
    both([[0.12, 1.5], [0.2, 1.5], [0.2, 1.0], [0.135, 1.04]], WHITE);
    both([[0.15, 0.98], [0.2, 0.98], [0.18, 0.05], [0.13, 0.05], [0.145, 0.5]], WHITE);
    // black cuffs, accordion stretch panels at the waist and behind the knees, perforations on the thighs
    g.strokeStyle = '#2b2c30'; g.lineWidth = 2;
    for (let y = 1.08; y < 1.16; y += 0.016) { g.beginPath(); g.moveTo(X(-0.16), Y(y)); g.lineTo(X(0.16), Y(y)); g.stroke(); }
    for (const s of [-1, 1]) for (let y = 0.3; y < 0.36; y += 0.014) { g.beginPath(); g.moveTo(X(s * 0.04), Y(y)); g.lineTo(X(s * 0.14), Y(y)); g.stroke(); }
    g.fillStyle = '#26272b';
    for (const s of [-1, 1]) for (let y = 0.62; y < 0.88; y += 0.02) for (let x = 0.05; x < 0.13; x += 0.02) { g.beginPath(); g.arc(X(s * x), Y(y), 1.6, 0, Math.PI * 2); g.fill(); }
    // seams: stitched lines on every panel edge
    g.setLineDash([5, 4]); g.strokeStyle = '#6b6c70'; g.lineWidth = 1.4;
    const seam = (pts: [number, number][]) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.stroke(); };
    for (const s of [-1, 1]) {
      seam([[s * 0.17, 1.62], [s * 0.2, 1.45], [s * 0.29, 1.28]]);
      seam([[s * 0.12, 1.5], [s * 0.135, 1.04]]);
      seam([[s * 0.15, 0.98], [s * 0.145, 0.5], [s * 0.13, 0.05]]);
      seam([[s * 0.06, 1.6], [s * 0.17, 1.64]]);
    }
    g.setLineDash([]);
    // zip
    g.fillStyle = '#9ea1a7'; g.fillRect(X(-0.004), Y(1.83), X(0.004) - X(-0.004), Y(1.0) - Y(1.83));
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
    t.repeat.set(1 / SUIT.w, 1 / SUIT.h); t.offset.set(-SUIT.x0 / SUIT.w, 0);
    return t;
  }, []);
}

/** One-piece leather race suit hanging flat on the wall. Local: x across the suit, y up, +z out of the wall. */
function RaceSuit() {
  const tex = useSuitTexture();
  const geo = useMemo(() => {
    const shape = new Shape();
    const pts = [...HALF, ...HALF.slice(1, -1).reverse().map(([x, y]) => [-x, y] as [number, number])];
    pts.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
    return new ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.022, bevelSegments: 5, curveSegments: 4 });
  }, []);
  useEffect(() => () => { geo.dispose(); tex.dispose(); }, [geo, tex]);
  const leather = { roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.35 };
  const slider = <meshStandardMaterial color="#3b3d42" roughness={0.55} metalness={0.25} />;
  return (
    <group>
      {/* hanger */}
      <mesh position={[0, 1.95, 0.05]}><torusGeometry args={[0.035, 0.005, 8, 24, Math.PI * 1.3]} /><meshStandardMaterial color="#9a9ca1" metalness={0.9} roughness={0.25} /></mesh>
      <mesh position={[0, 1.9, 0.05]}><cylinderGeometry args={[0.005, 0.005, 0.06, 8]} /><meshStandardMaterial color="#9a9ca1" metalness={0.9} roughness={0.25} /></mesh>
      <mesh position={[0, 1.85, 0.05]} rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.013, 0.46, 4, 10]} /><meshStandardMaterial color="#6a4a30" roughness={0.6} /></mesh>
      {/* the suit */}
      <mesh geometry={geo} castShadow receiveShadow><meshPhysicalMaterial map={tex} {...leather} /></mesh>
      {/* collar, knee and elbow sliders */}
      <mesh position={[0, 1.83, 0.075]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.5]}><torusGeometry args={[0.06, 0.018, 10, 24, Math.PI]} /><meshPhysicalMaterial color="#111113" {...leather} /></mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 0.095, 0.42, 0.115]} rotation={[0, 0, s * 0.05]}><boxGeometry args={[0.085, 0.12, 0.025]} />{slider}</mesh>
          <mesh position={[s * 0.27, 1.12, 0.1]}><cylinderGeometry args={[0.032, 0.032, 0.02, 20]} />{slider}</mesh>
        </group>
      ))}
    </group>
  );
}

/** Spot over the bike, aimed at its middle. No shadow map: the room's main light already casts the bike's shadow. */
function ShowroomLight() {
  const { x, z } = MOTO_BAY;
  const target = useMemo(() => { const o = new Object3D(); o.position.set(x, 0.6, z); return o; }, [x, z]);
  return (
    <>
      <primitive object={target} />
      <spotLight position={[x + 1.4, 2.8, z + 1.2]} target={target} color="#f4f1ea" intensity={14} angle={0.55} penumbra={0.6} distance={6} decay={1.6} />
    </>
  );
}

export default function MotoCorner() {
  const { x, z, w, d } = MOTO_BAY;
  const [hover, setHover] = useState(false);
  useCursor(hover);
  // click anything in the corner to fly the camera to it; click again to go back to the lounge
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (!fromCanvas(e)) return;
    const s = usePortfolioStore.getState();
    if (s.cameraTarget === 'moto') s.resetView(); else s.setCameraTarget('moto');
  };
  return (
    <group
      name="MotoCorner" onClick={onClick}
      onPointerOver={(e) => { e.stopPropagation(); setHover(true); }}
      onPointerOut={() => setHover(false)}
    >
      {/* blue floor mat with a darker border */}
      <mesh position={[x, 0.006, z]} receiveShadow><boxGeometry args={[w, 0.012, d]} /><meshStandardMaterial color="#14306b" roughness={0.97} /></mesh>
      <mesh position={[x, 0.0125, z]} receiveShadow><boxGeometry args={[w - 0.12, 0.002, d - 0.12]} /><meshStandardMaterial color="#1f4596" roughness={0.97} /></mesh>

      {/* the bike, nose toward the room's front and turned a little out so the camera sees its face and left flank */}
      <group position={[x, 0.0135, z]} rotation={[0, 0.2, 0]}><Suspense fallback={null}><MotoR1 /></Suspense></group>
      {/* neutral showroom key light from above the room side, so the grey paint reads grey instead of lounge-purple */}
      <Tier min="medium"><ShowroomLight /></Tier>

      {/* light bar over the display */}
      <mesh position={[WALL_X + 0.03, 2.62, z]}><boxGeometry args={[0.04, 0.025, 1.8]} /><meshStandardMaterial color="#cfe0ff" emissive="#cfe0ff" emissiveIntensity={1.2} /></mesh>
      <pointLight position={[WALL_X + 0.9, 2.3, z + 0.2]} color="#e4ecff" intensity={7} distance={4} decay={2} />

      {/* helmet on a wall bracket, turned so one striped side faces the room */}
      <group position={[WALL_X, 0, z - 0.85]}>
        <mesh position={[0.05, 1.42, 0]}><boxGeometry args={[0.1, 0.02, 0.08]} /><meshStandardMaterial color="#1b1c1f" metalness={0.7} roughness={0.35} /></mesh>
        <mesh position={[0.12, 1.47, 0]}><cylinderGeometry args={[0.03, 0.03, 0.1, 16]} /><meshStandardMaterial color="#1b1c1f" metalness={0.7} roughness={0.35} /></mesh>
        <group position={[0.18, 1.6, 0]} rotation={[0, Math.PI / 2 + 0.75, 0]}><Helmet /></group>
      </group>

      {/* race suit hanging on the wall */}
      <group position={[WALL_X + 0.005, 0.42, z + 0.55]} rotation={[0, Math.PI / 2, 0]}><RaceSuit /></group>
    </group>
  );
}
