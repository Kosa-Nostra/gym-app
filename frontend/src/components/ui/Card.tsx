import React from 'react';
import clsx from 'clsx';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'glow' | 'interactive' | 'glass';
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
        'rounded-3xl p-4 sm:p-5 transition duration-150',
        variant === 'glass'
          ? 'bg-[#14161B]/75 backdrop-blur-xl border border-white/[0.09] shadow-xl'
          : 'bg-[#14161B] border border-white/[0.07]',
        variant === 'glow' &&
          'border-[#D4FF33]/30 shadow-[0_8px_32px_-12px_rgba(212,255,51,0.16)]',
        variant === 'interactive' &&
          'hover:bg-[#191C22] hover:border-white/[0.14] active:scale-[0.99] cursor-pointer',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};
