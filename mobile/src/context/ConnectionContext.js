// ─────────────────────────────────────────────────────────────────────────────
//  PressMote — ConnectionContext
//  Manages WebSocket connection to the laptop server via Socket.IO
// ─────────────────────────────────────────────────────────────────────────────

import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { io } from 'socket.io-client';

const LAST_IP_KEY = 'pressmote_last_ip';
const PRESENTATION_NAME_KEY = 'pressmote_presentation_name';
const MANUAL_TOTAL_SLIDES_KEY = 'pressmote_manual_total_slides';

export const useConnection = create((set, get) => ({
    // ── Connection State ───────────────────────────────────────────────────────
    socket: null,
    isConnected: false,
    isConnecting: false,
    serverIp: '',
    error: null,

    // ── Mode ('keyboard' = Canva/PPT, 'html' = built-in HTML viewer) ────────────
    mode: 'keyboard',

    // ── Slide State ────────────────────────────────────────────────────────────
    currentSlide: 0,
    totalSlides: 0,
    slideTitle: '',
    slideSubtitle: '',
    slideNotes: '',

    // ── Manual slide count (for keyboard/Canva mode) ───────────────────────────
    manualTotalSlides: 0,   // 0 = not set

    // ── Editable presentation name (shown in RemoteScreen) ─────────────────────
    presentationName: 'My Presentation',

    // ── Load persisted values ──────────────────────────────────────────────────
    loadLastIp: async () => {
        const ip   = await AsyncStorage.getItem(LAST_IP_KEY);
        const name = await AsyncStorage.getItem(PRESENTATION_NAME_KEY);
        const total = await AsyncStorage.getItem(MANUAL_TOTAL_SLIDES_KEY);
        if (ip)    set({ serverIp: ip });
        if (name)  set({ presentationName: name });
        if (total) set({ manualTotalSlides: parseInt(total, 10) || 0 });
    },

    setServerIp: (ip) => set({ serverIp: ip }),

    setPresentationName: async (name) => {
        set({ presentationName: name });
        await AsyncStorage.setItem(PRESENTATION_NAME_KEY, name);
        const { socket, isConnected } = get();
        if (socket && isConnected) socket.emit('set_title', { title: name });
    },

    // ── Set manual total slides (keyboard/Canva mode) ──────────────────────────
    setManualTotalSlides: async (count) => {
        const n = Math.max(0, parseInt(count, 10) || 0);
        set({ manualTotalSlides: n });
        await AsyncStorage.setItem(MANUAL_TOTAL_SLIDES_KEY, String(n));
        // Sync to server so it can enforce boundaries
        const { socket, isConnected } = get();
        if (socket && isConnected) socket.emit('set_total_slides', { totalSlides: n });
    },

    // ── Connect to server ──────────────────────────────────────────────────────
    connect: async (ip) => {
        const { socket: existingSocket } = get();
        if (existingSocket) existingSocket.disconnect();

        set({ isConnecting: true, error: null });

        const cleanIp = ip.trim();
        const url = cleanIp.startsWith('http') ? cleanIp : `http://${cleanIp}:3001`;

        const socket = io(url, {
            transports: ['websocket'],
            timeout: 8000,
            reconnection: true,
            reconnectionAttempts: 5,
            reconnectionDelay: 1000,
        });

        socket.on('connect', async () => {
            set({ isConnected: true, isConnecting: false, socket, error: null });
            await AsyncStorage.setItem(LAST_IP_KEY, cleanIp);
            
            // Sync saved state to server on reconnect
            const { presentationName, manualTotalSlides } = get();
            socket.emit('set_title', { title: presentationName });
            if (manualTotalSlides > 0) {
                socket.emit('set_total_slides', { totalSlides: manualTotalSlides });
            }
        });

        socket.on('disconnect', () => {
            set({ isConnected: false });
        });

        socket.on('connect_error', () => {
            set({
                isConnecting: false,
                isConnected: false,
                error: 'Could not reach server. Check the IP address and make sure the server is running.',
            });
            socket.disconnect();
        });

        // ── Slide state updates from server ──────────────────────────────────────
        socket.on('slide_state', (data) => {
            set({
                currentSlide: data.currentSlide ?? 0,
                totalSlides: data.totalSlides ?? 0,
                slideTitle: data.title ?? '',
                slideSubtitle: data.subtitle ?? '',
                slideNotes: data.notes ?? '',
                mode: data.mode ?? 'keyboard',
            });
        });

        // ── Mode changes from server ──────────────────────────────────────────────
        socket.on('mode_changed', (data) => {
            set({ mode: data.mode ?? 'keyboard' });
        });

        set({ socket });
    },

    // ── Switch mode on server ──────────────────────────────────────────────────
    setMode: (newMode) => {
        const { socket, isConnected } = get();
        if (socket && isConnected) {
            socket.emit('set_mode', { mode: newMode });
        }
        set({ mode: newMode });
    },

    // ── Disconnect ─────────────────────────────────────────────────────────────
    disconnect: () => {
        const { socket } = get();
        if (socket) socket.disconnect();
        set({
            socket: null,
            isConnected: false,
            isConnecting: false,
            error: null,
            currentSlide: 0,
            totalSlides: 0,
            slideTitle: '',
            slideSubtitle: '',
            slideNotes: '',
            mode: 'keyboard',
        });
    },

    // ── Controls ───────────────────────────────────────────────────────────────
    nextSlide: () => {
        const { socket, isConnected } = get();
        if (socket && isConnected) socket.emit('control', { action: 'next' });
    },

    prevSlide: () => {
        const { socket, isConnected } = get();
        if (socket && isConnected) socket.emit('control', { action: 'prev' });
    },

    goToSlide: (index) => {
        const { socket, isConnected } = get();
        if (socket && isConnected) socket.emit('control', { action: 'goto', index });
    },
}));
