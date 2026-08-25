// audio.js — Web Audio API synthesized sound effects

import { CONFIG } from './config.js';

export class AudioManager {
    constructor() {
        this.ctx = null;
        this.muted = false;
        this.initialized = false;
    }

    init() {
        try {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
            this.initialized = true;

            const savedMute = localStorage.getItem('gestureSlice_muted');
            this.muted = savedMute === 'true';
        } catch (e) {
            console.warn('Web Audio API not available:', e);
        }
    }

    resume() {
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    toggleMute() {
        this.muted = !this.muted;
        localStorage.setItem('gestureSlice_muted', String(this.muted));
        return this.muted;
    }

    isMuted() {
        return this.muted;
    }

    play(soundName) {
        if (!this.initialized || this.muted || !this.ctx) return;
        if (this.ctx.state === 'suspended') this.ctx.resume();

        switch (soundName) {
            case 'slice': this._playSlice(); break;
            case 'combo': this._playCombo(); break;
            case 'bomb': this._playBomb(); break;
            case 'lifeLost': this._playLifeLost(); break;
            case 'countdown': this._playCountdown(); break;
            case 'go': this._playGo(); break;
            case 'rare': this._playRare(); break;
            case 'gameOver': this._playGameOver(); break;
            case 'levelUp': this._playLevelUp(); break;
        }
    }

    _createGain(volume = 0.3) {
        const gain = this.ctx.createGain();
        gain.gain.value = volume;
        gain.connect(this.ctx.destination);
        return gain;
    }

    _createOsc(type, freq, gain, startTime, endTime) {
        const osc = this.ctx.createOscillator();
        osc.type = type;
        osc.frequency.value = freq;
        osc.connect(gain);
        osc.start(startTime);
        osc.stop(endTime);
        return osc;
    }

    _playNoise(duration, volume, startTime) {
        const bufferSize = this.ctx.sampleRate * duration;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * 0.5;
        }
        const source = this.ctx.createBufferSource();
        source.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = 2000;

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(volume, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

        source.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        source.start(startTime);
        source.stop(startTime + duration);
    }

    _playSlice() {
        const t = this.ctx.currentTime;
        this._playNoise(0.08, 0.2, t);

        const gain = this._createGain(0.15);
        gain.gain.setValueAtTime(0.15, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);

        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, t);
        osc.frequency.exponentialRampToValueAtTime(2000, t + 0.05);
        osc.connect(gain);
        osc.start(t);
        osc.stop(t + 0.1);
    }

    _playCombo() {
        const t = this.ctx.currentTime;
        const notes = [523, 659, 784, 1047];
        notes.forEach((freq, i) => {
            const delay = i * 0.06;
            const gain = this._createGain(0.12);
            gain.gain.setValueAtTime(0.12, t + delay);
            gain.gain.exponentialRampToValueAtTime(0.001, t + delay + 0.2);
            this._createOsc('sine', freq, gain, t + delay, t + delay + 0.2);
        });
    }

    _playBomb() {
        const t = this.ctx.currentTime;
        this._playNoise(0.25, 0.35, t);

        const gain = this._createGain(0.25);
        gain.gain.setValueAtTime(0.25, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);

        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(200, t);
        osc.frequency.exponentialRampToValueAtTime(40, t + 0.3);
        osc.connect(gain);
        osc.start(t);
        osc.stop(t + 0.3);
    }

    _playLifeLost() {
        const t = this.ctx.currentTime;
        const gain = this._createGain(0.18);
        gain.gain.setValueAtTime(0.18, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);

        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(400, t);
        osc.frequency.exponentialRampToValueAtTime(150, t + 0.35);
        osc.connect(gain);
        osc.start(t);
        osc.stop(t + 0.4);
    }

    _playCountdown() {
        const t = this.ctx.currentTime;
        const gain = this._createGain(0.15);
        gain.gain.setValueAtTime(0.15, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
        this._createOsc('sine', 440, gain, t, t + 0.12);
    }

    _playGo() {
        const t = this.ctx.currentTime;
        const gain = this._createGain(0.2);
        gain.gain.setValueAtTime(0.2, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);

        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(660, t);
        osc.frequency.exponentialRampToValueAtTime(1320, t + 0.1);
        osc.connect(gain);
        osc.start(t);
        osc.stop(t + 0.25);
    }

    _playRare() {
        const t = this.ctx.currentTime;
        const notes = [1047, 1319, 1568, 2093, 1568, 2093];
        notes.forEach((freq, i) => {
            const delay = i * 0.07;
            const gain = this._createGain(0.1);
            gain.gain.setValueAtTime(0.1, t + delay);
            gain.gain.exponentialRampToValueAtTime(0.001, t + delay + 0.25);
            this._createOsc('sine', freq, gain, t + delay, t + delay + 0.25);
        });
    }

    _playGameOver() {
        const t = this.ctx.currentTime;
        const notes = [440, 392, 349, 262];
        notes.forEach((freq, i) => {
            const delay = i * 0.18;
            const gain = this._createGain(0.15);
            gain.gain.setValueAtTime(0.15, t + delay);
            gain.gain.exponentialRampToValueAtTime(0.001, t + delay + 0.35);
            this._createOsc('triangle', freq, gain, t + delay, t + delay + 0.35);
        });
    }

    _playLevelUp() {
        const t = this.ctx.currentTime;
        const notes = [523, 659, 784];
        notes.forEach((freq, i) => {
            const delay = i * 0.08;
            const gain = this._createGain(0.12);
            gain.gain.setValueAtTime(0.12, t + delay);
            gain.gain.exponentialRampToValueAtTime(0.001, t + delay + 0.2);
            this._createOsc('sine', freq, gain, t + delay, t + delay + 0.2);
        });
    }
}
