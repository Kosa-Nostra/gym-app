import React from 'react';
import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Home, LayoutGrid, Plus, Flame, BarChart2, User as UserIcon } from 'lucide-react';
import clsx from 'clsx';
import { useSessionStore } from '../../stores/sessionStore';

export const BottomNav: React.FC = () => {
  const { t } = useTranslation();
  const { activeSession } = useSessionStore();
  const hasActiveSession = Boolean(activeSession && !activeSession.is_completed);

  const leftItems = [
    { to: '/', label: t('nav.home', 'Главная'), icon: Home },
    { to: '/programs', label: t('nav.programs', 'Программы'), icon: LayoutGrid },
  ];

  const rightItems = [
    { to: '/analytics', label: t('nav.analytics', 'Аналитика'), icon: BarChart2 },
    { to: '/profile', label: t('nav.profile', 'Профиль'), icon: UserIcon },
  ];

  const centerTarget = hasActiveSession
    ? `/workout/${activeSession!.id}`
    : '/workout/new';

  const renderLink = (item: { to: string; label: string; icon: React.ComponentType<{ className?: string }> }) => {
    const Icon = item.icon;
    return (
      <NavLink
        key={item.to}
        to={item.to}
        className={({ isActive }) =>
          clsx(
            'flex flex-col items-center justify-center flex-1 py-1.5 rounded-2xl transition duration-150 relative',
            isActive ? 'text-white font-semibold' : 'text-zinc-500 hover:text-zinc-200'
          )
        }
      >
        {({ isActive }) => (
          <>
            <div
              className={clsx(
                'p-1.5 rounded-xl transition',
                isActive ? 'text-[#D4FF33]' : ''
              )}
            >
              <Icon className="w-5 h-5" />
            </div>
            <span className="text-[10px] tracking-tight leading-none">{item.label}</span>
          </>
        )}
      </NavLink>
    );
  };

  return (
    <div className="fixed bottom-3 left-0 right-0 z-40 px-3 pointer-events-none">
      <nav className="max-w-md mx-auto pointer-events-auto bg-[#14161B]/85 backdrop-blur-2xl border border-white/[0.09] rounded-[28px] shadow-[0_16px_44px_rgba(0,0,0,0.85)] px-2 py-1.5 flex items-center justify-between">
        {leftItems.map(renderLink)}

        {/* Центральная кнопка быстрого старта / активной тренировки (+) */}
        <NavLink
          to={centerTarget}
          aria-label={hasActiveSession ? t('home.continueWorkout', 'Продолжить тренировку') : t('nav.workout', 'Тренировка')}
          className="relative mx-1.5 shrink-0 flex items-center justify-center"
        >
          {({ isActive }) => (
            <div
              className={clsx(
                'w-12 h-12 rounded-full flex items-center justify-center transition-all duration-200 active:scale-95',
                hasActiveSession
                  ? 'bg-[#D4FF33] text-[#090A0C] shadow-[0_6px_26px_rgba(212,255,51,0.55)] ring-4 ring-[#D4FF33]/20'
                  : isActive
                  ? 'bg-white text-[#090A0C] shadow-[0_6px_24px_rgba(255,255,255,0.28)]'
                  : 'bg-[#D4FF33] hover:bg-[#E2FF66] text-[#090A0C] shadow-[0_6px_24px_rgba(212,255,51,0.4)]'
              )}
            >
              {hasActiveSession ? (
                <Flame className="w-5 h-5 fill-current" />
              ) : (
                <Plus className="w-6 h-6 stroke-[2.6]" />
              )}
              {hasActiveSession && (
                <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 border-2 border-[#14161B] animate-pulse" />
              )}
            </div>
          )}
        </NavLink>

        {rightItems.map(renderLink)}
      </nav>
    </div>
  );
};
