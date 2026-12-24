'use client';
import dynamic from 'next/dynamic';
import { usePortfolioStore } from '@/store/usePortfolioStore';
import TopBar from '@/components/ui/TopBar';
import QuickStats from '@/components/ui/QuickStats';
import ConversationCard from '@/components/ui/ConversationCard';
import ChatOverlay from '@/components/ui/ChatOverlay';
import BackPill from '@/components/ui/BackPill';
import Modals from '@/components/ui/Modals';
import UrlSync from '@/components/UrlSync';
import QualitySync from '@/components/QualitySync';
import ViewTransition from '@/components/ui/ViewTransition';
import LoungeLoader from '@/components/ui/LoungeLoader';

const SceneCanvas = dynamic(() => import('@/components/scene/SceneCanvas'), { ssr: false });
const Portfolio2D = dynamic(() => import('@/components/Portfolio2D'), { ssr: false });

export default function Home() {
  // 3D is the primary experience on every screen size; 2D only when the visitor picks it (or links ?view=2d).
  // Leaving 3D unmounts the <Canvas>, which disposes the WebGL context: 2D costs no GPU at all.
  const is3d = usePortfolioStore((s) => s.viewMode === '3d');
  return (
    <main className={`relative h-dvh w-screen overflow-hidden ${is3d ? 'bg-[#130e1f]' : 'bg-[#090d16]'}`}>
      <QualitySync />
      <UrlSync />
      {is3d ? (
        <>
          <SceneCanvas />
          <QuickStats />
          <ConversationCard />
          <BackPill />
          <ChatOverlay />
          <LoungeLoader />
        </>
      ) : (
        <Portfolio2D />
      )}
      <TopBar />
      <Modals />
      <ViewTransition />
    </main>
  );
}
