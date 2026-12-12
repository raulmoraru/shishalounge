'use client';
import { X } from 'lucide-react';
import { usePortfolioStore } from '@/store/usePortfolioStore';
import { PROFILE } from '@/data/cvData';
import LaptopScreen from './LaptopScreen';
import { useT } from '@/data/useLocale';

export default function Modals() {
  const modal = usePortfolioStore((s) => s.activeModal);
  const setModal = usePortfolioStore((s) => s.setActiveModal);
  const setTarget = usePortfolioStore((s) => s.setCameraTarget);
  const t = useT();
  if (modal === 'none') return null;

  const close = () => { setModal('none'); if (modal === 'laptop-mobile') setTarget('lounge'); };
  const title = { 'cv-pdf': t.modal.pdf, 'laptop-mobile': t.modal.laptop, architecture: t.modal.architecture }[modal];

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 p-3 md:p-8" role="dialog" aria-modal="true" aria-label={title}>
      <div className="flex h-full max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-white/10 bg-slate-950/95 backdrop-blur-md">
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-2">
          <h2 className="text-sm font-semibold">{title}</h2>
          <button onClick={close} aria-label={t.modal.close} className="rounded p-1 hover:bg-white/10"><X size={16} /></button>
        </div>
        <div className="flex-1 overflow-y-auto">
          {modal === 'cv-pdf' && <iframe src={PROFILE.pdf} title="CV" className="h-full w-full" />}
          {modal === 'laptop-mobile' && <LaptopScreen />}
          {modal === 'architecture' && (
            <div className="space-y-3 p-4 text-sm leading-relaxed text-slate-300">
              {t.modal.arch.map((p) => <p key={p}>{p}</p>)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
