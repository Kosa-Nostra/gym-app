import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { User, Settings, LogOut, Check, Sliders, Shield } from 'lucide-react';
import { useAuthStore } from '../stores/authStore';
import { LanguageSwitcher } from '../components/ui/LanguageSwitcher';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';

export const ProfilePage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, logout, updateSettings } = useAuthStore();

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [sensitivityK, setSensitivityK] = useState(user?.sensitivity_k ?? 0.03);
  const [weightStep, setWeightStep] = useState(user?.weight_step ?? 2.5);
  const [isSaved, setIsSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await updateSettings({
        full_name: fullName,
        sensitivity_k: Number(sensitivityK),
        weight_step: Number(weightStep),
      });
      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 2500);
    } catch (err) {
      console.error('Failed to update settings', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-extrabold text-white tracking-tight">{t('profile.profileTitle')}</h2>
        <p className="text-xs text-zinc-400 mt-1">
          {t('profile.profileSubtitle')}
        </p>
      </div>

      {/* Инфо карточка */}
      <div className="bg-[#14161B] border border-white/[0.08] rounded-3xl p-5 flex items-center justify-between">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[#D4FF33]/15 text-[#D4FF33] flex items-center justify-center font-extrabold text-lg border border-[#D4FF33]/30 overflow-hidden">
            {user?.avatar_url ? (
              <img
                src={user.avatar_url}
                alt={user.full_name}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              user?.full_name?.charAt(0) || <User className="w-6 h-6" />
            )}
          </div>
          <div>
            <h3 className="text-base font-bold text-white">{user?.full_name}</h3>
            <p className="text-xs text-zinc-400">{user?.email}</p>
            {user?.oauth_provider && (
              <span className="inline-flex items-center gap-1 mt-1 text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-white/[0.06] text-[#D4FF33] border border-[#D4FF33]/25">
                {t('profile.authViaGoogle')}
              </span>
            )}
          </div>
        </div>

        <Badge variant="primary" size="sm" className="uppercase">
          {user?.role || 'athlete'}
        </Badge>
      </div>

      {/* Настройки авторегуляции */}
      <form onSubmit={handleSave} className="bg-[#14161B] border border-white/[0.08] rounded-3xl p-5 space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-white/[0.07]">
          <Sliders className="w-4 h-4 text-[#D4FF33]" />
          <h3 className="text-sm font-bold text-white">{t('profile.algorithmParams')}</h3>
        </div>

        <Input
          label={t('profile.fullName')}
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
              {t('profile.progressionRate')}
            </label>
            <select
              value={sensitivityK}
              onChange={(e) => setSensitivityK(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 bg-[#0D0E12] border border-white/[0.09] rounded-2xl text-xs text-zinc-100 focus:outline-none focus:border-[#D4FF33]"
            >
              <option value={0.025}>{t('profile.advancedAthlete')}</option>
              <option value={0.030}>{t('profile.standardAthlete')}</option>
              <option value={0.040}>{t('profile.intermediateAthlete')}</option>
              <option value={0.050}>{t('profile.fastProgression')}</option>
            </select>
            <p className="text-[10px] text-zinc-500 mt-1">
              {t('profile.progressionRateHelp')}
            </p>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
              {t('profile.weightStepTitle')}
            </label>
            <select
              value={weightStep}
              onChange={(e) => setWeightStep(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 bg-[#0D0E12] border border-white/[0.09] rounded-2xl text-xs text-zinc-100 focus:outline-none focus:border-[#D4FF33]"
            >
              <option value={1.25}>{t('profile.stepMicro')}</option>
              <option value={2.50}>{t('profile.stepStandard')}</option>
              <option value={5.00}>{t('profile.stepHeavy')}</option>
            </select>
            <p className="text-[10px] text-zinc-500 mt-1">
              {t('profile.weightRoundHelp')}
            </p>
          </div>
        </div>

        <div className="pt-2 flex items-center justify-between">
          <Button
            type="submit"
            size="sm"
            variant="primary"
            isLoading={isSaving}
            className="rounded-full"
          >
            {isSaved ? (
              <span className="flex items-center gap-1.5">
                <Check className="w-4 h-4" />
                {t('profile.saved')}
              </span>
            ) : (
              t('profile.saveChanges')
            )}
          </Button>

          <div className="flex items-center gap-2">
            <span className="text-xs text-zinc-400">{t('profile.language')}:</span>
            <LanguageSwitcher />
          </div>
        </div>
      </form>

      {/* Выход из системы */}
      <div className="bg-[#14161B] border border-white/[0.08] rounded-3xl p-5 flex items-center justify-between">
        <div>
          <h4 className="text-xs font-bold text-white">{t('profile.userSession')}</h4>
          <p className="text-[10px] text-zinc-500">{t('profile.logoutHelp')}</p>
        </div>

        <Button
          size="sm"
          variant="danger"
          onClick={handleLogout}
          className="rounded-full"
        >
          <LogOut className="w-3.5 h-3.5 mr-1.5" />
          {t('auth.logout')}
        </Button>
      </div>
    </div>
  );
};

