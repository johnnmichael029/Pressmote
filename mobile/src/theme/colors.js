// ─────────────────────────────────────────────────────────────────────────────
//  PressMote — Color Schema
//  Theme: Prestige Dark (Option 1)
//  Brand: Royal Blue (#4A6CF7)
//  Same structure as Otter — lightTheme / darkTheme objects
// ─────────────────────────────────────────────────────────────────────────────

export const lightTheme = {
    background: '#F0F2FF',                   // Soft blue-white bg
    surface: '#FFFFFF',                      // Pure white surface
    surfaceAlt: '#E6EAFF',                   // Light blue alt surface
    cardBackground: '#FFFFFF',
    text: '#0A0A1A',                         // Deep dark text
    textMuted: '#4A4A7A',                    // Muted blue-gray
    border: 'rgba(74, 108, 247, 0.15)',
    inputBackground: '#F4F6FF',
    inputBorder: '#B8C5FF',

    // ── Brand ────────────────────────────────────────────────────────────────
    primary: '#4A6CF7',                      // Royal blue
    primaryAccent: '#6B8FFB',                // Lighter blue
    primaryButton: '#4A6CF7',
    buttonText: '#FFFFFF',

    // ── Semantic ─────────────────────────────────────────────────────────────
    success: '#22c55e',
    danger: '#ef4444',
    warning: '#f59e0b',
    info: '#3b82f6',

    // ── Gradients ────────────────────────────────────────────────────────────
    gradientStart: '#4A6CF7',
    gradientEnd: '#2B47C9',
};

export const darkTheme = {
    background: '#0A0A0F',                   // Almost pure black
    surface: '#12121C',                      // Dark navy card
    surfaceAlt: '#1A1A2C',                   // Slightly lighter dark
    cardBackground: '#12121C',
    text: '#FFFFFF',                         // Pure white text
    textMuted: '#8888AA',                    // Soft lavender gray
    border: 'rgba(74, 108, 247, 0.2)',
    inputBackground: '#1A1A2C',
    inputBorder: 'rgba(74, 108, 247, 0.3)',

    // ── Brand ────────────────────────────────────────────────────────────────
    primary: '#4A6CF7',                      // Royal blue
    primaryAccent: '#6B8FFB',                // Lighter blue
    primaryButton: '#4A6CF7',
    buttonText: '#FFFFFF',

    // ── Semantic ─────────────────────────────────────────────────────────────
    success: '#22c55e',
    danger: '#ef4444',
    warning: '#f59e0b',
    info: '#3b82f6',

    // ── Gradients ────────────────────────────────────────────────────────────
    gradientStart: '#4A6CF7',
    gradientEnd: '#1A2A8F',
};

// Default export maps to darkTheme (PressMote is dark-first)
export const colors = {
    ...darkTheme,
};

export const spacing = {
    xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48,
};

export const radius = {
    sm: 8, md: 12, lg: 16, xl: 24, full: 999,
};

export const typography = {
    h1: { fontSize: 28, fontWeight: '700', color: colors.text },
    h2: { fontSize: 22, fontWeight: '700', color: colors.text },
    h3: { fontSize: 18, fontWeight: '600', color: colors.text },
    body: { fontSize: 14, fontWeight: '400', color: colors.text },
    bodyMuted: { fontSize: 14, fontWeight: '400', color: colors.textMuted },
    caption: { fontSize: 12, fontWeight: '400', color: colors.textMuted },
    label: { fontSize: 12, fontWeight: '600', color: colors.textMuted, letterSpacing: 0.8, textTransform: 'uppercase' },
};

export const shadow = {
    sm: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.3, shadowRadius: 4, elevation: 3 },
    md: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 8, elevation: 6 },
    glow: { shadowColor: '#4A6CF7', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.5, shadowRadius: 16, elevation: 10 },
};
