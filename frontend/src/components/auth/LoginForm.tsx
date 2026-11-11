import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { LogIn, AlertCircle } from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { GoogleLoginButton } from './GoogleLoginButton';

export const LoginForm: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { login, isLoading } = useAuthStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await login(email.trim().toLowerCase(), password);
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
        setError('Неверный email или пароль');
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
        label={t('auth.email', 'Email')}
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="alex@athlete.com"
        required
      />

      <Input
        label={t('auth.password', 'Пароль')}
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="••••••••"
        required
      />

      <Button
        type="submit"
        variant="primary"
        fullWidth
        isLoading={isLoading}
        className="mt-2"
      >
        <LogIn className="w-4 h-4 mr-2" />
        {t('auth.login', 'Войти')}
      </Button>

      <GoogleLoginButton label={t('auth.orGoogle', 'или войти через Google')} />

      <p className="text-center text-xs text-slate-400 mt-4">
        {t('auth.noAccount', 'Нет аккаунта?')}{' '}
        <Link to="/register" className="text-indigo-400 hover:text-indigo-300 font-semibold underline underline-offset-4">
          {t('auth.register', 'Регистрация')}
        </Link>
      </p>
    </form>
  );
};
