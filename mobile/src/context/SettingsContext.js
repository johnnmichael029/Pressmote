// ─────────────────────────────────────────────────────────────────────────────
//  PressMote — SettingsContext
//  Persisted app settings: haptic feedback toggle (more can be added later)
// ─────────────────────────────────────────────────────────────────────────────

import React, { useEffect } from 'react';
import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const useSettings = create((set, get) => ({
    hapticEnabled: true,

    initSettings: async () => {
        const haptic = await AsyncStorage.getItem('pressmote_haptic');
        set({ hapticEnabled: haptic !== 'false' }); // default true
    },

    toggleHaptic: async () => {
        const newVal = !get().hapticEnabled;
        set({ hapticEnabled: newVal });
        await AsyncStorage.setItem('pressmote_haptic', String(newVal));
    },
}));

export const SettingsProvider = ({ children }) => {
    const initSettings = useSettings(state => state.initSettings);
    useEffect(() => { initSettings(); }, []);
    return <>{children}</>;
};
