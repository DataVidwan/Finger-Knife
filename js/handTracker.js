// handTracker.js — MediaPipe with velocity-adaptive frame interpolation
//
// Detection runs at ~20fps. Interpolation runs at 60fps.
// When hand moves FAST → snap quickly (alpha up to 0.85)
// When hand moves SLOW → smooth out jitter (alpha ~0.35)

import { CONFIG } from './config.js';

export class HandTracker {
    constructor() {
        this.handLandmarker = null;
        this.results = null;
        this.target = [null, null];
        this.current = [null, null];
        this.handDetected = false;
        this.handCount = 0;
        this.handLostTime = 0;
        this.lastDetectionTime = 0;
        this.detecting = false;
        this.modelReady = false;
    }

    async init() {
        const vision = await import(
            'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/vision_bundle.mjs'
        );
        const { FilesetResolver, HandLandmarker } = vision;
        const filesetResolver = await FilesetResolver.forVisionTasks(
            'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm'
        );
        this.handLandmarker = await HandLandmarker.createFromOptions(filesetResolver, {
            baseOptions: {
                modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
                delegate: 'GPU',
            },
            runningMode: 'VIDEO',
            numHands: CONFIG.VISION.numHands,
        });
        this.modelReady = true;
        return true;
    }

    detect(video, timestamp) {
        if (!this.handLandmarker || !this.modelReady || this.detecting) return;
        if (!video || video.readyState < 2) return;

        this.detecting = true;
        try {
            this.results = this.handLandmarker.detectForVideo(video, timestamp);
        } catch (e) {
            this.detecting = false;
            return;
        }
        this.detecting = false;

        const now = performance.now();

        if (this.results && this.results.landmarks && this.results.landmarks.length > 0) {
            this.handDetected = true;
            this.lastDetectionTime = now;
            this.handLostTime = 0;
            this.handCount = this.results.landmarks.length;

            for (let i = 0; i < this.results.landmarks.length && i < 2; i++) {
                const tip = this.results.landmarks[i][CONFIG.VISION.indexFingerTip];
                const rawX = 1.0 - tip.x;
                const rawY = tip.y;
                this.target[i] = { x: rawX, y: rawY };
                if (!this.current[i]) {
                    this.current[i] = { x: rawX, y: rawY };
                }
            }
            for (let i = this.results.landmarks.length; i < 2; i++) {
                this.target[i] = null;
                this.current[i] = null;
            }
        } else {
            this.handCount = 0;
            if (this.handDetected) {
                if (!this.handLostTime) this.handLostTime = now;
                if (now - this.handLostTime > CONFIG.VISION.gracePeriodMs) {
                    this.handDetected = false;
                }
            }
        }
    }

    /**
     * VELOCITY-ADAPTIVE interpolation — call EVERY frame.
     * Fast movement → snap quickly (alpha 0.85)
     * Slow movement → smooth (alpha 0.35)
     * This eliminates choppiness during fast swipes.
     */
    interpolate() {
        for (let i = 0; i < 2; i++) {
            if (!this.target[i] || !this.current[i]) continue;

            const dx = this.target[i].x - this.current[i].x;
            const dy = this.target[i].y - this.current[i].y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            // Adaptive alpha based on distance to target
            // Large distance = fast movement = high alpha (snap to target)
            // Small distance = slow/still = low alpha (smooth out noise)
            const minAlpha = 0.35;
            const maxAlpha = 0.85;
            const alpha = Math.min(maxAlpha, minAlpha + dist * 12);

            this.current[i].x += dx * alpha;
            this.current[i].y += dy * alpha;
        }
    }

    getFingerTips(canvasW, canvasH) {
        const tips = [];
        for (let i = 0; i < 2; i++) {
            if (this.current[i]) {
                tips.push({
                    x: this.current[i].x * canvasW,
                    y: this.current[i].y * canvasH,
                });
            }
        }
        return tips;
    }

    getAllLandmarks(canvasW, canvasH) {
        if (!this.results || !this.results.landmarks) return [];
        const allHands = [];
        for (let h = 0; h < this.results.landmarks.length; h++) {
            const hand = this.results.landmarks[h].map(lm => ({
                x: (1.0 - lm.x) * canvasW,
                y: lm.y * canvasH,
            }));
            allHands.push(hand);
        }
        return allHands;
    }

    isDetected() { return this.handDetected; }
    getHandCount() { return this.handCount; }

    getFadeAlpha() {
        if (this.handDetected) return 1;
        if (!this.handLostTime) return 0;
        const elapsed = performance.now() - this.handLostTime;
        if (elapsed > CONFIG.VISION.fadePeriodMs) return 0;
        return 1 - (elapsed / CONFIG.VISION.fadePeriodMs);
    }

    reset() {
        this.target = [null, null];
        this.current = [null, null];
        this.handDetected = false;
        this.handCount = 0;
        this.handLostTime = 0;
    }
}
