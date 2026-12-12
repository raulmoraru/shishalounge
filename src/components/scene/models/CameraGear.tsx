'use client';
// A floor-standing shelf of filmmaking gear against the back wall: cinema camera, prime lenses, gimbal,
// shotgun mic, headphones, LED panel, film cans, megaphone, clapperboard, flight cases, and a tripod with a second camera.
// Everything is built from primitives and rests on a surface (nothing floats). Local origin = floor, centre of the unit,
// back of the unit against the wall (+Z is toward the room).
import { useMemo } from 'react';
import { CanvasTexture, DoubleSide, Quaternion, SRGBColorSpace, Vector3 } from 'three';
import { PROFILE } from '@/data/cvData';
import Tier from '../Tier';

type V3 = [number, number, number];
const Mat = ({ c, r = 0.6, m = 0, e, ei = 0, o }: { c: string; r?: number; m?: number; e?: string; ei?: number; o?: number }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e ?? '#000'} emissiveIntensity={ei} transparent={o !== undefined} opacity={o ?? 1} />
);
const BLACK = '#17181b', DARK = '#26282c', ALU = '#8c9096', WOOD = '#6a4630';

/** Cylinder from point a to point b (used for tripod legs and booms). */
function Rod({ a, b, r, c = DARK, m = 0.4 }: { a: V3; b: V3; r: number; c?: string; m?: number }) {
  const { pos, quat, len } = useMemo(() => {
    const A = new Vector3(...a), B = new Vector3(...b);
    const dir = B.clone().sub(A);
    return { pos: A.clone().add(B).multiplyScalar(0.5).toArray() as V3, quat: new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir.clone().normalize()), len: dir.length() };
  }, [a, b]);
  return <mesh position={pos} quaternion={quat} castShadow><cylinderGeometry args={[r, r, len, 10]} /><Mat c={c} m={m} r={0.45} /></mesh>;
}

function useClapTextures() {
  return useMemo(() => {
    const stripe = document.createElement('canvas'); stripe.width = 512; stripe.height = 64;
    let g = stripe.getContext('2d')!;
    g.fillStyle = '#f4f4f2'; g.fillRect(0, 0, 512, 64);
    g.fillStyle = '#111';
    for (let x = -64; x < 576; x += 64) { g.beginPath(); g.moveTo(x, 64); g.lineTo(x + 32, 64); g.lineTo(x + 64, 0); g.lineTo(x + 32, 0); g.closePath(); g.fill(); }
    const face = document.createElement('canvas'); face.width = 512; face.height = 384;
    g = face.getContext('2d')!;
    g.fillStyle = '#141416'; g.fillRect(0, 0, 512, 384);
    g.strokeStyle = '#e8e8e4'; g.lineWidth = 3; g.fillStyle = '#e8e8e4';
    g.strokeRect(14, 14, 484, 356);
    for (const y of [104, 194, 284]) { g.beginPath(); g.moveTo(14, y); g.lineTo(498, y); g.stroke(); }
    g.beginPath(); g.moveTo(190, 104); g.lineTo(190, 194); g.moveTo(340, 104); g.lineTo(340, 194); g.stroke();
    g.font = '600 20px system-ui, sans-serif';
    g.fillText('PROD.', 28, 42); g.fillText('DIRECTOR', 28, 132); g.fillText('SCENE', 28, 222); g.fillText('CAMERA', 28, 312);
    g.fillText('ROLL', 204, 132); g.fillText('TAKE', 354, 132); g.fillText('DATE', 204, 222);
    g.font = '800 44px system-ui, sans-serif';
    g.fillText('RAUL.DEV', 130, 70); g.fillText(PROFILE.name.split(' ')[1]?.toUpperCase() ?? '', 70, 172); g.fillText('01', 210, 172); g.fillText('07', 360, 172);
    g.font = '700 34px system-ui, sans-serif'; g.fillText('A', 150, 340);
    const mk = (c: HTMLCanvasElement) => { const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t; };
    return { stripe: mk(stripe), face: mk(face) };
  }, []);
}

