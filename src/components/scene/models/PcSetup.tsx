'use client';
// Gaming / work corner: a wide desk under the window, two 32" monitors, RGB peripherals, a glass-panel tower
// and an ergonomic mesh-back chair. Every part is placed so that it rests on, or is attached to, its neighbour.
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import MonsterCan from './MonsterCan';
import { CanvasTexture, Color, RepeatWrapping, SRGBColorSpace, type MeshBasicMaterial, type PointLight } from 'three';

export const DESK = { x: 2.8, z: -0.8, w: 2.2, d: 0.9, h: 0.76 };
const RED = '#b80f2a', BLUE = '#1b4fd1', FRAME = '#262932', FABRIC = '#1b1e25';

type Reg = (ph: number) => (m: MeshBasicMaterial | null) => void;
const Mat = ({ c, r = 0.6, m = 0 }: { c: string; r?: number; m?: number }) => <meshStandardMaterial color={c} roughness={r} metalness={m} />;

function seeded(seed: number) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

function useCanvasTexture(draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, w: number, h: number, repeat = 0) {
  return useMemo(() => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d')!, w, h);
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4;
    if (repeat) { t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(repeat, repeat); }
    return t;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

function drawCode(g: CanvasRenderingContext2D, w: number, h: number) {
  g.fillStyle = '#0d1117'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#161b22'; g.fillRect(0, 0, w, 34); g.fillRect(0, 0, 220, h);
  const rnd = seeded(7);
  const cols = ['#ff7b72', '#79c0ff', '#d2a8ff', '#a5d6ff', '#7ee787', '#c9d1d9', '#ffa657'];
  g.font = '15px monospace';
  for (let i = 0; i < 24; i++) { g.fillStyle = i % 5 === 2 ? '#2dd4bf' : '#6e7681'; g.fillRect(14, 54 + i * 26, 20 + rnd() * 140, 8); }
  for (let i = 0; i < 30; i++) {
    let x = 250 + (i % 4 === 0 ? 0 : 24 + (i % 3) * 24);
    g.fillStyle = '#484f58'; g.fillText(String(i + 1), 232 - String(i + 1).length * 8, 64 + i * 21);
    const n = 2 + Math.floor(rnd() * 5);
    for (let k = 0; k < n; k++) { const len = 30 + rnd() * 110; g.fillStyle = cols[Math.floor(rnd() * cols.length)]; g.fillRect(x, 54 + i * 21, len, 9); x += len + 12; }
  }
  g.fillStyle = '#2dd4bf'; g.fillRect(0, h - 26, w, 26);
  g.fillStyle = '#0d1117'; g.font = 'bold 14px monospace'; g.fillText('main  ✓ 0 errors   TypeScript React   UTF-8', 16, h - 8);
  ['#ff5f56', '#ffbd2e', '#27c93f'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(20 + i * 22, 17, 6, 0, 7); g.fill(); });
}

function drawDash(g: CanvasRenderingContext2D, w: number, h: number) {
  g.fillStyle = '#0b1020'; g.fillRect(0, 0, w, h);
  const rnd = seeded(21);
  g.fillStyle = '#151c33'; g.fillRect(24, 24, w - 48, 54);
  g.fillStyle = '#e5e7eb'; g.font = 'bold 26px sans-serif'; g.fillText('Build pipeline', 44, 60);
  g.fillStyle = '#34d399'; g.font = '20px sans-serif'; g.fillText('● all checks passing', w - 280, 58);
  const cards = [['#38bdf8', '98%'], ['#a78bfa', '1.2s'], ['#f472b6', '412'], ['#fbbf24', '0']];
  cards.forEach(([c, t], i) => { const x = 24 + i * ((w - 48) / 4); g.fillStyle = '#151c33'; g.fillRect(x, 98, (w - 48) / 4 - 12, 92); g.fillStyle = c; g.fillRect(x, 98, 5, 92); g.fillStyle = '#e5e7eb'; g.font = 'bold 34px sans-serif'; g.fillText(t, x + 22, 158); });
  g.fillStyle = '#151c33'; g.fillRect(24, 210, w * 0.6, h - 234);
  g.strokeStyle = '#38bdf8'; g.lineWidth = 4; g.beginPath();
  let y = h * 0.7; g.moveTo(40, y);
  for (let i = 1; i <= 30; i++) { y = Math.max(h * 0.45, Math.min(h * 0.85, y + (rnd() - 0.55) * 30)); g.lineTo(40 + i * ((w * 0.6 - 40) / 30), y); }
  g.stroke();
  g.fillStyle = '#0a0f1a'; g.fillRect(w * 0.6 + 40, 210, w * 0.4 - 64, h - 234);
  g.font = '16px monospace';
  for (let i = 0; i < 12; i++) { g.fillStyle = i % 4 === 3 ? '#fbbf24' : '#34d399'; g.fillText(`$ job ${i + 1}  ok  ${(rnd() * 9).toFixed(1)}s`, w * 0.6 + 56, 240 + i * 24); }
}

function drawKeys(g: CanvasRenderingContext2D, w: number, h: number) {
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#fff';
  const rows = [15, 14, 14, 13, 12];
  rows.forEach((n, r) => { const kw = (w - 20) / 15; for (let i = 0; i < n; i++) g.fillRect(10 + i * kw + 2 + (r > 0 ? r * 4 : 0), 10 + r * ((h - 20) / 5) + 2, kw - 5, (h - 20) / 5 - 5); });
  g.fillRect(w * 0.28, 10 + 4 * ((h - 20) / 5) + 2, w * 0.4, (h - 20) / 5 - 5);
}

/** Woven-mesh look for the ergonomic back: dark base with a lighter diamond weave (opaque, so it never z-sorts or flickers). */
function drawMesh(g: CanvasRenderingContext2D, w: number, h: number) {
  g.fillStyle = '#14161c'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#4a505d'; g.lineWidth = 3;
  const s = w / 4;
  for (let i = -4; i <= 8; i++) {
    g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s + h, h); g.stroke();
    g.beginPath(); g.moveTo(i * s, h); g.lineTo(i * s + h, 0); g.stroke();
  }
}

