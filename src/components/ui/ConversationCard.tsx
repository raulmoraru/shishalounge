'use client';
import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Minimize2, Sparkles, Trash2 } from 'lucide-react';
import { usePortfolioStore } from '@/store/usePortfolioStore';
import MessageList from './MessageList';
import { ChatComposer, StarterPrompts } from './ChatComposer';
import { useT } from '@/data/useLocale';

/**
 * Desktop chat (md and up): one panel on the right with the conversation on top and the input at the bottom, growing
 * upward as the conversation gets longer. Minimized, or zoomed in on an object, it shrinks to the header + input, so a
 * question can still be asked from anywhere; a new answer while zoomed peeks the messages back open.
 */
export default function ConversationCard() {
  const target = usePortfolioStore((s) => s.cameraTarget);
  const lounge = target === 'lounge';
  const allCollapsed = usePortfolioStore((s) => s.sideCardsCollapsed);
  const count = usePortfolioStore((s) => s.messages.length);
  const streaming = usePortfolioStore((s) => s.isStreaming);
  const clear = usePortfolioStore((s) => s.clearMessages);
  const t = useT();
  const [minimized, setMinimized] = useState(false);
  const [peek, setPeek] = useState(false);
  const [showPrompts, setShowPrompts] = useState(false);
  const started = count > 0;
  useEffect(() => { if (count) { setMinimized(false); setPeek(true); setShowPrompts(false); } }, [count]); // a new turn opens the card
  useEffect(() => { setPeek(false); }, [target]); // moving the camera hides the messages again outside the lounge
  const closed = minimized || allCollapsed || (!lounge && !peek);

  return (
    <section
      aria-label={t.chat.conversation}
      className="hud-panel absolute bottom-6 right-6 z-10 hidden max-h-[min(66vh,calc(100dvh-9rem))] w-[380px] flex-col overflow-hidden md:flex xl:max-h-[min(66vh,calc(100dvh-8rem))]"
    >
      {/* accent edge facing the avatar */}
      <span aria-hidden className="pointer-events-none absolute inset-y-4 left-0 w-px bg-gradient-to-b from-transparent via-teal-400/70 to-transparent" />

      <header className="flex shrink-0 items-center justify-between border-b border-white/[0.06] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-teal-400 shadow-[0_0_8px_rgba(45,212,191,0.9)]" />
          <span className="font-mono text-xs text-teal-400">{t.chat.title}</span>
          {started && <span className="font-mono text-[10px] text-slate-500">{t.chat.turns(Math.ceil(count / 2))}</span>}
        </div>
        <div className="flex items-center gap-0.5">
          <button onClick={clear} disabled={!count || streaming} className="hud-icon-btn disabled:pointer-events-none disabled:opacity-30" aria-label={t.chat.clear} title={t.chat.clear}><Trash2 size={13} /></button>
          <button
            onClick={() => (closed ? (setMinimized(false), setPeek(true)) : setMinimized(true))} disabled={allCollapsed}
            className="hud-icon-btn disabled:opacity-30" aria-expanded={!closed} aria-label={closed ? t.chat.expand : t.chat.minimize} title={closed ? t.chat.expand : t.chat.minimize}
          >{closed ? <ChevronUp size={14} /> : <Minimize2 size={13} />}</button>
        </div>
      </header>

      {!closed && <MessageList className="min-h-0 flex-1 px-4 py-3" />}

      <div className="shrink-0 space-y-2 border-t border-white/[0.06] p-3">
        {!closed && !started && <StarterPrompts />}
        {!closed && started && (
          <>
            <button
              onClick={() => setShowPrompts((v) => !v)} aria-expanded={showPrompts}
              className="flex items-center gap-1.5 font-mono text-[11px] text-slate-400 transition hover:text-white"
            ><Sparkles size={11} />{t.chat.suggested}{showPrompts ? <ChevronDown size={11} /> : <ChevronUp size={11} />}</button>
            {showPrompts && <StarterPrompts />}
          </>
        )}
        <ChatComposer hint={!closed} />
      </div>
    </section>
  );
}
