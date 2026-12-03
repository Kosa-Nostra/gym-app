import React from 'react';
import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react';

export const LanguageSwitcher: React.FC = () => {
  const { i18n } = useTranslation();

  const isEn = i18n.language?.startsWith('en');

  const toggleLanguage = () => {
    const nextLang = isEn ? 'ru' : 'en';
    i18n.changeLanguage(nextLang);
    try {
      localStorage.setItem('i18nextLng', nextLang);
    } catch {
      // ignore
    }
  };

  return (
    <button
      type="button"
      onClick={toggleLanguage}
      className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.09] backdrop-blur-md text-xs font-semibold text-zinc-200 hover:text-white transition cursor-pointer active:scale-95"
      title={isEn ? 'Переключить на русский (RU)' : 'Switch to English (EN)'}
    >
      <Globe className="w-3.5 h-3.5 text-[#D4FF33]" />
      <span className="font-bold tracking-tight">{isEn ? 'EN' : 'RU'}</span>
    </button>
  );
};
