// fruit.js — Canvas-drawn 3D-looking fruit spheres (like Fruit Ninja style)
// Each fruit is a bright gradient sphere with highlight, shadow, and emoji overlay

import { CONFIG } from './config.js';
import { randomRange, randomChoice } from './utils.js';

export const FRUIT_TYPES = {
    watermelon: {
        name: 'Watermelon', emoji: '🍉',
        baseColor: '#4caf50', topColor: '#81c784', innerColor: '#ff3b3b',
        score: 10,
        particleColors: ['#ff3b3b', '#4caf50', '#ff6b6b', '#ffffff'],
    },
    orange: {
        name: 'Orange', emoji: '🍊',
        baseColor: '#ff9800', topColor: '#ffcc80', innerColor: '#ff9500',
        score: 10,
        particleColors: ['#ff9500', '#ffb74d', '#ff6d00', '#ffffff'],
    },
    apple: {
        name: 'Apple', emoji: '🍎',
        baseColor: '#e53935', topColor: '#ef9a9a', innerColor: '#fffde7',
        score: 10,
        particleColors: ['#e53935', '#ff5252', '#fffde7', '#ef5350'],
    },
    lemon: {
        name: 'Lemon', emoji: '🍋',
        baseColor: '#fdd835', topColor: '#fff59d', innerColor: '#fff9c4',
        score: 10,
        particleColors: ['#fdd835', '#fff176', '#f9a825', '#ffffff'],
    },
    grapes: {
        name: 'Grapes', emoji: '🍇',
        baseColor: '#7b1fa2', topColor: '#ce93d8', innerColor: '#ce93d8',
        score: 10,
        particleColors: ['#7b1fa2', '#ce93d8', '#ab47bc', '#e1bee7'],
    },
    peach: {
        name: 'Peach', emoji: '🍑',
        baseColor: '#ff8a65', topColor: '#ffccbc', innerColor: '#ffe0b2',
        score: 10,
        particleColors: ['#ff8a65', '#ffccbc', '#ff7043', '#ffffff'],
    },
    kiwi: {
        name: 'Kiwi', emoji: '🥝',
        baseColor: '#689f38', topColor: '#aed581', innerColor: '#aed581',
        score: 10,
        particleColors: ['#689f38', '#aed581', '#8bc34a', '#33691e'],
    },
    strawberry: {
        name: 'Strawberry', emoji: '🍓',
        baseColor: '#d32f2f', topColor: '#ef5350', innerColor: '#ff8a80',
        score: 10,
        particleColors: ['#d32f2f', '#ff8a80', '#ff5252', '#ffffff'],
    },
    banana: {
        name: 'Banana', emoji: '🍌',
        baseColor: '#f9a825', topColor: '#fff176', innerColor: '#fff9c4',
        score: 10,
        particleColors: ['#fbc02d', '#fff176', '#f9a825', '#ffecb3'],
    },
    pineapple: {
        name: 'Pineapple', emoji: '🍍',
        baseColor: '#ff8f00', topColor: '#ffd54f', innerColor: '#fff59d',
        score: 50,
        particleColors: ['#f9a825', '#fff176', '#ffeb3b', '#e65100', '#ffffff'],
        isRare: true,
    },
};

export const NORMAL_FRUIT_KEYS = [
    'watermelon', 'orange', 'apple', 'lemon', 'grapes',
    'peach', 'kiwi', 'strawberry', 'banana',
];

export function createFruit(canvasW, canvasH, speedMult, typeKey) {
    const key = typeKey || randomChoice(NORMAL_FRUIT_KEYS);
    const P = CONFIG.PHYSICS;

    const radius = randomRange(P.fruitMinRadius, P.fruitMaxRadius);
    const spawnMargin = canvasW * 0.12;
    const x = randomRange(spawnMargin, canvasW - spawnMargin);
    const centerBias = (x / canvasW - 0.5) * -1.5;

    return {
        type: key,
        x: x,
        y: canvasH + radius + 20,
        vx: randomRange(P.fruitMinVX, P.fruitMaxVX) + centerBias,
        vy: randomRange(P.fruitMinVY, P.fruitMaxVY) * speedMult,
        gravity: P.gravity,
        rotation: randomRange(0, Math.PI * 2),
        rotationSpeed: randomRange(P.fruitMinRotationSpeed, P.fruitMaxRotationSpeed),
        radius: radius,
        sliced: false,
        opacity: 1,
        isHazard: false,
    };
}

export function createFruitHalves(fruit) {
    const P = CONFIG.PHYSICS;
    return [
        {
            type: fruit.type, x: fruit.x - fruit.radius * 0.4, y: fruit.y,
            vx: fruit.vx - P.sliceHalfVX, vy: P.sliceHalfVY,
            gravity: P.sliceHalfGravity, rotation: fruit.rotation,
            rotationSpeed: -P.sliceHalfRotationSpeed, radius: fruit.radius,
            opacity: 1, isHalf: true, side: 'left',
        },
        {
            type: fruit.type, x: fruit.x + fruit.radius * 0.4, y: fruit.y,
            vx: fruit.vx + P.sliceHalfVX, vy: P.sliceHalfVY,
            gravity: P.sliceHalfGravity, rotation: fruit.rotation,
            rotationSpeed: P.sliceHalfRotationSpeed, radius: fruit.radius,
            opacity: 1, isHalf: true, side: 'right',
        },
    ];
}

