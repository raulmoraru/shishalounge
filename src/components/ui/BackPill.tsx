'use client';
import { ArrowLeft } from 'lucide-react';
import { usePortfolioStore } from '@/store/usePortfolioStore';

export default function BackPill() {
  const target = usePortfolioStore((s) => s.cameraTarget);
  const setTarget = usePortfolioStore((s) => s.setCameraTarget);
  if (target === 'lounge') return null;
  return (
    <button
      onClick={() => setTarget('lounge')}
      className="absolute left-4 top-[7.6rem] z-20 flex items-center gap-1.5 rounded-full border border-white/10 bg-[#0a1020]/85 px-4 py-2 text-sm text-slate-100 backdrop-blur-md hover:border-teal-400/60 md:left-6 md:top-24"
    ><ArrowLeft size={14} />Back to Lounge</button>
  );
}
