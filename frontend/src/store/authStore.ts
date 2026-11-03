import { create } from 'zustand';
import { api } from '../lib/api';

export interface User {
  id: string;
  email: string;
  username: string;
  role: 'USER' | 'MODERATOR' | 'ADMIN';
  institute?: string;
  avatarUrl?: string;
  timezone: string;
  isVerified: boolean;
  reminderEmailEnabled?: boolean;
  reminderTelegramEnabled?: boolean;
  reminderHour?: number;
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  setAuth: (user: User, accessToken: string) => void;
  updateUser: (updates: Partial<User>) => void;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  isLoading: true,
  isAuthenticated: false,

  setAuth: (user, accessToken) => {
    api.setToken(accessToken);
    set({ user, accessToken, isAuthenticated: true, isLoading: false });
  },

  updateUser: (updates) => {
    set((state) => ({
      user: state.user ? { ...state.user, ...updates } : null,
    }));
  },

  logout: async () => {
    try {
      await api.fetchWithAuth('/auth/logout', { method: 'POST' });
    } catch {
      // Ignore
    } finally {
      api.setToken(null);
      set({ user: null, accessToken: null, isAuthenticated: false, isLoading: false });
    }
  },

  checkAuth: async () => {
    set({ isLoading: true });
    try {
      // First attempt to refresh session
      const refreshRes = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1'}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
      });

      if (refreshRes.ok) {
        const { accessToken } = await refreshRes.json();
        api.setToken(accessToken);
        const user = await api.fetchWithAuth<User>('/auth/me');
        set({ user, accessToken, isAuthenticated: true, isLoading: false });
        return;
      }
    } catch {
      // Not logged in
    }
    api.setToken(null);
    set({ user: null, accessToken: null, isAuthenticated: false, isLoading: false });
  },
}));

