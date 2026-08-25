// spawner.js — Wave timing and composition (fruits only, no bombs)

import { CONFIG } from './config.js';
import { randomInt } from './utils.js';
import { createFruit } from './fruit.js';

export class Spawner {
    constructor() {
        this.lastSpawnTime = 0;
        this.firstSpawn = true;
    }

    update(now, difficulty, canvasW, canvasH, score) {
        if (this.firstSpawn) {
            const delay = CONFIG.DEMO_MODE
                ? CONFIG.DEMO.firstSpawnDelayMs
                : CONFIG.GAME.baseSpawnIntervalMs * 0.5;

            if (now - this.lastSpawnTime < delay) return [];
            this.firstSpawn = false;
        }

        const jitter = (Math.random() - 0.5) * 400;
        const interval = difficulty.spawnInterval + jitter;

        if (now - this.lastSpawnTime < interval) return [];

        this.lastSpawnTime = now;

        const fruits = [];
        const count = randomInt(difficulty.minFruits, difficulty.maxFruits);
        const rareProbability = CONFIG.DEMO_MODE
            ? CONFIG.DEMO.rareFruitProbability
            : CONFIG.GAME.rareFruitProbability;

        for (let i = 0; i < count; i++) {
            if (Math.random() < rareProbability) {
                fruits.push(createFruit(canvasW, canvasH, difficulty.speedMult, 'pineapple'));
            } else {
                fruits.push(createFruit(canvasW, canvasH, difficulty.speedMult));
            }
        }

        return fruits;
    }

    reset() {
        this.lastSpawnTime = 0;
        this.firstSpawn = true;
    }

    setStartTime(time) {
        this.lastSpawnTime = time;
    }
}
