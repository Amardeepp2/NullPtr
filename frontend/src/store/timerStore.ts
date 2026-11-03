import { create } from 'zustand';
import { api } from '../lib/api';

interface TimerState {
  isActive: boolean;
  seconds: number;
  topicId: string | null;
  topicTitle: string | null;
  intervalId: number | null;
  startTimer: (topicId?: string, topicTitle?: string) => Promise<void>;
  stopTimer: () => Promise<{ durationMinutes: number } | null>;
  tick: () => void;
}

export const useTimerStore = create<TimerState>((set, get) => ({
  isActive: false,
  seconds: 0,
  topicId: null,
  topicTitle: null,
  intervalId: null,

  startTimer: async (topicId, topicTitle) => {
    if (get().isActive) return;

    try {
      await api.fetchWithAuth('/study/start', {
        method: 'POST',
        body: JSON.stringify({ topicId }),
      });
    } catch {
      // Offline fallback
    }

    const interval = window.setInterval(() => {
      get().tick();
    }, 1000);

    set({
      isActive: true,
      topicId: topicId || null,
      topicTitle: topicTitle || 'General Study',
      intervalId: interval,
    });
  },

  stopTimer: async () => {
    const { intervalId, seconds } = get();
    if (intervalId) {
      clearInterval(intervalId);
    }

    let result = null;
    try {
      result = await api.fetchWithAuth<{ durationMinutes: number }>('/study/stop', {
        method: 'POST',
      });
    } catch {
      result = { durationMinutes: Math.max(1, Math.round(seconds / 60)) };
    }

    set({
      isActive: false,
      seconds: 0,
      topicId: null,
      topicTitle: null,
      intervalId: null,
    });

    return result;
  },

  tick: () => {
    set((state) => ({ seconds: state.seconds + 1 }));
  },
}));

