// ─────────────────────────────────────────────────────────────────────────────
//  PressMote — Server (index.js)
//  Runs on the presenter's laptop.
//
//  MODES:
//   • "keyboard" — simulates arrow key presses (works with Canva, PowerPoint,
//                  Google Slides, any fullscreen presentation)
//   • "html"     — controls the built-in PressMote HTML slide viewer
//
//  Switch mode from the PressMote phone app or via API:
//    POST http://localhost:3001/mode  { "mode": "keyboard" | "html" }
// ─────────────────────────────────────────────────────────────────────────────

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { exec } = require('child_process');

const app = express();
const server = http.createServer(app);

// ── Keyboard Simulation (Windows PowerShell) ──────────────────────────────────
// Works with ANY focused fullscreen presentation: Canva, PowerPoint, Google Slides
function pressKey(winKey) {
    const psCmd = `Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.SendKeys]::SendWait('{${winKey}}')`;
    exec(`powershell -Command "${psCmd}"`, (err) => {
        if (err) console.error(`Key press failed (${winKey}):`, err.message);
        else console.log(`Key pressed: ${winKey}`);
    });
}

const io = new Server(server, {
    cors: {
        origin: '*',
        methods: ['GET', 'POST'],
    },
});

app.use(cors());
app.use(express.json());

// Resolve presentation path dynamically so it works in dev (../) and inside the .exe (./)
const localPresentation = path.join(__dirname, 'presentation');
const parentPresentation = path.join(__dirname, '../presentation');
const presentationPath = fs.existsSync(localPresentation) ? localPresentation : parentPresentation;

// ── Serve the presentation HTML from /presentation folder ──────────────────
app.use(express.static(presentationPath));

// Root route
app.get('/', (req, res) => {
    res.sendFile(path.join(presentationPath, 'index.html'));
});

// ── App State ─────────────────────────────────────────────────────────────────
//  mode: 'keyboard' → simulate arrow keys (Canva / PowerPoint / any fullscreen)
//        'html'     → control built-in PressMote HTML slide viewer
let mode = 'keyboard'; // Default: Canva mode

let state = {
    currentSlide: 0,
    totalSlides: 0,   // 0 = unknown; auto-grows in keyboard mode as user navigates forward
    title: 'My Presentation',
    subtitle: '',
    notes: '',
    mode,
};

// High-water mark: highest slide index ever reached in keyboard mode.
// totalSlides = highestSlide + 1  — only grows, never shrinks on Back.
let highestSlide = 0;

// ── REST: Switch mode ─────────────────────────────────────────────────────────
app.post('/mode', (req, res) => {
    const { mode: newMode } = req.body;
    if (!['keyboard', 'html'].includes(newMode)) {
        return res.status(400).json({ error: 'Invalid mode. Use "keyboard" or "html".' });
    }
    mode = newMode;
    state.mode = mode;
    io.emit('mode_changed', { mode });
    console.log(`Mode switched to: ${mode.toUpperCase()}`);
    res.json({ mode });
});

// ── REST: Get current state ───────────────────────────────────────────────────
app.get('/state', (req, res) => res.json({ ...state, mode }));

