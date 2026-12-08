'use client';
import { usePortfolioStore, type LaptopTab } from '@/store/usePortfolioStore';
import { EXPERIENCE, PROJECTS, TECH_STACK } from '@/data/cvData';

const TABS: LaptopTab[] = ['Experience', 'Featured Projects', 'Tech Stack'];

export default function LaptopScreen({ compact = false }: { compact?: boolean }) {
  const tab = usePortfolioStore((s) => s.laptopTab);
  const setTab = usePortfolioStore((s) => s.setLaptopTab);
  const sz = compact ? 'text-[8px] leading-tight' : 'text-sm';
  return (
    <div className={`flex h-full flex-col ${sz}`}>
      <div className="flex gap-1 border-b border-white/10 p-1">
        {TABS.map((t) => (
          <button
            key={t} onClick={() => setTab(t)}
            className={`rounded px-2 py-1 ${tab === t ? 'bg-sky-500/20 text-sky-300' : 'text-slate-400 hover:text-slate-200'}`}
          >{t}</button>
        ))}
      </div>
      <div className="flex-1 space-y-2 overflow-y-auto p-2">
        {tab === 'Experience' && EXPERIENCE.map((e) => (
          <div key={e.role + e.period}>
            <p className="font-semibold text-slate-100">{e.role} · {e.company} <span className="font-normal text-slate-400">{e.period}</span></p>
            <ul className="ml-3 list-disc text-slate-300">{e.points.map((p) => <li key={p}>{p}</li>)}</ul>
          </div>
        ))}
        {tab === 'Featured Projects' && PROJECTS.map((p) => (
          <div key={p.name}>
            <p className="font-semibold text-slate-100">{p.name}</p>
            <p className="text-slate-300">{p.blurb}</p>
            <p className="text-sky-300">{p.tags.join(' · ')}</p>
          </div>
        ))}
        {tab === 'Tech Stack' && Object.entries(TECH_STACK).map(([k, v]) => (
          <div key={k}><p className="font-semibold text-slate-100">{k}</p><p className="text-slate-300">{v.join(', ')}</p></div>
        ))}
      </div>
    </div>
  );
}
