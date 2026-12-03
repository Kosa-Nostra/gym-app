import React from 'react';
import { Outlet } from 'react-router-dom';
import { Header } from './Header';
import { BottomNav } from './BottomNav';
import { FloatingTimer } from '../workout/FloatingTimer';

export const AppLayout: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#090A0C] text-zinc-100 flex flex-col font-sans relative overflow-x-clip">
      {/* Живой деликатный светящийся фон сверху */}
      <div className="pointer-events-none fixed inset-x-0 top-0 h-[420px] overflow-hidden z-0">
        <div className="ambient-glow absolute -top-40 left-1/2 -translate-x-1/2 w-[580px] h-[340px] rounded-full bg-[radial-gradient(circle_at_center,rgba(212,255,51,0.09)_0%,rgba(59,130,246,0.05)_45%,transparent_72%)] blur-3xl" />
      </div>

      <Header />
      <main className="relative z-10 flex-1 max-w-4xl w-full mx-auto px-4 pt-4 pb-28">
        <Outlet />
      </main>
      <FloatingTimer />
      <BottomNav />
    </div>
  );
};
