import React from 'react';
import clsx from 'clsx';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'primary' | 'success' | 'warning' | 'danger' | 'slate';
  size?: 'sm' | 'md';
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'slate',
  size = 'md',
  className,
}) => {
  const variantClasses = {
    primary: 'bg-[#D4FF33]/12 text-[#D4FF33] border-[#D4FF33]/30',
    success: 'bg-emerald-500/12 text-emerald-400 border-emerald-500/25',
    warning: 'bg-amber-500/12 text-amber-400 border-amber-500/25',
    danger: 'bg-rose-500/12 text-rose-400 border-rose-500/25',
    slate: 'bg-[#1C1F26] text-zinc-300 border-white/[0.08]',
  };

  const sizeClasses = {
    sm: 'text-[10px] px-2.5 py-0.5 font-semibold',
    md: 'text-xs px-2.5 py-1 font-semibold',
  };

  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 rounded-full border tracking-tight',
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
    >
      {children}
    </span>
  );
};
