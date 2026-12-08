'use client';
import { usePortfolioStore } from '@/store/usePortfolioStore';

export default function StatusPill() {
  const streaming = usePortfolioStore((s) => s.isStreaming);
  return (
    <div className="pointer-events-none absolute left-1/2 top-[6.4rem] z-10 -translate-x-1/2 md:top-[5.6rem]">
      <div className="flex items-center gap-2 rounded-full border border-emerald-400/30 bg-[#0a1a1a]/80 px-4 py-1.5 text-sm text-emerald-300 backdrop-blur-md">
        <span className={`h-2 w-2 rounded-full bg-emerald-400 ${streaming ? 'animate-pulse' : ''}`} />
        AI Chat Online{streaming ? ' (Streaming)' : ''}
      </div>
    </div>
  );
}
