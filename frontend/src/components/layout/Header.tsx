import React from 'react';
import { Link } from 'react-router-dom';
import { Dumbbell } from 'lucide-react';
import { LanguageSwitcher } from '../ui/LanguageSwitcher';
import { useAuthStore } from '../../stores/authStore';

export const Header: React.FC = () => {
  const { user } = useAuthStore();

  const initials = user?.full_name
    ? user.full_name
        .split(' ')
        .map((p) => p[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'PL';

  return (
    <header className="sticky top-0 z-40 bg-[#090A0C]/75 backdrop-blur-xl border-b border-white/[0.06] px-4 py-3">
      <div className="max-w-4xl mx-auto flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-2xl bg-[#D4FF33] flex items-center justify-center text-[#090A0C] shadow-[0_4px_18px_-4px_rgba(212,255,51,0.45)] group-hover:scale-105 transition-transform">
            <Dumbbell className="w-4 h-4 stroke-[2.4]" />
          </div>
          <div>
            <h1 className="text-sm font-extrabold tracking-tight text-white uppercase leading-none">
              PeakLift
            </h1>
            <p className="text-[10px] text-zinc-400 font-medium mt-0.5">Autoregulation</p>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          {user && (
            <Link
              to="/profile"
              className="hidden sm:inline-flex items-center gap-2 h-9 pl-1.5 pr-3 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] transition"
            >
              <span className="w-6 h-6 rounded-full bg-[#D4FF33]/15 text-[#D4FF33] text-[10px] font-bold flex items-center justify-center">
                {initials}
              </span>
              <span className="text-xs font-medium text-zinc-200 max-w-[120px] truncate">
                {user.full_name}
              </span>
            </Link>
          )}
          <LanguageSwitcher />
        </div>
      </div>
    </header>
  );
};
