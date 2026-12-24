'use client';
import { useEffect, useRef, useState } from 'react';
import { usePortfolioStore } from '@/store/usePortfolioStore';

const SIGN = 'RAUL.DEV';
const COPY = {
  en: {
    label: 'Loading the lounge', tagline: 'Frontend · Full-Stack · AI Tooling',
    steps: ['Unrolling the rug', 'Fluffing the couch cushions', 'Waking up the cats', 'Polishing the R1', 'Booting the laptop', 'Packing the bowl', 'Dimming the lights', 'Calling Raul down'],
  },
  ro: {
    label: 'Se încarcă lounge-ul', tagline: 'Frontend · Full-Stack · Unelte AI',
    steps: ['Întindem covorul', 'Aranjăm pernele', 'Trezim pisicile', 'Lustruim R1-ul', 'Pornim laptopul', 'Pregătim narghileaua', 'Stingem luminile', 'Îl chemăm pe Raul'],
  },
};

/**
 * First-visit loader for the 3D lounge: a neon RAUL.DEV sign whose tubes light up one by one as the room loads, over a
 * receding grid. Covers the whole start, from downloading the 3D code to the shaders compiling, and lifts once the
 * scene has drawn its first frames (sceneReady), which is when the avatar drops in. During a 3D/2D switch the
 * transition overlay shows progress instead, so this one stays out of the way.
 * Reads the progress mirrored into the store: importing drei here would pull three.js into the first page load.
 */
export default function LoungeLoader() {
  const locale = usePortfolioStore((s) => s.locale);
  const ready = usePortfolioStore((s) => s.sceneReady);
  const progress = usePortfolioStore((s) => s.loadProgress.progress);
  const active = usePortfolioStore((s) => s.loadProgress.active);
  // mounted under a view switch (or with the room already up): that overlay owns the loading, never show this one
  const [gone, setGone] = useState(() => { const s = usePortfolioStore.getState(); return s.viewTransition !== null || s.sceneReady; });
  const [leaving, setLeaving] = useState(false);
  const [creep, setCreep] = useState(0);
  const shown = useRef(0);

  // the phases without real numbers (downloading the 3D code, compiling shaders) still move, slowly
  useEffect(() => {
    if (gone) return;
    const id = setInterval(() => setCreep((c) => c + 1), 120);
    return () => clearInterval(id);
  }, [gone]);

  useEffect(() => {
    if (!ready || gone) return;
    setLeaving(true);
    const t = setTimeout(() => setGone(true), 1100);
    return () => clearTimeout(t);
  }, [ready, gone]);

  if (gone) return null;
  const t = COPY[locale];
  const assetsDone = progress >= 100 && !active;
  const target = ready ? 100
    : assetsDone ? Math.min(99, 92 + creep * 0.05) // shaders compiling
    : active || progress > 0 ? 10 + progress * 0.82
    : Math.min(10, creep * 0.35); // 3D code downloading
  shown.current = Math.max(shown.current, target); // never runs backwards
  const pct = shown.current;
  const step = t.steps[Math.min(t.steps.length - 1, Math.floor((pct / 100) * t.steps.length))];
  const litCount = ready ? SIGN.length : Math.floor((pct / 100) * (SIGN.length + 1));

  return (
    <div role="status" aria-live="polite" aria-label={`${t.label} ${Math.round(pct)}%`} className={`ll-root ${leaving ? 'll-leave' : ''}`}>
      <div aria-hidden className="ll-haze" />
      <div aria-hidden className="vt-grid ll-floor" />

      <div className="relative flex h-full flex-col items-center justify-center px-6">
        <p aria-hidden className="ll-sign">
          {SIGN.split('').map((ch, i) => (
            <span key={i} className={`ll-tube ${ch === '.' ? 'll-dot' : i > 4 ? 'll-pink' : ''} ${i < litCount ? 'll-lit' : ''}`} style={{ animationDelay: `${(i % 3) * 40}ms` }}>{ch}</span>
          ))}
        </p>
        <p className="ll-tagline mt-3 font-mono text-[11px] uppercase tracking-[0.35em] text-slate-400">{t.tagline}</p>

        <div className="mt-10 w-[min(18rem,80vw)]">
          <div className="h-[2px] overflow-hidden rounded-full bg-white/[0.08]">
            <div className="ll-bar h-full rounded-full" style={{ width: `${pct}%` }} />
          </div>
          <div className="mt-3 flex items-baseline justify-between font-mono text-[11px]">
            <span key={step} className="ll-step text-slate-300">{step}…</span>
            <span className="tabular-nums text-teal-300/80">{Math.round(pct)}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
