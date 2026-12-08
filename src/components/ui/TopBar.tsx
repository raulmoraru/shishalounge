'use client';
import { Cpu, Download, Github, Linkedin } from 'lucide-react';
import { usePortfolioStore, type LaptopTab } from '@/store/usePortfolioStore';
import { PROFILE } from '@/data/cvData';

const navBtn = 'rounded-md px-3 py-2 text-sm text-slate-300 transition hover:bg-white/5 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-300';
const iconBtn = 'flex h-9 w-9 items-center justify-center rounded-md text-slate-300 transition hover:bg-white/5 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-300';

export default function TopBar() {
  const setTarget = usePortfolioStore((s) => s.setCameraTarget);
  const setTab = usePortfolioStore((s) => s.setLaptopTab);
  const setModal = usePortfolioStore((s) => s.setActiveModal);
  const openLaptop = (tab: LaptopTab) => { setTab(tab); setTarget('laptop'); };

  const nav = (
    <>
      <button className={navBtn} onClick={() => openLaptop('Experience')}>Experience</button>
      <button className={navBtn} onClick={() => openLaptop('Featured Projects')}>Projects</button>
      <button className={navBtn} onClick={() => setTarget('poster')}>Skills</button>
    </>
  );

  return (
    <header className="absolute inset-x-0 top-0 z-20 border-b border-white/10 bg-[#0a1020]/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 md:h-16 md:px-6">
        <button onClick={() => setTarget('lounge')} className="text-left text-sm font-bold tracking-wide text-slate-50 md:text-lg" aria-label="Back to the lounge">
          RAUL.DEV <span className="font-normal text-slate-500">—</span> INTERACTIVE CV
        </button>
        <nav className="flex items-center gap-1 md:gap-2" aria-label="Main">
          <div className="hidden items-center md:flex">{nav}</div>
          <a
            href={PROFILE.pdf} download
            className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-900 transition hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-300"
          ><Download size={16} /><span className="hidden sm:inline">Download PDF Resume</span><span className="sm:hidden">CV</span></a>
          {PROFILE.github && <a href={PROFILE.github} target="_blank" rel="noreferrer" aria-label="GitHub" className={iconBtn}><Github size={18} /></a>}
          <a href={PROFILE.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn" className={iconBtn}><Linkedin size={18} /></a>
          <button className={iconBtn} onClick={() => setModal('architecture')} aria-label="Under the hood: how this site works" title="Under the hood"><Cpu size={18} /></button>
        </nav>
      </div>
      <div className="flex items-center justify-center gap-1 border-t border-white/5 px-2 py-1 md:hidden">{nav}</div>
    </header>
  );
}
