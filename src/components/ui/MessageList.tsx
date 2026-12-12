'use client';
import { useEffect, useRef } from 'react';
import { usePortfolioStore } from '@/store/usePortfolioStore';
import { useCV, useT } from '@/data/useLocale';
import Markdown from './Markdown';

const Typing = ({ label }: { label: string }) => (
  <span className="inline-flex gap-1 py-1" aria-label={label}>
    {[0, 1, 2].map((i) => <span key={i} className="h-1.5 w-1.5 rounded-full bg-slate-400" style={{ animation: `hud-dot 1.2s ${i * 0.15}s infinite` }} />)}
  </span>
);

/** The conversation: the welcome line, then every turn (markdown-rendered answers), auto-scrolled to the newest. */
export default function MessageList({ className = '' }: { className?: string }) {
  const messages = usePortfolioStore((s) => s.messages);
  const coughing = usePortfolioStore((s) => s.avatarState === 'coughing');
  const cv = useCV(), t = useT();
  const box = useRef<HTMLDivElement>(null);
  const last = messages[messages.length - 1];
  useEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight; }, [messages.length, last?.content, coughing]);

  return (
    <div ref={box} className={`scrollbar-thin space-y-3 overflow-y-auto overscroll-contain text-[13.5px] leading-relaxed ${className}`} aria-live="polite">
      <div className="text-slate-200">{cv.greeting}</div>
      {messages.map((m) =>
        m.role === 'user' ? (
          <div key={m.id} className="ml-8 w-fit max-w-[85%] justify-self-end rounded-2xl rounded-br-md border border-teal-400/20 bg-teal-400/10 px-3 py-2 text-teal-50 [margin-left:auto]">{m.content}</div>
        ) : (
          <div key={m.id} className="text-slate-200">{m.content ? <Markdown text={m.content} /> : <Typing label={t.chat.typing} />}</div>
        ),
      )}
      {coughing && <p className="font-mono text-xs text-rose-300/90">{t.chat.cough}</p>}
    </div>
  );
}
