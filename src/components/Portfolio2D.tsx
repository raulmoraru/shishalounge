'use client';
import { useEffect, useRef, useState } from 'react';
import { ArrowUp, Box, Briefcase, Cpu, Github, GraduationCap, Layers, Linkedin, Mail, MapPin, MessageSquare, Scan, Sparkles, Trash2, X } from 'lucide-react';
import { usePortfolioStore } from '@/store/usePortfolioStore';
import { PROFILE, type Project } from '@/data/cvData';
import { useCV, useT } from '@/data/useLocale';
import { sendMessage } from '@/lib/chat';
import MessageList from './ui/MessageList';
import { detectDevice, useQuality } from '@/store/useQuality';

const SKILL_ICON = { frontend: Layers, ai: Sparkles, platform: Cpu } as Record<string, typeof Layers>;
const card = 'rounded-2xl border border-white/[0.07] bg-[#0f172a]/70 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]';

function SectionTitle({ id, icon: Icon, children }: { id: string; icon: typeof Layers; children: string }) {
  return (
    <h2 id={id} className="mb-5 flex scroll-mt-28 items-center gap-2.5 text-lg font-semibold tracking-tight text-white md:text-xl">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-400/25 bg-emerald-400/10 text-emerald-300"><Icon size={16} /></span>
      {children}
    </h2>
  );
}

const origin = (e: React.MouseEvent) => ({ x: e.clientX, y: e.clientY });
/** Opens the 3D lounge (animated), then flies the camera to where this project lives in the room. */
const inspectIn3D = (p: Project, e: React.MouseEvent) => usePortfolioStore.getState().switchView('3d', { origin: origin(e), focus: p.focus, tab: p.tab });

/** The docked "Ask Raul's AI" drawer: right side on desktop, bottom sheet on phones. Same chat (and history) as the 3D lounge. */
function ChatDrawer() {
  const t = useT(), cv = useCV();
  const open = usePortfolioStore((s) => s.chatDrawerOpen);
  const setOpen = usePortfolioStore((s) => s.setChatDrawerOpen);
  const streaming = usePortfolioStore((s) => s.isStreaming);
  const count = usePortfolioStore((s) => s.messages.length);
  const clear = usePortfolioStore((s) => s.clearMessages);
  const [input, setInput] = useState('');
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => { if (open) setTimeout(() => field.current?.focus(), 250); }, [open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setOpen]);
  const send = (q: string) => { if (!q.trim() || streaming) return; setInput(''); void sendMessage(q); };

  return (
    <>
      <button
        onClick={() => setOpen(true)} aria-expanded={open}
        className={`fixed bottom-5 right-5 z-30 flex h-12 items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500 px-5 text-sm font-semibold text-emerald-950 shadow-[0_10px_40px_-8px_rgba(16,185,129,0.6)] transition hover:bg-emerald-400 ${open ? 'pointer-events-none translate-y-2 opacity-0' : ''}`}
      ><MessageSquare size={16} />{t.chat.drawer}</button>

      <aside
        aria-label={t.chat.drawer} aria-hidden={!open}
        className={`fixed inset-x-0 bottom-0 z-40 flex max-h-[78dvh] flex-col rounded-t-2xl border border-white/10 bg-[#0b1120]/95 shadow-2xl backdrop-blur-xl transition-transform duration-300 md:inset-x-auto md:bottom-4 md:right-4 md:top-20 md:max-h-none md:w-[400px] md:rounded-2xl ${open ? 'translate-y-0 md:translate-x-0' : 'pointer-events-none translate-y-full md:translate-x-[110%] md:translate-y-0'}`}
      >
        <header className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
            <span className="font-mono text-xs text-emerald-300">{t.chat.title}</span>
            {count > 0 && <span className="font-mono text-[10px] text-slate-500">{t.chat.turns(Math.ceil(count / 2))}</span>}
          </div>
          <div className="flex items-center gap-1">
            <button onClick={clear} disabled={!count || streaming} className="hud-icon-btn disabled:opacity-30" aria-label={t.chat.clear} title={t.chat.clear}><Trash2 size={13} /></button>
            <button onClick={() => setOpen(false)} className="hud-icon-btn" aria-label={t.chat.close}><X size={15} /></button>
          </div>
        </header>
        <MessageList className="min-h-[8rem] flex-1 px-4 py-3" />
        {count === 0 && (
          <div className="grid gap-1.5 px-3 pb-2">
            {cv.starterPrompts.map((p) => (
              <button key={p} onClick={() => send(p)} disabled={streaming} className="truncate rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-left text-xs text-slate-300 transition hover:border-emerald-400/40 hover:text-white">{p}</button>
            ))}
          </div>
        )}
        <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="m-3 mt-1 flex items-center gap-2 rounded-xl border border-white/10 bg-[#090d16] p-1.5 pl-3.5 focus-within:border-emerald-400/60">
          <input
            ref={field} value={input} onChange={(e) => setInput(e.target.value)} maxLength={600} disabled={streaming}
            placeholder={streaming ? t.chat.answering : t.chat.placeholder} aria-label={t.chat.message}
            className="min-w-0 flex-1 bg-transparent py-1.5 text-sm text-slate-100 outline-none placeholder:text-slate-500 disabled:opacity-60"
          />
          <button type="submit" disabled={streaming || !input.trim()} aria-label={t.chat.send} className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500 text-emerald-950 transition hover:bg-emerald-400 disabled:bg-white/10 disabled:text-slate-500"><ArrowUp size={16} /></button>
        </form>
      </aside>
    </>
  );
}

