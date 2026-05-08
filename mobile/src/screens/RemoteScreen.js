// ─────────────────────────────────────────────────────────────────────────────
//  PressMote — RemoteScreen.js
//  Main remote control screen: slide preview + Next/Back controls
// ─────────────────────────────────────────────────────────────────────────────

import React, { useRef, useEffect, useState } from 'react';
import {
    View, Text, TouchableOpacity, StyleSheet,
    Animated, ScrollView, TextInput, Modal,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../context/ThemeContext';
import { useConnection } from '../context/ConnectionContext';
import { useSettings } from '../context/SettingsContext';
import CustomAlertModal from '../components/CustomAlertModal';
import { spacing, radius, shadow } from '../theme/colors';

export default function RemoteScreen({ navigation }) {
    const COLORS = useTheme(state => state.COLORS);

    // ── Connection state ────────────────────────────────────────────────────────
    const {
        isConnected, disconnect,
        currentSlide, totalSlides,
        slideTitle, slideSubtitle, slideNotes,
        mode, presentationName, setPresentationName,
        manualTotalSlides, setManualTotalSlides,
        nextSlide, prevSlide, goToSlide,
    } = useConnection();

    // ── Settings ────────────────────────────────────────────────────────────────
    const { hapticEnabled, toggleHaptic } = useSettings();

    // ── Local UI state ──────────────────────────────────────────────────────────
    const [editingName, setEditingName] = useState(false);
    const [nameInput, setNameInput] = useState(presentationName);
    const [disconnectAlertVisible, setDisconnectAlertVisible] = useState(false);
    const [slideCountInput, setSlideCountInput] = useState(
        manualTotalSlides > 0 ? String(manualTotalSlides) : ''
    );

    const nextAnim = useRef(new Animated.Value(1)).current;
    const prevAnim = useRef(new Animated.Value(1)).current;
    const progressAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(0)).current;

    // ── Redirect if disconnected ────────────────────────────────────────────────
    useEffect(() => {
        if (!isConnected) navigation.replace('Connect');
    }, [isConnected]);

    // ── Animate progress & slide card on change ─────────────────────────────────
    useEffect(() => {
        const progress = totalSlides > 1 ? currentSlide / (totalSlides - 1) : 0;
        Animated.spring(progressAnim, {
            toValue: progress,
            useNativeDriver: false,
            tension: 60,
            friction: 10,
        }).start();

        Animated.sequence([
            Animated.timing(slideAnim, { toValue: 1, duration: 120, useNativeDriver: true }),
            Animated.timing(slideAnim, { toValue: 0, duration: 120, useNativeDriver: true }),
        ]).start();
    }, [currentSlide, totalSlides]);

    // ── Sync name input when presentationName changes externally ────────────────
    useEffect(() => { setNameInput(presentationName); }, [presentationName]);

    // Sync slide count input when manualTotalSlides loads from storage
    useEffect(() => {
        if (manualTotalSlides > 0) setSlideCountInput(String(manualTotalSlides));
    }, [manualTotalSlides]);

    // ── Sync slide count input when manualTotalSlides loads from storage ────────
    useEffect(() => {
        if (manualTotalSlides > 0) setSlideCountInput(String(manualTotalSlides));
    }, [manualTotalSlides]);

    // ── Helpers ─────────────────────────────────────────────────────────────────
    const triggerHaptic = (style = Haptics.ImpactFeedbackStyle.Medium) => {
        if (hapticEnabled) Haptics.impactAsync(style);
    };

    const animatePress = (anim) => {
        Animated.sequence([
            Animated.spring(anim, { toValue: 0.92, useNativeDriver: true, speed: 50 }),
            Animated.spring(anim, { toValue: 1, useNativeDriver: true, speed: 30 }),
        ]).start();
    };

    const handleNext = () => {
        animatePress(nextAnim);
        triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
        nextSlide();
    };

    const handlePrev = () => {
        animatePress(prevAnim);
        triggerHaptic(Haptics.ImpactFeedbackStyle.Light);
        prevSlide();
    };

    const handleFirst = () => {
        triggerHaptic(Haptics.ImpactFeedbackStyle.Light);
        goToSlide(0);
    };

    const handleLast = () => {
        if (effectiveTotal > 0) {
            triggerHaptic(Haptics.ImpactFeedbackStyle.Light);
            goToSlide(effectiveTotal - 1);
        }
    };

    const handleSaveSlideCount = () => {
        // If empty or 0, it resets to 0 (auto-discovery)
        const num = parseInt(slideCountInput, 10);
        if (isNaN(num) || num <= 0) {
            setSlideCountInput('');
            setManualTotalSlides(0);
        } else {
            setManualTotalSlides(num);
        }
    };

    const handleDisconnect = () => setDisconnectAlertVisible(true);

    const confirmDisconnect = () => {
        setDisconnectAlertVisible(false);
        disconnect();
        navigation.replace('Connect');
    };

    const handleSaveName = () => {
        if (nameInput.trim()) {
            setPresentationName(nameInput.trim());
        }
        setEditingName(false);
    };

    const progressWidth = progressAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['0%', '100%'],
    });

    const isKeyboardMode = mode === 'keyboard';
    // effectiveTotal works for BOTH modes:
    // - Keyboard mode: server auto-tracks as user navigates forward
    // - HTML mode: server gets it from the browser on connect
    const effectiveTotal = totalSlides;
    const isFirst = currentSlide === 0;

    // The NEXT button should ONLY be disabled if we know for SURE we're at the end.
    // In keyboard mode with no manual override, we're still auto-discovering, so never disable NEXT.
    const isLast = (isKeyboardMode && manualTotalSlides === 0)
        ? false
        : effectiveTotal > 0 && currentSlide >= effectiveTotal - 1;

    // What to show in the slide card title area
    const displayTitle = slideTitle || presentationName;

    const S = makeStyles(COLORS);

    return (
        <SafeAreaView style={S.safeArea}>
            <LinearGradient colors={[COLORS.background, '#0D0D20']} style={StyleSheet.absoluteFill} />

            {/* ── Disconnect Confirmation Modal ── */}
            <CustomAlertModal
                visible={disconnectAlertVisible}
                onClose={() => setDisconnectAlertVisible(false)}
                onConfirm={confirmDisconnect}
                type="danger"
                title="Disconnect?"
                message="This will stop the remote connection. Your Canva presentation will stay open on the laptop."
                confirmText="Disconnect"
                cancelText="Stay Connected"
            />
            {/* ── Edit Presentation Name Modal ── */}
            <Modal
                visible={editingName}
                transparent
                animationType="fade"
                onRequestClose={() => setEditingName(false)}
            >
                <TouchableOpacity style={S.modalOverlay} activeOpacity={1} onPress={() => setEditingName(false)}>
                    <View style={[S.modalCard, shadow.md]}>
                        <Text style={S.modalTitle}>Presentation Name</Text>
                        <Text style={S.modalSubtitle}>This appears on the slide preview card.</Text>
                        <TextInput
                            style={S.modalInput}
                            value={nameInput}
                            onChangeText={setNameInput}
                            placeholder="e.g. Sandigan ERP System"
                            placeholderTextColor={COLORS.textMuted}
                            autoFocus
                            returnKeyType="done"
                            onSubmitEditing={handleSaveName}
                            selectionColor={COLORS.primary}
                        />
                        <View style={S.modalActions}>
                            <TouchableOpacity style={S.modalCancel} onPress={() => setEditingName(false)}>
                                <Text style={S.modalCancelText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={S.modalSave} onPress={handleSaveName}>
                                <LinearGradient
                                    colors={[COLORS.gradientStart, COLORS.gradientEnd]}
                                    style={S.modalSaveGradient}
                                >
                                    <Text style={S.modalSaveText}>Save</Text>
                                </LinearGradient>
                            </TouchableOpacity>
                        </View>
                    </View>
                </TouchableOpacity>
            </Modal>

            <ScrollView
                style={S.scroll}
                contentContainerStyle={S.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* ── Header ── */}
                <View style={S.header}>
                    <View style={S.headerLeft}>
                        <View style={S.connectedDot} />
                        <Text style={S.connectedLabel}>Live</Text>
                    </View>
                    <Text style={S.headerTitle}>PressMote</Text>
                    <View style={S.headerRight}>
                        {/* Haptic Toggle */}
                        <TouchableOpacity
                            style={[S.iconBtn, hapticEnabled && S.iconBtnActive]}
                            onPress={toggleHaptic}
                            activeOpacity={0.8}
                        >
                            <Ionicons
                                name={hapticEnabled ? 'phone-portrait' : 'phone-portrait-outline'}
                                size={17}
                                color={hapticEnabled ? COLORS.primary : COLORS.textMuted}
                            />
                        </TouchableOpacity>
                        {/* Disconnect */}
                        <TouchableOpacity onPress={handleDisconnect} style={S.disconnectBtn}>
                            <Ionicons name="power" size={18} color={COLORS.danger} />
                        </TouchableOpacity>
                    </View>
                </View>

                {/* ── Mode Badge ── */}
                <View style={S.modeBadgeRow}>
                    <View style={[S.modeBadge, { borderColor: isKeyboardMode ? COLORS.primary : COLORS.success }]}>
                        <Ionicons
                            name={isKeyboardMode ? 'keypad-outline' : 'document-text-outline'}
                            size={12}
                            color={isKeyboardMode ? COLORS.primary : COLORS.success}
                        />
                        <Text style={[S.modeBadgeText, { color: isKeyboardMode ? COLORS.primary : COLORS.success }]}>
                            {isKeyboardMode ? 'Keyboard Mode — Canva / PowerPoint' : 'HTML Slide Mode'}
                        </Text>
                    </View>
                </View>

                {/* ── Optional: Manual Total Slides Override (keyboard mode) ── */}
                {isKeyboardMode && (
                    <View style={S.totalSlidesRow}>
                        <View style={S.totalSlidesLabelGroup}>
                            <Text style={S.totalSlidesLabel}>Total Slides</Text>
                            <Text style={S.totalSlidesHint}>Optional — auto-discovers as you present</Text>
                        </View>
                        <TextInput
                            style={S.totalSlidesInput}
                            value={slideCountInput}
                            onChangeText={setSlideCountInput}
                            keyboardType="number-pad"
                            placeholder="–"
                            placeholderTextColor={COLORS.textMuted}
                            returnKeyType="done"
                            onSubmitEditing={handleSaveSlideCount}
                            maxLength={3}
                            selectionColor={COLORS.primary}
                        />
                        <TouchableOpacity style={S.totalSlidesBtn} onPress={handleSaveSlideCount}>
                            <LinearGradient
                                colors={[COLORS.gradientStart, COLORS.gradientEnd]}
                                style={S.totalSlidesBtnGradient}
                            >
                                <Text style={S.totalSlidesBtnText}>
                                    {manualTotalSlides > 0 ? `Set (${manualTotalSlides})` : 'Set'}
                                </Text>
                            </LinearGradient>
                        </TouchableOpacity>
                    </View>
                )}

                {/* ── Progress Bar ── */}
                <View style={S.progressSection}>
                    <View style={S.progressTrack}>
                        {effectiveTotal > 0 ? (
                            <Animated.View style={[S.progressFill, { width: progressWidth, backgroundColor: COLORS.primary }]} />
                        ) : (
                            // Pulsing dim bar while total is still auto-discovering
                            <Animated.View style={[S.progressFill, { width: '100%', opacity: 0.12, backgroundColor: COLORS.primary }]} />
                        )}
                    </View>
                    <Text style={S.progressLabel}>
                        {effectiveTotal > 0
                            ? `Slide ${currentSlide + 1} of ${effectiveTotal}`
                            : `Slide ${currentSlide + 1} · advance to discover total`}
                    </Text>
                </View>

                {/* ── Slide Preview Card ── */}
                <Animated.View style={[
                    S.slideCard,
                    shadow.md,
                    { opacity: slideAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 0.6] }) },
                ]}>
                    <LinearGradient
                        colors={[COLORS.surface, COLORS.surfaceAlt]}
                        style={S.slideCardInner}
                    >
                        {/* Slide Number Badge */}
                        <View style={S.slideBadgeRow}>
                            <View style={S.slideBadge}>
                                <LinearGradient
                                    colors={[COLORS.gradientStart, COLORS.gradientEnd]}
                                    style={S.slideBadgeGradient}
                                >
                                    <MaterialCommunityIcons name="presentation" size={11} color="#FFF" />
                                    <Text style={S.slideBadgeText}>
                                        {effectiveTotal > 0
                                            ? `${currentSlide + 1} / ${effectiveTotal}`
                                            : `Slide ${currentSlide + 1}`}
                                    </Text>
                                </LinearGradient>
                            </View>
                            {/* Edit name button */}
                            <TouchableOpacity
                                onPress={() => { setNameInput(presentationName); setEditingName(true); }}
                                style={S.editNameBtn}
                            >
                                <Ionicons name="pencil-outline" size={14} color={COLORS.textMuted} />
                            </TouchableOpacity>
                        </View>

                        {/* Dynamic Slide Title */}
                        <Text style={S.slideTitle} numberOfLines={2}>
                            {displayTitle || 'Tap ✏️ to set presentation name'}
                        </Text>

                        {slideSubtitle ? (
                            <Text style={S.slideSubtitle} numberOfLines={2}>{slideSubtitle}</Text>
                        ) : null}

                        <View style={S.divider} />

                        <Text style={S.notesLabel}>SPEAKER NOTES</Text>
                        <Text style={S.notesText} numberOfLines={4}>
                            {slideNotes || (isKeyboardMode
                                ? 'In keyboard mode, notes sync with the HTML viewer only.'
                                : 'No notes for this slide.')}
                        </Text>
                    </LinearGradient>
                </Animated.View>

                {/* ── Slide Dots (HTML mode only, and only if totalSlides ≤ 20) ── */}
                {!isKeyboardMode && totalSlides > 0 && totalSlides <= 20 && (
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={S.dotsContainer}
                    >
                        {Array.from({ length: totalSlides }).map((_, i) => (
                            <TouchableOpacity
                                key={i}
                                style={[
                                    S.dot,
                                    { backgroundColor: i === currentSlide ? COLORS.primary : COLORS.surfaceAlt },
                                    i === currentSlide && S.dotActive,
                                ]}
                                onPress={() => {
                                    triggerHaptic(Haptics.ImpactFeedbackStyle.Light);
                                    goToSlide(i);
                                }}
                            />
                        ))}
                    </ScrollView>
                )}

                {/* ── Main Controls ── */}
                <View style={S.controls}>
                    {/* BACK Button */}
                    <Animated.View style={[S.controlBtnWrapper, { transform: [{ scale: prevAnim }] }]}>
                        <TouchableOpacity
                            style={[S.controlBtn, isFirst && S.btnDisabled]}
                            onPress={handlePrev}
                            disabled={isFirst}
                            activeOpacity={0.85}
                        >
                            <View style={[S.controlBtnInner, { borderColor: isFirst ? COLORS.surfaceAlt : COLORS.border }]}>
                                <Ionicons name="chevron-back" size={32} color={isFirst ? COLORS.textMuted : COLORS.text} />
                                <Text style={[S.controlBtnLabel, { color: isFirst ? COLORS.textMuted : COLORS.text }]}>
                                    BACK
                                </Text>
                            </View>
                        </TouchableOpacity>
                    </Animated.View>

                    {/* Slide Counter Center */}
                    <View style={S.slideIndicator}>
                        <Text style={S.slideIndicatorNumber}>{currentSlide + 1}</Text>
                        {effectiveTotal > 0 && (
                            <>
                                <View style={S.slideIndicatorDivider} />
                                <Text style={S.slideIndicatorTotal}>{effectiveTotal}</Text>
                            </>
                        )}
                    </View>

                    {/* NEXT Button */}
                    <Animated.View style={[S.controlBtnWrapper, { transform: [{ scale: nextAnim }] }]}>
                        <TouchableOpacity
                            style={[S.controlBtn, isLast && S.btnDisabled]}
                            onPress={handleNext}
                            disabled={isLast}
                            activeOpacity={0.85}
                        >
                            <LinearGradient
                                colors={isLast
                                    ? [COLORS.surfaceAlt, COLORS.surfaceAlt]
                                    : [COLORS.gradientStart, COLORS.gradientEnd]}
                                style={S.nextBtnGradient}
                            >
                                <Text style={[S.controlBtnLabel, { color: isLast ? COLORS.textMuted : '#FFF' }]}>
                                    NEXT
                                </Text>
                                <Ionicons name="chevron-forward" size={32} color={isLast ? COLORS.textMuted : '#FFF'} />
                            </LinearGradient>
                        </TouchableOpacity>
                    </Animated.View>
                </View>

                {/* ── Quick Jump ── */}
                <View style={S.quickActions}>
                    <TouchableOpacity style={S.quickBtn} onPress={handleFirst}>
                        <Ionicons name="play-skip-back" size={15} color={COLORS.textMuted} />
                        <Text style={S.quickBtnText}>First Slide</Text>
                    </TouchableOpacity>

                    <View style={S.quickDivider} />

                    <TouchableOpacity
                        style={[S.quickBtn, effectiveTotal === 0 && S.quickBtnDisabled]}
                        onPress={handleLast}
                        disabled={effectiveTotal === 0}
                    >
                        <Text style={[S.quickBtnText, effectiveTotal === 0 && { color: COLORS.surfaceAlt }]}>
                            {effectiveTotal === 0 ? 'Last (advance first)' : 'Last Slide'}
                        </Text>
                        <Ionicons
                            name="play-skip-forward"
                            size={15}
                            color={effectiveTotal === 0 ? COLORS.surfaceAlt : COLORS.textMuted}
                        />
                    </TouchableOpacity>
                </View>

            </ScrollView>
        </SafeAreaView>
    );
}

