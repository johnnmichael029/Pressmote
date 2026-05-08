// ─────────────────────────────────────────────────────────────────────────────
//  PressMote — ConnectScreen.js
//  First screen: enter laptop IP, connect to server
// ─────────────────────────────────────────────────────────────────────────────

import React, { useEffect, useState } from 'react';
import {
    View, Text, TextInput, TouchableOpacity,
    StyleSheet, KeyboardAvoidingView, Platform,
    ActivityIndicator, Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useConnection } from '../context/ConnectionContext';
import { spacing, radius, shadow } from '../theme/colors';

export default function ConnectScreen({ navigation }) {
    const COLORS = useTheme(state => state.COLORS);
    const {
        serverIp, setServerIp, isConnecting, isConnected,
        error, connect, loadLastIp,
    } = useConnection();

    const [inputIp, setInputIp] = useState('');
    const fadeAnim = useState(new Animated.Value(0))[0];
    const slideAnim = useState(new Animated.Value(40))[0];

    useEffect(() => {
        loadLastIp();
        Animated.parallel([
            Animated.timing(fadeAnim, { toValue: 1, duration: 700, useNativeDriver: true }),
            Animated.timing(slideAnim, { toValue: 0, duration: 700, useNativeDriver: true }),
        ]).start();
    }, []);

    useEffect(() => {
        if (serverIp) setInputIp(serverIp);
    }, [serverIp]);

    useEffect(() => {
        if (isConnected) {
            navigation.replace('Remote');
        }
    }, [isConnected]);

    const handleConnect = () => {
        if (!inputIp.trim()) return;
        connect(inputIp.trim());
    };

    const S = makeStyles(COLORS);

    return (
        <SafeAreaView style={S.safeArea}>
            <LinearGradient
                colors={[COLORS.background, '#0D0D20']}
                style={StyleSheet.absoluteFill}
            />

            <KeyboardAvoidingView
                style={S.container}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <Animated.View style={[S.inner, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>

                    {/* Logo / Brand */}
                    <View style={S.logoSection}>
                        <LinearGradient
                            colors={[COLORS.gradientStart, COLORS.gradientEnd]}
                            style={S.logoCircle}
                        >
                            <MaterialCommunityIcons name="presentation-play" size={36} color="#FFF" />
                        </LinearGradient>
                        <Text style={S.appName}>PressMote</Text>
                        <Text style={S.tagline}>Your Wireless Presentation Remote</Text>
                    </View>

                    {/* Connection Card */}
                    <View style={[S.card, shadow.md]}>
                        <Text style={S.cardTitle}>Connect to Laptop</Text>
                        <Text style={S.cardSubtitle}>
                            Enter your laptop's local IP address.{'\n'}
                            Make sure both devices are on the same Wi-Fi.
                        </Text>

                        {/* IP Input */}
                        <View style={S.inputWrapper}>
                            <Ionicons name="wifi" size={18} color={COLORS.primary} style={S.inputIcon} />
                            <TextInput
                                style={S.input}
                                placeholder="192.168.1.xxx"
                                placeholderTextColor={COLORS.textMuted}
                                value={inputIp}
                                onChangeText={setInputIp}
                                keyboardType="default"
                                autoCapitalize="none"
                                autoCorrect={false}
                                returnKeyType="go"
                                onSubmitEditing={handleConnect}
                                selectionColor={COLORS.primary}
                            />
                        </View>

                        {/* Error */}
                        {error ? (
                            <View style={S.errorBox}>
                                <Ionicons name="alert-circle" size={14} color={COLORS.danger} />
                                <Text style={S.errorText}>{error}</Text>
                            </View>
                        ) : null}

                        {/* Connect Button */}
                        <TouchableOpacity
                            style={[S.connectBtn, isConnecting && S.connectBtnDisabled]}
                            onPress={handleConnect}
                            disabled={isConnecting}
                            activeOpacity={0.8}
                        >
                            <LinearGradient
                                colors={isConnecting
                                    ? [COLORS.surfaceAlt, COLORS.surfaceAlt]
                                    : [COLORS.gradientStart, COLORS.gradientEnd]}
                                style={S.connectBtnGradient}
                            >
                                {isConnecting ? (
                                    <ActivityIndicator color="#FFF" size="small" />
                                ) : (
                                    <>
                                        <Ionicons name="link" size={18} color="#FFF" />
                                        <Text style={S.connectBtnText}>Connect</Text>
                                    </>
                                )}
                            </LinearGradient>
                        </TouchableOpacity>

                        {/* Recent Connection Pill */}
                        {serverIp ? (
                            <View style={S.recentSection}>
                                <Text style={S.recentLabel}>Recent:</Text>
                                <TouchableOpacity 
                                    style={S.recentPill}
                                    onPress={() => {
                                        setInputIp(serverIp);
                                        connect(serverIp);
                                    }}
                                >
                                    <Ionicons name="time-outline" size={14} color={COLORS.primary} />
                                    <Text style={S.recentPillText}>{serverIp}</Text>
                                    <Ionicons name="chevron-forward" size={14} color={COLORS.primary} />
                                </TouchableOpacity>
                            </View>
                        ) : null}
                    </View>

                    {/* Info Tips */}
                    <View style={S.tipsSection}>
                        <Text style={S.tipsTitle}>How to find your laptop IP</Text>
                        <View style={S.tipRow}>
                            <View style={S.tipBadge}><Text style={S.tipBadgeText}>Win</Text></View>
                            <Text style={S.tipText}>Run: <Text style={S.tipCode}>ipconfig</Text> → look for IPv4 Address</Text>
                        </View>
                        <View style={S.tipRow}>
                            <View style={S.tipBadge}><Text style={S.tipBadgeText}>Mac</Text></View>
                            <Text style={S.tipText}>Run: <Text style={S.tipCode}>ifconfig</Text> → look for inet</Text>
                        </View>
                    </View>

                </Animated.View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const makeStyles = (COLORS) => StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    container: {
        flex: 1,
        justifyContent: 'center',
    },
    inner: {
        paddingHorizontal: spacing.lg,
        gap: spacing.lg,
    },

    // Logo
    logoSection: {
        alignItems: 'center',
        gap: spacing.sm,
        marginBottom: spacing.sm,
    },
    logoCircle: {
        width: 80,
        height: 80,
        borderRadius: radius.full,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: spacing.xs,
    },
    appName: {
        fontSize: 32,
        fontWeight: '800',
        color: COLORS.text,
        letterSpacing: -0.5,
    },
    tagline: {
        fontSize: 14,
        color: COLORS.textMuted,
        textAlign: 'center',
    },

    // Card
    card: {
        backgroundColor: COLORS.surface,
        borderRadius: radius.xl,
        padding: spacing.lg,
        borderWidth: 1,
        borderColor: COLORS.border,
        gap: spacing.md,
    },
    cardTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: COLORS.text,
    },
    cardSubtitle: {
        fontSize: 13,
        color: COLORS.textMuted,
        lineHeight: 20,
    },

    // Input
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.inputBackground,
        borderRadius: radius.md,
        borderWidth: 1.5,
        borderColor: COLORS.inputBorder,
        paddingHorizontal: spacing.md,
        height: 52,
    },
    inputIcon: {
        marginRight: spacing.sm,
    },
    input: {
        flex: 1,
        color: COLORS.text,
        fontSize: 16,
        fontWeight: '500',
    },

    // Error
    errorBox: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
        backgroundColor: 'rgba(239,68,68,0.1)',
        padding: spacing.sm,
        borderRadius: radius.sm,
    },
    errorText: {
        flex: 1,
        color: COLORS.danger,
        fontSize: 12,
    },

    // Connect Button
    connectBtn: {
        borderRadius: radius.md,
        overflow: 'hidden',
    },
    connectBtnDisabled: {
        opacity: 0.7,
    },
    connectBtnGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
        height: 52,
    },
    connectBtnText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: '700',
    },

    // Recent Connection
    recentSection: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
        marginTop: spacing.xs,
    },
    recentLabel: {
        fontSize: 12,
        color: COLORS.textMuted,
        fontWeight: '600',
    },
    recentPill: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(74,108,247,0.1)',
        paddingHorizontal: spacing.md,
        paddingVertical: 6,
        borderRadius: radius.full,
        gap: 6,
        borderWidth: 1,
        borderColor: 'rgba(74,108,247,0.2)',
    },
    recentPillText: {
        color: COLORS.primary,
        fontSize: 13,
        fontWeight: '700',
    },

    // Tips
    tipsSection: {
        backgroundColor: COLORS.surface,
        borderRadius: radius.lg,
        padding: spacing.md,
        borderWidth: 1,
        borderColor: COLORS.border,
        gap: spacing.sm,
    },
    tipsTitle: {
        fontSize: 12,
        fontWeight: '700',
        color: COLORS.textMuted,
        letterSpacing: 0.8,
        textTransform: 'uppercase',
    },
    tipRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
    },
    tipBadge: {
        backgroundColor: COLORS.primary,
        paddingHorizontal: spacing.sm,
        paddingVertical: 2,
        borderRadius: radius.sm,
    },
    tipBadgeText: {
        color: '#FFF',
        fontSize: 10,
        fontWeight: '700',
    },
    tipText: {
        color: COLORS.textMuted,
        fontSize: 12,
        flex: 1,
    },
    tipCode: {
        color: COLORS.primary,
        fontWeight: '600',
    },
});
