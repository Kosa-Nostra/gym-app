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
      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 hover:text-white transition cursor-pointer active:scale-95 shadow-sm"
      title={isEn ? 'Переключить на русский (RU)' : 'Switch to English (EN)'}
    >
      <Globe className="w-3.5 h-3.5 text-amber-400" />
      <span className="font-bold">{isEn ? 'EN' : 'RU'}</span>
    </button>
  );
};

