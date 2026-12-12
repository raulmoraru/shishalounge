'use client';
import { usePortfolioStore, type LaptopTab } from '@/store/usePortfolioStore';
import { useCV, useT } from '@/data/useLocale';

const TABS: LaptopTab[] = ['Experience', 'Featured Projects', 'Tech Stack'];

export default function LaptopScreen({ compact = false }: { compact?: boolean }) {
  const tab = usePortfolioStore((s) => s.laptopTab);
  const setTab = usePortfolioStore((s) => s.setLaptopTab);
  const cv = useCV(), t = useT();
  const sz = compact ? 'text-[9.2px] leading-snug' : 'text-sm'; // compact = the 3D screen: +15 % over the old 8 px
  return (
    <div className={`flex h-full flex-col ${sz}`}>
      <div className="flex gap-1 border-b border-white/10 p-1">
        {TABS.map((tb) => (
          <button
            key={tb} onClick={() => setTab(tb)}
            className={`rounded px-2 py-1 ${tab === tb ? 'bg-sky-500/20 text-sky-300' : 'text-slate-400 hover:text-slate-200'}`}
          >{t.laptopTabs[tb]}</button>
        ))}
      </div>
      <div className="flex-1 space-y-2 overflow-y-auto p-2">
        {tab === 'Experience' && cv.experience.map((e) => (
          <div key={e.role + e.period}>
            <p className="text-[1.08em] font-semibold text-white">{e.role} · {e.company} <span className="font-normal text-slate-400">{e.period}</span></p>
            <ul className="ml-3 list-disc space-y-px text-slate-200">{e.points.map((p) => <li key={p}>{p}</li>)}</ul>
          </div>
        ))}
        {tab === 'Featured Projects' && cv.projects.map((p) => (
          <div key={p.name}>
            <p className="text-[1.08em] font-semibold text-white">{p.name}</p>
            <p className="text-slate-300">{p.blurb}</p>
            <p className="text-sky-300">{p.tags.join(' · ')}</p>
          </div>
        ))}
        {tab === 'Tech Stack' && cv.skills.map((g) => (
          <div key={g.id}><p className="font-semibold text-slate-100">{g.title}</p><p className="text-slate-300">{g.items.join(', ')}</p></div>
        ))}
      </div>
    </div>
  );
}
