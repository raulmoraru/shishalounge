'use client';
import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { usePortfolioStore } from '@/store/usePortfolioStore';
import { GREETING } from '@/data/cvData';

export default function SpeechBubble() {
  const messages = usePortfolioStore((s) => s.messages);
  const lounge = usePortfolioStore((s) => s.cameraTarget === 'lounge');
  const coughing = usePortfolioStore((s) => s.avatarState === 'coughing');
  const last = [...messages].reverse().find((m) => m.role === 'assistant');
  const box = useRef<HTMLDivElement>(null);
  const [closed, setClosed] = useState(false);
  // a new message from Raul brings the bubble back
  useEffect(() => { setClosed(false); }, [messages.length]);
  useEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight; }, [last?.content]);

  return (
    <div className={`pointer-events-none absolute z-10 hidden w-[min(430px,32vw)] transition-[opacity,visibility] duration-500 md:block md:left-[55%] md:top-[24%] ${lounge && !closed ? 'opacity-100' : 'invisible opacity-0'}`}>
      <div className="pointer-events-auto relative rounded-2xl border-2 border-teal-400/70 bg-[#0d1424]/90 p-4 text-[15px] leading-relaxed text-slate-100 shadow-[0_0_30px_rgba(45,212,191,0.15)] backdrop-blur-md">
        <span aria-hidden className="absolute -left-[9px] top-8 h-4 w-4 rotate-45 border-b-2 border-l-2 border-teal-400/70 bg-[#0d1424]" />
        <button type="button" onClick={() => setClosed(true)} aria-label="Close message" className="absolute right-2 top-2 rounded-full p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"><X size={14} /></button>
        <div ref={box} className="max-h-[32vh] overflow-y-auto pr-7" aria-live="polite">
          {coughing ? (
            <p><em className="text-amber-200">*cough cough*</em> Whoa, too fast... give me a second 😅</p>
          ) : last ? (
            <p className="whitespace-pre-wrap">{last.content || <span className="text-slate-400">…</span>}</p>
          ) : (
            <p>
              <strong className="text-lg">{GREETING.lead}</strong>{GREETING.body}{' '}
              <em className="text-slate-300">{GREETING.action}</em>
              <br />{GREETING.ask}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
