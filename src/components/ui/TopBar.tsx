'use client';
import { BarChart3, Box, Download, FileText, Gauge, Github, Linkedin, Mail } from 'lucide-react';
import { useQuality } from '@/store/useQuality';
import type { ReactNode } from 'react';
import { usePortfolioStore, type AvatarState, type LaptopTab, type Locale, type ViewMode } from '@/store/usePortfolioStore';
import { PROFILE, type UIStrings } from '@/data/cvData';
import { useT } from '@/data/useLocale';

/** One status pill for the whole HUD, driven by the avatar's state. */
function liveStatus(state: AvatarState, streaming: boolean, t: UIStrings): { dot: string; label: string; pulse: boolean } {
  if (state === 'inhaling') return { dot: 'bg-amber-400', label: t.status.inhaling, pulse: true };
  if (state === 'coughing') return { dot: 'bg-rose-400', label: t.status.coughing, pulse: true };
  if (state === 'exhaling' || state === 'speaking' || streaming) return { dot: 'bg-cyan-400', label: t.status.streaming, pulse: true };
  return { dot: 'bg-emerald-400', label: t.status.idle, pulse: false };
}

export function LiveStatusPill({ compact = false }: { compact?: boolean }) {
  const state = usePortfolioStore((s) => s.avatarState);
  const streaming = usePortfolioStore((s) => s.isStreaming);
  const st = liveStatus(state, streaming, useT());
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

/** Two-option glass switch (3D | 2D, EN | RO), 36 px tall for thumbs. */
function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { id: T; text: string; icon?: ReactNode }[]; onChange: (v: T, e: React.MouseEvent) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex h-9 min-h-[36px] shrink-0 items-center rounded-full border border-white/10 bg-[#0b0f19]/70 p-[3px] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] backdrop-blur-xl">
      {options.map((o) => {
        const on = o.id === value;
        return (
          <button
            key={o.id} role="radio" aria-checked={on} onClick={(e) => onChange(o.id, e)}
            className={`flex h-full items-center gap-1 rounded-full px-2.5 font-mono text-[11px] font-semibold tracking-wide transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-400/70 ${on ? 'bg-teal-400/15 text-teal-200 shadow-[inset_0_0_0_1px_rgba(45,212,191,0.45)]' : 'text-slate-400 hover:text-white'}`}
          >{o.icon}{o.text}</button>
        );
      })}
    </div>
  );
}

/** Lite graphics toggle (3D only). Shows the tier the scene actually runs at, so an automatic step-down is visible too. */
function LiteToggle() {
  const t = useT();
  const lite = useQuality((s) => s.tier === 'low');
  const setMode = useQuality((s) => s.setMode);
  const label = lite ? t.lite.on : t.lite.off;
  return (
    <button
      onClick={() => setMode(lite ? 'high' : 'low')} aria-pressed={lite} title={label} aria-label={label}
      className={`flex h-9 min-h-[36px] shrink-0 items-center gap-1 rounded-full border px-2.5 font-mono text-[11px] font-semibold tracking-wide transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-400/70 ${lite ? 'border-amber-300/50 bg-amber-300/10 text-amber-200' : 'border-white/10 bg-[#0b0f19]/70 text-slate-400 hover:text-white'}`}
    ><Gauge size={12} /><span className="hidden sm:inline">{t.lite.text}</span></button>
  );
}

const navLink = (active: boolean) =>
  `relative shrink-0 whitespace-nowrap rounded-md px-2.5 py-1.5 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-400/70
   after:absolute after:inset-x-2.5 after:-bottom-0.5 after:h-px after:origin-left after:bg-teal-400/80 after:shadow-[0_0_8px_rgba(45,212,191,0.8)] after:transition-transform after:duration-300
   ${active ? 'text-white after:scale-x-100' : 'text-slate-300 hover:text-white after:scale-x-0 hover:after:scale-x-100'}`;
const iconLink = 'flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-400/70';

/** 2D: the nav scrolls the CV instead of moving a camera. */
const scrollToSection = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

