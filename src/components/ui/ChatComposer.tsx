'use client';
import { useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { usePortfolioStore } from '@/store/usePortfolioStore';
import { useCV, useT } from '@/data/useLocale';
import { sendMessage } from '@/lib/chat';

export const PROMPT_EMOJI = ['💼', '⚡', '🐛', '🚀'];

/** Message field + send button, shared by the desktop chat panel and the mobile sheet. */
export function ChatComposer({ hint = false }: { hint?: boolean }) {
  const streaming = usePortfolioStore((s) => s.isStreaming);
  const t = useT();
  const [input, setInput] = useState('');
  const field = useRef<HTMLInputElement>(null);
  const send = () => { if (!input.trim() || streaming) return; void sendMessage(input); setInput(''); };
  return (
    <div>
      <form
        onSubmit={(e) => { e.preventDefault(); send(); }}
        className="flex items-center gap-2 rounded-2xl border border-white/10 bg-[#0b0f19]/85 p-1.5 pl-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] transition focus-within:border-teal-400/60 focus-within:ring-2 focus-within:ring-teal-400/15"
      >
        <input
          ref={field} value={input} onChange={(e) => setInput(e.target.value)} maxLength={600}
          onKeyDown={(e) => { if (e.key === 'Escape') field.current?.blur(); }}
          disabled={streaming} placeholder={streaming ? t.chat.answering : t.chat.placeholder} aria-label={t.chat.message}
          className="min-w-0 flex-1 bg-transparent py-2 text-sm text-slate-100 outline-none placeholder:text-slate-500 disabled:opacity-60"
        />
        <button type="submit" disabled={streaming || !input.trim()} aria-label={t.chat.send} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-400 text-slate-950 transition hover:bg-teal-300 disabled:bg-white/10 disabled:text-slate-500"><ArrowUp size={16} /></button>
      </form>
      {hint && <p className="mt-1.5 text-center text-[10.5px] text-slate-500">{t.chat.hint(['Enter', 'ESC'])}</p>}
    </div>
  );
}

/** The four starter questions. */
export function StarterPrompts({ className = '' }: { className?: string }) {
  const streaming = usePortfolioStore((s) => s.isStreaming);
  const cv = useCV();
  return (
    <div className={`grid gap-1.5 ${className}`}>
      {cv.starterPrompts.map((p, i) => (
        <button
          key={p} onClick={() => void sendMessage(p)} disabled={streaming} title={p}
          className="flex min-w-0 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5 text-left text-xs text-slate-300 transition hover:border-teal-400/40 hover:bg-white/[0.06] hover:text-white disabled:opacity-50"
        ><span aria-hidden>{PROMPT_EMOJI[i]}</span><span className="truncate">{p}</span></button>
      ))}
    </div>
  );
}
