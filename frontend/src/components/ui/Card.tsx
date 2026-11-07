import React from 'react';
import clsx from 'clsx';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'glow' | 'interactive';
}

export const Card: React.FC<CardProps> = ({
  children,
  variant = 'default',
  className,
  ...props
}) => {
  return (
    <div
      className={clsx(
        'bg-slate-900 border border-slate-800/80 rounded-2xl p-4 sm:p-5 transition duration-150',
        variant === 'glow' && 'border-indigo-500/30 shadow-lg shadow-indigo-500/5',
        variant === 'interactive' && 'hover:border-slate-700 active:scale-[0.99] cursor-pointer',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};

