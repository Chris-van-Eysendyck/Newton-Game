/**
 * NEWTON - Educational Math Game
 * Copyright (c) 2025 Christophe van Eysendyck
 * Licensed under the MIT License
 *
 * Pixel art for the ships that are not Newton. Pure JS, no Phaser: a ship is a list of hull
 * plates, lines and lights, rasterised on a small grid and shaded here, so it sits next to the
 * Newton sprite without looking like a sticker. All original designs.
 *
 * The keys are the catalogue ids (src/core/rewards.js). They are what a saved hangar holds,
 * so they stay even where the name on screen changed.
 */

import { shade } from './textures.js';

/** The art grid, and how many screen pixels one art pixel covers. */
export const ART_WIDTH = 90;
export const ART_HEIGHT = 50;
export const PIXEL = 2;
export const FRAMES = 3;

const METAL = 0x8b93a5;
const DARK = 0x363c4e;
const BLACK = 0x12141f;
const GLASS = 0x4fc3ff;
const RED = 0xff4a3d;
const AMBER = 0xffc247;
const FLAME = { blue: [0xffffff, 0x8ff0ff, 0x2a9dff], red: [0xffffff, 0xffb070, 0xff4a2a], violet: [0xffffff, 0xe0b0ff, 0x9a4dff] };

/** 'hull' is the paint the pilot chose; 'trim' is a darker shade of it. */
const part = (color, ...points) => ({ type: 'part', color, points });
const box = (color, x, y, w, h) => part(color, [x, y], [x + w, y], [x + w, y + h], [x, y + h]);
const line = (color, x0, y0, x1, y1) => ({ type: 'line', color, x0, y0, x1, y1 });
const dots = (color, ...points) => ({ type: 'dots', color, points });
const flame = (x, y, length, size, tone = 'blue') => ({ type: 'flame', x, y, length, size, tone });
const canopy = (...points) => [part(GLASS, ...points), line(0xd8f6ff, points[1][0], points[1][1] + 1, points[1][0] + 4, points[1][1] + 1)];

