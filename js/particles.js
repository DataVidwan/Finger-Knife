// particles.js — Object-pooled particle system

import { CONFIG } from './config.js';
import { randomRange, randomChoice } from './utils.js';

export class ParticleSystem {
    constructor() {
        this.pool = [];
        for (let i = 0; i < CONFIG.PARTICLES.maxPoolSize; i++) {
            this.pool.push({
                active: false,
                x: 0, y: 0,
                vx: 0, vy: 0,
                gravity: 0,
                life: 0, maxLife: 0,
                radius: 0,
                color: '#fff',
            });
        }
    }

    emit(x, y, colors, count, intensity) {
        const C = CONFIG.PARTICLES;
        const spd = intensity || 1;

        for (let i = 0; i < count; i++) {
            const p = this._getInactive();
            if (!p) break;

            const angle = randomRange(0, Math.PI * 2);
            const speed = randomRange(C.particleMinSpeed, C.particleMaxSpeed) * spd;

            p.active = true;
            p.x = x + randomRange(-8, 8);
            p.y = y + randomRange(-8, 8);
            p.vx = Math.cos(angle) * speed;
            p.vy = Math.sin(angle) * speed - 2;
            p.gravity = C.particleGravity;
            p.life = randomRange(C.particleLifeMin, C.particleLifeMax);
            p.maxLife = p.life;
            p.radius = randomRange(C.particleMinRadius, C.particleMaxRadius);
            p.color = randomChoice(colors);
        }
    }

    emitDirectional(x, y, colors, count, dirX, dirY) {
        const C = CONFIG.PARTICLES;

        for (let i = 0; i < count; i++) {
            const p = this._getInactive();
            if (!p) break;

            const spread = 0.8;
            const speed = randomRange(C.particleMinSpeed, C.particleMaxSpeed);
            const angle = Math.atan2(dirY, dirX) + randomRange(-spread, spread);

            p.active = true;
            p.x = x;
            p.y = y;
            p.vx = Math.cos(angle) * speed;
            p.vy = Math.sin(angle) * speed;
            p.gravity = C.particleGravity;
            p.life = randomRange(C.particleLifeMin, C.particleLifeMax);
            p.maxLife = p.life;
            p.radius = randomRange(C.particleMinRadius, C.particleMaxRadius);
            p.color = randomChoice(colors);
        }
    }

    update(dt) {
        const dt60 = dt / 16.667;

        for (let i = 0; i < this.pool.length; i++) {
            const p = this.pool[i];
            if (!p.active) continue;

            p.vy += p.gravity * dt60;
            p.x += p.vx * dt60;
            p.y += p.vy * dt60;
            p.life -= dt / 1000;

            if (p.life <= 0) {
                p.active = false;
            }
        }
    }

    render(ctx) {
        ctx.save();

        for (let i = 0; i < this.pool.length; i++) {
            const p = this.pool[i];
            if (!p.active) continue;

            const alpha = Math.max(0, p.life / p.maxLife);
            const size = p.radius * (0.5 + alpha * 0.5);

            ctx.globalAlpha = alpha * 0.85;
            ctx.fillStyle = p.color;
            ctx.shadowColor = p.color;
            ctx.shadowBlur = 4;

            ctx.beginPath();
            ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }

    clear() {
        for (let i = 0; i < this.pool.length; i++) {
            this.pool[i].active = false;
        }
    }

    _getInactive() {
        for (let i = 0; i < this.pool.length; i++) {
            if (!this.pool[i].active) return this.pool[i];
        }
        return null;
    }
}
