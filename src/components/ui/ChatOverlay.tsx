'use client';
import { useEffect, useRef, useState } from 'react';
import { ArrowUp, ChevronUp, Sparkles } from 'lucide-react';
import { usePortfolioStore } from '@/store/usePortfolioStore';
import { STARTER_PROMPTS } from '@/data/cvData';
import { sendMessage } from '@/lib/chat';
import MessageList from './MessageList';

const EMOJI = ['💼', '⚡', '🐛', '🚀'];

/**
 * Bottom command dock. Desktop: starter prompts + input, centered; the prompts tuck away after the first message.
 * Mobile (< md): a bottom sheet (max 42vh) that also carries the conversation, so the upper ~58vh stays clear for the room.
 */
export default function ChatOverlay() {
  const count = usePortfolioStore((s) => s.messages.length);
  const isStreaming = usePortfolioStore((s) => s.isStreaming);
  const [input, setInput] = useState('');
  const [showPrompts, setShowPrompts] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const started = count > 0;
  useEffect(() => { if (started) setShowPrompts(false); else setShowPrompts(true); }, [started]);
  useEffect(() => { if (count) setSheetOpen(true); }, [count]);

  const send = (t: string) => { if (!t.trim() || isStreaming) return; setInput(''); void sendMessage(t); };

  return (
    <section
      aria-label="Chat with Raul's AI"
      className="hud-panel absolute inset-x-0 bottom-0 z-10 flex max-h-[42vh] flex-col gap-2.5 rounded-b-none p-3 md:inset-x-auto md:bottom-6 md:left-1/2 md:max-h-none md:w-full md:max-w-2xl md:-translate-x-1/2 md:gap-3 md:rounded-[20px] md:border-0 md:bg-transparent md:p-0 md:shadow-none md:backdrop-blur-none md:pointer-events-none md:[&>*]:pointer-events-auto"
    >
      {/* mobile: conversation inside the sheet */}
      {started && (
        <div className="flex min-h-0 flex-col md:hidden">
          <button onClick={() => setSheetOpen((v) => !v)} className="mx-auto mb-1 flex items-center gap-1 font-mono text-[11px] text-slate-500" aria-expanded={sheetOpen}>
            <span className="h-1 w-8 rounded-full bg-white/15" />
            <ChevronUp size={12} className={`transition-transform ${sheetOpen ? 'rotate-180' : ''}`} />
          </button>
          {sheetOpen && <MessageList className="min-h-0 flex-1 px-1" />}
        </div>
      )}
      {!started && <p className="px-1 text-[13px] leading-snug text-slate-300 md:hidden">Ask me about my architecture, AI workflows, or the systems I've built.</p>}

      {/* starter prompts: grid before the first message, tucked behind a chip afterwards */}
      {started && (
        <button
          onClick={() => setShowPrompts((v) => !v)} aria-expanded={showPrompts}
          className="hidden w-fit items-center gap-1.5 self-center rounded-full border border-white/10 bg-slate-900/75 px-3 py-1 font-mono text-[11px] text-slate-400 backdrop-blur-xl transition hover:border-teal-400/40 hover:text-white md:flex"
        ><Sparkles size={11} />Suggested prompts<ChevronUp size={11} className={`transition-transform ${showPrompts ? '' : 'rotate-180'}`} /></button>
      )}
      <div className={`grid grid-cols-1 gap-1.5 md:grid-cols-2 md:gap-2 ${showPrompts ? '' : 'hidden'} ${started ? 'max-md:hidden' : ''}`}>
        {STARTER_PROMPTS.map((p, i) => (
          <button
            key={p} onClick={() => send(p)} disabled={isStreaming} title={p}
            className="flex min-w-0 items-center gap-2 rounded-xl border border-white/10 bg-slate-900/75 px-3.5 py-1.5 text-left text-xs md:py-2 text-slate-300 backdrop-blur-xl transition-all hover:border-teal-400/40 hover:bg-slate-800/90 hover:text-white disabled:opacity-50"
          ><span aria-hidden>{EMOJI[i]}</span><span className="truncate">{p}</span></button>
        ))}
      </div>

      <div>
        <form
          onSubmit={(e) => { e.preventDefault(); send(input); }}
          className="flex items-center gap-2 rounded-2xl border border-white/10 bg-[#0b0f19]/85 p-1.5 pl-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] backdrop-blur-xl transition focus-within:border-teal-400/60 focus-within:ring-2 focus-within:ring-teal-400/15"
        >
          <input
            ref={field} value={input} onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Escape') field.current?.blur(); }}
            disabled={isStreaming} placeholder={isStreaming ? 'Raul is answering…' : 'Ask Raul about his engineering experience…'} aria-label="Message"
            className="min-w-0 flex-1 bg-transparent py-2 text-sm text-slate-100 outline-none placeholder:text-slate-500 disabled:opacity-60"
          />
          <button type="submit" disabled={isStreaming || !input.trim()} aria-label="Send" className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-400 text-slate-950 transition hover:bg-teal-300 disabled:bg-white/10 disabled:text-slate-500"><ArrowUp size={16} /></button>
        </form>
        <p className="mt-1.5 hidden text-center text-[11px] text-slate-400 [text-shadow:0_1px_6px_rgba(0,0,0,0.9)] md:block">
          <kbd className="font-mono">Enter</kbd> to send · Press <kbd className="rounded border border-white/10 px-1 font-mono">ESC</kbd> to reset view
        </p>
      </div>
    </section>
  );
}
