'use client';
import dynamic from 'next/dynamic';
import TopBar from '@/components/ui/TopBar';
import StatusPill from '@/components/ui/StatusPill';
import QuickStats from '@/components/ui/QuickStats';
import AiStatus from '@/components/ui/AiStatus';
import SpeechBubble from '@/components/ui/SpeechBubble';
import ChatOverlay from '@/components/ui/ChatOverlay';
import BackPill from '@/components/ui/BackPill';
import SmokeButton from '@/components/ui/SmokeButton';
import Modals from '@/components/ui/Modals';

const SceneCanvas = dynamic(() => import('@/components/scene/SceneCanvas'), { ssr: false });

export default function Home() {
  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#130e1f]">
      <SceneCanvas />
      <TopBar />
      <StatusPill />
      <QuickStats />
      <AiStatus />
      <SpeechBubble />
      <BackPill />
      <SmokeButton />
      <ChatOverlay />
      <Modals />
    </main>
  );
}