function Monitor({ x, ry, tex, reg }: { x: number; ry: number; tex: CanvasTexture; reg: Reg }) {
  // 32" 16:9. Foot rests on the desk, the neck joins foot and panel, the backlight sits flush on the panel's rear face.
  return (
    <group position={[x, 0, 0]} rotation={[0, ry, 0]}>
      <RoundedBox args={[0.34, 0.012, 0.22]} radius={0.005} position={[0, 0.006, 0.02]} castShadow><Mat c="#1b1b22" m={0.7} r={0.3} /></RoundedBox>
      <mesh position={[0, 0.132, -0.03]} castShadow><boxGeometry args={[0.06, 0.24, 0.03]} /><Mat c="#1b1b22" m={0.7} r={0.3} /></mesh>
      <RoundedBox args={[0.74, 0.43, 0.03]} radius={0.008} smoothness={3} position={[0, 0.385, 0]} castShadow><Mat c="#08080c" r={0.35} m={0.4} /></RoundedBox>
      <mesh position={[0, 0.385, 0.0152]}><planeGeometry args={[0.71, 0.4]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
      <mesh position={[0, 0.385, -0.0153]} rotation={[0, Math.PI, 0]}><planeGeometry args={[0.8, 0.49]} /><meshBasicMaterial ref={reg(x * 2)} color="#ff00aa" toneMapped={false} /></mesh>
    </group>
  );
}

/** Ergonomic task chair: mesh back with adjustable lumbar + headrest, 4D arms, waterfall seat, 5-star base on soft casters. Front faces -z. */
function Chair({ position, rotationY }: { position: [number, number, number]; rotationY: number }) {
  const mesh = useCanvasTexture(drawMesh, 256, 256, 6);
  const legs = [0, 1, 2, 3, 4];
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* 5-star base: each arm sits on a stem and a caster whose lowest point is the floor */}
      <mesh position={[0, 0.1, 0]} castShadow><cylinderGeometry args={[0.055, 0.075, 0.05, 18]} /><Mat c={FRAME} m={0.5} r={0.4} /></mesh>
      {legs.map((i) => (
        <group key={i} rotation={[0, (i / 5) * Math.PI * 2 + 0.3, 0]}>
          <mesh position={[0.16, 0.095, 0]} castShadow><boxGeometry args={[0.32, 0.03, 0.05]} /><Mat c={FRAME} m={0.5} r={0.4} /></mesh>
          <mesh position={[0.3, 0.07, 0]}><cylinderGeometry args={[0.009, 0.009, 0.02, 8]} /><Mat c="#555966" m={0.9} r={0.3} /></mesh>
          <mesh position={[0.3, 0.03, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.03, 0.03, 0.026, 14]} /><Mat c="#08080b" r={0.8} /></mesh>
        </group>
      ))}
      {/* gas lift + shroud + seat mechanism */}
      <mesh position={[0, 0.25, 0]} castShadow><cylinderGeometry args={[0.032, 0.032, 0.28, 12]} /><Mat c="#7d808a" m={0.9} r={0.25} /></mesh>
      <mesh position={[0, 0.34, 0]} castShadow><cylinderGeometry args={[0.048, 0.055, 0.1, 14]} /><Mat c={FRAME} m={0.4} r={0.45} /></mesh>
      <RoundedBox args={[0.3, 0.06, 0.3]} radius={0.015} position={[0, 0.4, 0.02]} castShadow><Mat c={FRAME} m={0.4} r={0.45} /></RoundedBox>
      {/* seat: foam cushion with a waterfall front edge */}
      <RoundedBox args={[0.5, 0.07, 0.5]} radius={0.032} smoothness={4} position={[0, 0.465, 0]} castShadow receiveShadow><Mat c={FABRIC} r={0.85} /></RoundedBox>
      <mesh position={[0, 0.474, -0.255]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.032, 0.032, 0.5, 14]} /><Mat c={FABRIC} r={0.85} /></mesh>
      <RoundedBox args={[0.5, 0.012, 0.5]} radius={0.006} position={[0, 0.5, 0]}><Mat c="#272b34" r={0.9} /></RoundedBox>
      {/* backrest: spine post from the mechanism, frame, mesh, lumbar, headrest */}
      <group position={[0, 0.43, 0.2]} rotation={[0.14, 0, 0]}>
        <mesh position={[0, 0.17, 0]} castShadow><boxGeometry args={[0.05, 0.34, 0.05]} /><Mat c={FRAME} m={0.5} r={0.4} /></mesh>
        <mesh position={[-0.225, 0.58, 0]} castShadow><boxGeometry args={[0.03, 0.56, 0.045]} /><Mat c={FRAME} m={0.5} r={0.4} /></mesh>
        <mesh position={[0.225, 0.58, 0]} castShadow><boxGeometry args={[0.03, 0.56, 0.045]} /><Mat c={FRAME} m={0.5} r={0.4} /></mesh>
        <mesh position={[0, 0.3, 0]} castShadow><boxGeometry args={[0.48, 0.03, 0.045]} /><Mat c={FRAME} m={0.5} r={0.4} /></mesh>
        <mesh position={[0, 0.86, 0]} castShadow><boxGeometry args={[0.48, 0.03, 0.045]} /><Mat c={FRAME} m={0.5} r={0.4} /></mesh>
        <mesh position={[0, 0.58, 0.004]}><planeGeometry args={[0.42, 0.53]} /><meshStandardMaterial map={mesh} roughness={0.85} side={2} /></mesh>
        <RoundedBox args={[0.34, 0.11, 0.06]} radius={0.03} smoothness={4} position={[0, 0.46, -0.03]} castShadow><Mat c={BLUE} r={0.7} /></RoundedBox>
        {[-0.06, 0.06].map((px) => <mesh key={px} position={[px, 0.94, 0]}><cylinderGeometry args={[0.009, 0.009, 0.2, 8]} /><Mat c="#7d808a" m={0.9} r={0.25} /></mesh>)}
        <RoundedBox args={[0.28, 0.14, 0.07]} radius={0.04} smoothness={4} position={[0, 1.04, -0.02]} castShadow><Mat c={RED} r={0.7} /></RoundedBox>
      </group>
      {/* 4D armrests: bracket from the mechanism, post, pad */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 0.22, 0.4, 0.02]} castShadow><boxGeometry args={[0.2, 0.03, 0.06]} /><Mat c={FRAME} m={0.5} r={0.4} /></mesh>
          <mesh position={[s * 0.315, 0.5375, 0.02]} castShadow><boxGeometry args={[0.03, 0.2, 0.05]} /><Mat c={FRAME} m={0.5} r={0.4} /></mesh>
          <RoundedBox args={[0.07, 0.035, 0.26]} radius={0.015} smoothness={3} position={[s * 0.315, 0.6425, -0.03]} castShadow><Mat c="#101116" r={0.7} /></RoundedBox>
        </group>
      ))}
    </group>
  );
}

