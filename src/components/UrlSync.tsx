'use client';
import { useEffect } from 'react';
import { usePortfolioStore } from '@/store/usePortfolioStore';

/**
 * `?view=2d` / `?lang=ro` deep links. Read once on mount (so server and first client render agree: 3D + English), then
 * every toggle is written back with replaceState: shareable URLs, no reloads, no history spam.
 */
export default function UrlSync() {
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const st = usePortfolioStore.getState();
    if (q.get('view') === '2d') st.setViewMode('2d');
    if (q.get('lang') === 'ro') st.setLocale('ro');
    const write = (s: { viewMode: string; locale: string }) => {
      const u = new URL(window.location.href);
      if (s.viewMode === '2d') u.searchParams.set('view', '2d'); else u.searchParams.delete('view');
      if (s.locale === 'ro') u.searchParams.set('lang', 'ro'); else u.searchParams.delete('lang');
      if (u.href !== window.location.href) window.history.replaceState(window.history.state, '', u);
      document.documentElement.lang = s.locale;
    };
    write(usePortfolioStore.getState());
    return usePortfolioStore.subscribe((s, prev) => { if (s.viewMode !== prev.viewMode || s.locale !== prev.locale) write(s); });
  }, []);
  return null;
}