function Clapper() {
  const tex = useClapTextures();
  // leans against the back panel; bottom edge rests on the top board
  return (
    <group position={[-0.02, 0, -0.07]} rotation={[-0.42, 0, 0]}>
      <mesh position={[0, 0.13, 0]} castShadow><boxGeometry args={[0.34, 0.26, 0.012]} /><Mat c={BLACK} r={0.6} /></mesh>
      <mesh position={[0, 0.13, 0.0065]}><planeGeometry args={[0.33, 0.25]} /><meshBasicMaterial map={tex.face} toneMapped={false} /></mesh>
      {/* fixed bar under the clap stick */}
      <mesh position={[0, 0.278, 0.001]}><boxGeometry args={[0.34, 0.03, 0.012]} /><meshStandardMaterial map={tex.stripe} roughness={0.6} /></mesh>
      {/* clap stick, hinged on the left, slightly open */}
      <group position={[-0.17, 0.295, 0.004]} rotation={[0, 0, 0.16]}>
        <mesh position={[0.17, 0.014, 0]} castShadow><boxGeometry args={[0.34, 0.028, 0.012]} /><meshStandardMaterial map={tex.stripe} roughness={0.6} /></mesh>
        <mesh><cylinderGeometry args={[0.009, 0.009, 0.016, 10]} /><Mat c={ALU} m={0.8} /></mesh>
      </group>
    </group>
  );
}

function Lens({ r, h, ring = '#3b3d42' }: { r: number; h: number; ring?: string }) {
  // upright prime lens: barrel, focus ring, aperture ring, glass cap on top
  return (
    <group>
      <mesh position={[0, h / 2, 0]} castShadow><cylinderGeometry args={[r, r * 1.04, h, 28]} /><Mat c={BLACK} r={0.5} m={0.3} /></mesh>
      <mesh position={[0, h * 0.62, 0]}><cylinderGeometry args={[r * 1.07, r * 1.07, h * 0.28, 28]} /><Mat c={ring} r={0.9} /></mesh>
      <mesh position={[0, h * 0.28, 0]}><cylinderGeometry args={[r * 1.05, r * 1.05, h * 0.1, 28]} /><Mat c="#6a6d73" r={0.4} m={0.8} /></mesh>
      <mesh position={[0, h + 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[r * 0.82, 28]} /><meshPhysicalMaterial color="#1f3550" roughness={0.05} metalness={0.2} clearcoat={1} envMapIntensity={2.5} /></mesh>
    </group>
  );
}

function CinemaCamera({ scale = 1 }: { scale?: number }) {
  // body sits on y=0, lens points toward +Z
  return (
    <group scale={scale}>
      <mesh position={[0, 0.07, 0]} castShadow><boxGeometry args={[0.2, 0.14, 0.15]} /><Mat c={DARK} r={0.5} m={0.5} /></mesh>
      <mesh position={[0, 0.145, -0.01]}><boxGeometry args={[0.16, 0.012, 0.1]} /><Mat c={BLACK} /></mesh>
      {/* top handle */}
      <mesh position={[-0.05, 0.168, 0]}><boxGeometry args={[0.012, 0.03, 0.05]} /><Mat c={BLACK} /></mesh>
      <mesh position={[0.05, 0.168, 0]}><boxGeometry args={[0.012, 0.03, 0.05]} /><Mat c={BLACK} /></mesh>
      <mesh position={[0, 0.186, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.009, 0.009, 0.112, 10]} /><Mat c={BLACK} /></mesh>
      {/* lens: mount, barrel, focus ring, front glass, hood */}
      <mesh position={[0, 0.075, 0.095]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.05, 0.05, 0.04, 24]} /><Mat c="#8c9096" m={0.9} r={0.3} /></mesh>
      <mesh position={[0, 0.075, 0.175]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.046, 0.05, 0.12, 24]} /><Mat c={BLACK} r={0.5} m={0.3} /></mesh>
      <mesh position={[0, 0.075, 0.16]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.053, 0.053, 0.035, 24]} /><Mat c="#3b3d42" r={0.9} /></mesh>
      <mesh position={[0, 0.075, 0.2]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.055, 0.048, 0.05, 24, 1, true]} /><meshStandardMaterial color={BLACK} side={DoubleSide} roughness={0.8} /></mesh>
      <mesh position={[0, 0.075, 0.2351]} rotation={[0, 0, 0]}><circleGeometry args={[0.04, 24]} /><meshPhysicalMaterial color="#1b2f4a" roughness={0.05} clearcoat={1} envMapIntensity={2.5} /></mesh>
      {/* side monitor + battery plate + record light */}
      <mesh position={[-0.112, 0.085, -0.01]} rotation={[0, -0.25, 0]}><boxGeometry args={[0.01, 0.07, 0.1]} /><Mat c={BLACK} /></mesh>
      <mesh position={[-0.119, 0.085, -0.014]} rotation={[0, -0.25, 0]}><planeGeometry args={[0.005, 0.005]} /><meshBasicMaterial color="#000" /></mesh>
      <mesh position={[0, 0.07, -0.09]}><boxGeometry args={[0.14, 0.1, 0.03]} /><Mat c={BLACK} r={0.6} /></mesh>
      <mesh position={[0.06, 0.12, 0.077]}><sphereGeometry args={[0.006, 10, 10]} /><Mat c="#ff2a2a" e="#ff2a2a" ei={2} /></mesh>
    </group>
  );
}