// ── Render a bright 3D-looking fruit sphere ────────────────────────
export function renderFruit(ctx, fruit) {
    const ft = FRUIT_TYPES[fruit.type];
    if (!ft) return;

    ctx.save();
    ctx.translate(fruit.x, fruit.y);
    ctx.rotate(fruit.rotation);
    ctx.globalAlpha = fruit.opacity;

    const r = fruit.radius;

    // ── Drop shadow ──
    ctx.beginPath();
    ctx.ellipse(3, 5, r * 0.7, r * 0.4, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.fill();

    // ── Main 3D gradient sphere ──
    const grad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r);
    grad.addColorStop(0, ft.topColor);       // Bright highlight
    grad.addColorStop(0.5, ft.baseColor);    // Main color
    grad.addColorStop(1, darken(ft.baseColor, 60));  // Dark edge

    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    // ── Specular highlight (top-left shine) ──
    const shineGrad = ctx.createRadialGradient(-r * 0.3, -r * 0.35, 0, -r * 0.2, -r * 0.25, r * 0.55);
    shineGrad.addColorStop(0, 'rgba(255, 255, 255, 0.7)');
    shineGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.2)');
    shineGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');

    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = shineGrad;
    ctx.fill();

    // ── Emoji overlay (centered, slightly transparent) ──
    const fontSize = r * 1.5;
    ctx.font = `${fontSize}px serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.globalAlpha = fruit.opacity * 0.85;
    ctx.fillText(ft.emoji, 0, 1);

    // ── Rare golden ring ──
    if (ft.isRare) {
        ctx.globalAlpha = fruit.opacity;
        ctx.beginPath();
        ctx.arc(0, 0, r + 3, 0, Math.PI * 2);
        ctx.strokeStyle = '#ffd740';
        ctx.lineWidth = 3;
        ctx.shadowColor = '#ffd740';
        ctx.shadowBlur = 15 + Math.sin(performance.now() * 0.005) * 8;
        ctx.stroke();
    }

    ctx.restore();
}

// ── Render sliced half ─────────────────────────────────────────────
export function renderFruitHalf(ctx, half) {
    const ft = FRUIT_TYPES[half.type];
    if (!ft) return;

    ctx.save();
    ctx.translate(half.x, half.y);
    ctx.rotate(half.rotation);
    ctx.globalAlpha = half.opacity;

    const r = half.radius;
    const isLeft = half.side === 'left';

    // Clip to semicircle
    ctx.beginPath();
    if (isLeft) {
        ctx.arc(0, 0, r, Math.PI * 0.5, Math.PI * 1.5);
    } else {
        ctx.arc(0, 0, r, -Math.PI * 0.5, Math.PI * 0.5);
    }
    ctx.closePath();
    ctx.save();
    ctx.clip();

    // Outer rind gradient
    const grad = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r);
    grad.addColorStop(0, ft.topColor);
    grad.addColorStop(0.6, ft.baseColor);
    grad.addColorStop(1, darken(ft.baseColor, 60));
    ctx.fillStyle = grad;
    ctx.fillRect(-r, -r, r * 2, r * 2);

    ctx.restore(); // un-clip

    // Inner flesh — flat side
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.95);
    ctx.lineTo(0, r * 0.95);
    if (isLeft) {
        ctx.arc(0, 0, r * 0.95, Math.PI * 0.5, Math.PI * 1.5, true);
    } else {
        ctx.arc(0, 0, r * 0.95, Math.PI * 0.5, -Math.PI * 0.5, false);
    }
    ctx.closePath();
    // Use inner flesh color with radial gradient
    const innerGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.8);
    innerGrad.addColorStop(0, lighten(ft.innerColor, 30));
    innerGrad.addColorStop(1, ft.innerColor);
    ctx.fillStyle = innerGrad;
    ctx.globalAlpha = half.opacity * 0.9;
    ctx.fill();

    // Seeds
    ctx.globalAlpha = half.opacity;
    ctx.fillStyle = darken(ft.innerColor, 80);
    for (let i = 0; i < 5; i++) {
        const seedAngle = ((i + 0.3) / 5) * Math.PI + (isLeft ? Math.PI * 0.5 : -Math.PI * 0.5);
        const dist = r * (0.2 + (i % 3) * 0.12);
        ctx.beginPath();
        ctx.ellipse(
            Math.cos(seedAngle) * dist,
            Math.sin(seedAngle) * dist,
            3, 1.8, seedAngle, 0, Math.PI * 2
        );
        ctx.fill();
    }

    // Cut edge — bright white line
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.95);
    ctx.lineTo(0, r * 0.95);
    ctx.stroke();

    ctx.restore();
}

function darken(hex, amount) {
    if (!hex.startsWith('#')) return hex;
    const num = parseInt(hex.replace('#', ''), 16);
    const r = Math.max(0, (num >> 16) - amount);
    const g = Math.max(0, ((num >> 8) & 0xFF) - amount);
    const b = Math.max(0, (num & 0xFF) - amount);
    return `rgb(${r},${g},${b})`;
}

function lighten(hex, amount) {
    if (!hex.startsWith('#')) return hex;
    const num = parseInt(hex.replace('#', ''), 16);
    const r = Math.min(255, (num >> 16) + amount);
    const g = Math.min(255, ((num >> 8) & 0xFF) + amount);
    const b = Math.min(255, (num & 0xFF) + amount);
    return `rgb(${r},${g},${b})`;
}
