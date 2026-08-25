// effects.js — Juice splash, screen shake, slice flash, floating text

import { CONFIG } from './config.js';
import { randomRange } from './utils.js';

export class EffectsManager {
    constructor() {
        this.shakes = [];
        this.flashes = [];
        this.floatingTexts = [];
        this.screenFlash = null;
        this.juiceSplashes = [];
    }

    addScreenShake(intensity, durationMs) {
        this.shakes.push({
            intensity: intensity || CONFIG.EFFECTS.screenShakeIntensity,
            duration: durationMs || CONFIG.EFFECTS.screenShakeDurationMs,
            elapsed: 0,
        });
    }

    addSliceFlash(x, y, angle) {
        this.flashes.push({
            x, y, angle: angle || 0,
            duration: CONFIG.EFFECTS.sliceFlashDurationMs,
            elapsed: 0,
            length: randomRange(50, 90),
        });
    }

    /**
     * Add a juice splash ring that expands outward from the slice point.
     */
    addJuiceSplash(x, y, color) {
        this.juiceSplashes.push({
            x, y,
            color: color,
            radius: 5,
            maxRadius: randomRange(40, 70),
            duration: 350,
            elapsed: 0,
        });
    }

    addFloatingText(text, x, y, color, size) {
        this.floatingTexts.push({
            text,
            x,
            y,
            startY: y,
            color: color || '#ffffff',
            size: size || 20,
            duration: CONFIG.EFFECTS.floatingTextDurationMs,
            elapsed: 0,
        });
    }

    addScreenFlash(color, durationMs) {
        this.screenFlash = {
            color: color || 'rgba(255, 50, 50, 0.3)',
            duration: durationMs || 200,
            elapsed: 0,
        };
    }

    getShakeOffset() {
        let totalX = 0;
        let totalY = 0;

        for (const shake of this.shakes) {
            const progress = shake.elapsed / shake.duration;
            const decay = 1 - progress;
            const intensity = shake.intensity * decay;
            totalX += randomRange(-intensity, intensity);
            totalY += randomRange(-intensity, intensity);
        }

        return { x: totalX, y: totalY };
    }

    update(dt) {
        // Update shakes
        for (let i = this.shakes.length - 1; i >= 0; i--) {
            this.shakes[i].elapsed += dt;
            if (this.shakes[i].elapsed >= this.shakes[i].duration) {
                this.shakes.splice(i, 1);
            }
        }

        // Update slice flashes
        for (let i = this.flashes.length - 1; i >= 0; i--) {
            this.flashes[i].elapsed += dt;
            if (this.flashes[i].elapsed >= this.flashes[i].duration) {
                this.flashes.splice(i, 1);
            }
        }

        // Update juice splashes
        for (let i = this.juiceSplashes.length - 1; i >= 0; i--) {
            const j = this.juiceSplashes[i];
            j.elapsed += dt;
            const progress = j.elapsed / j.duration;
            j.radius = 5 + progress * (j.maxRadius - 5);
            if (j.elapsed >= j.duration) {
                this.juiceSplashes.splice(i, 1);
            }
        }

        // Update floating texts
        for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
            const ft = this.floatingTexts[i];
            ft.elapsed += dt;
            const progress = ft.elapsed / ft.duration;
            ft.y = ft.startY - CONFIG.EFFECTS.floatingTextRise * progress;
            if (ft.elapsed >= ft.duration) {
                this.floatingTexts.splice(i, 1);
            }
        }

        // Update screen flash
        if (this.screenFlash) {
            this.screenFlash.elapsed += dt;
            if (this.screenFlash.elapsed >= this.screenFlash.duration) {
                this.screenFlash = null;
            }
        }
    }

    render(ctx, canvasW, canvasH) {
        // ── Slice flashes ──
        for (const flash of this.flashes) {
            const progress = flash.elapsed / flash.duration;
            const alpha = (1 - progress) * (1 - progress); // Quadratic fade

            ctx.save();
            ctx.translate(flash.x, flash.y);
            ctx.rotate(flash.angle);

            // Main slash line
            const len = flash.length * (1 - progress * 0.3);
            ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.95})`;
            ctx.lineWidth = 3.5 * (1 - progress * 0.5);
            ctx.shadowColor = `rgba(0, 229, 255, ${alpha * 0.8})`;
            ctx.shadowBlur = 18;

            ctx.beginPath();
            ctx.moveTo(-len * 0.5, 0);
            ctx.lineTo(len * 0.5, 0);
            ctx.stroke();

            // Cross flash (perpendicular small line)
            ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.5})`;
            ctx.lineWidth = 2;
            const crossLen = len * 0.3;
            ctx.beginPath();
            ctx.moveTo(0, -crossLen);
            ctx.lineTo(0, crossLen);
            ctx.stroke();

            // Central spark
            ctx.beginPath();
            ctx.arc(0, 0, 6 * (1 - progress), 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.7})`;
            ctx.fill();

            ctx.restore();
        }

        // ── Juice splashes ──
        for (const j of this.juiceSplashes) {
            const progress = j.elapsed / j.duration;
            const alpha = (1 - progress) * 0.5;

            ctx.save();
            ctx.beginPath();
            ctx.arc(j.x, j.y, j.radius, 0, Math.PI * 2);
            ctx.strokeStyle = j.color.replace(')', `, ${alpha})`).replace('rgb', 'rgba');
            ctx.lineWidth = 3 * (1 - progress);
            ctx.shadowColor = j.color;
            ctx.shadowBlur = 8 * (1 - progress);
            ctx.stroke();
            ctx.restore();
        }

        // ── Floating score text ──
        const fontBody = getComputedStyle(document.documentElement)
            .getPropertyValue('--font-display').trim() || 'Orbitron, sans-serif';

        for (const ft of this.floatingTexts) {
            const progress = ft.elapsed / ft.duration;
            const alpha = progress < 0.3 ? 1 : 1 - ((progress - 0.3) / 0.7);
            const scale = progress < 0.1 ? 0.5 + (progress / 0.1) * 0.5 : 1; // Pop-in

            ctx.save();
            ctx.globalAlpha = Math.max(0, alpha);
            ctx.translate(ft.x, ft.y);
            ctx.scale(scale, scale);
            ctx.font = `bold ${ft.size}px ${fontBody}`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            // Text outline
            ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
            ctx.lineWidth = 3;
            ctx.strokeText(ft.text, 0, 0);

            // Fill
            ctx.shadowColor = ft.color;
            ctx.shadowBlur = 10;
            ctx.fillStyle = ft.color;
            ctx.fillText(ft.text, 0, 0);

            ctx.restore();
        }

        // ── Screen flash ──
        if (this.screenFlash) {
            const progress = this.screenFlash.elapsed / this.screenFlash.duration;
            const alpha = 1 - progress;

            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = this.screenFlash.color;
            ctx.fillRect(0, 0, canvasW, canvasH);
            ctx.restore();
        }
    }

    clear() {
        this.shakes = [];
        this.flashes = [];
        this.floatingTexts = [];
        this.juiceSplashes = [];
        this.screenFlash = null;
    }
}
