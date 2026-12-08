'use client';
import { Wind } from 'lucide-react';
import { usePortfolioStore } from '@/store/usePortfolioStore';

/** Manual smoke control. Click once for a drag; click again right away and he coughs. */
export default function SmokeButton() {
  const smoke = usePortfolioStore((s) => s.smoke);
  const busy = usePortfolioStore((s) => s.isStreaming);
  const state = usePortfolioStore((s) => s.avatarState);
  const lounge = usePortfolioStore((s) => s.cameraTarget === 'lounge');
  return (
    <button
      type="button" onClick={smoke} disabled={busy}
      title="Take a drag (careful: twice in a row and he coughs)"
      className={`absolute right-4 top-[7.4rem] z-20 flex items-center gap-2 rounded-full border border-amber-300/40 bg-[#1b1326]/80 px-4 py-2 text-sm font-medium text-amber-100 shadow-[0_0_24px_rgba(251,146,60,0.25)] backdrop-blur-md transition hover:border-amber-300/80 hover:bg-[#2a1b34]/90 disabled:cursor-not-allowed disabled:opacity-40 md:bottom-24 md:right-6 md:top-auto ${lounge ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
    >
      <Wind className={`h-4 w-4 ${state === 'inhaling' || state === 'exhaling' || state === 'coughing' ? 'animate-pulse' : ''}`} />
      Take a drag
    </button>
  );
}
