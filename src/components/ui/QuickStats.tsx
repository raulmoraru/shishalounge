'use client';
import { usePortfolioStore } from '@/store/usePortfolioStore';
import { QUICK_STATS } from '@/data/cvData';

export default function QuickStats() {
  const lounge = usePortfolioStore((s) => s.cameraTarget === 'lounge');
  return (
    <aside
      aria-label="Quick stats"
      className={`pointer-events-none absolute left-6 top-1/2 z-10 hidden w-60 -translate-y-1/2 rounded-2xl border border-white/10 bg-[#111827]/65 p-5 backdrop-blur-md transition-opacity duration-500 lg:block ${lounge ? 'opacity-100' : 'opacity-0'}`}
    >
      <h2 className="mb-3 text-xs font-bold uppercase tracking-widest text-slate-400">Quick stats</h2>
      <ul className="space-y-2 text-sm text-slate-200">
        {QUICK_STATS.map((s) => (
          <li key={s} className="flex gap-2"><span className="text-slate-500">•</span>{s}</li>
        ))}
      </ul>
    </aside>
  );
}