function Gimbal() {
  // handheld 3-axis stabilizer standing on its handle, holding a small camera
  return (
    <group>
      <mesh position={[0, 0.07, 0]} castShadow><cylinderGeometry args={[0.02, 0.024, 0.14, 16]} /><Mat c={BLACK} r={0.85} /></mesh>
      <mesh position={[0, 0.1, 0.022]}><boxGeometry args={[0.018, 0.04, 0.008]} /><Mat c={DARK} /></mesh>
      <mesh position={[0, 0.16, 0]}><cylinderGeometry args={[0.032, 0.032, 0.045, 18]} /><Mat c={DARK} m={0.6} r={0.4} /></mesh>
      <mesh position={[0.06, 0.182, 0]} castShadow><boxGeometry args={[0.13, 0.02, 0.026]} /><Mat c={DARK} m={0.5} /></mesh>
      <mesh position={[0.12, 0.2, 0]}><cylinderGeometry args={[0.028, 0.028, 0.04, 18]} /><Mat c={DARK} m={0.6} r={0.4} /></mesh>
      <mesh position={[0.07, 0.226, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.025, 0.025, 0.05, 18]} /><Mat c={DARK} m={0.6} r={0.4} /></mesh>
      <mesh position={[0.07, 0.253, 0]}><boxGeometry args={[0.07, 0.014, 0.1]} /><Mat c={BLACK} /></mesh>
      <group position={[0.07, 0.26, 0]} scale={0.5}><CinemaCamera /></group>
    </group>
  );
}

function ShotgunMic() {
  // lying along X on the shelf: capsule inside a furry windscreen
  return (
    <group position={[0, 0.045, 0]} rotation={[0, 0, Math.PI / 2]}>
      <mesh castShadow><cylinderGeometry args={[0.04, 0.04, 0.3, 18]} /><Mat c="#4d4a47" r={1} /></mesh>
      <mesh position={[0.155, 0, 0]}><sphereGeometry args={[0.04, 14, 10]} /><Mat c="#4d4a47" r={1} /></mesh>
      <mesh position={[-0.17, 0, 0]}><cylinderGeometry args={[0.022, 0.026, 0.06, 14]} /><Mat c={BLACK} m={0.5} r={0.4} /></mesh>
    </group>
  );
}

function Headphones() {
  // standing on the shelf: band arcs over, cups at the ends
  return (
    <group>
      <mesh position={[0, 0.075, 0]} castShadow><torusGeometry args={[0.075, 0.009, 8, 28, Math.PI]} /><Mat c={BLACK} r={0.7} /></mesh>
      {[-1, 1].map((sx) => (
        <group key={sx} position={[sx * 0.075, 0.045, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.045, 0.045, 0.03, 22]} /><Mat c={DARK} r={0.5} m={0.4} /></mesh>
          <mesh position={[-sx * 0.019, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.04, 0.04, 0.012, 22]} /><Mat c="#2a2a2c" r={1} /></mesh>
        </group>
      ))}
    </group>
  );
}

function LedPanel() {
  return (
    <group>
      <mesh position={[0, 0.008, 0]}><cylinderGeometry args={[0.07, 0.07, 0.016, 18]} /><Mat c={BLACK} r={0.6} /></mesh>
      <mesh position={[0, 0.05, 0]}><cylinderGeometry args={[0.012, 0.012, 0.07, 10]} /><Mat c={ALU} m={0.8} r={0.4} /></mesh>
      <mesh position={[0, 0.125, 0]} castShadow><boxGeometry args={[0.22, 0.13, 0.03]} /><Mat c={BLACK} r={0.5} /></mesh>
      <mesh position={[0, 0.125, 0.0165]}><planeGeometry args={[0.2, 0.11]} /><meshStandardMaterial color="#fff3dc" emissive="#ffe2b0" emissiveIntensity={1.6} /></mesh>
    </group>
  );
}