export const SHIP_ART = {
    // Valk: single-seat interceptor, long nose, swept wing.
    raket: { color: 0xb8403a, layers: [
        part('trim', [16, 22], [10, 8], [18, 8], [34, 21]),
        box(DARK, 12, 20, 10, 11),
        part('hull', [20, 21], [40, 19], [60, 21], [84, 25], [60, 29], [40, 31], [20, 29]),
        ...canopy([43, 20], [48, 16], [56, 17], [62, 22]),
        part(METAL, [28, 27], [50, 27], [30, 42], [20, 42]),
        box(DARK, 24, 40, 24, 3),
        box(METAL, 46, 41, 8, 1),
        line(0xf2e9d8, 36, 24, 58, 24),
        line('trim', 34, 21, 34, 29),
        dots(AMBER, [13, 9], [66, 25]),
        flame(11, 25, 10, 4),
    ] },

    // Kanonboot: armoured, blunt, a turret on top and a gun under the chin.
    schotel: { color: 0x66784a, layers: [
        box(DARK, 40, 9, 14, 7),
        box(METAL, 52, 11, 16, 2),
        box(DARK, 9, 17, 12, 8),
        box(DARK, 9, 28, 12, 8),
        part('hull', [19, 17], [30, 14], [62, 15], [78, 22], [80, 29], [70, 36], [30, 37], [19, 33]),
        part('trim', [28, 25], [58, 25], [64, 33], [34, 33]),
        ...canopy([62, 18], [66, 17], [75, 22], [66, 23]),
        box(DARK, 50, 36, 14, 5),
        box(METAL, 62, 38, 18, 2),
        line(BLACK, 40, 15, 40, 36),
        line(BLACK, 58, 15, 62, 24),
        dots(BLACK, [23, 20], [23, 30], [44, 22], [54, 22], [44, 34]),
        dots(RED, [47, 11]),
        dots(AMBER, [32, 29], [36, 29], [40, 29]),
        flame(8, 21, 7, 3, 'red'),
        flame(8, 32, 7, 3, 'red'),
    ] },

    // Horzel: stubby attack fighter, one oversized engine, long cannon, two slanted tails.
    bij: { color: 0xd79a22, layers: [
        part(DARK, [30, 19], [20, 5], [28, 5], [44, 19]),
        part(DARK, [30, 31], [22, 43], [30, 43], [44, 31]),
        box(METAL, 12, 17, 18, 16),
        box(DARK, 9, 19, 5, 12),
        part('hull', [28, 18], [46, 15], [62, 19], [70, 25], [62, 31], [46, 34], [28, 32]),
        ...canopy([46, 17], [52, 14], [60, 18], [63, 22]),
        box(DARK, 44, 33, 14, 5),
        box(METAL, 56, 34, 28, 2),
        box(BLACK, 82, 33, 3, 4),
        line(BLACK, 33, 19, 39, 31),
        line(BLACK, 34, 19, 40, 31),
        line(BLACK, 38, 18, 44, 32),
        line(BLACK, 39, 18, 45, 32),
        line(BLACK, 18, 17, 18, 32),
        line(BLACK, 23, 17, 23, 32),
        dots(AMBER, [23, 6], [25, 41], [66, 25]),
        flame(8, 25, 8, 8),
    ] },

    // Dolk: flat black-ops needle with canards.
    pijl: { color: 0x41527c, layers: [
        part(DARK, [20, 23], [12, 11], [22, 11], [42, 23]),
        part('trim', [18, 27], [10, 38], [22, 38], [50, 27]),
        box(DARK, 11, 21, 10, 9),
        part('hull', [18, 20], [38, 19], [88, 25], [50, 30], [18, 30]),
        ...canopy([44, 21], [49, 18], [57, 20], [63, 23]),
        part(METAL, [60, 27], [68, 27], [62, 33], [58, 33]),
        line(BLACK, 22, 26, 66, 26),
        line(RED, 24, 23, 40, 23),
        dots(RED, [13, 12], [12, 37]),
        dots(0x9fd8ff, [72, 25], [76, 25]),
        flame(10, 25, 9, 5),
    ] },

    // Titan: a small capital ship, with a bridge tower and rows of lit windows.
    walvis: { color: 0x67748f, layers: [
        box(METAL, 26, 4, 1, 9),
        part('trim', [22, 19], [26, 12], [42, 12], [48, 19]),
        box(DARK, 8, 18, 8, 6),
        box(DARK, 8, 27, 8, 6),
        box(DARK, 8, 36, 8, 4),
        part('hull', [14, 18], [62, 18], [74, 21], [86, 27], [70, 30], [14, 30]),
        part('trim', [14, 29], [70, 29], [58, 40], [22, 40], [14, 36]),
        box(METAL, 62, 15, 9, 3),
        box(METAL, 69, 16, 10, 1),
        line(BLACK, 16, 24, 76, 24),
        line(BLACK, 46, 18, 46, 40),
        dots(0x9fd8ff, [29, 15], [32, 15], [35, 15], [38, 15], [41, 15]),
        dots(AMBER, [20, 27], [24, 27], [28, 27], [36, 27], [40, 27], [52, 27], [56, 27], [60, 27], [30, 34], [34, 34], [38, 34], [52, 34]),
        dots(RED, [26, 3]),
        flame(7, 21, 7, 3),
        flame(7, 30, 7, 3),
        flame(7, 38, 5, 2),
    ] },

    // Fantoom: two forward blades around a glowing core.
    kristal: { color: 0x6f4aa8, layers: [
        part('hull', [16, 20], [34, 10], [58, 5], [86, 11], [58, 13], [40, 19], [34, 24]),
        part('trim', [16, 30], [34, 40], [58, 45], [86, 39], [58, 37], [40, 31], [34, 26]),
        box(DARK, 10, 20, 10, 11),
        part(METAL, [18, 20], [38, 21], [52, 25], [38, 29], [18, 30]),
        ...canopy([36, 22], [39, 21], [47, 24], [39, 25]),
        box(0xe8c8ff, 53, 23, 5, 5),
        dots(0xffffff, [55, 25]),
        dots(0xc48cff, [50, 25], [61, 25], [55, 20], [55, 30]),
        line(0xc48cff, 36, 13, 72, 9),
        line(0xc48cff, 36, 37, 72, 41),
        dots(RED, [85, 11], [85, 39]),
        flame(9, 25, 9, 6, 'violet'),
    ] },
};

