// app.js — Main application orchestrator

import { CONFIG } from './config.js';
import { Camera } from './camera.js';
import { HandTracker } from './handTracker.js';
import { Blade } from './blade.js';
import { Game } from './game.js';
import { AudioManager } from './audio.js';
import { UI } from './ui.js';
import { distance } from './utils.js';

const State = {
    LOADING: 'LOADING',
    WELCOME: 'WELCOME',
    CAMERA: 'CAMERA',
    CALIBRATION: 'CALIBRATION',
    COUNTDOWN: 'COUNTDOWN',
    PLAYING: 'PLAYING',
    PAUSED: 'PAUSED',
    GAME_OVER: 'GAME_OVER',
    UNSUPPORTED: 'UNSUPPORTED',
};

class App {
    constructor() {
        this.state = State.LOADING;
        this.canvas = null;
        this.ctx = null;
        this.canvasW = 0;
        this.canvasH = 0;

        this.camera = new Camera();
        this.tracker = new HandTracker();
        this.blade = new Blade();
        this.audio = new AudioManager();
        this.game = new Game(this.audio);
        this.ui = null;

        this.lastFrameTime = 0;
        this.bgStars = [];
        this.calibrationStart = 0;
        this.calibrationDone = false;
        this.countdownIndex = 0;
        this.countdownTimer = null;
        this.lastDifficultyLevel = 1;
        this.handLostShown = false;
        this.isPlaying = false;

        this._boundLoop = this._gameLoop.bind(this);
    }

    async init() {
        // Check browser support
        if (!Camera.isSupported()) {
            this.state = State.UNSUPPORTED;
            document.getElementById('screen-loading').classList.remove('active');
            document.getElementById('screen-unsupported').classList.add('active');
            return;
        }

        // Setup canvas
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this._resizeCanvas();
        window.addEventListener('resize', () => this._resizeCanvas());

        // Setup UI
        this.ui = new UI({
            onStartGame: () => this._startGame(),
            onRetryCamera: () => this._initCamera(),
            onPause: () => this._pause(),
            onResume: () => this._resume(),
            onPlayAgain: () => this._playAgain(),
            onHome: () => this._goHome(),
            onToggleSound: () => {
                const muted = this.audio.toggleMute();
                return muted;
            },
        });

        // Generate background stars
        this._generateStars();

        // Initialize audio (context created, will resume on user interaction)
        this.audio.init();
        this.ui.updateSoundButton(this.audio.isMuted());

        // Start render loop immediately for animated background
        this.lastFrameTime = performance.now();
        requestAnimationFrame(this._boundLoop);

        // Load MediaPipe
        try {
            await this.tracker.init();
            this._setState(State.WELCOME);
        } catch (e) {
            console.error('Failed to init hand tracker:', e);
            // Still show welcome, will handle error on camera init
            this._setState(State.WELCOME);
        }
    }

    _setState(newState) {
        this.state = newState;

        switch (newState) {
            case State.LOADING:
                this.ui.showScreen('screen-loading');
                this.ui.showHUD(false);
                break;

            case State.WELCOME:
                this.ui.showScreen('screen-welcome');
                this.ui.showHUD(false);
                this.ui.refreshHighScore();
                break;

            case State.CAMERA:
                this.ui.showScreen('screen-camera');
                this.ui.showHUD(false);
                break;

            case State.CALIBRATION:
                this.ui.showScreen('screen-calibration');
                this.ui.showHUD(false);
                this.ui.updateCalibration('waiting');
                this.calibrationStart = 0;
                this.calibrationDone = false;
                this.blade.clear();
                this.tracker.reset();
                break;

            case State.COUNTDOWN:
                this.ui.showScreen('screen-countdown');
                this.ui.showHUD(false);
                break;

            case State.PLAYING:
                this.ui.showScreen(null);
                this.ui.showHUD(true);
                this.ui.showHandLost(false);
                this.handLostShown = false;
                break;

            case State.PAUSED:
                this.ui.showScreen('screen-pause');
                break;

            case State.GAME_OVER:
                this.ui.showHUD(false);
                break;
        }
    }

    async _startGame() {
        this.audio.resume();
        this._setState(State.CAMERA);
        await this._initCamera();
    }