function FlightCase({ w, h, d }: { w: number; h: number; d: number }) {
  return (
    <group>
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow><boxGeometry args={[w, h, d]} /><Mat c="#232427" r={0.7} m={0.2} /></mesh>
      {[-1, 1].map((sx) => [-1, 1].map((sz) => (
        <mesh key={`${sx}${sz}`} position={[sx * (w / 2 - 0.012), h - 0.012, sz * (d / 2 - 0.012)]}><boxGeometry args={[0.03, 0.03, 0.03]} /><Mat c={ALU} m={0.9} r={0.3} /></mesh>
      )))}
      <mesh position={[0, h * 0.62, d / 2 + 0.004]}><boxGeometry args={[0.07, 0.025, 0.008]} /><Mat c={ALU} m={0.9} r={0.3} /></mesh>
      <mesh position={[0, h - 0.002, 0]}><boxGeometry args={[w + 0.004, 0.004, d + 0.004]} /><Mat c={ALU} m={0.8} r={0.4} /></mesh>
    </group>
  );
}

function Megaphone() {
  // cone lying on its side, axis tilted so the lowest generator touches the board
  const R = 0.13, r = 0.045, L = 0.36;
  const tilt = Math.asin((R - r) / L);
  return (
    <group position={[0, R, 0]} rotation={[0, 0, -Math.PI / 2 + tilt]}>
      <mesh castShadow><cylinderGeometry args={[r, R, L, 28, 1, true]} /><meshStandardMaterial color="#c0392b" roughness={0.45} side={DoubleSide} /></mesh>
      <mesh position={[0, -L / 2 + 0.05, 0]}><cylinderGeometry args={[r + 0.026, r + 0.044, 0.045, 28, 1, true]} /><meshStandardMaterial color="#f4f1ea" roughness={0.5} side={DoubleSide} /></mesh>
      <mesh position={[0, L / 2 + 0.04, 0]}><cylinderGeometry args={[0.028, 0.03, 0.08, 14]} /><Mat c={BLACK} r={0.6} /></mesh>
    </group>
  );
}

function Tripod() {
  const head: V3 = [0, 1.28, 0];
  const feet: V3[] = [[0.36, 0, 0.1], [-0.2, 0, 0.32], [-0.2, 0, -0.3]];
  return (
    <group>
      {feet.map((f, i) => <Rod key={i} a={[head[0] + f[0] * 0.06, head[1] - 0.05, head[2] + f[2] * 0.06]} b={f} r={0.014} c="#2d2f33" m={0.6} />)}
      {feet.map((f, i) => <mesh key={`f${i}`} position={[f[0], 0.012, f[2]]}><cylinderGeometry args={[0.02, 0.022, 0.024, 10]} /><Mat c={BLACK} r={0.9} /></mesh>)}
      <mesh position={[0, 1.2, 0]}><cylinderGeometry args={[0.03, 0.04, 0.08, 14]} /><Mat c={DARK} m={0.6} r={0.4} /></mesh>
      <mesh position={[0, 1.255, 0]}><cylinderGeometry args={[0.035, 0.035, 0.03, 16]} /><Mat c={ALU} m={0.8} r={0.35} /></mesh>
      {/* fluid head + pan handle */}
      <mesh position={[0, 1.295, 0]} castShadow><boxGeometry args={[0.1, 0.05, 0.12]} /><Mat c={BLACK} m={0.4} r={0.5} /></mesh>
      <Rod a={[-0.04, 1.29, -0.02]} b={[-0.22, 1.2, -0.12]} r={0.009} c={BLACK} />
      <mesh position={[-0.235, 1.195, -0.125]}><cylinderGeometry args={[0.014, 0.014, 0.06, 10]} /><Mat c={BLACK} r={0.9} /></mesh>
      <mesh position={[0, 1.325, 0]}><boxGeometry args={[0.14, 0.012, 0.16]} /><Mat c={ALU} m={0.8} r={0.3} /></mesh>
      <group position={[0, 1.331, 0.0]} scale={0.75}><CinemaCamera /></group>
    </group>
  );
}

