import { Fragment, type ReactNode } from 'react';

/** Inline markdown: `code` badges, **bold**, *italic*. Anything else is plain text (no HTML is ever injected). */
function inline(text: string, key: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*\s][^*]*\*)/g;
  let last = 0, m: RegExpExecArray | null, i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const t = m[0], k = `${key}-${i++}`;
    if (t.startsWith('`')) out.push(<code key={k} className="rounded-md border border-teal-400/20 bg-teal-400/10 px-1.5 py-px font-mono text-[0.85em] text-teal-200">{t.slice(1, -1)}</code>);
    else if (t.startsWith('**')) out.push(<strong key={k} className="font-semibold text-white">{t.slice(2, -2)}</strong>);
    else out.push(<em key={k}>{t.slice(1, -1)}</em>);
    last = m.index + t.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

type Block = { kind: 'p'; lines: string[] } | { kind: 'ul' | 'ol'; items: string[] };

/** Block markdown: paragraphs (blank-line separated), `- `/`* ` bullet lists and `1.` numbered lists. */
export default function Markdown({ text }: { text: string }) {
  const blocks: Block[] = [];
  for (const raw of text.split('\n')) {
    const line = raw.trimEnd();
    const ul = /^\s*[-*•]\s+(.*)$/.exec(line), ol = /^\s*\d+[.)]\s+(.*)$/.exec(line);
    const top = blocks[blocks.length - 1];
    if (ul || ol) {
      const kind = ul ? 'ul' : 'ol', item = (ul ?? ol)![1];
      if (top && top.kind === kind) top.items.push(item); else blocks.push({ kind, items: [item] });
    } else if (!line.trim()) {
      blocks.push({ kind: 'p', lines: [] });
    } else if (top && top.kind === 'p') top.lines.push(line);
    else blocks.push({ kind: 'p', lines: [line] });
  }
  return (
    <div className="space-y-2">
      {blocks.map((b, i) => {
        if (b.kind === 'p') return b.lines.length ? <p key={i}>{b.lines.map((l, j) => <Fragment key={j}>{j > 0 && <br />}{inline(l, `${i}-${j}`)}</Fragment>)}</p> : null;
        const List = b.kind;
        return (
          <List key={i} className={`space-y-1 pl-4 ${b.kind === 'ul' ? 'list-disc marker:text-teal-400/70' : 'list-decimal marker:text-slate-500'}`}>
            {b.items.map((it, j) => <li key={j}>{inline(it, `${i}-${j}`)}</li>)}
          </List>
        );
      })}
    </div>
  );
}
