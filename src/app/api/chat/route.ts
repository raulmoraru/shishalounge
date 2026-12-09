import { SYSTEM_PROMPT, CV_CONTEXT, PROFILE } from '@/data/cvData';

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

async function* openai(messages: Msg[]): AsyncGenerator<string> {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      stream: true,
      messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...messages],
    }),
  });
  if (!res.ok || !res.body) throw new Error(`OpenAI ${res.status}`);
  for await (const d of sse(res)) {
    const t = JSON.parse(d).choices?.[0]?.delta?.content;
    if (t) yield t as string;
  }
}

async function* gemini(messages: Msg[]): AsyncGenerator<string> {
  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${process.env.GEMINI_API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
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

function mockAnswer(q: string): string {
  const s = q.toLowerCase();
  if (/architect|frontend/.test(s))
    return 'Architecture is my home turf. I was the frontend owner for MetaDefender Software Supply Chain and led a ground-up v2 rewrite in React and TypeScript, retiring 83,000+ lines of legacy code with zero production downtime. I also worked on the md-ui-shell micro-frontend kit and the shared design system, so I think in boundaries: shared shell, reusable components, predictable state and API layers.';
  if (/stack|tech|skill/.test(s))
    return 'My core stack, by layer:\n- **Frontend:** `React`, `TypeScript`, `Angular`, SCSS, modern JS\n- **Architecture:** micro-frontends, state management, client-side caching\n- **Platform:** REST APIs, `ABAC`/`RBAC`, DB migrations, `Vitest`, CI/CD\n- **AI tooling:** agent skills, orchestrators, `Claude Code`, Cursor';
  if (/hard|problem|difficult|challenge/.test(s))
    return 'The rewrite. Replacing a large production UI without downtime means shipping v2 in slices while keeping v1 honest, then deleting 83k+ lines once parity is proven. A close second was the signed one-click OS update daemon: UI, backend and daemon all have to agree on trust.';
  if (/hire|why|strength/.test(s))
    return 'I own things end to end. Frontend architecture, backend security (ABAC/RBAC), CI quality gates, and now AI automation that fixes Jira tickets on its own and posts Before/After videos. I also mentor juniors to independent delivery. Five years of enterprise cybersecurity UIs, and I ship.';
  if (/ai|agent|claude|cursor|orchestr/.test(s))
    return 'I built internal AI engineering infrastructure: custom agent skills and multi-step orchestrators. One command like "Fix <jira-ticket>" resolves the bug, records Before/After verification videos and posts everything to Jira. I tuned it for token cost so it stays cheap enough to run constantly.';
  return `Good question. Short version: I'm a frontend-leaning full-stack engineer with 5+ years in enterprise cybersecurity apps, plus a growing focus on AI tooling. Ask about architecture, tech stack, the hardest problem I've solved, or why to hire me. For anything else: ${PROFILE.email}. (Mock mode: add an API key in .env.local for live answers. Context loaded: ${CV_CONTEXT.length} chars.)`;
}

async function* mock(messages: Msg[]): AsyncGenerator<string> {
  await sleep(1500); // lets the 'inhaling' animation play
  const last = [...messages].reverse().find((m) => m.role === 'user')?.content ?? '';
  for (const w of mockAnswer(last).split(/(\s+)/)) {
    yield w;
    await sleep(35);
  }
}

export async function POST(req: Request) {
  let messages: Msg[];
  try {
    messages = ((await req.json()) as { messages: Msg[] }).messages.slice(-12);
  } catch {
    return new Response('Bad request', { status: 400 });
  }
  const gen = process.env.OPENAI_API_KEY ? openai(messages) : process.env.GEMINI_API_KEY ? gemini(messages) : mock(messages);
  const enc = new TextEncoder();
  const body = new ReadableStream({
    async start(c) {
      try { for await (const t of gen) c.enqueue(enc.encode(t)); }
      catch { c.enqueue(enc.encode('\n[The AI backend hiccuped. Try again in a sec.]')); }
      c.close();
    },
  });
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
}