export default function TopBar() {
  const t = useT();
  const target = usePortfolioStore((s) => s.cameraTarget);
  const tab = usePortfolioStore((s) => s.laptopTab);
  const modal = usePortfolioStore((s) => s.activeModal);
  const setTarget = usePortfolioStore((s) => s.setCameraTarget);
  const setTab = usePortfolioStore((s) => s.setLaptopTab);
  const setModal = usePortfolioStore((s) => s.setActiveModal);
  const statsOpen = usePortfolioStore((s) => s.statsOpen);
  const setStatsOpen = usePortfolioStore((s) => s.setStatsOpen);
  const view = usePortfolioStore((s) => s.viewMode);
  const switchView = usePortfolioStore((s) => s.switchView);
  const locale = usePortfolioStore((s) => s.locale);
  const setLocale = usePortfolioStore((s) => s.setLocale);
  const is3d = view === '3d';
  const openLaptop = (tb: LaptopTab) => { setTab(tb); setTarget('laptop'); };
  const onLaptop = is3d && target === 'laptop';

  const links = (
    <>
      <button className={navLink(onLaptop && tab === 'Experience')} onClick={() => (is3d ? openLaptop('Experience') : scrollToSection('experience'))}>{t.nav.experience}</button>
      <button className={navLink(onLaptop && tab === 'Featured Projects')} onClick={() => (is3d ? openLaptop('Featured Projects') : scrollToSection('projects'))}>{t.nav.projects}</button>
      <button className={navLink(is3d && target === 'poster')} onClick={() => (is3d ? setTarget('poster') : scrollToSection('skills'))}>{t.nav.skills}</button>
      <button className={navLink(modal === 'architecture')} onClick={() => setModal('architecture')}>{t.nav.underTheHood}</button>
    </>
  );

  return (
    <header className={`pointer-events-none absolute inset-x-0 top-0 z-30 [text-shadow:0_1px_8px_rgba(0,0,0,0.7)] ${is3d ? '' : 'border-b border-white/[0.06] bg-[#090d16]/85 backdrop-blur-xl'}`}>
      {/* 3D scrim: edge-to-edge, fades out below the bar so bright scene content (the poster) never fights the nav */}
      {is3d && <div aria-hidden className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/80 via-black/45 to-transparent" />}
      <div className="pointer-events-auto relative flex h-16 items-center justify-between gap-2 px-3 sm:gap-3 md:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button onClick={() => (is3d ? setTarget('lounge') : scrollToSection('top'))} className="flex shrink-0 items-baseline gap-2 text-left" aria-label={t.backToLounge}>
            <span className="text-[15px] font-semibold tracking-wider text-white md:text-base">RAUL.DEV</span>
            <span className="hidden font-mono text-xs text-slate-400 2xl:inline">{t.interactiveCv}</span>
          </button>
          <span className="hidden sm:block"><LiveStatusPill /></span>
        </div>

        <nav className="flex min-w-0 items-center gap-1.5 md:gap-2" aria-label="Main">
          <div className="hidden items-center gap-0.5 xl:flex">{links}</div>
          <Segmented<ViewMode> label={t.view.label} value={view} onChange={(v, e) => switchView(v, { origin: { x: e.clientX, y: e.clientY } })} options={[
            { id: '3d', text: t.view.d3, icon: <Box size={12} className="hidden sm:block" /> },
            { id: '2d', text: t.view.d2, icon: <FileText size={12} className="hidden sm:block" /> },
          ]} />
          {is3d && <LiteToggle />}
          <Segmented<Locale> label={t.lang.label} value={locale} onChange={(v) => setLocale(v)} options={[{ id: 'en', text: 'EN' }, { id: 'ro', text: 'RO' }]} />
          <a
            href={PROFILE.pdf} download
            className="flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-white px-2.5 text-xs font-medium text-slate-950 shadow-sm transition hover:bg-slate-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400/70 sm:px-3.5"
            aria-label={t.downloadPdfAria}
          ><Download size={14} /><span className="hidden lg:inline">{t.downloadPdf}</span></a>
          <span aria-hidden className="mx-0.5 hidden h-4 w-px bg-white/15 md:block" />
          <div className="hidden items-center md:flex">
            {PROFILE.github && <a href={PROFILE.github} target="_blank" rel="noreferrer" aria-label="GitHub" className={iconLink}><Github size={16} /></a>}
            <a href={PROFILE.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn" className={iconLink}><Linkedin size={16} /></a>
            <a href={`mailto:${PROFILE.email}`} aria-label="Email" className={iconLink}><Mail size={16} /></a>
          </div>
        </nav>
      </div>
      {/* below xl: section links (and on phones the status + Stats chip) get their own scrollable row */}
      <div className="pointer-events-auto relative -mt-2 flex items-center gap-1 overflow-x-auto px-3 pb-1.5 [scrollbar-width:none] xl:hidden">
        <span className="sm:hidden"><LiveStatusPill compact /></span>
        {links}
        {is3d && (
          <button
            onClick={() => setStatsOpen(!statsOpen)} aria-pressed={statsOpen}
            className={`ml-auto flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-xs transition md:hidden ${statsOpen ? 'border-teal-400/50 bg-teal-400/10 text-teal-300' : 'border-white/10 bg-white/5 text-slate-300'}`}
          ><BarChart3 size={12} />{t.stats}</button>
        )}
      </div>
    </header>
  );
}
