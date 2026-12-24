import { create } from 'zustand';

interface ThemeState {
  isDark: boolean;
  toggleTheme: () => void;
  setTheme: (isDark: boolean) => void;
}

const applyTheme = (isDark: boolean) => {
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', isDark);
  }
};

const getInitialTheme = (): boolean => {
  const stored = localStorage.getItem('np_theme');
  const isDark = stored ? stored === 'dark' : true;
  applyTheme(isDark);
  return isDark;
};

export const useThemeStore = create<ThemeState>((set) => ({
  isDark: getInitialTheme(),
  toggleTheme: () =>
    set((state) => {
      const next = !state.isDark;
      localStorage.setItem('np_theme', next ? 'dark' : 'light');
      applyTheme(next);
      return { isDark: next };
    }),
  setTheme: (isDark) => {
    localStorage.setItem('np_theme', isDark ? 'dark' : 'light');
    applyTheme(isDark);
    set({ isDark });
  },
}));

