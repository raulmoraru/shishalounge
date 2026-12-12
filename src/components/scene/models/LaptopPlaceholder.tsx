'use client';
// Procedural 14" MacBook Pro-style laptop (aluminum unibody, keyboard, trackpad, notch display).
// Group origin = base bottom-center; lid hinge at the back edge; screen faces +Z in local space.
// Default rotation.y = PI (screen faces the avatar); flipped = 0 (screen faces the camera at +Z).
// To use a real model, replace this with laptop.glb and keep the Html screen anchored on the lid.
import StableHtml from './StableHtml';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useThree } from '@react-three/fiber';
import { RoundedBox, useCursor } from '@react-three/drei';
import gsap from 'gsap';
import { Matrix4, Quaternion, Vector3, type Group, type InstancedMesh } from 'three';
import { fromCanvas } from './holdState';
import { usePortfolioStore } from '@/store/usePortfolioStore';
import LaptopScreen from '@/components/ui/LaptopScreen';
import Tier from '../Tier';

const W = 0.8, D = 0.565, T = 0.04; // body width, depth, thickness (14" MBP ratio)
const ALU = { color: '#d6d9de', metalness: 0.75, roughness: 0.38, envMapIntensity: 2.2 } as const;

/** [x, z, w, d] for every key, laid out like a MacBook keyboard (function row, 4 main rows, bottom row with space bar). */
function keyLayout() {
  const keys: [number, number, number, number][] = [];
  const u = 0.0505, kw = 0.044, kd = 0.042;
  const x0 = -0.3535; // 15 units across
  const row = (z: number, count: number, w = kw, d = kd, start = 0) => {
    for (let i = 0; i < count; i++) keys.push([x0 + (start + i) * u, z, w, d]);
  };
  row(-0.177, 14, kw, 0.026); // function row
  row(-0.123, 14); row(-0.073, 14); row(-0.023, 14); row(0.027, 14);
  // bottom row: 3 modifiers, space bar, 3 modifiers, arrows
  row(0.077, 3);
  keys.push([x0 + 6.5 * u, 0.077, u * 5 - 0.006, kd]);
  row(0.077, 2, kw, kd, 10.5 + 1);
  keys.push([x0 + 13 * u, 0.0885, kw, 0.02], [x0 + 13 * u, 0.0665, kw, 0.02]);
  return keys;
}

function Keys() {
  const ref = useRef<InstancedMesh>(null);
  const keys = useMemo(keyLayout, []);
  useEffect(() => {
    const m = ref.current;
    if (!m) return;
    const mat = new Matrix4(), q = new Quaternion(), p = new Vector3(), s = new Vector3();
    keys.forEach(([x, z, w, d], i) => {
      p.set(x, T + 0.0035, z); s.set(w, 0.007, d);
      m.setMatrixAt(i, mat.compose(p, q, s));
    });
    m.instanceMatrix.needsUpdate = true;
  }, [keys]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, keys.length]} castShadow raycast={() => null}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color="#0e0f12" roughness={0.55} metalness={0.2} />
    </instancedMesh>
  );
}

