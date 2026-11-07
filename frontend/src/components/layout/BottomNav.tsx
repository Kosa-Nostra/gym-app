import React from 'react';
import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Home, Calendar, Flame, BarChart2, User as UserIcon } from 'lucide-react';
import clsx from 'clsx';
import { useSessionStore } from '../../stores/sessionStore';

export const BottomNav: React.FC = () => {
  const { t } = useTranslation();
  const { activeSession } = useSessionStore();

  const navItems = [
    { to: '/', label: t('nav.home', 'Главная'), icon: Home },
    { to: '/programs', label: t('nav.programs', 'Программы'), icon: Calendar },
    {
      to: activeSession ? `/workout/${activeSession.id}` : '/workout/new',
      label: t('nav.workout', 'Тренировка'),
      icon: Flame,
      highlight: !!activeSession,
    },
    { to: '/analytics', label: t('nav.analytics', 'Аналитика'), icon: BarChart2 },
    { to: '/profile', label: t('nav.profile', 'Профиль'), icon: UserIcon },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-slate-950/90 backdrop-blur-lg border-t border-slate-800/80 px-2 py-2 sm:py-2.5">
      <div className="max-w-md mx-auto flex items-center justify-around">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                clsx(
                  'flex flex-col items-center justify-center min-w-[56px] py-1 px-1 rounded-xl transition duration-150 relative',
                  isActive
                    ? 'text-indigo-400 font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <div
                    className={clsx(
                      'p-1.5 rounded-xl transition',
                      item.highlight && !isActive && 'bg-indigo-600/20 text-indigo-400 animate-pulse',
                      isActive && 'bg-indigo-600/15'
                    )}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] mt-0.5 tracking-tight">{item.label}</span>
                  {item.highlight && (
                    <span className="absolute top-1 right-2 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-slate-950" />
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
};

