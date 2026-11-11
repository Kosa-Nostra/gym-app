import React from 'react';
import { Dumbbell } from 'lucide-react';
import { LanguageSwitcher } from '../ui/LanguageSwitcher';
import { useAuthStore } from '../../stores/authStore';

export const Header: React.FC = () => {
  const { user } = useAuthStore();

  return (
    <header className="sticky top-0 z-40 bg-slate-950/80 backdrop-blur-md border-b border-slate-800/80 px-4 py-3">
      <div className="max-w-4xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-600/30">
            <Dumbbell className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-sm font-black tracking-tight text-white uppercase">PeakLift</h1>
            <p className="text-[10px] text-slate-400 font-medium">Autoregulation Engine</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {user && (
            <span className="text-xs text-slate-400 hidden sm:inline">
              {user.full_name}
            </span>
          )}
          <LanguageSwitcher />
        </div>
      </div>
    </header>
  );
};

