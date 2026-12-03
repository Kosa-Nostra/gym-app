import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useSessionStore } from '../stores/sessionStore';
import { WorkoutScreen } from '../components/workout/WorkoutScreen';
import { SessionDetailView } from '../components/workout/SessionDetailView';
import { Button } from '../components/ui/Button';
import { sessionsApi } from '../api/sessions';
import type { WorkoutSession } from '../types';

export const WorkoutPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isEn = i18n.language?.startsWith('en');
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const { activeSession, loadSession, clearSession, startSession } = useSessionStore();
  const [completedSession, setCompletedSession] = useState<WorkoutSession | null>(null);
  const [isLoadingCompleted, setIsLoadingCompleted] = useState(false);
  const loadingRef = useRef<string | null>(null);

  useEffect(() => {
    if (!sessionId || sessionId === 'new') return;

    // Если это активная незавершенная сессия в store — фоново синхронизируем с сервером
    if (activeSession?.id === sessionId && !activeSession.is_completed) {
      setCompletedSession(null);
      sessionsApi.getById(sessionId)
        .then((fresh) => {
          if (!fresh.is_completed) {
            useSessionStore.setState({ activeSession: fresh });
          }
        })
        .catch(() => {});
      return;
    }

    // Избегаем повторных запросов на один и тот же ID
    if (loadingRef.current === sessionId) return;
    loadingRef.current = sessionId;

    setIsLoadingCompleted(true);
    sessionsApi.getById(sessionId)
      .then((session) => {
        if (session.is_completed) {
          // Завершенная сессия — показываем просмотр деталей
          setCompletedSession(session);
          // Гарантируем, что завершенная сессия не числится как текущая активная
          if (activeSession?.id === sessionId) {
            clearSession();
          }
        } else {
          // Незавершенная сессия — загружаем в активное хранилище
          setCompletedSession(null);
          loadSession(sessionId);
        }
      })
      .catch(() => {
        clearSession();
        navigate('/', { replace: true });
      })
      .finally(() => {
        setIsLoadingCompleted(false);
      });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  // Если запросили /workout/new, но активная сессия уже есть и не завершена
  useEffect(() => {
    if (sessionId === 'new' && activeSession && !activeSession.is_completed) {
      navigate(`/workout/${activeSession.id}`, { replace: true });
    }
  }, [sessionId, activeSession, navigate]);

  const handleStartBlank = async () => {
    const session = await startSession();
    navigate(`/workout/${session.id}`);
  };

  // Экран загрузки
  if (isLoadingCompleted) {
    return (
      <div className="text-center py-20 text-zinc-400 text-xs animate-pulse">
        {isEn ? 'Loading workout data...' : 'Загрузка данных тренировки...'}
      </div>
    );
  }

  // Если сессия завершена — отображаем экран детального просмотра прошедшей тренировки
  if (completedSession) {
    return (
      <SessionDetailView
        session={completedSession}
        onBack={() => navigate(-1)}
        onEdit={() => setCompletedSession(null)}
      />
    );
  }

  // Меню выбора старта новой тренировки
  if (sessionId === 'new' && (!activeSession || activeSession.is_completed)) {
    return (
      <div className="relative overflow-hidden rounded-3xl border border-white/[0.09] bg-[#14161B] p-6 sm:p-8 text-center space-y-5 max-w-md mx-auto mt-6 shadow-2xl">
        <img
          src="/images/hero-bench-bw.jpg"
          alt=""
          className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center opacity-25 blur-[2px]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#090A0C]/75 via-[#090A0C]/85 to-[#090A0C]" />

        <div className="relative z-10 space-y-2">
          <h3 className="text-xl font-extrabold text-white tracking-tight">
            {isEn ? 'Start Workout' : 'Старт тренировки'}
          </h3>
          <p className="text-xs text-zinc-300 leading-relaxed">
            {isEn
              ? 'Choose an existing program day or start an open session and add exercises on the fly.'
              : 'Выберите тренировочный день из программы или запустите свободную сессию.'}
          </p>
        </div>

        <div className="relative z-10 space-y-2.5 pt-1">
          <Button fullWidth variant="primary" onClick={handleStartBlank}>
            {isEn ? 'Free Workout' : 'Свободная тренировка'}
          </Button>
          <Button fullWidth variant="outline" className="backdrop-blur-md" onClick={() => navigate('/programs')}>
            {isEn ? 'Select from Programs' : 'Выбрать из программ'}
          </Button>
        </div>
      </div>
    );
  }

  return <WorkoutScreen onViewCompleted={(sess) => setCompletedSession(sess)} />;
};

