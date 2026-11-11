import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, AlertCircle, ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';

export const GoogleIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.66v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.15z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.94H1.27v3.14C3.26 21.36 7.33 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.26c-.25-.72-.38-1.49-.38-2.26s.13-1.54.38-2.26V6.6H1.27C.46 8.22 0 10.06 0 12s.46 3.78 1.27 5.4l4.01-3.14z"
    />
    <path
      fill="#EA4335"
      d="M12 4.77c1.76 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.27 6.6l4.01 3.14c.95-2.84 3.6-4.97 6.72-4.97z"
    />
  </svg>
);

export const AppleIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 170 170" fill="currentColor">
    <path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.35.13-9.16-1.9-14.42-6.08-3.69-3.05-7.66-7.86-11.91-14.42-5.77-8.91-10.29-19.16-13.56-30.74-3.27-11.59-4.91-22.75-4.91-33.48 0-14.89 3.72-26.79 11.16-35.7 7.44-8.91 16.73-13.48 27.87-13.71 4.9.12 10.25 1.37 16.05 3.75 5.8 2.38 9.77 3.63 11.91 3.75 1.74 0 5.8-1.29 12.18-3.87 6.38-2.58 11.83-3.71 16.35-3.39 12.28 1.08 22.18 5.68 29.7 13.79-10.88 6.64-16.2 15.62-15.96 26.94.33 8.82 3.69 16.3 10.08 22.45 6.39 6.15 13.9 9.87 22.53 11.16-2.18 6.64-4.85 13.39-8.01 20.25zM119.22 31.84c0-7.39 2.67-14.35 8.01-20.89 5.34-6.53 11.97-10.51 19.89-11.95.22 1.41.33 2.61.33 3.6 0 7.39-2.78 14.45-8.34 21.19-5.56 6.74-12.25 10.59-20.07 11.55-.22-1.09-.33-2.26-.33-3.5z" />
  </svg>
);

interface OAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  provider: 'google' | 'apple';
}

export const OAuthModal: React.FC<OAuthModalProps> = ({
  isOpen,
  onClose,
  provider,
}) => {
  const navigate = useNavigate();
  const { oauthLogin, isLoading } = useAuthStore();

  const isGoogle = provider === 'google';
  const defaultEmail = isGoogle ? 'alex.athlete@gmail.com' : 'alex.athlete@icloud.com';
  const defaultName = isGoogle ? 'Алексей (Google)' : 'Алексей (Apple ID)';

  const [email, setEmail] = useState(defaultEmail);
  const [fullName, setFullName] = useState(defaultName);
  const [showCustom, setShowCustom] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleQuickLogin = async () => {
    setError(null);
    try {
      await oauthLogin({
        provider,
        email: defaultEmail,
        full_name: defaultName,
        oauth_id: `${provider}_quick_${Date.now()}`,
      });
      onClose();
      navigate('/');
    } catch (err: any) {
      setError(
        err?.response?.data?.detail ||
          'Не удалось авторизоваться через ' + (isGoogle ? 'Google' : 'Apple')
      );
    }
  };

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setError(null);
    try {
      await oauthLogin({
        provider,
        email: email.trim().toLowerCase(),
        full_name: fullName.trim() || undefined,
        oauth_id: `${provider}_custom_${email.trim().toLowerCase()}`,
      });
      onClose();
      navigate('/');
    } catch (err: any) {
      setError(
        err?.response?.data?.detail ||
          'Не удалось авторизоваться через ' + (isGoogle ? 'Google' : 'Apple')
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="w-11 h-11 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0">
            {isGoogle ? <GoogleIcon className="w-6 h-6" /> : <AppleIcon className="w-6 h-6 text-white" />}
          </div>
          <div>
            <h3 className="text-base font-bold text-white">
              {isGoogle ? 'Вход через Google' : 'Вход через Apple'}
            </h3>
            <p className="text-xs text-slate-400">
              Быстрая безопасная авторизация без пароля
            </p>
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2.5 p-3 mb-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-4">
          <button
            type="button"
            onClick={handleQuickLogin}
            disabled={isLoading}
            className="w-full flex items-center justify-between p-3.5 bg-slate-800 hover:bg-slate-750 border border-slate-700 hover:border-slate-600 rounded-xl transition text-left group"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center text-xs font-bold">
                {isGoogle ? 'G' : 'A'}
              </div>
              <div>
                <p className="text-xs font-semibold text-white group-hover:text-indigo-300 transition">
                  {defaultName}
                </p>
                <p className="text-[11px] text-slate-400">{defaultEmail}</p>
              </div>
            </div>
            <div className="flex items-center text-xs text-indigo-400 font-medium gap-1">
              <span>Войти в 1 клик</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition" />
            </div>
          </button>

          <div className="flex items-center gap-2 text-[11px] text-slate-500 justify-center">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Аккаунт будет защищён JWT токеном</span>
          </div>

          <div className="pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setShowCustom(!showCustom)}
              className="text-xs text-indigo-400 hover:text-indigo-300 font-medium"
            >
              {showCustom ? 'Скрыть дополнительные настройки' : 'Войти под другим email...'}
            </button>

            {showCustom && (
              <form onSubmit={handleCustomSubmit} className="space-y-3 mt-3">
                <Input
                  label="Email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={isGoogle ? 'user@gmail.com' : 'user@icloud.com'}
                  required
                />
                <Input
                  label="Имя пользователя"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ваше имя"
                />
                <Button
                  type="submit"
                  variant="primary"
                  fullWidth
                  isLoading={isLoading}
                  className="mt-2"
                >
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                  Подтвердить вход
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