const makeStyles = (COLORS) => StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: COLORS.background },
    scroll: { flex: 1 },
    scrollContent: {
        padding: spacing.lg,
        gap: spacing.md,
        paddingBottom: spacing.xxl,
    },

    // Header
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    connectedDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#22c55e' },
    connectedLabel: { fontSize: 12, fontWeight: '700', color: '#22c55e', letterSpacing: 1 },
    headerTitle: { fontSize: 18, fontWeight: '800', color: COLORS.text },
    iconBtn: {
        width: 34, height: 34, borderRadius: 17,
        backgroundColor: COLORS.surfaceAlt,
        justifyContent: 'center', alignItems: 'center',
    },
    iconBtnActive: {
        backgroundColor: 'rgba(74,108,247,0.15)',
        borderWidth: 1,
        borderColor: 'rgba(74,108,247,0.3)',
    },
    disconnectBtn: {
        width: 34, height: 34, borderRadius: 17,
        backgroundColor: 'rgba(239,68,68,0.1)',
        justifyContent: 'center', alignItems: 'center',
    },

    // Mode badge
    modeBadgeRow: { alignItems: 'flex-start' },
    modeBadge: {
        flexDirection: 'row', alignItems: 'center', gap: 6,
        paddingHorizontal: spacing.sm, paddingVertical: 5,
        borderRadius: radius.full,
        borderWidth: 1,
        backgroundColor: 'transparent',
    },
    modeBadgeText: { fontSize: 11, fontWeight: '600' },

    // Progress
    progressSection: { gap: 6 },
    progressTrack: {
        height: 5, backgroundColor: COLORS.surfaceAlt,
        borderRadius: radius.full, overflow: 'hidden',
    },
    progressFill: { height: '100%', borderRadius: radius.full },
    progressLabel: { fontSize: 12, color: COLORS.textMuted, textAlign: 'right' },

    // Slide Card
    slideCard: {
        borderRadius: radius.xl, overflow: 'hidden',
        borderWidth: 1, borderColor: COLORS.border,
    },
    slideCardInner: { padding: spacing.lg, gap: spacing.sm, minHeight: 180 },
    slideBadgeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    slideBadge: { borderRadius: radius.full, overflow: 'hidden' },
    slideBadgeGradient: {
        flexDirection: 'row', alignItems: 'center', gap: 4,
        paddingHorizontal: spacing.sm, paddingVertical: 4,
    },
    slideBadgeText: { color: '#FFF', fontSize: 11, fontWeight: '700' },
    editNameBtn: {
        padding: 6,
        backgroundColor: COLORS.surfaceAlt,
        borderRadius: radius.sm,
    },
    slideTitle: { fontSize: 20, fontWeight: '800', color: COLORS.text, lineHeight: 28 },
    slideSubtitle: { fontSize: 13, color: COLORS.textMuted, lineHeight: 19 },
    divider: { height: 1, backgroundColor: COLORS.border, marginVertical: 2 },
    notesLabel: { fontSize: 10, fontWeight: '700', color: COLORS.primary, letterSpacing: 1.2 },
    notesText: { fontSize: 12, color: COLORS.textMuted, lineHeight: 18 },

    // Dots
    dotsContainer: { paddingVertical: 4, gap: 8, paddingHorizontal: 4 },
    dot: { width: 8, height: 8, borderRadius: 4 },
    dotActive: { width: 20, borderRadius: radius.full },

    // Controls
    controls: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    controlBtnWrapper: { flex: 1 },
    controlBtn: { borderRadius: radius.xl, overflow: 'hidden', height: 100 },
    controlBtnInner: {
        flex: 1,
        backgroundColor: COLORS.surface,
        borderWidth: 1.5, borderRadius: radius.xl,
        justifyContent: 'center', alignItems: 'center', gap: 4,
    },
    nextBtnGradient: {
        flex: 1, justifyContent: 'center', alignItems: 'center',
        gap: 4, borderRadius: radius.xl,
    },
    btnDisabled: { opacity: 0.35 },
    controlBtnLabel: { fontSize: 13, fontWeight: '800', letterSpacing: 1.5 },

    // Slide Indicator
    slideIndicator: { alignItems: 'center', gap: 4 },
    slideIndicatorNumber: { fontSize: 24, fontWeight: '800', color: COLORS.text },
    slideIndicatorDivider: { width: 24, height: 1.5, backgroundColor: COLORS.border },
    slideIndicatorTotal: { fontSize: 14, fontWeight: '600', color: COLORS.textMuted },

    // Quick Actions
    quickActions: {
        flexDirection: 'row',
        backgroundColor: COLORS.surface,
        borderRadius: radius.lg,
        borderWidth: 1, borderColor: COLORS.border,
        overflow: 'hidden',
    },
    quickBtn: {
        flex: 1, flexDirection: 'row', alignItems: 'center',
        justifyContent: 'center', gap: 6,
        paddingVertical: spacing.md,
    },
    quickBtnDisabled: { opacity: 0.4 },
    quickBtnText: { fontSize: 12, color: COLORS.textMuted, fontWeight: '600' },
    quickDivider: { width: 1, backgroundColor: COLORS.border },

    // Total Slides Input Row (keyboard mode)
    totalSlidesRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        backgroundColor: COLORS.surface,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: COLORS.border,
        padding: spacing.sm,
        paddingLeft: spacing.md,
    },
    totalSlidesLabelGroup: {
        flex: 1,
        justifyContent: 'center',
    },
    totalSlidesLabel: {
        fontSize: 13,
        fontWeight: '600',
        color: COLORS.text,
    },
    totalSlidesHint: {
        fontSize: 10,
        color: COLORS.textMuted,
        marginTop: 2,
    },
    totalSlidesInput: {
        width: 60,
        height: 40,
        backgroundColor: COLORS.inputBackground,
        borderWidth: 1.5,
        borderColor: COLORS.inputBorder,
        borderRadius: radius.sm,
        textAlign: 'center',
        color: COLORS.text,
        fontSize: 16,
        fontWeight: '700',
    },
    totalSlidesBtn: {
        borderRadius: radius.sm,
        overflow: 'hidden',
    },
    totalSlidesBtnGradient: {
        paddingHorizontal: spacing.md,
        height: 36,
        justifyContent: 'center',
        alignItems: 'center',
    },
    totalSlidesBtnText: {
        color: '#FFF',
        fontSize: 13,
        fontWeight: '700',
    },

    // Modal
    modalOverlay: {
        flex: 1, backgroundColor: 'rgba(0,0,0,0.7)',
        justifyContent: 'center', alignItems: 'center',
        padding: spacing.lg,
    },
    modalCard: {
        width: '100%',
        backgroundColor: COLORS.surface,
        borderRadius: radius.xl,
        padding: spacing.lg,
        gap: spacing.md,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    modalTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text },
    modalSubtitle: { fontSize: 13, color: COLORS.textMuted },
    modalInput: {
        backgroundColor: COLORS.inputBackground,
        borderWidth: 1.5, borderColor: COLORS.inputBorder,
        borderRadius: radius.md,
        paddingHorizontal: spacing.md,
        height: 48,
        color: COLORS.text,
        fontSize: 15,
    },
    modalActions: { flexDirection: 'row', gap: spacing.sm },
    modalCancel: {
        flex: 1, height: 44,
        justifyContent: 'center', alignItems: 'center',
        backgroundColor: COLORS.surfaceAlt,
        borderRadius: radius.md,
    },
    modalCancelText: { color: COLORS.textMuted, fontWeight: '600' },
    modalSave: { flex: 1, borderRadius: radius.md, overflow: 'hidden' },
    modalSaveGradient: { height: 44, justifyContent: 'center', alignItems: 'center' },
    modalSaveText: { color: '#FFF', fontWeight: '700', fontSize: 15 },
});
