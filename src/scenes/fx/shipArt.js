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
/** Hull plating: panels of slightly different metal, seams, rivets and grain. */
const plated = (color, ...points) => ({ type: 'part', color, points, plates: true });
const slab = (color, x, y, w, h) => plated(color, [x, y], [x + w, y], [x + w, y + h], [x, y + h]);
const rust = (x, y, rx, ry = rx) => ({ type: 'rust', x, y, rx, ry });
const text = (color, value, x, y, scale = 1) => ({ type: 'text', color, value, x, y, scale });

// 3×5 letters, only the ones painted on a hull.
const FONT = {
    A: '010101111101101', C: '111100100100111', G: '111100101101111', O: '111101101101111',
    R: '110101110101101', M: '101111111101101', '-': '000000111000000', 7: '111001010010010',
    0: '111101101101111', 4: '101101111001001',
};
const RUST = [0x8a4524, 0xa85a2a, 0x6b341f, 0xc07438];

const vents = (x, y, count, height) => Array.from({ length: count }, (_, i) => line(BLACK, x + i * 3, y, x + i * 3, y + height));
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

    // Muskiet: olive twin-engine fighter. The far engine boom sits higher and further back.
    bij: { color: 0x68733a, width: 180, height: 100, pixel: 1, layers: [
        // far boom and its tail
        plated('trim', [20, 24], [14, 6], [28, 6], [46, 24]),
        slab('trim', 16, 23, 104, 11),
        part('trim', [118, 23], [134, 25], [140, 28], [134, 32], [118, 34]),
        box(DARK, 10, 21, 9, 15),
        line(BLACK, 122, 23, 122, 33),
        // wing root and struts
        plated('trim', [58, 33], [92, 33], [86, 52], [48, 52]),
        // cockpit pod
        plated('hull', [52, 38], [96, 34], [134, 40], [160, 47], [134, 54], [96, 57], [60, 54]),
        part(GLASS, [88, 35], [98, 25], [116, 25], [130, 33], [138, 41], [88, 38]),
        line(0xd8f6ff, 100, 28, 112, 28), line(0xd8f6ff, 101, 29, 106, 29),
        line(DARK, 100, 25, 98, 37), line(DARK, 115, 25, 120, 39), line(DARK, 88, 37, 137, 40),
        // nose guns
        box(DARK, 148, 48, 14, 3), box(METAL, 160, 49, 17, 1), box(METAL, 154, 52, 17, 1),
        // near boom, its engine and tail
        plated('hull', [20, 55], [12, 30], [28, 30], [52, 55]),
        slab('hull', 24, 54, 92, 17),
        part(METAL, [114, 54], [130, 56], [142, 62], [130, 69], [114, 71]),
        box(DARK, 141, 59, 3, 7), box(AMBER, 144, 61, 2, 3),
        slab(METAL, 12, 52, 14, 21),
        box(DARK, 8, 55, 5, 15),
        plated('trim', [18, 70], [10, 84], [22, 84], [44, 70]),
        line(BLACK, 66, 54, 66, 70), line(BLACK, 100, 54, 100, 70),
        ...vents(76, 57, 7, 9),
        line(AMBER, 104, 55, 104, 69), line(AMBER, 106, 55, 106, 69),
        line(0xe8e2c8, 30, 36, 40, 50),
        text(0xe8e2c8, '07', 36, 58, 2),
        rust(97, 67, 5, 2), rust(70, 52, 3, 2),
        dots(RED, [14, 30], [12, 83]),
        dots(AMBER, [16, 6]),
        flame(9, 28, 12, 9),
        flame(7, 62, 16, 12),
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

    // Mammoet: a very long bulk freighter. Containers on a spine, bridge at the front, big drive aft.
    walvis: { color: 0x4a505c, width: 260, height: 100, pixel: 1, layers: [
        // spine
        slab(DARK, 36, 45, 188, 12),
        // drive section
        slab('trim', 22, 26, 42, 50),
        part(DARK, [22, 30], [10, 24], [10, 46], [22, 42]),
        part(DARK, [22, 60], [10, 56], [10, 78], [22, 72]),
        box(METAL, 8, 24, 3, 23), box(METAL, 8, 56, 3, 23),
        slab('hull', 30, 33, 26, 36),
        ...vents(34, 40, 6, 22),
        line(AMBER, 59, 28, 59, 73),
        // three cargo holds
        slab('hull', 70, 24, 40, 44), slab('hull', 114, 24, 40, 44), slab('hull', 158, 24, 40, 44),
        ...[70, 114, 158].flatMap(x => [
            line(BLACK, x + 2, 31, x + 38, 31), line(BLACK, x + 2, 61, x + 38, 61),
            box(DARK, x + 4, 68, 6, 6), box(DARK, x + 30, 68, 6, 6),
            box(METAL, x + 8, 21, 24, 3),
        ]),
        text(0xffcc33, 'CARGO', 71, 39, 2),
        text(0xffcc33, 'MAM', 122, 39, 2),
        text(0xffcc33, '704', 166, 39, 2),
        ...[72, 116, 160].flatMap(x => Array.from({ length: 6 }, (_, i) =>
            part(i % 2 ? BLACK : 0xd9a520, [x + i * 6, 62], [x + i * 6 + 6, 62], [x + i * 6 + 3, 67], [x + i * 6 - 3, 67]))),
        // belly pipes and tanks
        box(METAL, 60, 76, 140, 2), box(DARK, 86, 74, 22, 8), box(DARK, 138, 74, 30, 8),
        // bridge and blunt nose
        plated('hull', [202, 34], [222, 30], [246, 40], [252, 52], [244, 66], [202, 70]),
        slab('trim', 208, 18, 24, 14),
        box(0x9fe8ff, 222, 21, 9, 3),
        box(METAL, 214, 5, 1, 13), box(METAL, 219, 10, 1, 8),
        dots(AMBER, [228, 46], [232, 46], [236, 46], [240, 46], [212, 25], [216, 25]),
        dots(RED, [214, 4], [250, 52], [24, 27]),
        rust(84, 55, 9, 5), rust(108, 30, 3, 5), rust(151, 58, 6, 4), rust(190, 29, 7, 3),
        rust(40, 70, 8, 3), rust(215, 63, 9, 4), rust(132, 26, 4, 2),
        flame(7, 35, 7, 20),
        flame(7, 67, 7, 20),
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

/** The art grid of a ship, and how many screen pixels one art pixel covers. */
export function artSize(id) {
    const { width = ART_WIDTH, height = ART_HEIGHT, pixel = PIXEL } = SHIP_ART[id];
    return { width, height, pixel };
}

/** Fixed noise in 0…1: the same ship looks the same every time. */
function noise(x, y) {
    let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

/** How much a plated pixel is lighter or darker than its paint. */
function plating(x, y) {
    const row = Math.floor(y / 9);
    const shifted = x + Math.floor(noise(row, 7) * 17);
    const column = Math.floor(shifted / 17);
    if (y % 9 === 0 || shifted % 17 === 0) return -0.3;
    const rivet = (y % 9 === 2 || y % 9 === 7) && (shifted % 17 === 2 || shifted % 17 === 15);
    if (rivet) return 0.3;
    const edge = y % 9 === 1 ? 0.12 : 0;
    return (noise(column, row) - 0.5) * 0.24 + (noise(x, y) - 0.5) * 0.1 + edge;
}

/**
 * One frame of a ship.
 * @param {string} id  ship id with art here
 * @param {number|null} paint  hull colour; null keeps the ship's own
 * @returns {(number|null)[]} width × height colours (see artSize), row by row; null is transparent
 */
export function rasterShip(id, paint = null, frame = 0) {
    const art = SHIP_ART[id];
    const hull = paint ?? art.color;
    const { width, height } = artSize(id);
    const resolve = color => (color === 'hull' ? hull : color === 'trim' ? shade(hull, -0.3) : color);
    const pixels = new Array(width * height).fill(null);
    const set = (x, y, color) => {
        if (x >= 0 && y >= 0 && x < width && y < height) pixels[y * width + x] = color;
    };

    for (const layer of art.layers) {
        if (layer.type === 'part') {
            const color = resolve(layer.color);
            const has = (x, y) => inside(layer.points, x + 0.5, y + 0.5);
            for (let y = 0; y < height; y++) {
                for (let x = 0; x < width; x++) {
                    if (!has(x, y)) continue;
                    // Light from above: bright top edge, dark belly.
                    let light = layer.plates ? plating(x, y) : 0;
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
        } else if (layer.type === 'text') {
            [...layer.value].forEach((letter, n) => {
                [...FONT[letter]].forEach((bit, i) => {
                    if (bit !== '1') return;
                    for (let dy = 0; dy < layer.scale * 1.5; dy++) {
                        for (let dx = 0; dx < layer.scale; dx++) {
                            set(layer.x + n * 4 * layer.scale + (i % 3) * layer.scale + dx,
                                layer.y + Math.floor(i / 3) * Math.floor(layer.scale * 1.5) + dy, layer.color);
                        }
                    }
                });
            });
        } else if (layer.type === 'rust') {
            // A ragged patch, with a few streaks running down from it. Only on painted hull.
            const stain = (x, y) => {
                if (pixels[y * width + x] == null) return;
                set(x, y, RUST[Math.floor(noise(x + 3, y + 11) * RUST.length)]);
            };
            for (let y = Math.max(0, layer.y - layer.ry); y < Math.min(height, layer.y + layer.ry * 3); y++) {
                for (let x = layer.x - layer.rx; x <= layer.x + layer.rx; x++) {
                    const reach = ((x - layer.x) / layer.rx) ** 2 + ((y - layer.y) / layer.ry) ** 2;
                    const streak = y > layer.y && noise(x, layer.y) > 0.75 && noise(x, y) > 0.3;
                    if (reach < noise(x, y) * 1.2 || streak) stain(x, y);
                }
            }
        }
    }

    // A one-pixel dark outline around the whole ship.
    const solid = pixels.slice();
    const filled = (x, y) => x >= 0 && y >= 0 && x < width && y < height && solid[y * width + x] !== null;
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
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
