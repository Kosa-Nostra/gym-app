import React, { useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSessionStore } from '../stores/sessionStore';
import { WorkoutScreen } from '../components/workout/WorkoutScreen';
import { Button } from '../components/ui/Button';

export const WorkoutPage: React.FC = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const { activeSession, loadSession, clearSession, startSession } = useSessionStore();
  // Флаг: не грузить сессию повторно если уже идёт загрузка или компонент размонтирован
  const loadingRef = useRef(false);

  useEffect(() => {
    // Загружаем только если sessionId реальный, и сессия ещё не загружена для этого id
    // Намеренно НЕ включаем activeSession в deps — иначе после finishSession()
    // обнуление activeSession тригерило бы повторный loadSession и возвращало сессию назад.
    if (!sessionId || sessionId === 'new') return;
    if (activeSession?.id === sessionId) return; // уже загружена
    if (loadingRef.current) return;

    loadingRef.current = true;
    loadSession(sessionId)
      .then((session) => {
        // Если загруженная сессия завершена — не держать её как "активную"
        if (session.is_completed) {
          clearSession();
          navigate('/', { replace: true });
        }
      })
      .catch(() => {
        // Сессия не найдена — сбросить и уйти на главную
        clearSession();
        navigate('/', { replace: true });
      })
      .finally(() => {
        loadingRef.current = false;
      });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]); // только sessionId — намеренно

  // Если запросили /workout/new, но активная сессия уже есть — перейти к ней
  useEffect(() => {
    if (sessionId === 'new' && activeSession && !activeSession.is_completed) {
      navigate(`/workout/${activeSession.id}`, { replace: true });
    }
  }, [sessionId, activeSession, navigate]);

  const handleStartBlank = async () => {
    const session = await startSession();
    navigate(`/workout/${session.id}`);
  };

  if (sessionId === 'new' && (!activeSession || activeSession.is_completed)) {
    return (
      <div className="text-center py-12 space-y-4 max-w-sm mx-auto">
        <h3 className="text-base font-bold text-white">Старт тренировки</h3>
        <p className="text-xs text-slate-400">
          Вы можете начать тренировку по готовой программе или запустить свободную тренировку.
        </p>
        <div className="space-y-2 pt-2">
          <Button fullWidth onClick={() => navigate('/programs')}>
            Выбрать из программ
          </Button>
          <Button fullWidth variant="secondary" onClick={handleStartBlank}>
            Свободная тренировка
          </Button>
        </div>
      </div>
    );
  }

  return <WorkoutScreen />;
};