    async _initCamera() {
        this.ui.hideCameraError();
        this.ui.setCameraStatus('status-camera', 'pending');
        this.ui.setCameraStatus('status-ai', '');
        this.ui.setCameraStatus('status-ready', '');

        try {
            await this.camera.init();
            this.ui.setCameraStatus('status-camera', 'done');
        } catch (e) {
            console.error('Camera failed:', e);
            this.ui.setCameraStatus('status-camera', 'error');
            this.ui.showCameraError();
            return;
        }

        this.ui.setCameraStatus('status-ai', 'pending');

        if (!this.tracker.modelReady) {
            try {
                await this.tracker.init();
            } catch (e) {
                console.error('Tracker init failed:', e);
                this.ui.setCameraStatus('status-ai', 'error');
                this.ui.showCameraError();
                return;
            }
        }
        this.ui.setCameraStatus('status-ai', 'done');

        this.ui.setCameraStatus('status-ready', 'pending');
        await new Promise(r => setTimeout(r, 400));
        this.ui.setCameraStatus('status-ready', 'done');

        await new Promise(r => setTimeout(r, 500));
        this._setState(State.CALIBRATION);
    }

    _startCountdown() {
        // Clean up any existing countdown timer
        if (this.countdownTimer) {
            clearInterval(this.countdownTimer);
            this.countdownTimer = null;
        }

        this._setState(State.COUNTDOWN);
        this.countdownIndex = 0;

        const numbers = CONFIG.UI.countdownNumbers;
        this.ui.showCountdown(numbers[0]);
        this.audio.play('countdown');

        this.countdownTimer = setInterval(() => {
            this.countdownIndex++;
            if (this.countdownIndex < numbers.length) {
                this.ui.showCountdown(numbers[this.countdownIndex]);
                if (numbers[this.countdownIndex] === 'SLICE!') {
                    this.audio.play('go');
                } else {
                    this.audio.play('countdown');
                }
            }
            if (this.countdownIndex >= numbers.length) {
                clearInterval(this.countdownTimer);
                this.countdownTimer = null;
                this._startPlaying();
            }
        }, CONFIG.UI.countdownIntervalMs);
    }

    _startPlaying() {
        if (this.isPlaying) return;
        this.isPlaying = true;

        const now = performance.now();
        this.game.start(now);
        this.blade.clear();
        this.lastDifficultyLevel = 1;

        this.ui.updateScore(0);
        this.ui.updateTimer(CONFIG.GAME.timerSeconds);
        this.ui.hideCombo();

        this._setState(State.PLAYING);
    }

    _pause() {
        if (this.state !== State.PLAYING) return;
        this._setState(State.PAUSED);
    }

    _resume() {
        if (this.state !== State.PAUSED) return;
        this.lastFrameTime = performance.now();
        this._setState(State.PLAYING);
    }

    _playAgain() {
        this.audio.resume();
        this.blade.clear();
        this.tracker.reset();
        this.isPlaying = false; // Reset guard for new game
        this._startCountdown();
    }

    _goHome() {
        this.blade.clear();
        this.tracker.reset();
        this._setState(State.WELCOME);
    }

    _resizeCanvas() {
        const dpr = window.devicePixelRatio || 1;
        this.canvasW = window.innerWidth;
        this.canvasH = window.innerHeight;
        this.canvas.width = this.canvasW * dpr;
        this.canvas.height = this.canvasH * dpr;
        this.canvas.style.width = this.canvasW + 'px';
        this.canvas.style.height = this.canvasH + 'px';
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        this._generateStars();
    }

    _generateStars() {
        this.bgStars = [];
        const count = Math.floor((this.canvasW * this.canvasH) / 8000);
        for (let i = 0; i < count; i++) {
            this.bgStars.push({
                x: Math.random() * this.canvasW,
                y: Math.random() * this.canvasH,
                radius: Math.random() * 1.5 + 0.3,
                alpha: Math.random() * 0.6 + 0.2,
                twinkleSpeed: Math.random() * 0.003 + 0.001,
                twinkleOffset: Math.random() * Math.PI * 2,
            });
        }
    }

