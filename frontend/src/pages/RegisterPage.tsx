import React from 'react';
import { useTranslation } from 'react-i18next';
import { Dumbbell, Activity } from 'lucide-react';
import { RegisterForm } from '../components/auth/RegisterForm';
import { LanguageSwitcher } from '../components/ui/LanguageSwitcher';

export const RegisterPage: React.FC = () => {
  const { i18n } = useTranslation();
  const isEn = i18n.language?.startsWith('en');

  return (
    <div className="min-h-screen bg-[#090A0C] flex flex-col justify-center px-4 py-10 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Атмосферный размытый фото-фон */}
      <div className="pointer-events-none absolute inset-0 z-0">
        <img
          src="/images/hero-sled-motion.jpg"
          alt=""
          className="w-full h-full object-cover object-center opacity-40 blur-[4px] scale-105 contrast-110"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#090A0C]/85 via-[#090A0C]/70 to-[#090A0C]" />
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[500px] h-[300px] bg-[radial-gradient(circle,rgba(212,255,51,0.1)_0%,transparent_70%)] blur-3xl" />
      </div>

      <div className="absolute top-4 right-4 z-20">
        <LanguageSwitcher />
      </div>

      <div className="relative z-10 sm:mx-auto sm:w-full sm:max-w-md text-center space-y-2.5">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.07] backdrop-blur-md border border-white/[0.12] text-[11px] font-semibold text-zinc-200 mb-1">
          <Activity className="w-3.5 h-3.5 text-[#D4FF33]" />
          <span>{isEn ? 'Built for strength' : 'Создано для силы'}</span>
        </div>

        <div className="w-12 h-12 rounded-2xl bg-[#D4FF33] flex items-center justify-center text-[#090A0C] mx-auto shadow-[0_8px_28px_rgba(212,255,51,0.4)]">
          <Dumbbell className="w-6 h-6 stroke-[2.4]" />
        </div>
        <h2 className="text-2xl font-extrabold text-white tracking-tight uppercase">
          {isEn ? 'Athlete Registration' : 'Регистрация атлета'}
        </h2>
        <p className="text-xs text-zinc-300/90 max-w-xs mx-auto">
          {isEn
            ? 'Set up your autoregulation parameters (k-factor, plate step)'
            : 'Настройте параметры авторегуляции (k-фактор, шаг дисков)'}
        </p>
      </div>

      <div className="relative z-10 mt-6 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-[#14161B]/80 backdrop-blur-2xl border border-white/[0.11] rounded-3xl p-6 sm:p-8 shadow-[0_24px_64px_rgba(0,0,0,0.8)]">
          <RegisterForm />
        </div>
      </div>
    </div>
  );
};
