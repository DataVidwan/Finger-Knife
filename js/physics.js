// physics.js — Delta-time physics updates

import { CONFIG } from './config.js';

/**
 * Update position and velocity of a physics entity.
 * dt60 = deltaMs / 16.667 (normalized to 60fps)
 */
export function updateEntity(entity, dt60) {
    entity.vy += (entity.gravity || CONFIG.PHYSICS.gravity) * dt60;
    entity.x += entity.vx * dt60;
    entity.y += entity.vy * dt60;
    entity.rotation += (entity.rotationSpeed || 0) * dt60;
}

/**
 * Check if entity is below the canvas + margin.
 */
export function isOffScreenBottom(entity, canvasH, margin = 100) {
    return entity.y > canvasH + margin;
}

/**
 * Check if entity is fully off screen in any direction.
 */
export function isOffScreen(entity, canvasW, canvasH, margin = 150) {
    return (
        entity.x < -margin ||
        entity.x > canvasW + margin ||
        entity.y > canvasH + margin
    );
}
