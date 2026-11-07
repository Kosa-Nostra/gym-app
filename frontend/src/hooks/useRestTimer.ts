import { useEffect, useRef, useCallback } from 'react';
import { useSessionStore } from '../stores/sessionStore';

export function useRestTimer() {
  const { restTimer, tickRestTimer, stopRestTimer, startRestTimer } = useSessionStore();
  const audioContextRef = useRef<AudioContext | null>(null);

  const playBeep = useCallback(() => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
        audioContextRef.current = new AudioCtx();
      }
      const ctx = audioContextRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      // Три звуковых сигнала (бипа)
      const now = ctx.currentTime;
      [0, 0.2, 0.4].forEach((offset) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, now + offset); // нота A5

        gain.gain.setValueAtTime(0.3, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.15);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + offset);
        osc.stop(now + offset + 0.15);
      });

      // Вибрация устройства
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate([200, 100, 200, 100, 300]);
      }
    } catch (e) {
      console.warn('Audio playback not allowed or supported', e);
    }
  }, []);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;

    if (restTimer.isRunning && restTimer.seconds > 0) {
      interval = setInterval(() => {
        tickRestTimer();
      }, 1000);
    } else if (restTimer.isRunning && restTimer.seconds <= 0) {
      playBeep();
      stopRestTimer();
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [restTimer.isRunning, restTimer.seconds, tickRestTimer, stopRestTimer, playBeep]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return {
    seconds: restTimer.seconds,
    totalSeconds: restTimer.totalSeconds,
    isRunning: restTimer.isRunning,
    formattedTime: formatTime(restTimer.seconds),
    progressPct: restTimer.totalSeconds > 0 ? ((restTimer.totalSeconds - restTimer.seconds) / restTimer.totalSeconds) * 100 : 0,
    startTimer: startRestTimer,
    stopTimer: stopRestTimer,
  };
}

