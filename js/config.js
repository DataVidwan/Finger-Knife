// config.js — Central configuration for Gesture Slice

export const CONFIG = {

    BRANDING: {
        projectName: 'Gesture Slice',
        tagline: 'Your Hand. Your Blade.',
        companyName: '',
        companyLogo: '',
        footerText: 'Built with Computer Vision + JavaScript',
        privacyNote: 'Camera frames are processed locally in your browser for hand tracking and are not uploaded.',
    },

    GAME: {
        timerSeconds: 60,
        comboWindowMs: 900,
        baseSpawnIntervalMs: 1800,
        minSpawnIntervalMs: 600,
        rareFruitProbability: 0.06,
        comboBonus: [0, 0, 20, 40, 60, 80],
    },

    PHYSICS: {
        gravity: 0.02,             // Near-zero: fruits slow down gently but NEVER reverse
        fruitMinVY: -9,            // Moderate upward speed
        fruitMaxVY: -6,            // Slowest upward speed — more time on screen
        fruitMinVX: -1.5,          // Slight horizontal drift
        fruitMaxVX: 1.5,
        fruitMinRadius: 36,
        fruitMaxRadius: 52,
        fruitMinRotationSpeed: -0.03,
        fruitMaxRotationSpeed: 0.03,
        sliceHalfVX: 5,
        sliceHalfVY: 2,            // Halves drift outward, not upward
        sliceHalfRotationSpeed: 0.15,
        sliceHalfGravity: 0.08,    // Halves drift slowly
    },

    VISION: {
        smoothingSlowAlpha: 0.55,  // Responsive even when slow (was 0.15)
        smoothingFastAlpha: 0.92,  // Nearly raw input when swiping (was 0.75)
        interpSpeed: 0.45,           // Per-frame lerp toward target (0.3=smooth, 0.5=snappy)
        gracePeriodMs: 200,
        fadePeriodMs: 600,
        indexFingerTip: 8,
        numHands: 2,
        calibrationStableMs: 1500,
    },

    BLADE: {
        trailLength: 18,
        minThickness: 2,
        maxThickness: 10,
        minGlow: 8,
        maxGlow: 28,
        color: '0, 229, 255',
        fastColor: '176, 240, 255',
    },

    COLLISION: {
        minimumSliceSpeed: 4,
    },

    PARTICLES: {
        juiceCount: 18,
        maxPoolSize: 350,
        particleLifeMin: 0.5,
        particleLifeMax: 1.2,
        particleGravity: 0.15,
        particleMinSpeed: 2,
        particleMaxSpeed: 10,
        particleMinRadius: 2,
        particleMaxRadius: 7,
    },

    EFFECTS: {
        sliceFlashDurationMs: 200,
        floatingTextDurationMs: 1000,
        floatingTextRise: 70,
        screenShakeDurationMs: 250,
        screenShakeIntensity: 6,
        levelTextDurationMs: 1800,
        comboTextDurationMs: 1500,
    },

    DIFFICULTY: [
        { level: 1, scoreThreshold: 0,    spawnInterval: 1800, minFruits: 1, maxFruits: 2, speedMult: 1.0 },
        { level: 2, scoreThreshold: 100,  spawnInterval: 1500, minFruits: 1, maxFruits: 3, speedMult: 1.1 },
        { level: 3, scoreThreshold: 300,  spawnInterval: 1200, minFruits: 2, maxFruits: 3, speedMult: 1.15 },
        { level: 4, scoreThreshold: 600,  spawnInterval: 1000, minFruits: 2, maxFruits: 4, speedMult: 1.25 },
        { level: 5, scoreThreshold: 1000, spawnInterval: 850,  minFruits: 2, maxFruits: 4, speedMult: 1.35 },
        { level: 6, scoreThreshold: 1500, spawnInterval: 750,  minFruits: 3, maxFruits: 5, speedMult: 1.45 },
        { level: 7, scoreThreshold: 2000, spawnInterval: 650,  minFruits: 3, maxFruits: 5, speedMult: 1.55 },
        { level: 8, scoreThreshold: 2500, spawnInterval: 550,  minFruits: 3, maxFruits: 6, speedMult: 1.7 },
    ],

    UI: {
        countdownNumbers: ['3', '2', '1', 'SLICE!'],
        countdownIntervalMs: 750,
        webcamOverlayAlpha: 0.35,  // Light overlay — fruits pop against webcam
    },

    DEMO_MODE: false,
    DEMO: {
        calibrationStableMs: 800,
        firstSpawnDelayMs: 800,
        rareFruitProbability: 0.10,
    },
};
