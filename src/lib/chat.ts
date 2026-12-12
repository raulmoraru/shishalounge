import { usePortfolioStore } from '@/store/usePortfolioStore';
import { UI } from '@/data/cvData';

const uid = () => Math.random().toString(36).slice(2);

/** Sends a chat turn and streams Raul's answer, driving the avatar: inhaling → exhaling → speaking → idle. */
export async function sendMessage(text: string) {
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
    const res = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: history, locale: usePortfolioStore.getState().locale }) });
    if (res.status === 429) { // rate limited: the server's message says when to try again
      usePortfolioStore.getState().appendToMessage(aid, await res.text());
      return;
    }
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
    usePortfolioStore.getState().appendToMessage(aid, UI[usePortfolioStore.getState().locale].chat.dropped);
  } finally {
    clearTimeout(timer);
    usePortfolioStore.getState().setStreaming(false);
    usePortfolioStore.getState().setAvatarState('idle');
  }
}

