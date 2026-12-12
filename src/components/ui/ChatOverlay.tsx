'use client';
import { useEffect, useState } from 'react';
import { ChevronUp } from 'lucide-react';
import { usePortfolioStore } from '@/store/usePortfolioStore';
import { useT } from '@/data/useLocale';
import MessageList from './MessageList';
import { ChatComposer, StarterPrompts } from './ChatComposer';

/**
 * Mobile chat (below md): a bottom sheet (max 42vh) with the conversation, starter prompts and input, so the upper
 * ~58vh stays clear for the room. On desktop the chat lives in ConversationCard instead.
 */
export default function ChatOverlay() {
  const count = usePortfolioStore((s) => s.messages.length);
  const t = useT();
  const [sheetOpen, setSheetOpen] = useState(false);
  const started = count > 0;
  useEffect(() => { if (count) setSheetOpen(true); }, [count]);

  return (
    <section aria-label={t.chat.region3d} className="hud-panel absolute inset-x-0 bottom-0 z-10 flex max-h-[42vh] flex-col gap-2.5 rounded-b-none p-3 md:hidden">
      {started ? (
        <div className="flex min-h-0 flex-col">
          <button onClick={() => setSheetOpen((v) => !v)} className="mx-auto mb-1 flex items-center gap-1 font-mono text-[11px] text-slate-500" aria-expanded={sheetOpen}>
            <span className="h-1 w-8 rounded-full bg-white/15" />
            <ChevronUp size={12} className={`transition-transform ${sheetOpen ? 'rotate-180' : ''}`} />
          </button>
          {sheetOpen && <MessageList className="min-h-0 flex-1 px-1" />}
        </div>
      ) : (
        <>
          <p className="px-1 text-[13px] leading-snug text-slate-300">{t.chat.mobileIntro}</p>
          <StarterPrompts />
        </>
      )}
      <ChatComposer />
    </section>
  );
}
