import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

type ThemeMode = 'dark' | 'light';

interface ThemeColors {
  background: string;
  surface: string;
  surfaceLight: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentDark: string;
  border: string;
  danger: string;
  warning: string;
  success: string;
  coin: string;
}

const DARK_THEME: ThemeColors = {
  background: '#121212',
  surface: '#1E1E1E',
  surfaceLight: '#2D2D2D',
  text: '#FFFFFF',
  textSecondary: '#CCCCCC',
  textMuted: '#666666',
  accent: '#4ECDC4',
  accentDark: '#3DBDB5',
  border: '#2D2D2D',
  danger: '#FF6B6B',
  warning: '#FFE66D',
  success: '#4ECDC4',
  coin: '#FFD700',
};

const LIGHT_THEME: ThemeColors = {
  background: '#F5F5F5',
  surface: '#FFFFFF',
  surfaceLight: '#EEEEEE',
  text: '#1A1A1A',
  textSecondary: '#444444',
  textMuted: '#888888',
  accent: '#4ECDC4',
  accentDark: '#3DBDB5',
  border: '#E0E0E0',
  danger: '#E53935',
  warning: '#F9A825',
  success: '#4ECDC4',
  coin: '#FFD700',
};

interface ThemeState {
  mode: ThemeMode;
  colors: ThemeColors;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
  loadTheme: () => Promise<void>;
}

const THEME_KEY = 'app_theme';

export const useThemeStore = create<ThemeState>((set) => ({
  mode: 'dark',
  colors: DARK_THEME,

  toggleTheme: async () => {
    set((state) => {
      const newMode = state.mode === 'dark' ? 'light' : 'dark';
      AsyncStorage.setItem(THEME_KEY, newMode).catch(console.error);
      return {
        mode: newMode,
        colors: newMode === 'dark' ? DARK_THEME : LIGHT_THEME,
      };
    });
  },

  setTheme: async (mode: ThemeMode) => {
    await AsyncStorage.setItem(THEME_KEY, mode);
    set({
      mode,
      colors: mode === 'dark' ? DARK_THEME : LIGHT_THEME,
    });
  },

  loadTheme: async () => {
    try {
      const stored = await AsyncStorage.getItem(THEME_KEY);
      if (stored === 'light' || stored === 'dark') {
        set({
          mode: stored,
          colors: stored === 'dark' ? DARK_THEME : LIGHT_THEME,
        });
      }
    } catch (error) {
      console.error('Failed to load theme:', error);
    }
  },
}));
