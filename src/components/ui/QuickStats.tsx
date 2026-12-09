'use client';
import { ChevronDown, Minimize2, Wind, X } from 'lucide-react';
import { usePortfolioStore } from '@/store/usePortfolioStore';
import { QUICK_STATS } from '@/data/cvData';

/**
 * "Engineering Snapshot": the left HUD card. Desktop: anchored top-left, collapsible (its toggle hides every side card).
 * Mobile: hidden until the top bar's Stats chip opens it as a small sheet under the bar.
 */
export default function QuickStats() {
  const lounge = usePortfolioStore((s) => s.cameraTarget === 'lounge');
  const collapsed = usePortfolioStore((s) => s.sideCardsCollapsed);
  const toggle = usePortfolioStore((s) => s.toggleSideCards);
  const statsOpen = usePortfolioStore((s) => s.statsOpen);
  const setStatsOpen = usePortfolioStore((s) => s.setStatsOpen);
  const smoke = usePortfolioStore((s) => s.smoke);
  const streaming = usePortfolioStore((s) => s.isStreaming);
  const state = usePortfolioStore((s) => s.avatarState);
  const smoking = state === 'inhaling' || state === 'exhaling' || state === 'coughing';

  // desktop: visible in the lounge; mobile: only when opened from the Stats chip
  const shown = lounge ? 'md:pointer-events-auto md:opacity-100 md:translate-y-0' : 'md:pointer-events-none md:opacity-0 md:-translate-y-1';
  const mobile = statsOpen ? 'pointer-events-auto opacity-100 translate-y-0' : 'pointer-events-none opacity-0 -translate-y-1';

  return (
    <aside
      aria-label="Engineering snapshot"
      className={`hud-panel absolute left-3 right-3 top-[6.5rem] z-20 transition-[opacity,transform] duration-300 md:left-6 md:right-auto md:top-24 md:z-10 md:w-64 ${mobile} ${shown}`}
    >
      <div className="flex items-center justify-between px-4 pb-2 pt-3.5">
        <h2 className="hud-label">Engineering Snapshot</h2>
        <button onClick={toggle} className="hud-icon-btn hidden md:flex" aria-expanded={!collapsed} aria-label={collapsed ? 'Expand side cards' : 'Minimize side cards'} title={collapsed ? 'Show side cards' : 'Hide side cards for a clear view'}>
          {collapsed ? <ChevronDown size={14} /> : <Minimize2 size={13} />}
        </button>
        <button onClick={() => setStatsOpen(false)} className="hud-icon-btn md:hidden" aria-label="Close stats"><X size={14} /></button>
      </div>

      <div className={`grid transition-[grid-template-rows] duration-300 ${collapsed ? 'md:grid-rows-[0fr]' : ''} grid-rows-[1fr]`}>
        <div className="min-h-0 overflow-hidden">
          <dl className="mx-4 divide-y divide-white/[0.06] border-t border-white/[0.06]">
            {QUICK_STATS.map((s) => (
              <div key={s.value} className="flex items-baseline justify-between gap-3 py-2.5">
                <dt className="text-sm font-semibold tracking-tight text-white">{s.value}</dt>
                <dd className="text-right text-xs text-slate-400">{s.label}</dd>
              </div>
            ))}
          </dl>
          <div className="p-3 pt-2">
            <button
              type="button" onClick={smoke} disabled={streaming}
              title="Click twice in a row and he coughs"
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/5 whitespace-nowrap py-2 font-mono text-[11px] text-slate-300 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Wind size={13} className={smoking ? 'animate-pulse text-amber-300' : ''} />
              Trigger Animation: Take a Drag
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
