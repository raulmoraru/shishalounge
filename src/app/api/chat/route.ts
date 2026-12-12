import { PROFILE, systemPrompt, type Locale } from '@/data/cvData';
import { LIMITS, clientIp, rateLimit, sanitize, takeLiveBudget, type Msg } from '@/lib/chatLimits';
import { faqAnswer } from '@/lib/faqMatch';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';


async function* sse(res: Response): AsyncGenerator<string> {
  const reader = res.body!.getReader();
  const dec = new TextDecoder();
  let buf = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const lines = buf.split('\n');
    buf = lines.pop() ?? '';
    for (const l of lines) {
      if (!l.startsWith('data:')) continue;
      const d = l.slice(5).trim();
      if (d && d !== '[DONE]') yield d;
    }
  }
}

async function* openai(messages: Msg[], locale: Locale, signal: AbortSignal): AsyncGenerator<string> {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      stream: true,
      max_tokens: LIMITS.maxOutputTokens,
      messages: [{ role: 'system', content: systemPrompt(locale) }, ...messages],
    }),
    signal,
  });
  if (!res.ok || !res.body) throw new Error(`OpenAI ${res.status}`);
  for await (const d of sse(res)) {
    const t = JSON.parse(d).choices?.[0]?.delta?.content;
    if (t) yield t as string;
  }
}

async function* gemini(messages: Msg[], locale: Locale, signal: AbortSignal): AsyncGenerator<string> {
  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${process.env.GEMINI_API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt(locale) }] },
        contents: messages.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
        generationConfig: { maxOutputTokens: LIMITS.maxOutputTokens },
      }),
      signal, // a visitor closing the tab stops the (billed) generation too
    },
  );
  if (!res.ok || !res.body) throw new Error(`Gemini ${res.status}`);
  for await (const d of sse(res)) {
    const t = JSON.parse(d).candidates?.[0]?.content?.parts?.[0]?.text;
    if (t) yield t as string;
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const rand = (a: number, b: number) => a + Math.random() * (b - a);

/**
 * The free default: picks the best answer from the FAQ bank (src/data/faq.ts) and types it out like a person would:
 * a thinking pause (the avatar takes its drag), then uneven bursts of words with short pauses after sentences.
 */
async function* faq(messages: Msg[], locale: Locale): AsyncGenerator<string> {
  const text = faqAnswer(messages, locale);
  await sleep(rand(1100, 1700));
  const parts = text.split(/(\s+)/);
  for (let i = 0; i < parts.length;) {
    const n = 2 + Math.floor(Math.random() * 5); // a few words per burst (word + space pairs)
    const chunk = parts.slice(i, i + n).join('');
    i += n;
    yield chunk;
    const end = chunk.trimEnd();
    await sleep(/[.!?]$/.test(end) ? rand(140, 300) : /[,:;]$/.test(end) || chunk.includes('\n') ? rand(60, 130) : rand(18, 48));
  }
}

const LIMITED: Record<Locale, (s: number) => string> = {
  en: (s) => `Easy, I need a breather. Try again in ${s < 90 ? `${s} seconds` : `${Math.ceil(s / 60)} minutes`}, or email me at ${PROFILE.email}.`,
  ro: (s) => `Ușor, am nevoie de o pauză. Mai încearcă în ${s < 90 ? `${s} secunde` : `${Math.ceil(s / 60)} minute`} sau scrie-mi la ${PROFILE.email}.`,
};

export async function POST(req: Request) {
  let messages: Msg[] | null;
  let locale: Locale = 'en';
  try {
    const raw = await req.text();
    if (raw.length > LIMITS.maxBodyBytes) return new Response('Request too large', { status: 413 });
    const body = JSON.parse(raw) as { messages?: unknown; locale?: unknown };
    if (body.locale === 'ro') locale = 'ro';
    messages = sanitize(body.messages);
  } catch {
    return new Response('Bad request', { status: 400 });
  }
  if (!messages) return new Response('Bad request', { status: 400 });

  const wait = rateLimit(clientIp(req));
  if (wait) {
    return new Response(LIMITED[locale](wait), { status: 429, headers: { 'Retry-After': String(wait), 'Content-Type': 'text/plain; charset=utf-8' } });
  }

  // no API key (the default): answers come from the free FAQ bank. With a key, past today's global budget the FAQ takes
  // over again, so a paid model is only ever called when a key is set AND there's budget left.
  const hasKey = !!(process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY);
  const live = hasKey && takeLiveBudget();
  const gen = !live ? faq(messages, locale)
    : process.env.OPENAI_API_KEY ? openai(messages, locale, req.signal)
    : gemini(messages, locale, req.signal);
  const enc = new TextEncoder();
  const body = new ReadableStream({
    async start(c) {
      try { for await (const t of gen) c.enqueue(enc.encode(t)); }
      catch { c.enqueue(enc.encode(locale === 'ro' ? '\n[Backendul AI a avut o sughițare. Mai încearcă într-o secundă.]' : '\n[The AI backend hiccuped. Try again in a sec.]')); }
      c.close();
    },
  });
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
}
