'use client';
import { X } from 'lucide-react';
import { usePortfolioStore } from '@/store/usePortfolioStore';
import { PROFILE } from '@/data/cvData';
import LaptopScreen from './LaptopScreen';

export default function Modals() {
  const modal = usePortfolioStore((s) => s.activeModal);
  const setModal = usePortfolioStore((s) => s.setActiveModal);
  const setTarget = usePortfolioStore((s) => s.setCameraTarget);
  if (modal === 'none') return null;

  const close = () => { setModal('none'); if (modal === 'laptop-mobile') setTarget('lounge'); };
  const title = { 'cv-pdf': 'Résumé (PDF)', 'laptop-mobile': 'Projects & Experience', architecture: 'Under the Hood' }[modal];

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/60 p-3 md:p-8" role="dialog" aria-modal="true" aria-label={title}>
      <div className="flex h-full max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-white/10 bg-slate-950/95 backdrop-blur-md">
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-2">
          <h2 className="text-sm font-semibold">{title}</h2>
          <button onClick={close} aria-label="Close" className="rounded p-1 hover:bg-white/10"><X size={16} /></button>
        </div>
        <div className="flex-1 overflow-y-auto">
          {modal === 'cv-pdf' && <iframe src={PROFILE.pdf} title="CV" className="h-full w-full" />}
          {modal === 'laptop-mobile' && <LaptopScreen />}
          {modal === 'architecture' && (
            <div className="space-y-3 p-4 text-sm text-slate-300">
              <p>Next.js App Router, React Three Fiber and drei render the lounge. A Zustand store holds the camera target, avatar state, laptop flip and chat.</p>
              <p>Sending a message sets the avatar to <b>inhaling</b>. The first streamed token switches it to <b>exhaling</b> for 900ms, then <b>speaking</b> until the stream ends, then <b>idle</b>.</p>
              <p><code>/api/chat</code> streams from OpenAI or Gemini when a key is set, otherwise from a keyword-based mock. The persona comes from <code>src/data/cvData.ts</code>.</p>
              <p>Every 3D object is a placeholder component, so swapping in a Blender GLB touches only that file.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