    _renderBackground(now) {
        const ctx = this.ctx;
        const w = this.canvasW;
        const h = this.canvasH;

        // Dark gradient base
        const grad = ctx.createLinearGradient(0, 0, w, h);
        grad.addColorStop(0, '#0a0e27');
        grad.addColorStop(0.4, '#1a1040');
        grad.addColorStop(0.7, '#0d1535');
        grad.addColorStop(1, '#0a0e27');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Subtle nebula glow
        const nebGrad = ctx.createRadialGradient(w * 0.7, h * 0.3, 0, w * 0.7, h * 0.3, w * 0.5);
        nebGrad.addColorStop(0, 'rgba(26, 16, 64, 0.4)');
        nebGrad.addColorStop(0.5, 'rgba(13, 21, 53, 0.2)');
        nebGrad.addColorStop(1, 'transparent');
        ctx.fillStyle = nebGrad;
        ctx.fillRect(0, 0, w, h);

        // Stars
        for (const star of this.bgStars) {
            const twinkle = Math.sin(now * star.twinkleSpeed + star.twinkleOffset);
            const alpha = star.alpha * (0.6 + twinkle * 0.4);

            ctx.beginPath();
            ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(200, 210, 255, ${Math.max(0, alpha)})`;
            ctx.fill();
        }
    }

    _gameLoop(timestamp) {
        const dt = Math.min(timestamp - this.lastFrameTime, 50);
        this.lastFrameTime = timestamp;

        const ctx = this.ctx;
        const w = this.canvasW;
        const h = this.canvasH;

        // Always render background
        this._renderBackground(timestamp);

        // Hand tracking (when camera is active)
        if (this.camera.isReady() && this.state !== State.WELCOME && this.state !== State.LOADING) {
            this.tracker.detect(this.camera.getVideo(), timestamp);
        }

        switch (this.state) {
            case State.LOADING:
            case State.WELCOME:
                // Just background rendered above
                break;

            case State.CAMERA:
                // Camera status screen — show webcam if ready
                if (this.camera.isReady()) {
                    this.camera.drawMirrored(ctx, w, h, CONFIG.UI.webcamOverlayAlpha);
                }
                break;

            case State.CALIBRATION:
                this._renderCalibration(ctx, w, h, timestamp);
                break;

            case State.COUNTDOWN:
                this.camera.drawMirrored(ctx, w, h, CONFIG.UI.webcamOverlayAlpha);
                this._renderBladeIfTracked(ctx, w, h);
                break;

            case State.PLAYING:
                this._renderPlaying(ctx, w, h, dt, timestamp);
                break;

            case State.PAUSED:
                // Render frozen frame
                this.camera.drawMirrored(ctx, w, h, CONFIG.UI.webcamOverlayAlpha);
                this.game.render(ctx, w, h);
                break;

            case State.GAME_OVER:
                this.camera.drawMirrored(ctx, w, h, 0.75);
                this.game.render(ctx, w, h);
                break;
        }

        requestAnimationFrame(this._boundLoop);
    }

    _renderCalibration(ctx, w, h, timestamp) {
        this.camera.drawMirrored(ctx, w, h, CONFIG.UI.webcamOverlayAlpha);

        const fingerTips = this.tracker.getFingerTips(w, h);
        const fadeAlpha = this.tracker.getFadeAlpha();

        // Draw hand landmarks lightly during calibration
        const allHands = this.tracker.getAllLandmarks(w, h);
        for (const hand of allHands) {
            ctx.save();
            ctx.globalAlpha = 0.3;
            // Draw connections
            const connections = [
                [0,1],[1,2],[2,3],[3,4],
                [0,5],[5,6],[6,7],[7,8],
                [5,9],[9,10],[10,11],[11,12],
                [9,13],[13,14],[14,15],[15,16],
                [13,17],[17,18],[18,19],[19,20],
                [0,17],
            ];
            ctx.strokeStyle = 'rgba(0, 229, 255, 0.4)';
            ctx.lineWidth = 1.5;
            for (const [a, b] of connections) {
                if (hand[a] && hand[b]) {
                    ctx.beginPath();
                    ctx.moveTo(hand[a].x, hand[a].y);
                    ctx.lineTo(hand[b].x, hand[b].y);
                    ctx.stroke();
                }
            }
            // Draw points
            for (let i = 0; i < hand.length; i++) {
                ctx.beginPath();
                ctx.arc(hand[i].x, hand[i].y, i === 8 ? 6 : 3, 0, Math.PI * 2);
                ctx.fillStyle = i === 8 ? 'rgba(0, 229, 255, 0.8)' : 'rgba(0, 229, 255, 0.4)';
                ctx.fill();
            }
            ctx.restore();
        }

        // Blade trail during calibration
        if (fingerTips.length > 0) {
            this.blade.update(fingerTips);
            this.blade.render(ctx, fadeAlpha);
        }

        // Calibration state machine
        if (this.calibrationDone) return; // Already transitioning

        if (this.tracker.isDetected() && fingerTips.length > 0) {
            if (!this.calibrationStart) {
                this.calibrationStart = timestamp;
                this.ui.updateCalibration('detected', 'Hand Detected ✓ Move your finger...');
            }

            const stableMs = CONFIG.DEMO_MODE
                ? CONFIG.DEMO.calibrationStableMs
                : CONFIG.VISION.calibrationStableMs;

            if (timestamp - this.calibrationStart > stableMs) {
                this.calibrationDone = true;
                this.isPlaying = false; // Reset guard for new game
                this.ui.updateCalibration('ready', 'READY');
                setTimeout(() => this._startCountdown(), 600);
            }
        } else {
            if (this.calibrationStart > 0) {
                this.calibrationStart = 0;
                this.ui.updateCalibration('waiting', 'Show your hand to the camera');
            }
        }
    }

    _renderBladeIfTracked(ctx, w, h) {
        const fingerTips = this.tracker.getFingerTips(w, h);
        const fadeAlpha = this.tracker.getFadeAlpha();
        if (fingerTips.length > 0) {
            this.blade.update(fingerTips);
            this.blade.render(ctx, fadeAlpha);
        }
    }

    _renderPlaying(ctx, w, h, dt, timestamp) {
        // Draw webcam background
        this.camera.drawMirrored(ctx, w, h, CONFIG.UI.webcamOverlayAlpha);

        // Smoothly interpolate hand position every frame (key to smooth blade)
        this.tracker.interpolate();

        // Update blade with interpolated positions
        const fingerTips = this.tracker.getFingerTips(w, h);
        const fadeAlpha = this.tracker.getFadeAlpha();

        if (fingerTips.length > 0) {
            this.blade.update(fingerTips);
        }

        // Hand lost detection
        if (!this.tracker.isDetected() && fadeAlpha <= 0) {
            if (!this.handLostShown) {
                this.handLostShown = true;
                this.ui.showHandLost(true);
            }
        } else {
            if (this.handLostShown) {
                this.handLostShown = false;
                this.ui.showHandLost(false);
            }
        }

        // Get blade trail data for collision
        const bladeTrails = this.blade.getTrailData();

        // Update game
        const result = this.game.update(dt, timestamp, bladeTrails, w, h);

        // Render game objects
        this.game.render(ctx, w, h);

        // Render blade on top
        this.blade.render(ctx, fadeAlpha);

        // Update HUD
        this.ui.updateScore(this.game.score);
        this.ui.updateTimer(this.game.getTimeRemaining());

        // Combo display
        const combo = this.game.getComboState();
        if (combo.active) {
            this.ui.showCombo(combo.count);
        }

        // Difficulty level change
        const currentLevel = this.game.getDifficultyLevel();
        if (currentLevel !== this.lastDifficultyLevel) {
            this.lastDifficultyLevel = currentLevel;
            this.ui.showLevelIndicator(currentLevel);
        }

        // Game over
        if (result === 'GAME_OVER') {
            const stats = this.game.getStats();
            this._setState(State.GAME_OVER);
            setTimeout(() => {
                this.ui.showGameOver(stats);
            }, 500);
        }
    }
}

// Boot
document.addEventListener('DOMContentLoaded', () => {
    const app = new App();
    app.init().catch(err => {
        console.error('App initialization failed:', err);
    });
});
