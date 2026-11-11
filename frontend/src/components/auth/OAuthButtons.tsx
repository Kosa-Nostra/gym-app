import React, { useState } from 'react';
import { GoogleIcon, AppleIcon, OAuthModal } from './OAuthModal';

interface OAuthButtonsProps {
  label?: string;
}

export const OAuthButtons: React.FC<OAuthButtonsProps> = ({
  label = 'или продолжить через',
}) => {
  const [modalProvider, setModalProvider] = useState<'google' | 'apple' | null>(null);

  return (
    <div className="w-full space-y-3 pt-2">
      <div className="relative flex items-center justify-center">
        <div className="border-t border-slate-800 w-full" />
        <span className="bg-slate-950 px-3 text-[11px] font-medium text-slate-500 uppercase tracking-wider shrink-0">
          {label}
        </span>
        <div className="border-t border-slate-800 w-full" />
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => setModalProvider('google')}
          className="flex items-center justify-center gap-2.5 py-2.5 px-3 bg-slate-900 hover:bg-slate-850 active:bg-slate-800 text-slate-150 border border-slate-800 hover:border-slate-700 rounded-xl transition text-xs font-semibold shadow-sm group"
        >
          <GoogleIcon className="w-4 h-4 shrink-0 transition-transform group-hover:scale-110" />
          <span>Google</span>
        </button>

        <button
          type="button"
          onClick={() => setModalProvider('apple')}
          className="flex items-center justify-center gap-2.5 py-2.5 px-3 bg-slate-900 hover:bg-slate-850 active:bg-slate-800 text-slate-150 border border-slate-800 hover:border-slate-700 rounded-xl transition text-xs font-semibold shadow-sm group"
        >
          <AppleIcon className="w-4 h-4 shrink-0 text-white transition-transform group-hover:scale-110" />
          <span>Apple</span>
        </button>
      </div>

      {modalProvider && (
        <OAuthModal
          isOpen={true}
          provider={modalProvider}
          onClose={() => setModalProvider(null)}
        />
      )}
    </div>
  );
};

