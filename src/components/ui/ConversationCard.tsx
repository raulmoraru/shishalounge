'use client';
import { useEffect, useState } from 'react';
import { ChevronDown, Minimize2, Trash2 } from 'lucide-react';
import { usePortfolioStore } from '@/store/usePortfolioStore';
import MessageList from './MessageList';

/**
 * Desktop conversation card, anchored right (it replaces the floating speech bubble that covered the monitors).
 * Only the card takes pointer events, so orbiting the 3D room around it keeps working.
 */
export default function ConversationCard() {
  const lounge = usePortfolioStore((s) => s.cameraTarget === 'lounge');
  const allCollapsed = usePortfolioStore((s) => s.sideCardsCollapsed);
  const count = usePortfolioStore((s) => s.messages.length);
  const streaming = usePortfolioStore((s) => s.isStreaming);
  const clear = usePortfolioStore((s) => s.clearMessages);
  const [minimized, setMinimized] = useState(false);
  useEffect(() => { if (count) setMinimized(false); }, [count]); // a new turn brings the card back
  const closed = minimized || allCollapsed;

  return (
    <section
      aria-label="Conversation with Raul's AI"
      className={`hud-panel pointer-events-none absolute right-6 top-24 z-10 hidden w-[360px] flex-col overflow-hidden transition-[opacity,transform] duration-300 md:flex ${closed ? '' : 'max-h-[52vh]'} ${lounge ? 'opacity-100 [&>*]:pointer-events-auto' : '-translate-y-1 opacity-0'}`}
    >
      {/* accent edge facing the avatar */}
      <span aria-hidden className="pointer-events-none absolute inset-y-4 left-0 w-px bg-gradient-to-b from-transparent via-teal-400/70 to-transparent" />
      <span aria-hidden className="pointer-events-none absolute -left-[5px] top-7 h-2.5 w-2.5 rotate-45 border-b border-l border-teal-400/50 bg-[#0b0f19]" />

      <header className="flex items-center justify-between border-b border-white/[0.06] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs text-teal-400">RAUL AI</span>
          {count > 0 && <span className="font-mono text-[10px] text-slate-500">{Math.ceil(count / 2)} {count > 2 ? 'turns' : 'turn'}</span>}
        </div>
        <div className="flex items-center gap-0.5">
          <button onClick={clear} disabled={!count || streaming} className="hud-icon-btn disabled:pointer-events-none disabled:opacity-30" aria-label="Clear chat" title="Clear chat"><Trash2 size={13} /></button>
          <button onClick={() => setMinimized((v) => !v)} disabled={allCollapsed} className="hud-icon-btn disabled:opacity-30" aria-expanded={!closed} aria-label={closed ? 'Expand conversation' : 'Minimize conversation'} title={closed ? 'Expand' : 'Minimize'}>
            {closed ? <ChevronDown size={14} /> : <Minimize2 size={13} />}
          </button>
        </div>
      </header>
      {!closed && <MessageList className="min-h-0 flex-1 px-4 py-3" />}
    </section>
  );
}
