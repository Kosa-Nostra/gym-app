import React from 'react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'success';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  isLoading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  isLoading = false,
  className,
  disabled,
  ...props
}) => {
  const { i18n } = useTranslation();
  const isEn = i18n.language?.startsWith('en');

  const baseClasses =
    'inline-flex items-center justify-center font-semibold rounded-2xl transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#090A0C] active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none cursor-pointer select-none';

  const variantClasses = {
    primary:
      'bg-[#D4FF33] hover:bg-[#E2FF66] text-[#090A0C] font-bold shadow-[0_6px_24px_-6px_rgba(212,255,51,0.45)] focus:ring-[#D4FF33]',
    secondary:
      'bg-[#1C1F26] hover:bg-[#252932] text-zinc-100 border border-white/[0.08] focus:ring-zinc-500',
    outline:
      'bg-white/[0.03] border border-white/[0.12] text-zinc-200 hover:bg-white/[0.08] hover:text-white focus:ring-white/30',
    danger:
      'bg-rose-500/90 hover:bg-rose-500 text-white shadow-[0_6px_20px_-6px_rgba(244,63,94,0.45)] focus:ring-rose-500',
    success:
      'bg-emerald-500 hover:bg-emerald-400 text-[#090A0C] font-bold shadow-[0_6px_20px_-6px_rgba(16,185,129,0.4)] focus:ring-emerald-500',
  };

  const sizeClasses = {
    sm: 'text-xs px-3.5 py-1.5 h-8',
    md: 'text-sm px-4 py-2.5 h-11',
    lg: 'text-base px-6 py-3.5 h-13 font-bold',
  };

  return (
    <button
      className={clsx(
        baseClasses,
        variantClasses[variant],
        sizeClasses[size],
        fullWidth && 'w-full',
        className
      )}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <span className="flex items-center gap-2">
          <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          <span>{isEn ? 'Loading...' : 'Загрузка...'}</span>
        </span>
      ) : (
        children
      )}
    </button>
  );
};
