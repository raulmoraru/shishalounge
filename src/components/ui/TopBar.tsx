'use client';
import { BarChart3, Download, Github, Linkedin, Mail } from 'lucide-react';
import { usePortfolioStore, type AvatarState, type LaptopTab } from '@/store/usePortfolioStore';
import { PROFILE } from '@/data/cvData';

/** One status pill for the whole HUD, driven by the avatar's state. */
function liveStatus(state: AvatarState, streaming: boolean): { dot: string; label: string; pulse: boolean } {
  if (state === 'inhaling') return { dot: 'bg-amber-400', label: 'Thinking · Taking a drag...', pulse: true };
  if (state === 'coughing') return { dot: 'bg-rose-400', label: 'Coughing · One sec', pulse: true };
  if (state === 'exhaling' || state === 'speaking' || streaming) return { dot: 'bg-cyan-400', label: 'Streaming · Responding', pulse: true };
  return { dot: 'bg-emerald-400', label: 'Online · Lounge Idle', pulse: false };
}

export function LiveStatusPill({ compact = false }: { compact?: boolean }) {
  const state = usePortfolioStore((s) => s.avatarState);
  const streaming = usePortfolioStore((s) => s.isStreaming);
  const st = liveStatus(state, streaming);
  return (
    <div role="status" aria-live="polite" className="flex shrink-0 items-center gap-2 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-xs text-slate-300">
      <span className="relative flex h-2 w-2">
        {(st.pulse || !compact) && <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-60 ${st.dot}`} />}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${st.dot}`} />
      </span>
      <span className={compact ? 'max-w-[9.5rem] truncate' : ''}>{compact ? st.label.split(' · ')[0] : st.label}</span>
    </div>
  );
}

const navLink = (active: boolean) =>
  `relative rounded-md px-2.5 py-1.5 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-400/70
   after:absolute after:inset-x-2.5 after:-bottom-0.5 after:h-px after:origin-left after:bg-teal-400/80 after:shadow-[0_0_8px_rgba(45,212,191,0.8)] after:transition-transform after:duration-300
   ${active ? 'text-white after:scale-x-100' : 'text-slate-300 hover:text-white after:scale-x-0 hover:after:scale-x-100'}`;
const iconLink = 'flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-400/70';

export default function TopBar() {
  const target = usePortfolioStore((s) => s.cameraTarget);
  const tab = usePortfolioStore((s) => s.laptopTab);
  const modal = usePortfolioStore((s) => s.activeModal);
  const setTarget = usePortfolioStore((s) => s.setCameraTarget);
  const setTab = usePortfolioStore((s) => s.setLaptopTab);
  const setModal = usePortfolioStore((s) => s.setActiveModal);
  const statsOpen = usePortfolioStore((s) => s.statsOpen);
  const setStatsOpen = usePortfolioStore((s) => s.setStatsOpen);
  const openLaptop = (t: LaptopTab) => { setTab(t); setTarget('laptop'); };
  const onLaptop = target === 'laptop';

  const links = (
    <>
      <button className={navLink(onLaptop && tab === 'Experience')} onClick={() => openLaptop('Experience')}>Experience</button>
      <button className={navLink(onLaptop && tab === 'Featured Projects')} onClick={() => openLaptop('Featured Projects')}>Projects</button>
      <button className={navLink(target === 'poster')} onClick={() => setTarget('poster')}>Skills</button>
      <button className={navLink(modal === 'architecture')} onClick={() => setModal('architecture')}>Architecture</button>
    </>
  );

  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-20 [text-shadow:0_1px_8px_rgba(0,0,0,0.7)]">
      {/* scrim: edge-to-edge, fades out below the bar so bright scene content (the poster) never fights the nav */}
      <div aria-hidden className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/80 via-black/45 to-transparent" />
      <div className="pointer-events-auto relative flex h-16 items-center justify-between gap-3 px-4 md:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button onClick={() => setTarget('lounge')} className="flex shrink-0 items-baseline gap-2 text-left" aria-label="Back to the lounge">
            <span className="text-[15px] font-semibold tracking-wider text-white md:text-base">RAUL.DEV</span>
            <span className="hidden font-mono text-xs text-slate-400 lg:inline">// INTERACTIVE CV</span>
          </button>
          <span className="hidden sm:block"><LiveStatusPill /></span>
          <span className="sm:hidden"><LiveStatusPill compact /></span>
        </div>

        <nav className="flex items-center gap-1 md:gap-2" aria-label="Main">
          <div className="hidden items-center gap-0.5 md:flex">{links}</div>
          <button
            onClick={() => setStatsOpen(!statsOpen)} aria-pressed={statsOpen}
            className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-xs transition md:hidden ${statsOpen ? 'border-teal-400/50 bg-teal-400/10 text-teal-300' : 'border-white/10 bg-white/5 text-slate-300'}`}
          ><BarChart3 size={12} />Stats</button>
          <a
            href={PROFILE.pdf} download
            className="ml-1 flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-xs font-medium text-slate-950 shadow-sm transition hover:bg-slate-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400/70"
            aria-label="Download PDF resume"
          ><Download size={14} /><span className="hidden sm:inline">Download PDF</span></a>
          <span aria-hidden className="mx-1 hidden h-4 w-px bg-white/15 sm:block" />
          <div className="hidden items-center sm:flex">
            {PROFILE.github && <a href={PROFILE.github} target="_blank" rel="noreferrer" aria-label="GitHub" className={iconLink}><Github size={16} /></a>}
            <a href={PROFILE.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn" className={iconLink}><Linkedin size={16} /></a>
            <a href={`mailto:${PROFILE.email}`} aria-label="Email" className={iconLink}><Mail size={16} /></a>
          </div>
        </nav>
      </div>
      {/* small screens: the section links get their own scrollable row */}
      <div className="pointer-events-auto relative -mt-2 flex items-center gap-0.5 overflow-x-auto px-3 pb-1 md:hidden">{links}</div>
    </header>
  );
}