export default function CameraGear({ position = [-2.2, 0, -1.05] as V3 }: { position?: V3 }) {
  const W = 1.5, D = 0.4, T = 0.04;
  const tiers = [0.04, 0.42, 0.8, 1.18, 1.62]; // top surface of each board
  return (
    <group name="CameraGear" position={position}>
      {/* carcass: sides, back, boards */}
      {[-1, 1].map((sx) => <mesh key={sx} position={[sx * (W / 2 + T / 2), 0.81, 0]} castShadow receiveShadow><boxGeometry args={[T, 1.62, D]} /><Mat c={WOOD} r={0.6} /></mesh>)}
      <mesh position={[0, 0.81, -D / 2 + 0.01]} receiveShadow><boxGeometry args={[W, 1.62, 0.02]} /><Mat c="#3b2a20" r={0.8} /></mesh>
      {tiers.map((y, i) => <mesh key={i} position={[0, y - T / 2, 0]} castShadow receiveShadow><boxGeometry args={[W, T, D]} /><Mat c={WOOD} r={0.55} /></mesh>)}
      {/* warm wash from a little strip under the top board */}
      <mesh position={[0, 1.58, D / 2 - 0.03]}><boxGeometry args={[W - 0.1, 0.012, 0.012]} /><Mat c="#ffd9a0" e="#ffcf8a" ei={3} /></mesh>
      <Tier min="medium"><pointLight position={[0, 1.4, 0.45]} color="#ffcf8a" intensity={2.2} distance={3} /></Tier>

      {/* top board (1.62): film cans, clapperboard, megaphone */}
      <group position={[-0.5, 1.62, 0.02]}>
        {[0, 1, 2].map((i) => <mesh key={i} position={[(i - 1) * 0.008, 0.02 + i * 0.04, 0]} castShadow><cylinderGeometry args={[0.12, 0.12, 0.038, 28]} /><Mat c="#9a9da2" m={0.8} r={0.35} /></mesh>)}
        <mesh position={[0, 0.123, 0]}><cylinderGeometry args={[0.03, 0.03, 0.008, 12]} /><Mat c={BLACK} /></mesh>
      </group>
      <group position={[0, 1.62, 0]}><Clapper /></group>
      <group position={[0.4, 1.62, 0.03]}><Megaphone /></group>

      {/* T3 (1.18): shotgun mic, headphones, LED panel, cable coil */}
      <group position={[-0.42, 1.18, 0.02]}><ShotgunMic /></group>
      <group position={[-0.03, 1.18, 0.04]}><Headphones /></group>
      <group position={[0.38, 1.18, 0.02]}><LedPanel /></group>
      <mesh position={[0.62, 1.18 + 0.008, 0.08]} rotation={[-Math.PI / 2, 0, 0]}><torusGeometry args={[0.045, 0.008, 8, 24]} /><Mat c={BLACK} r={0.8} /></mesh>

      {/* T2 (0.80): cinema camera, primes, memory card box */}
      <group position={[-0.4, 0.8, -0.05]}><CinemaCamera /></group>
      <group position={[-0.02, 0.8, 0.03]}><Lens r={0.048} h={0.12} /></group>
      <group position={[0.1, 0.8, 0.05]}><Lens r={0.054} h={0.15} ring="#4b4f55" /></group>
      <group position={[0.23, 0.8, 0.02]}><Lens r={0.044} h={0.1} /></group>
      <group position={[0.35, 0.8, 0.05]}><Lens r={0.06} h={0.17} ring="#4b4f55" /></group>
      <mesh position={[0.6, 0.8 + 0.012, 0.06]} castShadow><boxGeometry args={[0.1, 0.024, 0.07]} /><Mat c="#2d4a6e" r={0.5} /></mesh>

      {/* T1 (0.42): gimbal, flight case, SSD */}
      <group position={[-0.5, 0.42, 0.02]}><Gimbal /></group>
      <group position={[0.15, 0.42, 0.0]}><FlightCase w={0.4} h={0.24} d={0.28} /></group>
      <mesh position={[0.58, 0.42 + 0.01, 0.07]} castShadow><boxGeometry args={[0.09, 0.02, 0.06]} /><Mat c="#cfd2d6" m={0.8} r={0.3} /></mesh>

      {/* T0 (0.04): bigger cases */}
      <group position={[-0.3, 0.04, 0.0]}><FlightCase w={0.5} h={0.22} d={0.3} /></group>
      <group position={[0.3, 0.04, 0.0]}><FlightCase w={0.34} h={0.16} d={0.28} /></group>

      {/* tripod standing beside the unit, with a second camera on top */}
      <group position={[1.15, 0, 0.12]}><Tripod /></group>
    </group>
  );
}
