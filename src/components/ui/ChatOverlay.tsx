'use client';
import { useEffect, useRef, useState } from 'react';
import { History, Send } from 'lucide-react';
import { usePortfolioStore } from '@/store/usePortfolioStore';
import { STARTER_PROMPTS } from '@/data/cvData';

const EMOJI = ['💼', '⚡', '🐛', '🚀'];
const uid = () => Math.random().toString(36).slice(2);

async function sendMessage(text: string) {
  const s = usePortfolioStore.getState();
  if (s.isStreaming || !text.trim()) return;
  s.addMessage({ id: uid(), role: 'user', content: text });
  const aid = uid();
  s.addMessage({ id: aid, role: 'assistant', content: '' });
  s.setAvatarState('inhaling');
  s.setStreaming(true);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let first = true;
  try {
    const history = usePortfolioStore.getState().messages.filter((m) => m.id !== aid).map(({ role, content }) => ({ role, content }));
    const res = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: history }) });
    if (!res.ok || !res.body) throw new Error('bad response');
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (first) {
        first = false;
        usePortfolioStore.getState().setAvatarState('exhaling');
        timer = setTimeout(() => {
          if (usePortfolioStore.getState().isStreaming) usePortfolioStore.getState().setAvatarState('speaking');
        }, 900);
      }
      usePortfolioStore.getState().appendToMessage(aid, dec.decode(value, { stream: true }));
    }
  } catch {
    usePortfolioStore.getState().appendToMessage(aid, 'Connection dropped. Try again.');
  } finally {
    clearTimeout(timer);
    usePortfolioStore.getState().setStreaming(false);
    usePortfolioStore.getState().setAvatarState('idle');
  }
}

export default function ChatOverlay() {
  const messages = usePortfolioStore((s) => s.messages);
  const isStreaming = usePortfolioStore((s) => s.isStreaming);
  const [input, setInput] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, [messages]);

  const submit = () => { const t = input; setInput(''); void sendMessage(t); };
  const started = messages.length > 0;

  return (
    <section
      aria-label="Chat with Raul's AI"
      className="absolute inset-x-0 bottom-0 z-10 flex max-h-[42vh] flex-col gap-2 border-t border-white/10 bg-[#0a1020]/80 p-3 backdrop-blur-md md:inset-x-auto md:bottom-6 md:left-1/2 md:max-h-[60vh] md:w-[min(680px,92vw)] md:-translate-x-1/2 md:rounded-2xl md:border md:p-4"
    >
      {started && (
        <div className={`min-h-0 flex-1 space-y-2 overflow-y-auto text-sm ${showHistory ? '' : 'md:hidden'}`}>
          {messages.map((m) => (
            <div key={m.id} className={m.role === 'user' ? 'ml-10 rounded-lg bg-teal-400/15 p-2 text-teal-50' : 'mr-10 rounded-lg bg-white/5 p-2 text-slate-200'}>
              {m.content || <span className="text-slate-500">…</span>}
            </div>
          ))}
          <div ref={end} />
        </div>
      )}
      <div className={`grid grid-cols-2 justify-items-center gap-2 ${started ? 'hidden md:grid' : ''}`}>
        {STARTER_PROMPTS.map((p, i) => (
          <button
            key={p} onClick={() => void sendMessage(p)} disabled={isStreaming}
            className="w-full rounded-full border border-white/10 bg-white/5 px-3 py-2 text-left text-xs text-slate-100 transition hover:border-teal-400/60 hover:bg-white/10 disabled:opacity-50 md:px-4 md:text-sm"
          ><span aria-hidden className="mr-1.5">{EMOJI[i]}</span>{p}</button>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          value={input} onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') submit(); }}
          disabled={isStreaming} placeholder="Ask Raul about his engineering experience..." aria-label="Message"
          className="min-w-0 flex-1 rounded-xl border-2 border-teal-400/60 bg-[#0b1220] px-4 py-3 text-sm text-slate-100 shadow-[0_0_20px_rgba(45,212,191,0.2)] outline-none placeholder:text-slate-500 focus:border-teal-300 disabled:opacity-60"
        />
        {started && (
          <button onClick={() => setShowHistory((v) => !v)} aria-label="Toggle conversation history" aria-pressed={showHistory} className="hidden rounded-xl border border-white/10 px-3 text-slate-300 hover:text-white md:block"><History size={16} /></button>
        )}
        <button onClick={submit} disabled={isStreaming || !input.trim()} aria-label="Send" className="rounded-xl bg-teal-400 px-4 text-slate-950 disabled:opacity-40"><Send size={16} /></button>
      </div>
    </section>
  );
}
