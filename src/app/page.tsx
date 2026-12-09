'use client';
import dynamic from 'next/dynamic';
import TopBar from '@/components/ui/TopBar';
import QuickStats from '@/components/ui/QuickStats';
import ConversationCard from '@/components/ui/ConversationCard';
import ChatOverlay from '@/components/ui/ChatOverlay';
import BackPill from '@/components/ui/BackPill';
import Modals from '@/components/ui/Modals';

const SceneCanvas = dynamic(() => import('@/components/scene/SceneCanvas'), { ssr: false });

export default function Home() {
  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#130e1f]">
      <SceneCanvas />
      <TopBar />
      <QuickStats />
      <ConversationCard />
      <BackPill />
      <ChatOverlay />
      <Modals />
    </main>
  );
}
