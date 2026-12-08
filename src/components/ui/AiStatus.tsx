'use client';
import { usePortfolioStore } from '@/store/usePortfolioStore';

export default function AiStatus() {
  const state = usePortfolioStore((s) => s.avatarState);
  const streaming = usePortfolioStore((s) => s.isStreaming);
  const lounge = usePortfolioStore((s) => s.cameraTarget === 'lounge');
  const label =
    state === 'inhaling' ? 'Taking a drag...'
    : state === 'exhaling' ? (streaming ? 'Exhaling Smoke / Speaking' : 'Exhaling Smoke')
    : state === 'speaking' ? 'Speaking'
    : state === 'coughing' ? 'Coughing! *cough cough*'
    : 'Chilling';
  const live = state === 'speaking' || state === 'exhaling' || state === 'coughing';
  return (
    <aside
      aria-label="AI status" aria-live="polite"
      className={`pointer-events-none absolute right-6 top-[46%] z-10 hidden w-64 rounded-2xl border border-white/10 bg-[#111827]/65 p-4 backdrop-blur-md transition-opacity duration-500 lg:block ${lounge ? 'opacity-100' : 'opacity-0'}`}
    >
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400">AI status:</h2>
        <span className="flex h-4 items-end gap-[2px]" aria-hidden>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <span key={i} className={`w-[2px] rounded bg-slate-300/70 ${live ? 'animate-[wave_0.9s_ease-in-out_infinite]' : ''}`} style={{ height: 3, animationDelay: `${i * 0.12}s` }} />
          ))}
        </span>
      </div>
      <p className="text-sm text-slate-100">[ {label} ]</p>
      <div className="mt-3 h-px w-full overflow-hidden bg-white/10">
        {streaming && <div className="h-px w-1/3 animate-[slide_1.4s_ease-in-out_infinite] bg-teal-300/80" />}
      </div>
    </aside>
  );
}
