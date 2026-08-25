// game.js — Timer-based game: slice as many fruits as you can in 60 seconds

import { CONFIG } from './config.js';
import { FRUIT_TYPES, renderFruit, renderFruitHalf, createFruitHalves } from './fruit.js';
import { Spawner } from './spawner.js';
import { ParticleSystem } from './particles.js';
import { EffectsManager } from './effects.js';
import { updateEntity, isOffScreen } from './physics.js';
import { checkSliceCollision, getSwipeSpeed } from './collision.js';

export class Game {
    constructor(audio) {
        this.audio = audio;
        this.spawner = new Spawner();
        this.particles = new ParticleSystem();
        this.effects = new EffectsManager();
        this.reset();
    }

    reset() {
        this.score = 0;
        this.comboCount = 0;
        this.bestCombo = 0;
        this.lastSliceTime = 0;
        this.fruitsSliced = 0;
        this.difficultyLevel = 1;
        this.currentDifficulty = CONFIG.DIFFICULTY[0];
        this.gameStartTime = 0;
        this.gameDuration = CONFIG.GAME.timerSeconds * 1000; // ms
        this.timeRemaining = CONFIG.GAME.timerSeconds; // seconds
        this.fruits = [];
        this.halves = [];
        this.spawner.reset();
        this.particles.clear();
        this.effects.clear();
        this.gameOver = false;
    }

    start(now) {
        this.reset();
        this.gameStartTime = now;
        this.spawner.setStartTime(now);
    }

    update(dt, now, bladeTrails, canvasW, canvasH) {
        if (this.gameOver) return 'GAME_OVER';

        const dt60 = dt / 16.667;

        // Update timer
        const elapsed = now - this.gameStartTime;
        this.timeRemaining = Math.max(0, CONFIG.GAME.timerSeconds - elapsed / 1000);

        // Time's up!
        if (this.timeRemaining <= 0) {
            this.gameOver = true;
            this.audio.play('gameOver');
            return 'GAME_OVER';
        }

        // Spawn new fruits (no bombs)
        const newFruits = this.spawner.update(now, this.currentDifficulty, canvasW, canvasH, this.score);
        for (const fruit of newFruits) {
            this.fruits.push(fruit);
        }

        // Update fruit physics
        const fadeZone = canvasH * 0.15;
        for (let i = 0; i < this.fruits.length; i++) {
            updateEntity(this.fruits[i], dt60);
            if (this.fruits[i].y < fadeZone) {
                this.fruits[i].opacity = Math.max(0, this.fruits[i].y / fadeZone);
            }
        }
        for (let i = 0; i < this.halves.length; i++) {
            updateEntity(this.halves[i], dt60);
            this.halves[i].opacity -= 0.012 * dt60;
        }

        // Check blade collisions (fruits only)
        this._checkCollisions(bladeTrails, now);

        // Remove off-screen entities
        this._cleanupEntities(canvasW, canvasH);

        // Update particles and effects
        this.particles.update(dt);
        this.effects.update(dt);

        // Check difficulty progression
        this._checkDifficulty();

        return 'PLAYING';
    }

    _checkCollisions(bladeTrails, now) {
        for (const trail of bladeTrails) {
            if (trail.length < 2) continue;

            const curr = trail[trail.length - 1];
            const prev = trail[trail.length - 2];
            const speed = getSwipeSpeed(prev.x, prev.y, curr.x, curr.y);

            for (let i = 0; i < this.fruits.length; i++) {
                const fruit = this.fruits[i];
                if (fruit.sliced) continue;

                if (checkSliceCollision(prev.x, prev.y, curr.x, curr.y,
                    fruit.x, fruit.y, fruit.radius, speed)) {
                    this._sliceFruit(fruit, now, prev, curr);
                }
            }
        }
    }

