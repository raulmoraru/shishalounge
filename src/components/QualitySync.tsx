'use client';
import { useEffect } from 'react';
import { useQuality, detectDevice } from '@/store/useQuality';
import { usePortfolioStore } from '@/store/usePortfolioStore';

/**
 * Settles the graphics tier on first load and mirrors it onto <html> (CSS switches the HUD glass off in Lite).
 * A device without WebGL, or one that only has a software renderer, opens straight in the 2D CV: the 3D room would not
 * run (or would run at a couple of frames per second). The 3D switch stays available.
 */
export default function QualitySync() {
  useEffect(() => {
    const q = useQuality.getState();
    q.init();
    const dev = detectDevice();
    const explicit3d = new URLSearchParams(window.location.search).get('view') === '3d';
    if ((!dev.webgl || dev.software) && !explicit3d) usePortfolioStore.getState().setViewMode('2d');
    const apply = (tier: string) => document.documentElement.classList.toggle('gfx-lite', tier === 'low');
    apply(useQuality.getState().tier);
    return useQuality.subscribe((s, p) => { if (s.tier !== p.tier) apply(s.tier); });
  }, []);
  return null;
}
