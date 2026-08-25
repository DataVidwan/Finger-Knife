// ui.js — Screen management and HUD updates

import { CONFIG } from './config.js';
import { formatScore } from './utils.js';

export class UI {
    constructor(callbacks) {
        this.callbacks = callbacks || {};
        this.currentScreen = null;
        this.comboTimeout = null;
        this._bindEvents();
        this._loadHighScore();
    }

    _bindEvents() {
        const bind = (id, event, handler) => {
            const el = document.getElementById(id);
            if (el) el.addEventListener(event, handler);
        };

        bind('btn-start', 'click', () => this.callbacks.onStartGame?.());
        bind('btn-retry-camera', 'click', () => this.callbacks.onRetryCamera?.());
        bind('btn-pause', 'click', () => this.callbacks.onPause?.());
        bind('btn-resume', 'click', () => this.callbacks.onResume?.());
        bind('btn-playagain', 'click', () => this.callbacks.onPlayAgain?.());
        bind('btn-home', 'click', () => this.callbacks.onHome?.());
        bind('btn-sound', 'click', () => {
            const muted = this.callbacks.onToggleSound?.();
            const btn = document.getElementById('btn-sound');
            if (btn) btn.textContent = muted ? '🔇' : '🔊';
        });
    }

    _loadHighScore() {
        const hs = localStorage.getItem('gestureSlice_highScore') || '0';
        this._setTextContent('welcome-highscore-value', formatScore(parseInt(hs, 10)));
    }

    showScreen(screenId) {
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        if (screenId) {
            const el = document.getElementById(screenId);
            if (el) el.classList.add('active');
        }
        this.currentScreen = screenId;
    }

    showHUD(visible) {
        const hud = document.getElementById('hud');
        if (hud) {
            if (visible) {
                hud.classList.remove('hidden');
            } else {
                hud.classList.add('hidden');
            }
        }
    }

    updateScore(score) {
        this._setTextContent('hud-score', formatScore(score));
    }

    updateTimer(secondsRemaining) {
        const el = document.getElementById('timer-value');
        if (!el) return;

        const mins = Math.floor(secondsRemaining / 60);
        const secs = Math.floor(secondsRemaining % 60);
        el.textContent = `${mins}:${secs.toString().padStart(2, '0')}`;

        // Flash red when low time
        const timerEl = document.getElementById('hud-timer');
        if (timerEl) {
            if (secondsRemaining <= 10) {
                timerEl.classList.add('low-time');
            } else {
                timerEl.classList.remove('low-time');
            }
        }
    }

    showCombo(count) {
        const el = document.getElementById('hud-combo');
        if (!el) return;

        let text = '';
        let isMega = false;
        if (count === 2) text = 'DOUBLE SLICE!';
        else if (count === 3) text = '3X COMBO!';
        else if (count === 4) text = '4X COMBO!';
        else if (count >= 5) { text = 'MEGA SLICE!'; isMega = true; }
        else return;

        el.textContent = text;
        el.classList.remove('active', 'mega');

        void el.offsetWidth;

        el.classList.add('active');
        if (isMega) el.classList.add('mega');

        if (this.comboTimeout) clearTimeout(this.comboTimeout);
        this.comboTimeout = setTimeout(() => {
            el.classList.remove('active', 'mega');
        }, CONFIG.EFFECTS.comboTextDurationMs);
    }

    hideCombo() {
        const el = document.getElementById('hud-combo');
        if (el) el.classList.remove('active', 'mega');
        if (this.comboTimeout) clearTimeout(this.comboTimeout);
    }

    setCameraStatus(step, status) {
        const steps = ['status-camera', 'status-ai', 'status-ready'];
        const texts = {
            'status-camera': { pending: 'Requesting camera...', done: 'Camera connected ✓', error: 'Camera access denied ✗' },
            'status-ai': { pending: 'Loading AI model...', done: 'AI model ready ✓', error: 'Model failed to load ✗' },
            'status-ready': { pending: 'Getting ready...', done: 'All systems ready ✓', error: 'Setup failed ✗' },
        };

        const el = document.getElementById(step);
        if (!el) return;

        el.className = 'status-item ' + status;
        const textEl = el.querySelector('.status-text');
        if (textEl && texts[step] && texts[step][status]) {
            textEl.textContent = texts[step][status];
        }
    }

    showCameraError() {
        const el = document.getElementById('camera-error');
        if (el) el.classList.remove('hidden');
    }

    hideCameraError() {
        const el = document.getElementById('camera-error');
        if (el) el.classList.add('hidden');
    }

    updateCalibration(state, text) {
        const container = document.getElementById('calibration-text');
        if (!container) return;

        container.className = 'calibration-instruction';
        if (state === 'detected') container.classList.add('detected');
        if (state === 'ready') container.classList.add('ready');

        const icon = container.querySelector('.calibration-icon');
        const p = container.querySelector('p');

        if (state === 'waiting') {
            if (icon) icon.textContent = '✋';
            if (p) p.textContent = text || 'Show your hand to the camera';
        } else if (state === 'detected') {
            if (icon) icon.textContent = '✓';
            if (p) p.textContent = text || 'Hand Detected! Move your finger...';
        } else if (state === 'ready') {
            if (icon) icon.textContent = '⚡';
            if (p) p.textContent = text || 'READY';
        }
    }

    showCountdown(value) {
        const el = document.getElementById('countdown-display');
        if (!el) return;

        el.textContent = value;
        el.className = 'countdown-number';
        if (value === 'SLICE!') el.classList.add('slice-text');

        void el.offsetWidth;
        el.style.animation = 'none';
        void el.offsetWidth;
        el.style.animation = 'countdownPop 0.7s ease';
    }

    showGameOver(stats) {
        this._setTextContent('stat-score', stats.score.toLocaleString());
        this._setTextContent('stat-combo', stats.bestCombo + 'X');
        this._setTextContent('stat-sliced', stats.fruitsSliced.toString());

        const badge = document.getElementById('new-highscore-badge');
        if (badge) {
            if (stats.isNewHighScore) {
                badge.classList.remove('hidden');
            } else {
                badge.classList.add('hidden');
            }
        }

        this.showScreen('screen-gameover');
    }

    showHandLost(visible) {
        const el = document.getElementById('hand-lost-message');
        if (el) {
            if (visible) {
                el.classList.remove('hidden');
            } else {
                el.classList.add('hidden');
            }
        }
    }

    showLevelIndicator(level) {
        let el = document.getElementById('level-indicator');
        if (el) el.remove();

        el = document.createElement('div');
        el.id = 'level-indicator';
        el.className = 'level-indicator';
        el.textContent = `LEVEL ${level}`;
        document.body.appendChild(el);

        setTimeout(() => {
            if (el.parentNode) el.remove();
        }, CONFIG.EFFECTS.levelTextDurationMs + 200);
    }

    updateSoundButton(muted) {
        const btn = document.getElementById('btn-sound');
        if (btn) btn.textContent = muted ? '🔇' : '🔊';
    }

    refreshHighScore() {
        this._loadHighScore();
    }

    _setTextContent(id, text) {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
    }
}
