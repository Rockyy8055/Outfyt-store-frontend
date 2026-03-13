import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Appearance, ColorSchemeName } from 'react-native';

import { darkTheme, lightTheme, Theme } from '../theme';

export type ThemePreference = 'light' | 'dark' | 'system';

interface ThemeContextValue extends Theme {
  preference: ThemePreference | null;
  isPreferenceSet: boolean;
  isReady: boolean;
  setPreference: (preference: ThemePreference) => Promise<void>;
}

const THEME_STORAGE_KEY = 'outfyt/theme-preference';

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

const variants: Record<'light' | 'dark', Theme> = {
  light: lightTheme,
  dark: darkTheme,
};

export const ThemeProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [preference, setPreferenceState] = useState<ThemePreference | null>(null);
  const [mode, setMode] = useState<'light' | 'dark'>(() => (Appearance.getColorScheme() === 'dark' ? 'dark' : 'light'));
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const loadPreference = async () => {
      try {
        const stored = await AsyncStorage.getItem(THEME_STORAGE_KEY);
        if (stored === 'light' || stored === 'dark' || stored === 'system') {
          setPreferenceState(stored);
          if (stored === 'system') {
            const systemScheme = Appearance.getColorScheme();
            setMode(systemScheme === 'dark' ? 'dark' : 'light');
          } else {
            setMode(stored);
          }
        }
      } finally {
        setIsReady(true);
      }
    };

    loadPreference();
  }, []);

  const resolveMode = useCallback((scheme: ColorSchemeName): 'light' | 'dark' => {
    return scheme === 'dark' ? 'dark' : 'light';
  }, []);

  const setPreference = useCallback(async (next: ThemePreference) => {
    await AsyncStorage.setItem(THEME_STORAGE_KEY, next);
    setPreferenceState(next);
    if (next === 'system') {
      const systemScheme = Appearance.getColorScheme();
      setMode(resolveMode(systemScheme));
    } else {
      setMode(next);
    }
  }, [resolveMode]);

  useEffect(() => {
    if (preference !== 'system') {
      return;
    }

    const listener = Appearance.addChangeListener(({ colorScheme }) => {
      setMode(resolveMode(colorScheme));
    });

    return () => listener.remove();
  }, [preference, resolveMode]);

  const theme = useMemo(() => variants[mode], [mode]);

  const value = useMemo<ThemeContextValue>(() => ({
    ...theme,
    preference,
    isPreferenceSet: preference !== null,
    isReady,
    setPreference,
  }), [theme, preference, isReady, setPreference]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = (): ThemeContextValue => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
};
