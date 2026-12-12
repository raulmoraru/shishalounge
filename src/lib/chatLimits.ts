// Cost guards for /api/chat. Everything here runs before any paid model call.
//
// The counters live in this server process's memory, so they reset on restart and each serverless instance keeps its
// own. They stop casual spam and scripted floods against one instance; for a hard ceiling on the bill, also set a
// quota on the Google Cloud / OpenAI project itself.

const num = (v: string | undefined, d: number) => (v && Number.isFinite(+v) && +v > 0 ? +v : d);

export const LIMITS = {
  /** Raw request body, before parsing. */
  maxBodyBytes: 32_000,
  /** One visitor message. */
  maxUserChars: 600,
  /** One earlier answer sent back as context. */
  maxAssistantChars: 1_500,
  /** Turns of history sent to the model. */
  maxMessages: 8,
  /** Whole history sent to the model (oldest turns are dropped first). */
  maxHistoryChars: 6_000,
  /** Longest answer the model may write. */
  maxOutputTokens: 500,
  perIpPerMinute: num(process.env.CHAT_IP_PER_MINUTE, 8),
  perIpPerDay: num(process.env.CHAT_IP_PER_DAY, 60),
  /** Live (paid) answers per day across all visitors; past this, the free canned answers take over until midnight UTC. */
  globalPerDay: num(process.env.CHAT_DAILY_LIMIT, 1_500),
};

export type Msg = { role: 'user' | 'assistant'; content: string };

/** Validates and trims the client's history. Returns null when there's nothing valid to answer. */
export function sanitize(raw: unknown): Msg[] | null {
  if (!Array.isArray(raw)) return null;
  const msgs: Msg[] = [];
  for (const m of raw.slice(-LIMITS.maxMessages * 2)) {
    if (!m || typeof m !== 'object') continue;
    const { role, content } = m as Record<string, unknown>;
    if ((role !== 'user' && role !== 'assistant') || typeof content !== 'string') continue;
    const text = content.trim().slice(0, role === 'user' ? LIMITS.maxUserChars : LIMITS.maxAssistantChars);
    if (text) msgs.push({ role, content: text });
  }
  let out = msgs.slice(-LIMITS.maxMessages);
  while (out.length > 1 && out.reduce((n, m) => n + m.content.length, 0) > LIMITS.maxHistoryChars) out = out.slice(1);
  while (out.length && out[0].role !== 'user') out = out.slice(1); // Gemini wants the conversation to open with the user
  return out.length && out[out.length - 1].role === 'user' ? out : null;
}

const MINUTE = 60_000;
const hits = new Map<string, number[]>(); // ip -> request times in the last 24 h
let day = '', liveToday = 0;

const today = () => new Date().toISOString().slice(0, 10);

/** Best-effort client IP from the proxy headers (Vercel, nginx, Cloudflare all set one of these). */
export function clientIp(req: Request): string {
  const h = req.headers;
  return (h.get('cf-connecting-ip') || h.get('x-real-ip') || h.get('x-forwarded-for')?.split(',')[0] || 'local').trim();
}

/** Counts this request against the visitor's limits. Returns how many seconds to wait, or 0 when it's allowed. */
export function rateLimit(ip: string, now = Date.now()): number {
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 24 * 60 * MINUTE);
  const lastMinute = recent.filter((t) => now - t < MINUTE);
  if (lastMinute.length >= LIMITS.perIpPerMinute) return Math.ceil((lastMinute[0] + MINUTE - now) / 1000);
  if (recent.length >= LIMITS.perIpPerDay) return Math.ceil((recent[0] + 24 * 60 * MINUTE - now) / 1000);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5_000) { // keep memory bounded under a flood of distinct IPs
    for (const [k, v] of hits) if (now - v[v.length - 1] > 60 * MINUTE) hits.delete(k);
  }
  return 0;
}

/** Takes one live answer from today's global budget. False once it's spent (the caller serves canned answers instead). */
export function takeLiveBudget(): boolean {
  const d = today();
  if (d !== day) { day = d; liveToday = 0; }
  if (liveToday >= LIMITS.globalPerDay) return false;
  liveToday++;
  return true;
}
