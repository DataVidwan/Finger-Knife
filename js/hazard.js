// hazard.js — Bomb hazard rendering

import { CONFIG } from './config.js';
import { randomRange } from './utils.js';

export function createHazard(canvasW, canvasH, speedMult) {
    const P = CONFIG.PHYSICS;
    const radius = randomRange(P.fruitMinRadius, P.fruitMaxRadius) * 0.9;
    const spawnMargin = canvasW * 0.15;
    const x = randomRange(spawnMargin, canvasW - spawnMargin);

    const centerBias = (x / canvasW - 0.5) * -2;

    return {
        type: 'hazard',
        x: x,
        y: canvasH + radius + 20,
        vx: randomRange(P.fruitMinVX, P.fruitMaxVX) + centerBias,
        vy: randomRange(P.fruitMinVY, P.fruitMaxVY) * speedMult,
        gravity: P.gravity,
        rotation: 0,
        rotationSpeed: randomRange(-0.03, 0.03),
        radius: radius,
        sliced: false,
        opacity: 1,
        isHazard: true,
        spawnTime: performance.now(),
    };
}

export function renderHazard(ctx, hazard) {
    ctx.save();
    ctx.translate(hazard.x, hazard.y);
    ctx.rotate(hazard.rotation);
    ctx.globalAlpha = hazard.opacity;

    const r = hazard.radius;
    const time = performance.now();
    const pulse = 0.85 + Math.sin(time * 0.006) * 0.15;

    // Red warning glow
    ctx.shadowColor = '#ff1744';
    ctx.shadowBlur = 12 * pulse;

    // Subtle shadow
    ctx.beginPath();
    ctx.ellipse(2, 3, r * 0.8, r * 0.6, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.fill();

    // Draw bomb emoji
    const fontSize = r * 1.8;
    ctx.font = `${fontSize}px serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = `rgba(255, 23, 68, ${0.5 * pulse})`;
    ctx.shadowBlur = 15 * pulse;
    ctx.fillText('💣', 0, 0);

    // Pulsing danger ring
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.05, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255, 23, 68, ${0.25 * pulse})`;
    ctx.lineWidth = 2;
    ctx.shadowColor = 'transparent';
    ctx.stroke();

    ctx.restore();
}
