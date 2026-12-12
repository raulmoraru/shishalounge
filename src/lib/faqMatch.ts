import { FAQ, FALLBACK, NO_MORE, type FaqTopic } from '@/data/faq';
import type { Locale } from '@/data/cvData';

type Msg = { role: 'user' | 'assistant'; content: string };

/** Lowercase, no diacritics, punctuation to spaces: "Ce stack-ul tău?" -> "ce stack ul tau". */
export const normalize = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

type Rule = { kind: 'phrase' | 'word' | 'weak' | 'stem'; text: string };
const compile = (k: string): Rule => {
  const exact = k.startsWith('='), weak = k.startsWith('~');
  const text = normalize(exact || weak ? k.slice(1) : k);
  return { kind: text.includes(' ') ? 'phrase' : exact ? 'word' : weak ? 'weak' : 'stem', text };
};
const RULES = new Map<FaqTopic, Rule[]>(FAQ.map((t) => [t, t.keywords.map(compile)]));
/** Greetings and thanks only win when nothing else matched ("hi, what's your stack?" is about the stack). */
const SOCIAL = new Set(['greeting', 'thanks']);

function score(topic: FaqTopic, text: string, words: string[]): number {
  const padded = ` ${text} `;
  let s = 0;
  for (const r of RULES.get(topic)!) {
    if (r.kind === 'phrase') { if (padded.includes(` ${r.text} `)) s += 3; }
    else if (r.kind === 'word') { if (words.includes(r.text)) s += 2; }
    else if (r.kind === 'weak') { if (words.includes(r.text)) s += 0.75; }
    else if (words.some((w) => w.startsWith(r.text))) s += r.text.length >= 6 ? 1.5 : 1;
  }
  return s;
}

/** Best-matching topic for a question, or null. */
export function bestTopic(question: string): { topic: FaqTopic; score: number } | null {
  const text = normalize(question);
  const words = text.split(' ');
  type Hit = { topic: FaqTopic; score: number };
  let best: Hit | null = null;
  let social: Hit | null = null;
  for (const topic of FAQ) {
    const s = score(topic, text, words);
    if (s <= 0) continue;
    if (SOCIAL.has(topic.id)) { if (!social || s > social.score) social = { topic, score: s }; }
    else if (!best || s > best.score) best = { topic, score: s };
  }
  return best ?? social;
}

const FOLLOW_UP = /^(tell me more|more|go on|continue|elaborate|and|details?|like what|for example|example|such as|what else|anything else|why|how so|really|interesting|cool|nice|wow|ok|okay|mai mult|spune mi mai mult|detalii|continua|si|de exemplu|exemplu|ce altceva|altceva|de ce|cum asa|serios|interesant|tare|fain)\b/;

/** Which topic, and which of its answers, produced an earlier reply. */
function identify(reply: string, locale: Locale): { topic: FaqTopic; index: number } | null {
  const r = reply.trim();
  for (const topic of FAQ) {
    const index = topic.answers[locale].findIndex((a) => a.trim() === r);
    if (index >= 0) return { topic, index };
  }
  return null;
}

/**
 * Picks the reply for the latest user message. Same topic again (or "tell me more") moves to the topic's next answer,
 * so a returning question never gets the identical text twice in a row.
 */
export function faqAnswer(messages: Msg[], locale: Locale): string {
  const question = [...messages].reverse().find((m) => m.role === 'user')?.content ?? '';
  const earlier = messages.filter((m) => m.role === 'assistant').map((m) => identify(m.content, locale));
  const last = earlier[earlier.length - 1] ?? null;
  const match = bestTopic(question);

  // short "tell me more" style message with no clear new topic: continue the previous one
  const words = normalize(question).split(' ').filter(Boolean);
  if (last && (!match || match.score < 2) && words.length <= 6 && FOLLOW_UP.test(normalize(question))) {
    const next = last.index + 1;
    return last.topic.answers[locale][next] ?? NO_MORE[locale];
  }

  if (!match) {
    const misses = messages.filter((m) => m.role === 'assistant' && FALLBACK[locale].includes(m.content.trim())).length;
    return FALLBACK[locale][misses % FALLBACK[locale].length];
  }
  const answers = match.topic.answers[locale];
  const used = earlier.filter((e) => e?.topic === match.topic).length;
  return answers[used % answers.length];
}
