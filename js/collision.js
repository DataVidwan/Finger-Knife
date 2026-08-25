// collision.js — Line-segment vs circle collision for swipe detection

import { pointToSegmentDistanceSq } from './utils.js';
import { CONFIG } from './config.js';

/**
 * Check if a blade swipe (line segment from prev to curr) intersects an entity.
 * Also enforces a minimum swipe speed to prevent stationary-finger slicing.
 */
export function checkSliceCollision(prevX, prevY, currX, currY, entityX, entityY, entityRadius, speed) {
    if (speed < CONFIG.COLLISION.minimumSliceSpeed) return false;

    const distSq = pointToSegmentDistanceSq(entityX, entityY, prevX, prevY, currX, currY);
    return distSq <= entityRadius * entityRadius;
}

/**
 * Calculate swipe speed between two points.
 */
export function getSwipeSpeed(prevX, prevY, currX, currY) {
    const dx = currX - prevX;
    const dy = currY - prevY;
    return Math.sqrt(dx * dx + dy * dy);
}
