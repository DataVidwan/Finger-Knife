// blade.js — Smooth curved blade trail with velocity-adaptive glow

import { CONFIG } from './config.js';
import { distance } from './utils.js';

export class Blade {
    constructor() {
        this.trails = [[], []];
        this.maxLength = CONFIG.BLADE.trailLength;
    }

    update(fingerTips) {
        const now = performance.now();

        for (let i = 0; i < 2; i++) {
            if (i < fingerTips.length && fingerTips[i]) {
                const trail = this.trails[i];
                const lastPt = trail.length > 0 ? trail[trail.length - 1] : null;

                // Avoid duplicate points at same position
                if (lastPt && Math.abs(fingerTips[i].x - lastPt.x) < 0.5 &&
                    Math.abs(fingerTips[i].y - lastPt.y) < 0.5) {
                    lastPt.time = now; // Refresh timestamp
                    continue;
                }

                trail.push({
                    x: fingerTips[i].x,
                    y: fingerTips[i].y,
                    time: now,
                });
                if (trail.length > this.maxLength) {
                    trail.shift();
                }
            }
        }

        // Expire stale trails
        for (let i = 0; i < 2; i++) {
            const trail = this.trails[i];
            if (trail.length > 0 && now - trail[trail.length - 1].time > CONFIG.VISION.fadePeriodMs) {
                this.trails[i] = [];
            }
        }
    }

    render(ctx, fadeAlpha) {
        if (fadeAlpha <= 0) return;

        for (let i = 0; i < 2; i++) {
            const trail = this.trails[i];
            if (trail.length < 3) continue;
            this._renderSmoothTrail(ctx, trail, fadeAlpha);
        }
    }

    _renderSmoothTrail(ctx, trail, fadeAlpha) {
        const len = trail.length;
        if (len < 3) return;

        // Calculate instantaneous speed at tip
        let speed = 0;
        if (len >= 2) {
            speed = distance(
                trail[len - 1].x, trail[len - 1].y,
                trail[len - 2].x, trail[len - 2].y
            );
        }

        const speedFactor = Math.min(speed / 25, 1);
        const colorR = CONFIG.BLADE.color;
        const colorF = CONFIG.BLADE.fastColor;
        const useColor = speedFactor > 0.5 ? colorF : colorR;

        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // --- Pass 1: Wide outer glow ---
        const glowSize = CONFIG.BLADE.minGlow + speedFactor * (CONFIG.BLADE.maxGlow - CONFIG.BLADE.minGlow);

        ctx.beginPath();
        ctx.moveTo(trail[0].x, trail[0].y);
        for (let j = 1; j < len - 1; j++) {
            const cx = (trail[j].x + trail[j + 1].x) / 2;
            const cy = (trail[j].y + trail[j + 1].y) / 2;
            ctx.quadraticCurveTo(trail[j].x, trail[j].y, cx, cy);
        }
        ctx.lineTo(trail[len - 1].x, trail[len - 1].y);

        ctx.strokeStyle = `rgba(${useColor}, ${0.15 * fadeAlpha})`;
        ctx.lineWidth = CONFIG.BLADE.maxThickness + 6;
        ctx.shadowColor = `rgba(${useColor}, ${0.3 * fadeAlpha})`;
        ctx.shadowBlur = glowSize;
        ctx.stroke();

        // --- Pass 2: Core trail with tapering thickness ---
        // Draw segment by segment for tapered width
        for (let j = 1; j < len; j++) {
            const progress = j / (len - 1); // 0 = tail, 1 = tip
            const alpha = progress * 0.85 * fadeAlpha;
            const thickness = CONFIG.BLADE.minThickness + progress * (CONFIG.BLADE.maxThickness - CONFIG.BLADE.minThickness);

            ctx.beginPath();
            if (j >= 2) {
                // Smooth curve through midpoints
                const prevMidX = (trail[j - 2].x + trail[j - 1].x) / 2;
                const prevMidY = (trail[j - 2].y + trail[j - 1].y) / 2;
                const midX = (trail[j - 1].x + trail[j].x) / 2;
                const midY = (trail[j - 1].y + trail[j].y) / 2;
                ctx.moveTo(prevMidX, prevMidY);
                ctx.quadraticCurveTo(trail[j - 1].x, trail[j - 1].y, midX, midY);
            } else {
                ctx.moveTo(trail[j - 1].x, trail[j - 1].y);
                ctx.lineTo(trail[j].x, trail[j].y);
            }

            ctx.strokeStyle = `rgba(${useColor}, ${alpha})`;
            ctx.lineWidth = thickness;
            ctx.shadowColor = `rgba(${useColor}, ${alpha * 0.4})`;
            ctx.shadowBlur = 6 + speedFactor * 8;
            ctx.stroke();
        }

        // --- Pass 3: Bright tip dot ---
        const tip = trail[len - 1];
        const tipAlpha = 0.95 * fadeAlpha;
        const tipSize = 3 + speedFactor * 5;

        ctx.beginPath();
        ctx.arc(tip.x, tip.y, tipSize, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${tipAlpha})`;
        ctx.shadowColor = `rgba(${colorR}, ${tipAlpha})`;
        ctx.shadowBlur = 18 + speedFactor * 12;
        ctx.fill();

        // Inner bright core of tip
        ctx.beginPath();
        ctx.arc(tip.x, tip.y, tipSize * 0.5, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${tipAlpha * 0.9})`;
        ctx.shadowBlur = 4;
        ctx.fill();

        ctx.restore();
    }

    getTrailData() {
        return this.trails.filter(t => t.length >= 2);
    }

    clear() {
        this.trails = [[], []];
    }
}