/** 2D executive CV: same content as the 3D lounge, as a fast, scannable page. No WebGL at all. */
export default function Portfolio2D() {
  const cv = useCV(), t = useT();
  // warm the 3D bundle and its models while the visitor reads, so switching back only pays for building the scene
  // (not on devices that can't run it, or on Lite: there the bandwidth matters more than a faster switch)
  useEffect(() => {
    const dev = detectDevice();
    if (!dev.webgl || dev.software || useQuality.getState().tier === 'low') return;
    const id = setTimeout(() => { void import('@/components/scene/SceneCanvas'); }, 2500);
    return () => clearTimeout(id);
  }, []);
  const switchView = usePortfolioStore((s) => s.switchView);
  const openChat = usePortfolioStore((s) => s.setChatDrawerOpen);
  const pill = 'flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400/70';
  const social = 'flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-slate-300 transition hover:border-emerald-400/40 hover:text-white';

  return (
    <div className="absolute inset-0 overflow-y-auto overscroll-contain bg-[#090d16] text-slate-300 [scrollbar-color:#1e293b_transparent]">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(60%_60%_at_20%_0%,rgba(16,185,129,0.14),transparent_70%),radial-gradient(40%_50%_at_90%_10%,rgba(56,189,248,0.08),transparent_70%)]" />
      <div className="relative mx-auto max-w-5xl px-4 pb-32 pt-28 md:px-8 md:pt-32 xl:pt-28">
        {/* hero */}
        <section id="top" className="scroll-mt-28">
          <p className="mb-3 font-mono text-xs uppercase tracking-[0.2em] text-emerald-400/90">{t.cv.hero}</p>
          <h1 className="text-4xl font-bold tracking-tight text-white md:text-6xl">{PROFILE.name}</h1>
          <p className="mt-3 text-lg font-medium text-slate-200 md:text-xl">{cv.title}</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-400">
            <span className="flex items-center gap-1.5"><MapPin size={14} className="text-emerald-400" />{cv.location}</span>
            {cv.availability && (
              <span className="flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />{cv.availability}
              </span>
            )}
          </div>
          <p className="mt-6 max-w-3xl text-[15px] leading-relaxed text-slate-300 md:text-base">{cv.summary}</p>
          <div className="mt-8 flex flex-wrap items-center gap-2.5">
            <button onClick={(e) => switchView('3d', { origin: origin(e) })} className={`${pill} bg-emerald-500 text-emerald-950 shadow-[0_8px_30px_-10px_rgba(16,185,129,0.7)] hover:bg-emerald-400`}><Box size={16} />{t.cv.switch3d}</button>
            <button onClick={() => openChat(true)} className={`${pill} border border-white/10 bg-white/[0.04] text-white hover:border-emerald-400/40`}><MessageSquare size={16} />{t.cv.askAi}</button>
            <span className="flex gap-2">
              <a href={PROFILE.github} target="_blank" rel="noreferrer" aria-label="GitHub" className={social}><Github size={17} /></a>
              <a href={PROFILE.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn" className={social}><Linkedin size={17} /></a>
              <a href={`mailto:${PROFILE.email}`} aria-label="Email" className={social}><Mail size={17} /></a>
            </span>
          </div>
        </section>

        {/* impact */}
        <section aria-label={t.cv.impact} className="mt-14 grid grid-cols-2 gap-3 md:grid-cols-4">
          {cv.metrics.map((m) => (
            <div key={m.label} className={`${card} p-4 md:p-5`}>
              <p className="text-2xl font-bold tracking-tight text-white md:text-3xl">{m.value}</p>
              <p className="mt-1 text-xs text-slate-400 md:text-sm">{m.label}</p>
            </div>
          ))}
        </section>

        {/* experience */}
        <section className="mt-16">
          <SectionTitle id="experience" icon={Briefcase}>{t.cv.experience}</SectionTitle>
          <ol className="relative ml-3 border-l border-white/10">
            {cv.experience.map((e, i) => (
              <li key={e.period} className="relative pb-8 pl-7 last:pb-0">
                <span aria-hidden className={`absolute -left-[7px] top-1.5 h-3.5 w-3.5 rounded-full border-2 ${i === 0 ? 'border-emerald-400 bg-emerald-400/30 shadow-[0_0_10px_rgba(52,211,153,0.7)]' : 'border-slate-600 bg-[#090d16]'}`} />
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <h3 className="text-base font-semibold text-white">{e.role} <span className="font-normal text-slate-400">· {e.company}</span></h3>
                  <span className="font-mono text-xs text-emerald-300/90">{e.period}</span>
                </div>
                <ul className="mt-3 space-y-2">
                  {e.points.map((p) => (
                    <li key={p} className="flex gap-2.5 text-sm leading-relaxed"><span aria-hidden className="mt-2 h-1 w-1 shrink-0 rounded-full bg-emerald-400/70" />{p}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </section>

        {/* projects */}
        <section className="mt-16">
          <SectionTitle id="projects" icon={Sparkles}>{t.cv.projects}</SectionTitle>
          <div className="grid gap-4 md:grid-cols-2">
            {cv.projects.map((p) => (
              <article key={p.id} className={`${card} group flex flex-col p-5 transition hover:border-emerald-400/30`}>
                <h3 className="text-base font-semibold text-white">{p.name}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed">{p.blurb}</p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {p.tags.map((tag) => <span key={tag} className="rounded-md border border-white/10 bg-white/[0.03] px-2 py-0.5 font-mono text-[11px] text-slate-300">{tag}</span>)}
                </div>
                <button onClick={(e) => inspectIn3D(p, e)} className="mt-4 flex h-9 w-fit items-center gap-1.5 rounded-lg border border-emerald-400/30 px-3 text-xs font-medium text-emerald-300 transition hover:bg-emerald-400/10">
                  <Scan size={14} />{t.cv.inspect3d}
                </button>
              </article>
            ))}
          </div>
        </section>

        {/* tech stack matrix */}
        <section className="mt-16">
          <SectionTitle id="skills" icon={Layers}>{t.cv.skills}</SectionTitle>
          <div className="grid gap-4 md:grid-cols-3">
            {cv.skills.map((g) => {
              const Icon = SKILL_ICON[g.id] ?? Layers;
              return (
                <div key={g.id} className={`${card} p-5`}>
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white"><Icon size={15} className="text-emerald-400" />{g.title}</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {g.items.map((s) => <span key={s} className="rounded-lg border border-white/[0.08] bg-[#090d16] px-2.5 py-1 text-xs text-slate-200">{s}</span>)}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="mt-16">
          <SectionTitle id="education" icon={GraduationCap}>{t.cv.education}</SectionTitle>
          <p className={`${card} p-5 text-sm leading-relaxed`}>{t.cv.educationLine}</p>
        </section>

        <footer className="mt-16 border-t border-white/[0.06] pt-6 text-xs text-slate-500">{t.cv.footer}</footer>
      </div>
      <ChatDrawer />
    </div>
  );
}
