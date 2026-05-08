// ─────────────────────────────────────────────────────────────────────────────
//  PressMote — CustomAlertModal.js
//  Mirrors Otter's CustomAlertModal pattern, adapted for PressMote's theme
// ─────────────────────────────────────────────────────────────────────────────

import React from 'react';
import {
    View, Text, StyleSheet, Modal,
    TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

const CustomAlertModal = ({
    visible,
    onClose,
    onConfirm,
    title,
    message,
    type = 'info',           // 'info' | 'success' | 'error' | 'warning' | 'confirm'
    confirmText = 'Okay',
    cancelText = 'Cancel',
    isLoading = false,
    children,
    hideButtons = false,
}) => {
    const COLORS = useTheme(state => state.COLORS);
    const [isProcessing, setIsProcessing] = React.useState(false);

    React.useEffect(() => {
        if (!visible) setIsProcessing(false);
    }, [visible]);

    const showSpinner = isLoading || isProcessing;

    const getIcon = () => {
        switch (type) {
            case 'success': return { name: 'checkmark-circle', color: '#22c55e' };
            case 'error':   return { name: 'close-circle',     color: '#ef4444' };
            case 'warning': return { name: 'alert-circle',     color: '#f59e0b' };
            case 'confirm': return { name: 'help-circle',      color: COLORS.primary };
            case 'danger':  return { name: 'warning',          color: '#ef4444' };
            default:        return { name: 'information-circle', color: '#3b82f6' };
        }
    };

    const icon = getIcon();
    const isConfirm = type === 'confirm' || type === 'danger';

    const S = getStyles(COLORS);

    return (
        <Modal
            transparent
            visible={visible}
            animationType="fade"
            onRequestClose={onClose}
        >
            <View style={S.overlay}>
                {/* Tap outside to close (disabled while loading) */}
                {!showSpinner && (
                    <TouchableOpacity
                        style={StyleSheet.absoluteFill}
                        activeOpacity={1}
                        onPress={onClose}
                    />
                )}

                <View style={S.alertBox}>
                    {/* Icon */}
                    <View style={[S.iconWrapper, { backgroundColor: icon.color + '22' }]}>
                        <Ionicons name={icon.name} size={40} color={icon.color} />
                    </View>

                    {/* Text */}
                    <Text style={S.title}>{title}</Text>
                    <Text style={[S.message, children && { marginBottom: 12 }]}>
                        {message}
                    </Text>

                    {children}

                    {/* Buttons */}
                    {!hideButtons && (
                        <View style={S.actions}>
                            {isConfirm && (
                                <TouchableOpacity style={S.cancelBtn} onPress={onClose}>
                                    <Text style={S.cancelBtnText}>{cancelText}</Text>
                                </TouchableOpacity>
                            )}

                            <TouchableOpacity
                                style={[
                                    S.confirmBtn,
                                    {
                                        backgroundColor: type === 'danger' ? '#ef4444' : (isConfirm ? COLORS.primary : icon.color),
                                        flex: isConfirm ? 1 : 0,
                                        width: isConfirm ? 'auto' : '100%',
                                        opacity: showSpinner ? 0.7 : 1,
                                    }
                                ]}
                                onPress={async () => {
                                    if (showSpinner) return;
                                    setIsProcessing(true);
                                    if (onConfirm) await onConfirm();
                                    else onClose();
                                }}
                                disabled={showSpinner}
                            >
                                {showSpinner
                                    ? <ActivityIndicator color="#fff" size="small" />
                                    : <Text style={S.confirmBtnText}>{confirmText}</Text>
                                }
                            </TouchableOpacity>
                        </View>
                    )}
                </View>
            </View>
        </Modal>
    );
};

const getStyles = (COLORS) => StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.65)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },
    alertBox: {
        width: '100%',
        maxWidth: 340,
        backgroundColor: COLORS.surface,
        borderRadius: 28,
        padding: 24,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: COLORS.border,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.3,
        shadowRadius: 24,
        elevation: 20,
    },
    iconWrapper: {
        width: 70,
        height: 70,
        borderRadius: 35,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
    },
    title: {
        fontSize: 20,
        fontWeight: '800',
        color: COLORS.text,
        marginBottom: 8,
        textAlign: 'center',
    },
    message: {
        fontSize: 14,
        color: COLORS.textMuted,
        textAlign: 'center',
        marginBottom: 24,
        lineHeight: 21,
    },
    actions: {
        flexDirection: 'row',
        gap: 12,
        width: '100%',
    },
    cancelBtn: {
        flex: 1,
        height: 48,
        borderRadius: 12,
        backgroundColor: COLORS.surfaceAlt,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    cancelBtnText: {
        color: COLORS.text,
        fontWeight: '700',
        fontSize: 15,
    },
    confirmBtn: {
        height: 48,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 20,
        minWidth: 100,
    },
    confirmBtnText: {
        color: '#fff',
        fontWeight: '700',
        fontSize: 15,
    },
});

export default CustomAlertModal;
