import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Loader2 } from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';

declare global {
  interface Window {
    google?: any;
  }
}

const GOOGLE_CLIENT_ID =
  import.meta.env.VITE_GOOGLE_CLIENT_ID ||
  '573640505244-3abt7dr2i0gjitek2liv13evoi63dj84.apps.googleusercontent.com';

interface GoogleLoginButtonProps {
  label?: string;
}

export const GoogleLoginButton: React.FC<GoogleLoginButtonProps> = ({
  label = 'или войти через Google',
}) => {
  const navigate = useNavigate();
  const { loginWithGoogle } = useAuthStore();
  const buttonRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isScriptReady, setIsScriptReady] = useState(false);

  useEffect(() => {
    let interval: any = null;

    const initGoogle = () => {
      if (!window.google?.accounts?.id) return false;

      try {
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: async (response: { credential?: string }) => {
            if (!response?.credential) {
              setError('Google не вернул токен авторизации');
              return;
            }
            try {
              setIsLoading(true);
              setError(null);
              await loginWithGoogle(response.credential);
              navigate('/');
            } catch (err: any) {
              const detail = err?.response?.data?.detail;
              setError(
                typeof detail === 'string'
                  ? detail
                  : 'Ошибка при входе через Google. Попробуйте ещё раз.'
              );
            } finally {
              setIsLoading(false);
            }
          },
        });

        if (buttonRef.current) {
          buttonRef.current.innerHTML = '';
          window.google.accounts.id.renderButton(buttonRef.current, {
            theme: 'filled_black',
            size: 'large',
            shape: 'rectangular',
            text: 'continue_with',
            width: 320,
            locale: 'ru',
          });
        }
        setIsScriptReady(true);
        return true;
      } catch (e) {
        console.error('Failed to initialize Google Sign-In:', e);
        return false;
      }
    };

    if (!initGoogle()) {
      interval = setInterval(() => {
        if (initGoogle()) {
          clearInterval(interval);
        }
      }, 300);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [loginWithGoogle, navigate]);

  return (
    <div className="w-full space-y-3 pt-2">
      <div className="relative flex items-center justify-center">
        <div className="border-t border-slate-800 w-full" />
        <span className="bg-slate-950 px-3 text-[11px] font-medium text-slate-500 uppercase tracking-wider shrink-0">
          {label}
        </span>
        <div className="border-t border-slate-800 w-full" />
      </div>

      {error && (
        <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {isLoading && (
        <div className="flex items-center justify-center gap-2 py-3 text-xs text-indigo-400 font-medium">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Авторизация через Google...</span>
        </div>
      )}

      <div className="flex justify-center w-full min-h-[44px]">
        <div ref={buttonRef} className="w-full flex justify-center" />
        {!isScriptReady && !isLoading && (
          <div className="w-full py-2.5 px-4 bg-slate-900 border border-slate-800 rounded-xl text-center text-xs text-slate-400 flex items-center justify-center gap-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>Загрузка Google Sign-In...</span>
          </div>
        )}
      </div>
    </div>
  );
};