function inside(points, x, y) {
    let hit = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [xi, yi] = points[i];
        const [xj, yj] = points[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
    }
    return hit;
}

/**
 * One frame of a ship.
 * @param {string} id  ship id with art here
 * @param {number|null} paint  hull colour; null keeps the ship's own
 * @returns {(number|null)[]} ART_WIDTH × ART_HEIGHT colours, row by row; null is transparent
 */
export function rasterShip(id, paint = null, frame = 0) {
    const art = SHIP_ART[id];
    const hull = paint ?? art.color;
    const resolve = color => (color === 'hull' ? hull : color === 'trim' ? shade(hull, -0.3) : color);
    const pixels = new Array(ART_WIDTH * ART_HEIGHT).fill(null);
    const set = (x, y, color) => {
        if (x >= 0 && y >= 0 && x < ART_WIDTH && y < ART_HEIGHT) pixels[y * ART_WIDTH + x] = color;
    };

    for (const layer of art.layers) {
        if (layer.type === 'part') {
            const color = resolve(layer.color);
            const has = (x, y) => inside(layer.points, x + 0.5, y + 0.5);
            for (let y = 0; y < ART_HEIGHT; y++) {
                for (let x = 0; x < ART_WIDTH; x++) {
                    if (!has(x, y)) continue;
                    // Light from above: bright top edge, dark belly.
                    let light = 0;
                    if (!has(x, y - 1)) light = 0.4;
                    else if (!has(x, y - 2)) light = 0.18;
                    else if (!has(x, y + 1)) light = -0.45;
                    else if (!has(x, y + 3)) light = -0.22;
                    set(x, y, shade(color, light));
                }
            }
        } else if (layer.type === 'line') {
            const steps = Math.max(Math.abs(layer.x1 - layer.x0), Math.abs(layer.y1 - layer.y0), 1);
            for (let i = 0; i <= steps; i++) {
                set(Math.round(layer.x0 + ((layer.x1 - layer.x0) * i) / steps),
                    Math.round(layer.y0 + ((layer.y1 - layer.y0) * i) / steps), resolve(layer.color));
            }
        } else if (layer.type === 'dots') {
            layer.points.forEach(([x, y]) => set(x, y, resolve(layer.color)));
        }
    }

    // A one-pixel dark outline around the whole ship.
    const solid = pixels.slice();
    const filled = (x, y) => x >= 0 && y >= 0 && x < ART_WIDTH && y < ART_HEIGHT && solid[y * ART_WIDTH + x] !== null;
    for (let y = 0; y < ART_HEIGHT; y++) {
        for (let x = 0; x < ART_WIDTH; x++) {
            if (!filled(x, y) && (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1))) set(x, y, BLACK);
        }
    }

    // Engine flames go on last: they glow, so no outline. The length flickers per frame.
    for (const layer of art.layers.filter(entry => entry.type === 'flame')) {
        const colors = FLAME[layer.tone];
        const half = layer.size / 2;
        const length = layer.length - [0, 2, 1][frame % FRAMES];
        for (let i = 0; i < length; i++) {
            const reach = half * (1 - i / length);
            for (let y = Math.floor(layer.y - half); y <= layer.y + half; y++) {
                const off = Math.abs(y + 0.5 - layer.y - 0.5);
                if (off > reach) continue;
                const heat = i / length + off / (half + 1);
                set(layer.x - i, y, colors[heat < 0.45 ? 0 : heat < 0.9 ? 1 : 2]);
            }
        }
    }
    return pixels;
}
