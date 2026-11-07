import React, { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSessionStore } from '../stores/sessionStore';
import { WorkoutScreen } from '../components/workout/WorkoutScreen';
import { Button } from '../components/ui/Button';

export const WorkoutPage: React.FC = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const { activeSession, loadSession, startSession } = useSessionStore();

  useEffect(() => {
    // Если явный sessionId и он не совпадает с активной сессией — загрузить
    if (sessionId && sessionId !== 'new' && (!activeSession || activeSession.id !== sessionId)) {
      loadSession(sessionId);
    }
  }, [sessionId, activeSession, loadSession]);

  // Если запросили /workout/new, но активная сессия уже есть — перейти к ней
  useEffect(() => {
    if (sessionId === 'new' && activeSession) {
      navigate(`/workout/${activeSession.id}`, { replace: true });
    }
  }, [sessionId, activeSession, navigate]);

  const handleStartBlank = async () => {
    const session = await startSession();
    navigate(`/workout/${session.id}`);
  };

  if (sessionId === 'new' && !activeSession) {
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

