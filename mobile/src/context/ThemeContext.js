// ─────────────────────────────────────────────────────────────────────────────
//  PressMote — ThemeContext
//  Mirrors Otter's ThemeContext pattern using Zustand
// ─────────────────────────────────────────────────────────────────────────────

import React, { useEffect } from 'react';
import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { lightTheme, darkTheme } from '../theme/colors';

export const useTheme = create((set, get) => ({
    // Theme Mode — PressMote defaults to dark (presentation-friendly)
    isDarkMode: true,
    COLORS: darkTheme,

    initTheme: async () => {
        const savedTheme = await AsyncStorage.getItem('pressmote_theme');
        const isDark = savedTheme !== 'light'; // default dark
        set({ isDarkMode: isDark, COLORS: isDark ? darkTheme : lightTheme });
    },

    toggleTheme: async () => {
        const newTheme = !get().isDarkMode;
        set({ isDarkMode: newTheme, COLORS: newTheme ? darkTheme : lightTheme });
        await AsyncStorage.setItem('pressmote_theme', newTheme ? 'dark' : 'light');
    },
}));

export const ThemeProvider = ({ children }) => {
    const initTheme = useTheme(state => state.initTheme);

    useEffect(() => {
        initTheme();
    }, [initTheme]);

    return <>{children}</>;
};
