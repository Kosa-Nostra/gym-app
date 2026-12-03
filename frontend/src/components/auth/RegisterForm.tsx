import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { UserPlus, AlertCircle } from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { GoogleLoginButton } from './GoogleLoginButton';

export const RegisterForm: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isEn = i18n.language?.startsWith('en');
  const navigate = useNavigate();
  const { register, isLoading } = useAuthStore();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [sensitivityK, setSensitivityK] = useState(0.030);
  const [weightStep, setWeightStep] = useState(2.5);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await register({
        full_name: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
        sensitivity_k: Number(sensitivityK),
        weight_step: Number(weightStep),
      });
      navigate('/');
    } catch (err: any) {
      if (err?.response?.data?.detail) {
        const detail = err.response.data.detail;
        if (typeof detail === 'string') {
          setError(detail);
        } else if (Array.isArray(detail)) {
          setError(detail.map((item: any) => item.msg || item.message).join('; '));
        } else {
          setError(JSON.stringify(detail));
        }
      } else if (err?.message === 'Network Error' || !err?.response) {
        setError('Бэкенд-сервер недоступен (порт 8000). Убедитесь, что сервер FastAPI запущен.');
      } else {
        setError('Ошибка при регистрации. Проверьте введённые данные.');
      }
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span className="leading-relaxed">{error}</span>
        </div>
      )}

      <Input
        label={t('auth.name', 'ФИО / Имя атлета')}
        type="text"
        value={fullName}
        onChange={(e) => setFullName(e.target.value)}
        placeholder="Алексей Смирнов"
        required
      />

      <Input
        label={t('auth.email', 'Email')}
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="alex@athlete.com"
        required
      />

      <Input
        label={t('auth.password', 'Пароль (мин. 6 символов)')}
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="••••••••"
        required
        minLength={6}
      />

      <div className="grid grid-cols-2 gap-3 pt-1">
        <div>
          <label className="block text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
            {isEn ? 'Progression Rate' : 'Скорость прогрессии'}
          </label>
          <select
            value={sensitivityK}
            onChange={(e) => setSensitivityK(Number(e.target.value))}
            className="w-full px-3 py-2.5 bg-[#111318] border border-white/[0.09] rounded-2xl text-xs text-zinc-100 focus:outline-none focus:ring-2 focus:border-[#D4FF33]/70 focus:ring-[#D4FF33]/15"
          >
            <option value={0.025}>{isEn ? '0.025 (Advanced athlete)' : '0.025 (Опытный атлет)'}</option>
            <option value={0.030}>{isEn ? '0.030 (Standard, recommended)' : '0.030 (Стандартный, рекомендован)'}</option>
            <option value={0.040}>{isEn ? '0.040 (Intermediate level)' : '0.040 (Средний уровень)'}</option>
            <option value={0.050}>{isEn ? '0.050 (Beginner)' : '0.050 (Новичок)'}</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
            {isEn ? 'Plate step (kg)' : 'Шаг дисков (кг)'}
          </label>
          <select
            value={weightStep}
            onChange={(e) => setWeightStep(Number(e.target.value))}
            className="w-full px-3 py-2.5 bg-[#111318] border border-white/[0.09] rounded-2xl text-xs text-zinc-100 focus:outline-none focus:ring-2 focus:border-[#D4FF33]/70 focus:ring-[#D4FF33]/15"
          >
            <option value={1.25}>1.25 {isEn ? 'kg' : 'кг'}</option>
            <option value={2.50}>2.50 {isEn ? 'kg' : 'кг'}</option>
            <option value={5.00}>5.00 {isEn ? 'kg' : 'кг'}</option>
          </select>
        </div>
      </div>

      <Button
        type="submit"
        variant="primary"
        fullWidth
        isLoading={isLoading}
        className="mt-2"
      >
        <UserPlus className="w-4 h-4 mr-2" />
        {t('auth.register', 'Зарегистрироваться')}
      </Button>

      <GoogleLoginButton label={t('auth.orGoogleRegister', 'или продолжить с Google')} />

      <p className="text-center text-xs text-zinc-400 mt-4">
        {t('auth.hasAccount', 'Уже есть аккаунт?')}{' '}
        <Link to="/login" className="text-[#D4FF33] hover:text-[#E2FF66] font-semibold underline underline-offset-4">
          {t('auth.login', 'Войти')}
        </Link>
      </p>
    </form>
  );
};