// ── Socket.IO ─────────────────────────────────────────────────────────────────
io.on('connection', (socket) => {
    const clientType = socket.handshake.query.type || 'unknown';
    console.log(`Client connected: ${socket.id} [${clientType}]`);

    // Send current state + mode to newly connected client
    socket.emit('slide_state', { ...state, mode });
    socket.emit('mode_changed', { mode });

    // ── Phone → Server: switch mode ──────────────────────────────────────────
    socket.on('set_mode', (data) => {
        if (!['keyboard', 'html'].includes(data.mode)) return;
        mode = data.mode;
        state.mode = mode;
        io.emit('mode_changed', { mode });
        console.log(`Mode switched to: ${mode.toUpperCase()} (by phone)`);
    });

    // ── Phone → Server: remote control commands ──────────────────────────────
    socket.on('control', (data) => {
        console.log(`[${mode.toUpperCase()} MODE] Control: ${data.action}`);

        if (mode === 'keyboard') {
            // ── KEYBOARD MODE: simulate arrow keys → works with Canva, PPT, etc.
            if (data.action === 'next') {
                pressKey('RIGHT');
                state.currentSlide += 1;
                // Smart auto-tracking: grow total only when advancing past known max
                if (state.currentSlide > highestSlide) {
                    highestSlide = state.currentSlide;
                    state.totalSlides = highestSlide + 1;
                }
            } else if (data.action === 'prev') {
                pressKey('LEFT');
                state.currentSlide = Math.max(state.currentSlide - 1, 0);
                // totalSlides NEVER shrinks — we already know those slides exist
            } else if (data.action === 'goto' && typeof data.index === 'number') {
                const diff = data.index - state.currentSlide;
                if (diff !== 0) {
                    const key = diff > 0 ? 'RIGHT' : 'LEFT';
                    const times = Math.abs(diff);
                    for (let i = 0; i < times; i++) {
                        setTimeout(() => pressKey(key), i * 80);
                    }
                    state.currentSlide = data.index;
                    // Update high-water mark if jumping forward
                    if (data.index > highestSlide) {
                        highestSlide = data.index;
                        state.totalSlides = highestSlide + 1;
                    }
                }
            }
        } else {
            // ── HTML MODE: update slide state → controls built-in HTML viewer
            if (data.action === 'next') {
                if (state.currentSlide < state.totalSlides - 1) state.currentSlide += 1;
            } else if (data.action === 'prev') {
                if (state.currentSlide > 0) state.currentSlide -= 1;
            } else if (data.action === 'goto' && typeof data.index === 'number') {
                state.currentSlide = Math.max(0, Math.min(data.index, state.totalSlides - 1));
            }
        }

        io.emit('slide_state', { ...state, mode });
    });

    // ── Phone → Server: set presentation title ───────────────────────────────
    socket.on('set_title', (data) => {
        if (data.title) {
            state.title = data.title;
            io.emit('slide_state', { ...state, mode });
            console.log(`Presentation title set: "${data.title}"`);
        }
    });

    // ── Phone → Server: manually set total slides (keyboard/Canva mode) ───────
    socket.on('set_total_slides', (data) => {
        if (typeof data.totalSlides === 'number' && data.totalSlides >= 0) {
            state.totalSlides = data.totalSlides;
            // If resetting to 0, clear high water mark so it restarts auto-discovery
            highestSlide = data.totalSlides === 0 ? 0 : Math.max(highestSlide, data.totalSlides - 1);
            io.emit('slide_state', { ...state, mode });
            console.log(`Total slides set manually: ${data.totalSlides}`);
        }
    });

    // ── Browser → Server: register HTML slide info ───────────────────────────
    socket.on('register_slides', (data) => {
        console.log(`HTML Slides registered: ${data.totalSlides} slides`);
        state.totalSlides = data.totalSlides;
        state.currentSlide = 0;
        io.emit('slide_state', { ...state, mode });
    });

    // ── Browser → Server: update current slide metadata ──────────────────────
    socket.on('slide_changed', (data) => {
        state.currentSlide = data.currentSlide ?? state.currentSlide;
        state.title        = data.title      ?? state.title;
        state.subtitle     = data.subtitle   ?? state.subtitle;
        state.notes        = data.notes      ?? '';
        io.emit('slide_state', { ...state, mode });
    });

    socket.on('disconnect', () => {
        console.log(`Client disconnected: ${socket.id}`);
    });
});

// ── Start Server ──────────────────────────────────────────────────────────────
const PORT = 3001;
server.listen(PORT, '0.0.0.0', () => {
    // Get local IP for display
    const nets = os.networkInterfaces();
    let localIp = 'localhost';
    for (const name of Object.keys(nets)) {
        for (const net of nets[name]) {
            if (net.family === 'IPv4' && !net.internal) {
                localIp = net.address;
            }
        }
    }

    console.log('\n════════════════════════════════════════════════════════');
    console.log('  PressMote Server is RUNNING');
    console.log('════════════════════════════════════════════════════════');
    console.log(`  Phone enters IP:  ${localIp}`);
    console.log(`  HTML Slides:      http://${localIp}:${PORT}`);
    console.log(`  Mode:             KEYBOARD (controls Canva / PPT)`);
    console.log('────────────────────────────────────────────────────────');
    console.log('  Open Canva in fullscreen, then tap Next on phone!');
    console.log('  Switch to HTML mode from the PressMote app.');
    console.log('════════════════════════════════════════════════════════\n');
});
