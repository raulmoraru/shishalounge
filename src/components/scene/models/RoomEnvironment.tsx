'use client';
// Placeholder for room-static.glb. Keep the clickable "poster" node in the GLB (camera target 'poster').
// Dressing (lamp, plants, shelf, window, cushions, rug) are plain primitives so they can be baked into the GLB later.
import StableHtml from './StableHtml';
import { useState } from 'react';
import { RoundedBox, useCursor } from '@react-three/drei';
import { useMemo } from 'react';
import { CanvasTexture, DoubleSide, SRGBColorSpace } from 'three';
import { fromCanvas } from './holdState';
import { usePortfolioStore } from '@/store/usePortfolioStore';
import { TECH_STACK, PROFILE } from '@/data/cvData';
import CameraGear from './CameraGear';
import PcSetup from './PcSetup'
import MonsterCan from './MonsterCan'
import { avatarOccluder } from './occluders';

const Mat = ({ c, r = 0.9, m = 0, e, ei = 0 }: { c: string; r?: number; m?: number; e?: string; ei?: number }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e ?? '#000'} emissiveIntensity={ei} />
);

function Plant({ position, scale = 1, leaves = 9, color = '#2f6b45' }: { position: [number, number, number]; scale?: number; leaves?: number; color?: string }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.18, 0]} castShadow><cylinderGeometry args={[0.16, 0.12, 0.36, 16]} /><Mat c="#8a5a44" r={0.8} /></mesh>
      {Array.from({ length: leaves }).map((_, i) => {
        const a = (i / leaves) * Math.PI * 2;
        const tilt = 0.3 + (i % 3) * 0.2;
        return (
          <group key={i} rotation={[0, a, 0]}>
            <mesh position={[0.1 + (i % 3) * 0.03, 0.62 + (i % 3) * 0.1, 0]} rotation={[0, 0, -tilt]} scale={[0.07, 0.38 + (i % 2) * 0.12, 0.17]} castShadow>
              <sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color={i % 2 ? color : '#3d8a58'} roughness={0.7} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function HangingLamp() {
  return (
    <group position={[1.1, 0, -0.55]}>
      <mesh position={[0, 3.45, 0]}><cylinderGeometry args={[0.008, 0.008, 1.3, 6]} /><Mat c="#111" /></mesh>
      <mesh position={[0, 2.78, 0]}><coneGeometry args={[0.3, 0.32, 28, 1, true]} /><meshStandardMaterial color="#c2682c" side={DoubleSide} roughness={0.6} emissive="#ff9a3c" emissiveIntensity={0.45} /></mesh>
      <mesh position={[0, 2.68, 0]}><sphereGeometry args={[0.07, 16, 16]} /><meshBasicMaterial color="#ffe2b0" /></mesh>
      <pointLight position={[0, 2.55, 0.25]} color="#ffb561" intensity={14} distance={10} decay={2} />
    </group>
  );
}

function Shelf() {
  const books: [string, number, number][] = [['#c2410c', 0.05, 0.22], ['#0f766e', 0.04, 0.19], ['#7c3aed', 0.06, 0.25], ['#b45309', 0.04, 0.2], ['#1d4ed8', 0.05, 0.22], ['#be185d', 0.04, 0.18]];
  return (
    <group position={[-2.3, 2.1, -1.14]}>
      <mesh castShadow receiveShadow><boxGeometry args={[1.8, 0.05, 0.3]} /><Mat c="#7a5236" r={0.6} /></mesh>
      <mesh position={[0, -0.04, 0.1]}><boxGeometry args={[1.76, 0.02, 0.02]} /><Mat c="#2dd4bf" e="#2dd4bf" ei={3.5} /></mesh>
      <pointLight position={[0, -0.25, 0.35]} color="#2dd4bf" intensity={3} distance={4} />
      {books.map(([c, w, h], i) => (
        <mesh key={i} position={[-0.8 + i * 0.09, 0.025 + h / 2, -0.02]} castShadow><boxGeometry args={[w, h, 0.2]} /><Mat c={c} r={0.7} /></mesh>
      ))}
      <Plant position={[0.55, 0.025, 0]} scale={0.38} leaves={7} />
    </group>
  );
}

function NightWindow() {
  const neon = { c: '#a855f7', e: '#a855f7', ei: 3.5 };
  return (
    <group position={[2.8, 2.0, -1.24]}>
      <mesh><boxGeometry args={[1.5, 1.7, 0.06]} /><Mat c="#1a1428" /></mesh>
      <mesh position={[0, 0, 0.031]}><planeGeometry args={[1.34, 1.54]} /><meshStandardMaterial color="#241a52" emissive="#5b3fd1" emissiveIntensity={0.9} roughness={0.2} /></mesh>
      <mesh position={[0, 0, 0.036]}><boxGeometry args={[0.03, 1.54, 0.01]} /><Mat c="#1a1428" /></mesh>
      <mesh position={[0, 0, 0.0365]}><boxGeometry args={[1.34, 0.03, 0.01]} /><Mat c="#1a1428" /></mesh>
      <mesh position={[0, 0.85, 0.04]}><boxGeometry args={[1.5, 0.025, 0.025]} /><Mat {...neon} /></mesh>
      <mesh position={[0, -0.85, 0.04]}><boxGeometry args={[1.5, 0.025, 0.025]} /><Mat {...neon} /></mesh>
      <mesh position={[-0.75, 0, 0.04]}><boxGeometry args={[0.025, 1.7, 0.025]} /><Mat {...neon} /></mesh>
      <mesh position={[0.75, 0, 0.04]}><boxGeometry args={[0.025, 1.7, 0.025]} /><Mat {...neon} /></mesh>
      <pointLight position={[0, 0, 0.9]} color="#8b5cf6" intensity={6} distance={6} />
    </group>
  );
}


/** Always-visible board face: who I am + the stack at a glance (full detail shows when zoomed). */
function usePosterTexture() {
  return useMemo(() => {
    const W = 1440, H = 880;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d')!;
    const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#16102a'); bg.addColorStop(1, '#0c1a26');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(168,85,247,0.55)'; g.lineWidth = 4; g.strokeRect(24, 24, W - 48, H - 48);
    g.fillStyle = '#f1f5f9'; g.font = '800 92px system-ui, sans-serif'; g.fillText(PROFILE.name.toUpperCase(), 70, 140);
    g.fillStyle = '#2dd4bf'; g.font = '600 38px system-ui, sans-serif'; g.fillText('Frontend · Full-Stack · AI Tooling', 70, 200);
    g.fillStyle = '#64748b'; g.font = '500 30px system-ui, sans-serif'; g.fillText('Enterprise cybersecurity web apps · OPSWAT · ' + PROFILE.location, 70, 250);
    g.fillStyle = 'rgba(148,163,184,0.25)'; g.fillRect(70, 280, W - 140, 3);
    const cols: [string, string, string[]][] = [
      ['FRONTEND', '#38bdf8', ['React', 'TypeScript', 'Angular', 'Micro-Frontends', 'SCSS']],
      ['AI TOOLING', '#a855f7', ['Claude Code', 'Agent Skills', 'AI Orchestrators', 'Cost Optimization']],
      ['BACKEND & CI/CD', '#fb923c', ['REST APIs', 'ABAC / RBAC', 'DB Migrations', 'CI/CD', 'Vitest']],
    ];
    const card = (x: number, y: number, w: number, h: number, r: number) => {
      g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
    };
    // bullets: 31 px (15 % under the old 36 px) on a 1.45 line pitch, each column on its own dark card for contrast
    const ITEM = 31, PITCH = Math.round(ITEM * 1.45);
    cols.forEach(([h, col, items], i) => {
      const x = 70 + i * 440, w = 420;
      card(x, 306, w, 392, 18); g.fillStyle = 'rgba(11, 15, 25, 0.65)'; g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 2; g.stroke();
      g.fillStyle = col; g.fillRect(x, 306 + 18, 4, 40);
      g.font = '700 32px system-ui, sans-serif'; g.fillText(h, x + 26, 356);
      g.fillStyle = '#e2e8f0'; g.font = `500 ${ITEM}px system-ui, sans-serif`;
      items.forEach((t, k) => g.fillText('›  ' + t, x + 26, 420 + k * (PITCH + 8)));
    });
    g.fillStyle = 'rgba(45,212,191,0.12)'; g.fillRect(70, 720, W - 140, 90);
    g.fillStyle = '#5eead4'; g.font = '700 34px system-ui, sans-serif';
    g.fillText('5+ yrs  ·  83k+ legacy lines retired  ·  11 repos  ·  0 downtime', 100, 778);
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
    return t;
  }, []);
}

export default function RoomEnvironment() {
  const target = usePortfolioStore((s) => s.cameraTarget);
  const setTarget = usePortfolioStore((s) => s.setCameraTarget);
  const [hover, setHover] = useState(false);
  const posterTex = usePosterTexture();
  useCursor(hover);

  return (
    <group name="RoomEnvironment">
      {/* shell */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[12, 12]} /><Mat c="#2a1d22" r={0.55} /></mesh>
      <mesh position={[0, 2, -1.3]} receiveShadow><boxGeometry args={[12, 4, 0.1]} /><Mat c="#2d2339" /></mesh>
      <mesh position={[-4.2, 2, 3.7]} receiveShadow><boxGeometry args={[0.1, 4, 10]} /><Mat c="#2a2142" /></mesh>
      <mesh position={[4.2, 2, 3.7]} receiveShadow><boxGeometry args={[0.1, 4, 10]} /><Mat c="#1f2c3d" /></mesh>
      <mesh position={[0, 4.05, 3]}><boxGeometry args={[12, 0.1, 10]} /><Mat c="#1a1424" /></mesh>
      <Shelf />
      <CameraGear />
      <PcSetup />
      <NightWindow />
      <HangingLamp />
      <Plant position={[-3.2, 0, -0.7]} scale={1.8} leaves={11} />
      <Plant position={[3.95, 0, 0.75]} scale={1.5} leaves={10} color="#2c7a5a" />
      {/* rug */}
      <mesh position={[0.5, 0.008, 1.0]} receiveShadow><boxGeometry args={[2.8, 0.016, 2.3]} /><Mat c="#6b4a3a" /></mesh>
      <mesh position={[0.5, 0.018, 1.0]} receiveShadow><boxGeometry args={[2.6, 0.016, 2.1]} /><Mat c="#3a2b4f" /></mesh>
      {/* couch: deep, plush, reclined back */}
      <group name="Couch" position={[0, 0, 0]}>
        {[[-0.95, -0.38], [0.95, -0.38], [-0.95, 0.38], [0.95, 0.38]].map(([x, z], i) => (
          <mesh key={i} position={[x * 1.1, 0.05, z]}><cylinderGeometry args={[0.04, 0.03, 0.1, 10]} /><Mat c="#2b1d14" r={0.5} /></mesh>
        ))}
        <RoundedBox args={[2.3, 0.22, 1.0]} radius={0.05} position={[0, 0.2, 0]} castShadow receiveShadow><Mat c="#3d3350" /></RoundedBox>
        {/* seat cushions */}
        <RoundedBox args={[1.0, 0.24, 0.86]} radius={0.1} smoothness={4} position={[-0.5, 0.3, 0.06]} castShadow receiveShadow><Mat c="#56496e" r={1} /></RoundedBox>
        <RoundedBox args={[1.0, 0.24, 0.86]} radius={0.1} smoothness={4} position={[0.5, 0.3, 0.06]} castShadow receiveShadow><Mat c="#56496e" r={1} /></RoundedBox>
        {/* reclined back */}
        <RoundedBox args={[2.3, 0.8, 0.22]} radius={0.08} position={[0, 0.7, -0.5]} rotation={[-0.2, 0, 0]} castShadow><Mat c="#3d3350" /></RoundedBox>
        <RoundedBox args={[1.05, 0.62, 0.22]} radius={0.1} smoothness={4} position={[-0.52, 0.76, -0.36]} rotation={[-0.22, 0, 0]} castShadow><Mat c="#5b4d75" r={1} /></RoundedBox>
        <RoundedBox args={[1.05, 0.62, 0.22]} radius={0.1} smoothness={4} position={[0.52, 0.76, -0.36]} rotation={[-0.22, 0, 0]} castShadow><Mat c="#5b4d75" r={1} /></RoundedBox>
        {/* rolled arms */}
        <RoundedBox args={[0.24, 0.5, 1.0]} radius={0.1} smoothness={4} position={[-1.2, 0.42, 0.02]} castShadow><Mat c="#4a3e60" r={0.95} /></RoundedBox>
        <RoundedBox args={[0.24, 0.5, 1.0]} radius={0.1} smoothness={4} position={[1.2, 0.42, 0.02]} castShadow><Mat c="#4a3e60" r={0.95} /></RoundedBox>
        {/* scatter cushions + throw */}
        <RoundedBox args={[0.46, 0.42, 0.15]} radius={0.07} smoothness={4} position={[-0.88, 0.63, -0.15]} rotation={[-0.2, 0.25, 0.08]} castShadow><Mat c="#8466b3" r={0.95} /></RoundedBox>
        <RoundedBox args={[0.46, 0.42, 0.15]} radius={0.07} smoothness={4} position={[0.9, 0.63, -0.15]} rotation={[-0.2, -0.25, -0.08]} castShadow><Mat c="#c26a3b" r={0.95} /></RoundedBox>
        <RoundedBox args={[0.27, 0.03, 0.95]} radius={0.012} position={[1.2, 0.685, 0.05]}><Mat c="#a14a2f" r={1} /></RoundedBox>
      </group>
      {/* coffee table */}
      <group name="CoffeeTable" position={[0.6, 0, 1.35]}>
        <mesh position={[0, 0.42, 0]} castShadow receiveShadow><boxGeometry args={[1.3, 0.05, 0.8]} /><Mat c="#8a5a35" r={0.5} /></mesh>
        {[[-0.58, -0.33], [0.58, -0.33], [-0.58, 0.33], [0.58, 0.33]].map(([x, z], i) => (
          <mesh key={i} position={[x, 0.2, z]}><boxGeometry args={[0.06, 0.4, 0.06]} /><Mat c="#4a3322" /></mesh>
        ))}
        <mesh position={[-0.5, 0.49, -0.1]} castShadow><cylinderGeometry args={[0.04, 0.035, 0.09, 16]} /><Mat c="#e5e7eb" r={0.4} /></mesh>
        <MonsterCan position={[-0.1, 0.445, 0.24]} rotationY={0.8} />
        <mesh position={[-0.42, 0.46, 0.2]} rotation={[0, 0.3, 0]} castShadow><boxGeometry args={[0.24, 0.035, 0.17]} /><Mat c="#1d4ed8" r={0.7} /></mesh>
        <mesh position={[-0.42, 0.49, 0.2]} rotation={[0, 0.1, 0]} castShadow><boxGeometry args={[0.22, 0.03, 0.16]} /><Mat c="#be185d" r={0.7} /></mesh>
      </group>
      {/* side table (shisha) */}
      <group name="SideTable" position={[-1.25, 0, 0.7]}>
        <mesh position={[0, 0.5, 0]} castShadow receiveShadow><cylinderGeometry args={[0.3, 0.3, 0.05, 24]} /><Mat c="#5a3b28" r={0.5} /></mesh>
        <MonsterCan position={[0.2, 0.525, 0.12]} rotationY={2.2} />
        <mesh position={[0, 0.25, 0]}><cylinderGeometry args={[0.04, 0.04, 0.5, 12]} /><Mat c="#222" /></mesh>
        <mesh position={[0, 0.02, 0]}><cylinderGeometry args={[0.22, 0.22, 0.04, 24]} /><Mat c="#222" /></mesh>
      </group>
      {/* poster */}
      <group
        name="poster" position={[0, 2.0, -1.24]}
        onClick={(e) => { e.stopPropagation(); if (!fromCanvas(e)) return; setTarget('poster'); }}
        onPointerOver={(e) => { e.stopPropagation(); setHover(true); }}
        onPointerOut={() => setHover(false)}
      >
        <mesh><boxGeometry args={[1.8, 1.1, 0.04]} /><Mat c="#0f172a" e={hover ? '#a855f7' : '#000'} ei={hover ? 0.6 : 0} /></mesh>
        <mesh position={[0, 0, 0.0205]}><planeGeometry args={[1.76, 1.076]} /><meshBasicMaterial map={posterTex} toneMapped={false} /></mesh>
        <mesh position={[0, 0, -0.01]}><boxGeometry args={[1.9, 1.2, 0.02]} /><Mat c="#5a3d2b" r={0.6} /></mesh>
        {/* zoomed in: an opaque HTML board exactly over the poster face (never a translucent card over the texture's text) */}
        <StableHtml transform occlude={[avatarOccluder]} position={[0, 0, 0.03]} distanceFactor={1.15}>
          <div className={`flex h-[392px] w-[640px] select-none flex-col rounded-[6px] bg-gradient-to-br from-[#16102a] to-[#0c1a26] px-7 py-5 text-slate-200 transition-opacity duration-500 ${target === 'poster' ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>
            <div className="flex items-baseline justify-between border-b border-white/10 pb-2.5">
              <p className="text-[26px] font-extrabold tracking-tight text-slate-50">{PROFILE.name.toUpperCase()}</p>
              <p className="font-mono text-[11px] uppercase tracking-widest text-teal-300">Stack &amp; architecture</p>
            </div>
            <div className="mt-2.5 grid min-h-0 flex-1 grid-cols-3 gap-2.5">
              {Object.entries(TECH_STACK).map(([k, v], i) => (
                <div key={k} className="rounded-xl border border-white/[0.08] bg-[rgba(11,15,25,0.65)] px-3 py-2.5">
                  <p className={`mb-1.5 text-[11.5px] font-bold uppercase tracking-wide ${['text-sky-400', 'text-violet-400', 'text-orange-400'][i]}`}>{k}</p>
                  <ul className="text-[11.5px] leading-[1.45] text-slate-200">{v.map((t) => <li key={t}><span className="mr-1.5 text-slate-500">›</span>{t}</li>)}</ul>
                </div>
              ))}
            </div>
            <p className="mt-2.5 rounded-lg bg-teal-400/10 px-3 py-1.5 text-[12px] font-semibold text-teal-300">5+ yrs · 83k+ legacy lines retired · 11 repos · 0 downtime</p>
          </div>
        </StableHtml>
      </group>
    </group>
  );
}
