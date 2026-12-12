'use client';
// Soft volumetric smoke built from billboard sprites with a wispy generated texture.
// mode 'bowl'   : continuous thin smoke off the coals, thicker while the avatar inhales.
// mode 'exhale' : a drifting cloud that appears while avatarState === 'exhaling'.
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CanvasTexture, Color, MathUtils, SpriteMaterial, type Sprite } from 'three';
import { usePortfolioStore } from '@/store/usePortfolioStore';
import { useQuality } from '@/store/useQuality';

let cached: CanvasTexture | null = null;
function smokeTexture(): CanvasTexture {
  if (cached) return cached;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 16; i++) {
    const x = 64 + (rnd() - 0.5) * 40, y = 64 + (rnd() - 0.5) * 40, r = 16 + rnd() * 18;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, 'rgba(255,255,255,0.34)');
    grad.addColorStop(0.6, 'rgba(255,255,255,0.12)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
  }
  cached = new CanvasTexture(c);
  return cached;
}

interface SmokeProps {
  mode: 'bowl' | 'exhale';
  count?: number;
  /** Total displacement of a puff over its life (local units). */
  drift: [number, number, number];
  size?: number;
  spread?: number;
  /** Life cycles per second. */
  rate?: number;
  /** Max opacity of one puff. */
  peak?: number;
}

const WARM = new Color('#ffd2a6');
const COOL = new Color('#b9c2d3');

/** Fewer, slightly bigger and denser puffs on weaker tiers: about the same cloud for far less overdraw. */
const DENSITY = { high: 1, medium: 0.6, low: 0.35 } as const;

export default function Smoke({ mode, count: full = 24, drift, size: baseSize = 0.1, spread = 0.06, rate = 0.2, peak: basePeak = 0.3 }: SmokeProps) {
  const k = DENSITY[useQuality((s) => s.tier)];
  const count = Math.max(4, Math.round(full * k));
  const size = baseSize * (1 + (1 - k) * 0.5), peak = Math.min(1, basePeak / Math.sqrt(k));
  const sprites = useRef<(Sprite | null)[]>([]);
  const level = useRef(mode === 'bowl' ? 0.35 : 0);
  const mats = useMemo(() => {
    const map = smokeTexture();
    return Array.from({ length: count }, () => new SpriteMaterial({ map, transparent: true, depthWrite: false, opacity: 0, color: COOL.clone() }));
  }, [count]);

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    const st = usePortfolioStore.getState().avatarState;
    const target = mode === 'bowl' ? (st === 'inhaling' ? 1 : 0.35) : st === 'exhaling' || st === 'coughing' ? 1 : st === 'speaking' ? 0.4 : 0;
    level.current = MathUtils.damp(level.current, target, mode === 'bowl' ? 2.5 : 5, dt);
    const speed = rate * (mode === 'bowl' ? 1 + level.current * 0.8 : 1);
    sprites.current.forEach((s, i) => {
      if (!s) return;
      const life = (t * speed + i / count) % 1;
      const sway = Math.sin(t * 0.9 + i * 1.9) * spread * life;
      s.position.set(drift[0] * life + sway, drift[1] * life, drift[2] * life + Math.cos(t * 0.7 + i * 1.3) * spread * 0.6 * life);
      s.scale.setScalar(size * (0.45 + life * 2.6));
      const m = mats[i];
      m.opacity = level.current * peak * Math.min(life * 5, 1) * Math.pow(1 - life, 1.4);
      // a faded-out puff is still a draw call and full-quad overdraw: skip it (most of the exhale cloud, most of the time)
      s.visible = m.opacity > 0.004;
      if (!s.visible) return;
      m.rotation = i * 1.3 + t * 0.12 * (i % 2 ? 1 : -1);
      m.color.lerpColors(WARM, COOL, Math.min(life * 2.2, 1));
    });
  });

  return (
    <group>
      {mats.map((m, i) => (
        <sprite key={i} ref={(s) => { sprites.current[i] = s; }} material={m} raycast={() => null} />
      ))}
    </group>
  );
}
