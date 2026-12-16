import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';
import { useAuth } from './AuthContext';

export const ACCENT_SWATCHES = [
  { name: 'Teal (Default)', hex: '#567C8B' },
  { name: 'Lavender', hex: '#8B7EC8' },
  { name: 'Coral', hex: '#E07A8B' },
  { name: 'Amber', hex: '#E5A93C' },
  { name: 'Mint', hex: '#3EB489' },
  { name: 'Sky', hex: '#4DA8DA' },
  { name: 'Orange', hex: '#E68A5C' },
];

export interface UserPreferences {
  theme_mode: 'light' | 'dark';
  accent_color: string;
  subject_colors: Record<string, string>;
  assignment_colors: Record<string, string>;
  finance_colors: Record<string, string>;
  goal_colors: Record<string, string>;
}

const DEFAULT_PREFS: UserPreferences = {
  theme_mode: 'light',
  accent_color: '#567C8B',
  subject_colors: {},
  assignment_colors: {},
  finance_colors: {
    Food: '#E68A5C',
    Transportation: '#4DA8DA',
    'Study materials': '#8B7EC8',
    Shopping: '#E07A8B',
    Bills: '#E5A93C',
    Accommodation: '#567C8B',
    Savings: '#3EB489',
  },
  goal_colors: {},
};

interface ThemeContextValue {
  prefs: UserPreferences;
  updatePrefs: (patch: Partial<UserPreferences>) => Promise<void>;
  resetPrefs: () => Promise<void>;
  toggleTheme: () => Promise<void>;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [prefs, setPrefs] = useState<UserPreferences>(DEFAULT_PREFS);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', prefs.theme_mode);
  }, [prefs.theme_mode]);

  useEffect(() => {
    if (!user) {
      setPrefs(DEFAULT_PREFS);
      return;
    }
    apiFetch<{ preferences: UserPreferences }>('/api/preferences')
      .then((res) => setPrefs(res.preferences))
      .catch(() => {});
  }, [user]);

  const updatePrefs = async (patch: Partial<UserPreferences>) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    if (user) {
      await apiFetch('/api/preferences', {
        method: 'PUT',
        body: JSON.stringify(patch),
      });
    }
  };

  const resetPrefs = async () => {
    if (user) {
      const res = await apiFetch<{ preferences: UserPreferences }>('/api/preferences/reset', {
        method: 'POST',
      });
      setPrefs(res.preferences);
    } else {
      setPrefs(DEFAULT_PREFS);
    }
  };

  const toggleTheme = async () => {
    const nextMode = prefs.theme_mode === 'light' ? 'dark' : 'light';
    await updatePrefs({ theme_mode: nextMode });
  };

  return (
    <ThemeContext.Provider value={{ prefs, updatePrefs, resetPrefs, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
