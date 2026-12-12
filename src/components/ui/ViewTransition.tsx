'use client';
import { useEffect, useRef, useState } from 'react';
import { usePortfolioStore } from '@/store/usePortfolioStore';

const COPY = {
  en: { to3d: 'Entering the lounge', to2d: 'Flattening to 2D', sub3d: 'Lighting the coals · loading the room', sub2d: 'Folding the room into a page' },
  ro: { to3d: 'Intrăm în lounge', to2d: 'Trecem în 2D', sub3d: 'Aprindem cărbunii · încărcăm camera', sub2d: 'Împăturim camera într-o pagină' },
};

/**
 * Full-screen 3D <-> 2D switch. An iris opens from the toggle that was clicked, a wireframe cube collapses into a page
 * (to 2D) or a page extrudes into a spinning cube (to 3D) over a receding neon grid, then the overlay dissolves.
 * Going to 3D it waits for the real scene (see the store's switchView), and the bar shows the actual asset progress.
 */
export default function ViewTransition() {
  const vt = usePortfolioStore((s) => s.viewTransition);
  const locale = usePortfolioStore((s) => s.locale);
  // mirrored from drei's useProgress by the scene (SceneCanvas): importing drei here would pull all of three.js into the first page load
  const progress = usePortfolioStore((s) => s.loadProgress.progress);
  const loading = usePortfolioStore((s) => s.loadProgress.active);
  const [fake, setFake] = useState(0);
  const shown = useRef(0);

  // 2D has nothing to load: the bar runs on a short timer; 3D shows real progress, with a slow creep while it starts
  useEffect(() => {
    if (!vt) { setFake(0); return; }
    const id = setInterval(() => setFake((f) => Math.min(f + (vt.to === '2d' ? 9 : 2.5), vt.to === '2d' ? 100 : 88)), 60);
    return () => clearInterval(id);
  }, [vt?.to, vt === null]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!vt) { shown.current = 0; return null; }
  const t = COPY[locale];
  const to3d = vt.to === '3d';
  // never runs backwards (asset progress and the timer take turns leading)
  shown.current = Math.max(shown.current, vt.phase === 'reveal' ? 100 : to3d && loading ? Math.max(fake, progress) : fake);
  const pct = shown.current;

  return (
    <div
      aria-live="polite" role="status"
      className={`vt-root fixed inset-0 z-[100] overflow-hidden bg-[#070a12] ${vt.phase === 'reveal' ? 'vt-out' : 'vt-in'}`}
      style={{ ['--vx' as string]: `${vt.x}px`, ['--vy' as string]: `${vt.y}px` }}
    >
      {/* receding neon grid + glow */}
      <div aria-hidden className="vt-grid" />
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(50%_45%_at_50%_45%,rgba(45,212,191,0.16),transparent_70%)]" />
      <div aria-hidden className="vt-scan" />

      <div className="relative flex h-full flex-col items-center justify-center gap-9">
        <div className="vt-stage" aria-hidden>
          <div className={`vt-cube ${to3d ? 'vt-extrude' : 'vt-flatten'}`}>
            {['front', 'back', 'right', 'left', 'top', 'bottom'].map((f) => <span key={f} className={`vt-face vt-${f}`} />)}
            {/* page lines, visible while the cube is a flat sheet */}
            <span className="vt-lines"><i /><i /><i /><i /><i /></span>
          </div>
        </div>

        <div className="w-64 text-center">
          <p className="vt-title text-lg font-semibold tracking-tight text-white">{to3d ? t.to3d : t.to2d}</p>
          <p className="mt-1 font-mono text-[11px] tracking-wide text-slate-400">{to3d ? t.sub3d : t.sub2d}</p>
          <div className="mt-5 h-[3px] overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-gradient-to-r from-teal-400 via-emerald-300 to-fuchsia-400 shadow-[0_0_12px_rgba(45,212,191,0.8)] transition-[width] duration-200 ease-out" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-2 font-mono text-[10px] tabular-nums text-teal-300/80">{Math.round(pct)}%</p>
        </div>
      </div>
    </div>
  );
}
