import { PROFILE, systemPrompt, type Locale } from '@/data/cvData';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Msg = { role: 'user' | 'assistant'; content: string };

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

async function* openai(messages: Msg[], locale: Locale): AsyncGenerator<string> {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      stream: true,
      messages: [{ role: 'system', content: systemPrompt(locale) }, ...messages],
    }),
  });
  if (!res.ok || !res.body) throw new Error(`OpenAI ${res.status}`);
  for await (const d of sse(res)) {
    const t = JSON.parse(d).choices?.[0]?.delta?.content;
    if (t) yield t as string;
  }
}

async function* gemini(messages: Msg[], locale: Locale): AsyncGenerator<string> {
  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${process.env.GEMINI_API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt(locale) }] },
        contents: messages.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
      }),
    },
  );
  if (!res.ok || !res.body) throw new Error(`Gemini ${res.status}`);
  for await (const d of sse(res)) {
    const t = JSON.parse(d).candidates?.[0]?.content?.parts?.[0]?.text;
    if (t) yield t as string;
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Topic = 'arch' | 'stack' | 'hard' | 'hire' | 'ai' | 'other';
function topic(q: string): Topic {
  const s = q.toLowerCase();
  if (/architect|arhitect|frontend|microfrontend/.test(s)) return 'arch';
  if (/stack|tech|skill|tehnic|tehnolog|competen/.test(s)) return 'stack';
  if (/hard|problem|difficult|challenge|greu|grea|dificil|provocar/.test(s)) return 'hard';
  if (/hire|why|strength|angaj|de ce|punct/.test(s)) return 'hire';
  if (/\bai\b|agent|claude|cursor|orchestr|unelte/.test(s)) return 'ai';
  return 'other';
}

const MOCK: Record<Locale, Record<Topic, string>> = {
  en: {
    arch: 'Architecture is my home turf. I am the sole frontend owner of MetaDefender Software Supply Chain and led its ground-up rewrite in `React` and `TypeScript`: 83,000+ legacy lines retired with zero production downtime. It plugs into the md-ui-shell microfrontend kit and the shared design system, so I think in boundaries: shared shell, reusable components, predictable state and API layers. Runtime performance and a full UX redesign came with it.',
    stack: 'My core stack, by layer:\n- **Frontend:** `React`, `TypeScript`, `Next.js`, `Angular`, `Three.js / R3F`, Tailwind, Zustand\n- **Architecture:** microfrontends, design systems, runtime optimization\n- **Platform:** REST / GraphQL, `ABAC`/`RBAC`, DB migrations, `Vitest`, CI/CD\n- **AI tooling:** agent skills, orchestrators, `Claude Code`, Cursor, LLM streaming',
    hard: 'The rewrite. Replacing a large production UI without downtime means shipping v2 in slices while keeping v1 honest, then deleting 83k+ lines once parity is proven. A close second was the signed one-click OS update daemon: UI, backend and daemon all have to agree on trust.',
    hire: 'I own things end to end. Frontend architecture, backend security (`ABAC`/`RBAC`), CI quality gates, and AI tooling my team uses daily, like a "Fix <jira-ticket>" routine that ships the fix with Before/After videos. I mentored a junior for 10 months to independent delivery. Five years of enterprise cybersecurity UIs, and I ship.',
    ai: 'I build internal AI engineering tooling: custom instructions and skills for `Cursor` and `Claude Code`, multi-step orchestrators and an automated in-app tutorial generator. One command like "Fix <jira-ticket>" resolves the bug, records Before/After videos and posts them to Jira, tuned for token cost so it stays cheap to run.',
    other: `Good question. Short version: I'm a frontend architect with 5+ years in enterprise cybersecurity apps, plus a strong focus on AI tooling. Ask about architecture, tech stack, the hardest problem I've solved, or why to hire me. For anything else: ${PROFILE.email}.`,
  },
  ro: {
    arch: 'Arhitectura e terenul meu. Sunt singurul responsabil de frontend pentru MetaDefender Software Supply Chain și am condus rescrierea lui de la zero în `React` și `TypeScript`: peste 83.000 de linii legacy eliminate, fără nicio întrerupere în producție. Aplicația se integrează în kitul de microfrontends md-ui-shell și în design system-ul comun, așa că gândesc în granițe clare: shell comun, componente reutilizabile, stare și API-uri predictibile. Au venit la pachet și optimizarea performanței la runtime și un redesign UX complet.',
    stack: 'Stack-ul meu, pe straturi:\n- **Frontend:** `React`, `TypeScript`, `Next.js`, `Angular`, `Three.js / R3F`, Tailwind, Zustand\n- **Arhitectură:** microfrontends, design systems, optimizare la runtime\n- **Platformă:** REST / GraphQL, `ABAC`/`RBAC`, migrări de baze de date, `Vitest`, CI/CD\n- **Unelte AI:** skill-uri de agenți, orchestratoare, `Claude Code`, Cursor, streaming LLM',
    hard: 'Rescrierea. Să înlocuiești o interfață mare din producție fără downtime înseamnă să livrezi v2 pe bucăți, ținând v1 funcțional, și abia apoi să ștergi peste 83k de linii, după ce ai demonstrat paritatea. Pe locul doi: daemonul semnat de update al sistemului de operare, cu un singur click, unde UI-ul, backendul și daemonul trebuie să fie de acord asupra încrederii.',
    hire: 'Îmi asum lucrurile cap-coadă. Arhitectură frontend, securitate în backend (`ABAC`/`RBAC`), quality gates în CI și unelte AI pe care echipa mea le folosește zilnic, de exemplu o rutină „Fix <jira-ticket>” care livrează fix-ul cu videoclipuri Before/After. Am fost mentorul unui junior timp de 10 luni, până la livrare independentă. Cinci ani de interfețe enterprise de securitate cibernetică, și livrez.',
    ai: 'Construiesc unelte AI interne pentru ingineri: instrucțiuni și skill-uri custom pentru `Cursor` și `Claude Code`, orchestratoare în mai mulți pași și un generator automat de tutoriale în aplicație. O singură comandă, de tipul „Fix <jira-ticket>”, rezolvă bug-ul, înregistrează videoclipuri Before/After și le postează în Jira, cu costul în tokeni ținut mic.',
    other: `Bună întrebare. Pe scurt: sunt arhitect frontend cu peste 5 ani în aplicații enterprise de securitate cibernetică și un focus puternic pe unelte AI. Întreabă-mă despre arhitectură, stack-ul tehnic, cea mai grea problemă rezolvată sau de ce să mă angajați. Pentru orice altceva: ${PROFILE.email}.`,
  },
};

function mockAnswer(q: string, locale: Locale): string {
  const t = topic(q);
  const note = locale === 'ro' ? '(Mod demo: adaugă o cheie API în .env.local pentru răspunsuri live.)' : '(Mock mode: add an API key in .env.local for live answers.)';
  return t === 'other' ? `${MOCK[locale].other} ${note}` : MOCK[locale][t];
}

async function* mock(messages: Msg[], locale: Locale): AsyncGenerator<string> {
  await sleep(1500); // lets the 'inhaling' animation play
  const last = [...messages].reverse().find((m) => m.role === 'user')?.content ?? '';
  for (const w of mockAnswer(last, locale).split(/(\s+)/)) {
    yield w;
    await sleep(35);
  }
}

export async function POST(req: Request) {
  let messages: Msg[];
  let locale: Locale = 'en';
  try {
    const body = (await req.json()) as { messages: Msg[]; locale?: string };
    messages = body.messages.slice(-12);
    if (body.locale === 'ro') locale = 'ro';
  } catch {
    return new Response('Bad request', { status: 400 });
  }
  const gen = process.env.OPENAI_API_KEY ? openai(messages, locale) : process.env.GEMINI_API_KEY ? gemini(messages, locale) : mock(messages, locale);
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
