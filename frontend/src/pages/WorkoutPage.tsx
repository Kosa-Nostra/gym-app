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
      <div className="text-center py-20 text-slate-400 text-xs animate-pulse">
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
      <div className="text-center py-12 space-y-4 max-w-sm mx-auto">
        <h3 className="text-base font-bold text-white">{isEn ? 'Start Workout' : 'Старт тренировки'}</h3>
        <p className="text-xs text-slate-400">
          {isEn
            ? 'You can start a workout from a program or launch a free workout session.'
            : 'Вы можете начать тренировку по готовой программе или запустить свободную тренировку.'}
        </p>
        <div className="space-y-2 pt-2">
          <Button fullWidth onClick={() => navigate('/programs')}>
            {isEn ? 'Select from Programs' : 'Выбрать из программ'}
          </Button>
          <Button fullWidth variant="secondary" onClick={handleStartBlank}>
            {isEn ? 'Free Workout' : 'Свободная тренировка'}
          </Button>
        </div>
      </div>
    );
  }

  return <WorkoutScreen />;
};

