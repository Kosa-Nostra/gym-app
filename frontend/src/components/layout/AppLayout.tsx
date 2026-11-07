import React from 'react';
import { Outlet } from 'react-router-dom';
import { Header } from './Header';
import { BottomNav } from './BottomNav';
import { FloatingTimer } from '../workout/FloatingTimer';

export const AppLayout: React.FC = () => {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <Header />
      <main className="flex-1 max-w-4xl w-full mx-auto p-4 pb-28">
        <Outlet />
      </main>
      <FloatingTimer />
      <BottomNav />
    </div>
  );
};

