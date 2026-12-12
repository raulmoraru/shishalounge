'use client';
import { ArrowLeft } from 'lucide-react';
import { usePortfolioStore } from '@/store/usePortfolioStore';
import { useT } from '@/data/useLocale';

export default function BackPill() {
  const target = usePortfolioStore((s) => s.cameraTarget);
  const setTarget = usePortfolioStore((s) => s.setCameraTarget);
  const t = useT();
  if (target === 'lounge') return null;
  return (
    <button
      onClick={() => setTarget('lounge')}
      className="hud-panel absolute left-3 top-[6.5rem] z-20 flex items-center gap-1.5 !rounded-full px-3.5 py-2 font-mono text-xs text-slate-200 transition hover:border-teal-400/50 hover:text-white md:left-6 xl:top-24"
    ><ArrowLeft size={13} />{t.backToLounge} <span className="hidden text-slate-500 md:inline">· Esc</span></button>
  );
}
