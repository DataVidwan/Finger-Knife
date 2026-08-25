// utils.js — Math helpers and utilities

export function lerp(a, b, t) {
    return a + (b - a) * t;
}

export function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
}

export function distance(x1, y1, x2, y2) {
    return Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
}

export function randomRange(min, max) {
    return min + Math.random() * (max - min);
}

export function randomInt(min, max) {
    return Math.floor(min + Math.random() * (max - min + 1));
}

export function randomChoice(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

export function pointToSegmentDistanceSq(px, py, ax, ay, bx, by) {
    const dx = bx - ax;
    const dy = by - ay;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) {
        const ddx = px - ax;
        const ddy = py - ay;
        return ddx * ddx + ddy * ddy;
    }
    let t = ((px - ax) * dx + (py - ay) * dy) / lenSq;
    t = clamp(t, 0, 1);
    const closestX = ax + t * dx;
    const closestY = ay + t * dy;
    const cdx = px - closestX;
    const cdy = py - closestY;
    return cdx * cdx + cdy * cdy;
}

export function formatScore(score) {
    return String(score).padStart(5, '0');
}

export function hslToRgbString(h, s, l) {
    s /= 100;
    l /= 100;
    const a = s * Math.min(l, 1 - l);
    const f = (n) => {
        const k = (n + h / 30) % 12;
        return l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    };
    const r = Math.round(f(0) * 255);
    const g = Math.round(f(8) * 255);
    const b = Math.round(f(4) * 255);
    return `rgb(${r},${g},${b})`;
}