    _sliceFruit(fruit, now, prev, curr) {
        fruit.sliced = true;
        this.fruitsSliced++;

        const ft = FRUIT_TYPES[fruit.type];
        if (!ft) return;

        // Combo
        if (now - this.lastSliceTime < CONFIG.GAME.comboWindowMs) {
            this.comboCount++;
        } else {
            this.comboCount = 1;
        }
        this.lastSliceTime = now;
        if (this.comboCount > this.bestCombo) this.bestCombo = this.comboCount;

        // Score
        const baseScore = ft.score;
        const comboIndex = Math.min(this.comboCount, CONFIG.GAME.comboBonus.length - 1);
        const comboBonus = this.comboCount >= 2 ? CONFIG.GAME.comboBonus[comboIndex] : 0;
        this.score += baseScore + comboBonus;

        // Create halves
        const halves = createFruitHalves(fruit);
        this.halves.push(...halves);

        // Particles — burst of juice matching fruit color
        const particleCount = ft.isRare ? 30 : CONFIG.PARTICLES.juiceCount;
        const intensity = ft.isRare ? 1.8 : 1.2;
        this.particles.emit(fruit.x, fruit.y, ft.particleColors, particleCount, intensity);

        // Directional juice splash along swipe direction
        const dirX = curr.x - prev.x;
        const dirY = curr.y - prev.y;
        this.particles.emitDirectional(fruit.x, fruit.y, ft.particleColors, 6, dirX, dirY);

        // Slice flash
        const angle = Math.atan2(curr.y - prev.y, curr.x - prev.x);
        this.effects.addSliceFlash(fruit.x, fruit.y, angle);

        // Juice splash ring
        const juiceColor = ft.innerColor || ft.particleColors[0];
        this.effects.addJuiceSplash(fruit.x, fruit.y, juiceColor);

        // Small screen shake
        this.effects.addScreenShake(2, 80);

        // Floating text
        const scoreText = '+' + (baseScore + comboBonus);
        const scoreColor = ft.isRare ? '#ffd740' : '#ffffff';
        const fontSize = ft.isRare ? 26 : 20;
        this.effects.addFloatingText(scoreText, fruit.x, fruit.y - fruit.radius, scoreColor, fontSize);

        // Sound
        if (ft.isRare) {
            this.audio.play('rare');
        } else {
            this.audio.play('slice');
        }

        // Combo sound
        if (this.comboCount >= 2) {
            this.audio.play('combo');
        }

        // Bigger screen shake for big combos
        if (this.comboCount >= 4) {
            this.effects.addScreenShake(5, 180);
        }
    }

    _cleanupEntities(canvasW, canvasH) {
        // Remove fruits that exit the top (no penalty — just gone)
        for (let i = this.fruits.length - 1; i >= 0; i--) {
            if (this.fruits[i].y < -this.fruits[i].radius - 50) {
                this.fruits.splice(i, 1);
            }
        }

        // Remove halves when off-screen or faded out
        for (let i = this.halves.length - 1; i >= 0; i--) {
            const half = this.halves[i];
            if (isOffScreen(half, canvasW, canvasH) || half.opacity <= 0) {
                this.halves.splice(i, 1);
            }
        }
    }

    _checkDifficulty() {
        const levels = CONFIG.DIFFICULTY;
        let newLevel = this.currentDifficulty;

        for (let i = levels.length - 1; i >= 0; i--) {
            if (this.score >= levels[i].scoreThreshold) {
                newLevel = levels[i];
                break;
            }
        }

        if (newLevel.level !== this.difficultyLevel) {
            this.difficultyLevel = newLevel.level;
            this.currentDifficulty = newLevel;
            this.audio.play('levelUp');
            return newLevel.level;
        }
        return null;
    }

    getDifficultyLevel() {
        return this.difficultyLevel;
    }

    getTimeRemaining() {
        return this.timeRemaining;
    }

    getComboState() {
        return {
            count: this.comboCount,
            active: (performance.now() - this.lastSliceTime) < CONFIG.GAME.comboWindowMs && this.comboCount >= 2,
        };
    }

    render(ctx, canvasW, canvasH) {
        const shake = this.effects.getShakeOffset();
        if (shake.x !== 0 || shake.y !== 0) {
            ctx.save();
            ctx.translate(shake.x, shake.y);
        }

        // Render fruits
        for (const fruit of this.fruits) {
            if (!fruit.sliced) {
                renderFruit(ctx, fruit);
            }
        }

        // Render halves
        for (const half of this.halves) {
            renderFruitHalf(ctx, half);
        }

        // Render particles
        this.particles.render(ctx);

        // Render effects
        this.effects.render(ctx, canvasW, canvasH);

        if (shake.x !== 0 || shake.y !== 0) {
            ctx.restore();
        }
    }

    getStats() {
        const highScore = parseInt(localStorage.getItem('gestureSlice_highScore') || '0', 10);
        const isNewHighScore = this.score > highScore;

        if (isNewHighScore) {
            localStorage.setItem('gestureSlice_highScore', String(this.score));
        }

        return {
            score: this.score,
            bestCombo: this.bestCombo,
            fruitsSliced: this.fruitsSliced,
            isNewHighScore: isNewHighScore,
        };
    }
}
