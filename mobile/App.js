// ─────────────────────────────────────────────────────────────────────────────
//  PressMote — App.js
//  Root of the app, mirrors Otter's provider & navigation structure
// ─────────────────────────────────────────────────────────────────────────────

import React from 'react';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Toast from 'react-native-toast-message';
import { StatusBar } from 'expo-status-bar';

// Contexts
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import { SettingsProvider } from './src/context/SettingsContext';

// Screens
import ConnectScreen from './src/screens/ConnectScreen';
import RemoteScreen from './src/screens/RemoteScreen';

const Stack = createNativeStackNavigator();

const AppNavigator = () => {
    const COLORS = useTheme(state => state.COLORS);

    const navTheme = {
        ...DarkTheme,
        colors: {
            ...DarkTheme.colors,
            background: COLORS.background,
            card: COLORS.surface,
        },
    };

    return (
        <NavigationContainer theme={navTheme}>
            <Stack.Navigator
                initialRouteName="Connect"
                screenOptions={{
                    headerShown: false,
                    animation: 'slide_from_right',
                    animationDuration: 280,
                    contentStyle: { backgroundColor: COLORS.background },
                }}
            >
                <Stack.Screen name="Connect" component={ConnectScreen} />
                <Stack.Screen name="Remote" component={RemoteScreen} />
            </Stack.Navigator>
        </NavigationContainer>
    );
};

export default function App() {
    return (
        <GestureHandlerRootView style={{ flex: 1 }}>
            <ThemeProvider>
                <SettingsProvider>
                    <StatusBar style="light" />
                    <AppNavigator />
                    <Toast />
                </SettingsProvider>
            </ThemeProvider>
        </GestureHandlerRootView>
    );
}