export default function LaptopPlaceholder() {
  const flipped = usePortfolioStore((s) => s.isLaptopFlipped);
  const setTarget = usePortfolioStore((s) => s.setCameraTarget);
  const mobile = useThree((s) => s.size.width < 768);
  const root = useRef<Group>(null);
  const lid = useRef<Group>(null);
  const [hover, setHover] = useState(false);
  useCursor(hover);

  useEffect(() => {
    if (!root.current || !lid.current) return;
    const a = gsap.to(root.current.rotation, { y: flipped ? 0 : Math.PI, duration: 1.1, ease: 'power2.inOut' });
    const b = gsap.to(lid.current.rotation, { x: flipped ? -0.15 : -0.3, duration: 1.1, ease: 'power2.inOut' });
    return () => { a.kill(); b.kill(); };
  }, [flipped]);

  return (
    <group
      ref={root} name="laptop" position={[0.95, 0.445, 1.3]} scale={0.9} rotation={[0, Math.PI, 0]}
      onClick={(e) => { e.stopPropagation(); if (!fromCanvas(e)) return; const s = usePortfolioStore.getState(); if (s.cameraTarget === 'laptop') s.resetView(); else setTarget('laptop'); }}
      onPointerOver={(e) => { e.stopPropagation(); setHover(true); }}
      onPointerOut={() => setHover(false)}
    >
      {/* unibody base */}
      <RoundedBox args={[W, T, D]} radius={0.014} smoothness={4} position={[0, T / 2 + 0.003, 0]} castShadow receiveShadow>
        <meshStandardMaterial {...ALU} emissive="#38bdf8" emissiveIntensity={hover ? 0.12 : 0} />
      </RoundedBox>
      {/* rubber feet */}
      {[[-0.34, -0.23], [0.34, -0.23], [-0.34, 0.23], [0.34, 0.23]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.0015, z]}><cylinderGeometry args={[0.02, 0.02, 0.003, 14]} /><meshStandardMaterial color="#15161a" roughness={0.9} /></mesh>
      ))}
      {/* keyboard well, keys, speaker grilles, trackpad */}
      <mesh position={[0, T + 0.0015, -0.04]} receiveShadow><boxGeometry args={[0.745, 0.002, 0.29]} /><meshStandardMaterial color="#08090b" roughness={0.7} /></mesh>
      <Keys />
      {[-1, 1].map((sx) => (
        <mesh key={sx} position={[sx * 0.384, T + 0.0015, -0.07]}><boxGeometry args={[0.016, 0.0016, 0.2]} /><meshStandardMaterial color="#17181c" roughness={0.8} /></mesh>
      ))}
      <mesh position={[0, T + 0.001, 0.205]}><boxGeometry args={[0.2, 0.0012, 0.126]} /><meshStandardMaterial color="#8d9096" metalness={1} roughness={0.35} /></mesh>
      <RoundedBox args={[0.196, 0.0016, 0.122]} radius={0.004} position={[0, T + 0.0018, 0.205]}>
        <meshPhysicalMaterial color="#c9ccd1" metalness={0.6} roughness={0.12} clearcoat={0.8} />
      </RoundedBox>
      {/* hinge */}
      <mesh position={[0, T + 0.002, -D / 2 + 0.005]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.0075, 0.0075, 0.62, 16]} /><meshStandardMaterial color="#1d1e22" metalness={0.8} roughness={0.4} />
      </mesh>
      {/* lid + display */}
      <group ref={lid} position={[0, T + 0.004, -D / 2 + 0.005]} rotation={[-0.3, 0, 0]}>
        <RoundedBox args={[W, D - 0.01, 0.011]} radius={0.006} smoothness={4} position={[0, (D - 0.01) / 2, 0]} castShadow>
          <meshStandardMaterial {...ALU} />
        </RoundedBox>
        {/* black glass front */}
        <mesh position={[0, (D - 0.01) / 2, 0.0057]}><planeGeometry args={[W - 0.012, D - 0.022]} /><meshPhysicalMaterial color="#050507" roughness={0.12} clearcoat={1} clearcoatRoughness={0.05} /></mesh>
        {/* panel */}
        <mesh position={[0, 0.285, 0.0062]}><planeGeometry args={[0.74, 0.462]} /><meshStandardMaterial color="#0b1220" emissive="#1e293b" emissiveIntensity={0.35} roughness={0.2} /></mesh>
        {/* notch + camera */}
        <mesh position={[0, 0.5115, 0.0066]}><planeGeometry args={[0.085, 0.015]} /><meshBasicMaterial color="#020203" /></mesh>
        <mesh position={[0, 0.5125, 0.0068]}><circleGeometry args={[0.0016, 12]} /><meshBasicMaterial color="#1b2a3a" /></mesh>
        {!mobile && (
          <StableHtml transform occlude={[]} position={[0, 0.285, 0.0075]} distanceFactor={1.03} pointerEvents={flipped ? 'auto' : 'none'}>
            <div className={`h-[175px] w-[280px] overflow-hidden rounded-sm bg-slate-950 text-slate-200 shadow-[0_0_24px_rgba(56,189,248,0.25)] transition-opacity ${flipped ? 'opacity-100' : 'pointer-events-none opacity-0'}`}><LaptopScreen compact /></div>
          </StableHtml>
        )}
      </group>
      <Tier min="high"><pointLight position={[0, 0.3, 0.35]} color="#7dd3fc" intensity={0.9} distance={1.6} /></Tier>
    </group>
  );
}