export default function PcSetup() {
  const codeTex = useCanvasTexture(drawCode, 1024, 576);
  const dashTex = useCanvasTexture(drawDash, 1024, 576);
  const keysTex = useCanvasTexture(drawKeys, 512, 160);
  const mats = useRef<{ m: MeshBasicMaterial; ph: number }[]>([]);
  const light = useRef<PointLight>(null);
  const col = useMemo(() => new Color(), []);
  const reg: Reg = (ph) => (m) => { if (m && !mats.current.some((x) => x.m === m)) mats.current.push({ m, ph }); };

  useFrame(({ clock }) => {
    const t = clock.elapsedTime * 0.1;
    for (const { m, ph } of mats.current) m.color.setHSL((t + ph * 0.07) % 1, 1, 0.55);
    if (light.current) { col.setHSL(t % 1, 0.9, 0.55); light.current.color.copy(col); }
  });

  const { x, z, w, d, h } = DESK;
  const MAT_TOP = h + 0.006; // desk mat surface
  return (
    <group name="PcSetup">
      <group position={[x, 0, z]}>
        {/* desk: slab top on two slab legs joined by a back stretcher; back edge flush with the wall */}
        <RoundedBox args={[w, 0.04, d]} radius={0.012} smoothness={3} position={[0, h - 0.02, 0]} castShadow receiveShadow><Mat c="#15151c" r={0.35} /></RoundedBox>
        {[-1, 1].map((s) => (
          <group key={s} position={[s * (w / 2 - 0.06), 0, 0]}>
            <mesh position={[0, (h - 0.04) / 2, 0]} castShadow><boxGeometry args={[0.05, h - 0.04, d - 0.1]} /><Mat c="#26262f" m={0.6} r={0.35} /></mesh>
            <mesh position={[0, 0.01, 0]}><boxGeometry args={[0.07, 0.02, d - 0.04]} /><Mat c="#26262f" m={0.6} r={0.35} /></mesh>
          </group>
        ))}
        <mesh position={[0, h - 0.08, -d / 2 + 0.1]}><boxGeometry args={[w - 0.16, 0.08, 0.02]} /><Mat c="#26262f" m={0.6} r={0.35} /></mesh>
        {/* LED strips glued under the slab edges + a soft floor glow */}
        <mesh position={[0, h - 0.046, d / 2 - 0.03]}><boxGeometry args={[w - 0.1, 0.012, 0.012]} /><meshBasicMaterial ref={reg(0)} color="#ff00aa" toneMapped={false} /></mesh>
        <mesh position={[0, h - 0.046, -d / 2 + 0.03]}><boxGeometry args={[w - 0.1, 0.012, 0.012]} /><meshBasicMaterial ref={reg(2)} color="#ff00aa" toneMapped={false} /></mesh>
        <mesh position={[0, 0.0015, -0.05]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[w - 0.3, 0.5]} /><meshBasicMaterial ref={reg(1)} color="#ff00aa" transparent opacity={0.22} toneMapped={false} /></mesh>

        {/* monitors, feet on the desk */}
        <group position={[0, h, -0.2]}>
          <Monitor x={-0.4} ry={0.26} tex={codeTex} reg={reg} />
          <Monitor x={0.4} ry={-0.26} tex={dashTex} reg={reg} />
        </group>

        {/* desk mat (RGB border underneath), keyboard, mouse: each rests on the surface below it */}
        <RoundedBox args={[1.04, 0.002, 0.42]} radius={0.0008} position={[-0.05, h + 0.001, 0.2]}><meshBasicMaterial ref={reg(3)} color="#ff00aa" toneMapped={false} /></RoundedBox>
        <RoundedBox args={[1.0, 0.004, 0.38]} radius={0.0015} position={[-0.05, h + 0.004, 0.2]} receiveShadow><meshStandardMaterial color="#0a0a10" roughness={0.9} /></RoundedBox>
        <RoundedBox args={[0.5, 0.022, 0.16]} radius={0.006} position={[-0.14, MAT_TOP + 0.011, 0.2]} castShadow><Mat c="#101016" r={0.4} /></RoundedBox>
        <mesh position={[-0.14, MAT_TOP + 0.0225, 0.2]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.48, 0.14]} /><meshBasicMaterial ref={reg(4)} map={keysTex} color="#ff00aa" toneMapped={false} /></mesh>
        <RoundedBox args={[0.07, 0.034, 0.115]} radius={0.02} smoothness={3} position={[0.3, MAT_TOP + 0.017, 0.2]} castShadow><Mat c="#101016" r={0.4} /></RoundedBox>
        <mesh position={[0.3, MAT_TOP + 0.0345, 0.17]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.012, 0.03]} /><meshBasicMaterial ref={reg(5)} color="#ff00aa" toneMapped={false} /></mesh>

        {/* glass-panel tower on the desk, RGB fans on the front */}
        <group position={[0.92, h, -0.05]}>
          <RoundedBox args={[0.26, 0.54, 0.52]} radius={0.01} position={[0, 0.27, 0]} castShadow><Mat c="#0c0c12" r={0.35} m={0.5} /></RoundedBox>
          <mesh position={[0, 0.27, 0.2605]}><planeGeometry args={[0.24, 0.52]} /><meshStandardMaterial color="#05060a" roughness={0.1} metalness={0.2} /></mesh>
          {[0.12, 0.27, 0.42].map((yy, i) => (
            <group key={yy} position={[0, yy, 0.2615]}>
              <mesh><torusGeometry args={[0.06, 0.007, 8, 28]} /><meshBasicMaterial ref={reg(6 + i)} color="#ff00aa" toneMapped={false} /></mesh>
              <mesh><circleGeometry args={[0.014, 12]} /><meshBasicMaterial color="#0a0a10" /></mesh>
            </group>
          ))}
        </group>

        {/* headset on its stand: the band rests on the pole, the cups hang from the band ends */}
        <group position={[-0.95, h, 0.12]}>
          <mesh position={[0, 0.006, 0]}><cylinderGeometry args={[0.06, 0.065, 0.012, 20]} /><Mat c="#1b1b22" m={0.7} r={0.3} /></mesh>
          <mesh position={[0, 0.142, 0]}><cylinderGeometry args={[0.009, 0.009, 0.26, 8]} /><Mat c="#1b1b22" m={0.7} r={0.3} /></mesh>
          <group position={[0, 0.19, 0]}>
            <mesh><torusGeometry args={[0.09, 0.01, 8, 24, Math.PI]} /><Mat c="#101016" r={0.6} /></mesh>
            {[-1, 1].map((s) => <mesh key={s} position={[s * 0.1, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.042, 0.042, 0.035, 18]} /><Mat c="#101016" r={0.6} /></mesh>)}
          </group>
        </group>
        <MonsterCan position={[-0.72, h, 0.3]} rotationY={0.5} />
        <MonsterCan position={[0.66, h, -0.2]} rotationY={-1.1} />
        <mesh position={[0.62, h + 0.0475, 0.3]} castShadow><cylinderGeometry args={[0.035, 0.03, 0.095, 16]} /><Mat c="#e5e7eb" r={0.4} /></mesh>
      </group>

      <Chair position={[2.35, 0, 0.5]} rotationY={-0.7} />
      <pointLight ref={light} position={[x, 1.3, z + 0.7]} intensity={2.4} distance={3.6} decay={2} />
    </group>
  );
}
