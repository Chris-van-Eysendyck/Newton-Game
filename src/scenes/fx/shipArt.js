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
export const ART_WIDTH = 180;
export const ART_HEIGHT = 100;
export const PIXEL = 1;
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
    // Valk: a 90s endurance racer turned spaceship. Low, long nose, bubble cockpit, big rear wing.
    raket: { color: 0xd01f24, shift: 8, width: 192, layers: [
        // rear wing on two struts
        box(DARK, 34, 30, 4, 16), box(DARK, 50, 30, 4, 16),
        part(BLACK, [18, 24], [60, 26], [62, 31], [20, 31]),
        part('trim', [14, 17], [22, 17], [26, 34], [16, 34]),
        // body: swelling over the rear haunches, falling away into a long nose
        part('hull', [24, 46], [34, 41], [60, 39], [80, 44], [98, 46], [126, 49], [154, 53], [172, 59], [175, 64], [166, 68], [24, 68]),
        // bubble cockpit
        part(0x16324f, [74, 44], [84, 34], [96, 31], [108, 34], [122, 48]),
        part(GLASS, [88, 35], [98, 33], [107, 36], [116, 46], [94, 43]),
        line(0xd8f6ff, 92, 35, 102, 35), line(BLACK, 100, 33, 104, 46),
        // white racing stripe along the flank and over the nose
        line(0xf4f1e8, 30, 52, 92, 52), line(0xf4f1e8, 30, 53, 92, 53), line(0xf4f1e8, 92, 52, 170, 61),
        line(0xf4f1e8, 92, 53, 170, 62),
        // side intake
        part(BLACK, [58, 56], [84, 56], [74, 65], [58, 65]),
        line(METAL, 61, 59, 79, 59), line(METAL, 61, 62, 75, 62),
        // number plate
        part(0xf4f1e8, [98, 53], [103, 50], [117, 50], [122, 55], [122, 63], [117, 67], [103, 67], [98, 62]),
        text(BLACK, '04', 103, 53, 2),
        // splitter, skirt, lamps
        box(BLACK, 40, 68, 110, 3), box(BLACK, 156, 69, 22, 2),
        part(0xffe680, [150, 55], [161, 58], [159, 61], [149, 59]),
        box(RED, 24, 48, 3, 6),
        // gloss along the shoulders, door and bonnet seams
        line(0xff8a80, 40, 45, 62, 43), line(0xff8a80, 62, 43, 96, 49), line(0xff8a80, 124, 53, 150, 56),
        line(BLACK, 92, 47, 90, 67), line(BLACK, 128, 51, 132, 67), ...vents(136, 56, 3, 4),
        // wheel arches with glowing hover rotors where the wheels would be
        ...[44, 140].flatMap(x => [
            part(BLACK, [x - 13, 68], [x - 10, 60], [x - 4, 57], [x + 4, 57], [x + 10, 60], [x + 13, 68], [x + 9, 76], [x - 9, 76]),
            part(METAL, [x - 6, 66], [x - 3, 63], [x + 3, 63], [x + 6, 66], [x + 6, 70], [x + 3, 73], [x - 3, 73], [x - 6, 70]),
            box(0x8ff0ff, x - 2, 66, 4, 4),
            line(0x2a9dff, x - 7, 78, x + 7, 78),
        ]),
        // two oversized engines
        slab(METAL, 14, 44, 18, 11), slab(METAL, 14, 58, 18, 11),
        box(DARK, 10, 43, 5, 13), box(DARK, 10, 57, 5, 13),
        line(AMBER, 28, 44, 28, 54), line(AMBER, 28, 58, 28, 68),
        flame(9, 49, 17, 11, 'red'),
        flame(9, 63, 17, 11, 'red'),
    ] },

    // Kanonboot: sand-coloured armoured brick with a twin turret, a chin gun and a missile rack.
    schotel: { color: 0x8c7a52, layers: [
        slab(DARK, 78, 18, 30, 12),
        box(METAL, 106, 20, 36, 3), box(METAL, 106, 26, 36, 3), box(DARK, 140, 19, 4, 5), box(DARK, 140, 25, 4, 5),
        slab(DARK, 16, 34, 24, 17), slab(DARK, 16, 56, 24, 17),
        box(METAL, 14, 33, 4, 19), box(METAL, 14, 55, 4, 19),
        plated('hull', [38, 34], [60, 28], [124, 29], [156, 42], [160, 58], [142, 72], [60, 74], [38, 66]),
        plated('trim', [56, 50], [114, 50], [126, 67], [68, 67]),
        part(GLASS, [126, 35], [134, 34], [152, 44], [134, 46]),
        line(DARK, 136, 36, 140, 45), line(0xd8f6ff, 129, 37, 134, 37),
        slab('trim', 58, 34, 34, 12), ...vents(64, 36, 8, 7),
        box(DARK, 102, 72, 28, 10), box(METAL, 128, 75, 36, 3), box(DARK, 162, 74, 4, 5),
        slab(DARK, 52, 73, 34, 12),
        ...[76, 80].flatMap(y => [box(BLACK, 80, y, 5, 3), dots(RED, [85, y + 1])]),
        ...Array.from({ length: 6 }, (_, i) =>
            part(i % 2 ? BLACK : 0xd9a520, [70 + i * 8, 68], [78 + i * 8, 68], [74 + i * 8, 73], [66 + i * 8, 73])),
        text(0xe8e2c8, '47', 98, 35, 2),
        rust(66, 62, 7, 4), rust(148, 62, 6, 4), rust(118, 32, 6, 2), rust(48, 40, 4, 4),
        box(METAL, 66, 14, 1, 15), dots(RED, [66, 13]),
        dots(AMBER, [96, 56], [102, 56], [108, 56]),
        flame(13, 42, 13, 12, 'red'),
        flame(13, 64, 13, 12, 'red'),
    ] },

    // Muskiet: olive twin-engine fighter. The far engine boom sits higher and further back.
    bij: { color: 0x68733a, layers: [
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

    // Sikkel: an egg-shaped grey pod with a needle tail, between two swept scythe blades with engines.
    pijl: { color: 0x858c9a, layers: [
        // scythe blades: thick at the engine, curving forward into a point
        plated('trim', [30, 16], [60, 7], [104, 4], [146, 11], [172, 30], [136, 18], [100, 15], [66, 20], [42, 27]),
        plated('trim', [30, 84], [60, 93], [104, 96], [146, 89], [172, 70], [136, 82], [100, 85], [66, 80], [42, 73]),
        line(RED, 62, 12, 130, 10), line(RED, 62, 88, 130, 90),
        // struts
        slab(DARK, 74, 16, 9, 22), slab(DARK, 74, 62, 9, 22),
        box(METAL, 72, 25, 13, 3), box(METAL, 72, 72, 13, 3),
        // blade engines
        slab(DARK, 26, 14, 22, 14), slab(DARK, 26, 72, 22, 14),
        box(METAL, 23, 13, 4, 16), box(METAL, 23, 71, 4, 16),
        // needle tail
        part(METAL, [10, 50], [70, 45], [70, 55]),
        box(METAL, 4, 50, 14, 1), dots(RED, [4, 50]),
        // pod
        plated('hull', [66, 43], [76, 35], [92, 31], [110, 32], [124, 38], [132, 46], [132, 54], [124, 62], [110, 68], [92, 69], [76, 65], [66, 57]),
        line(BLACK, 80, 35, 80, 65),
        // round window
        part(DARK, [102, 43], [108, 38], [118, 38], [126, 45], [126, 55], [118, 62], [108, 62], [102, 57]),
        part(GLASS, [106, 45], [110, 42], [117, 42], [122, 47], [122, 53], [117, 58], [110, 58], [106, 55]),
        line(0xd8f6ff, 109, 46, 115, 45), line(DARK, 114, 40, 114, 60), line(DARK, 104, 50, 124, 50),
        box(METAL, 130, 56, 14, 2),
        ...vents(84, 56, 4, 6),
        text(0xe8e2c8, '-7', 84, 41, 2),
        rust(94, 62, 5, 3),
        flame(22, 21, 14, 8),
        flame(22, 79, 14, 8),
    ] },

    // Mammoet: a very long bulk freighter. Containers on a spine, bridge at the front, big drive aft.
    walvis: { color: 0x4a505c, width: 260, layers: [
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

    // Slagschip: a space dreadnought with the lines of a WW2 battleship. Triple gun turrets,
    // a tall stepped bridge, a raked funnel, a bulbous bow and a red lower hull.
    kristal: { color: 0x687282, width: 280, height: 100, layers: [
        // stepped bridge tower, mast and range finder
        slab('trim', 124, 44, 46, 14),
        slab('hull', 132, 34, 30, 11), slab('hull', 137, 24, 22, 11), slab('hull', 141, 15, 14, 10),
        box(METAL, 130, 20, 36, 3), box(METAL, 136, 33, 30, 1), box(METAL, 139, 14, 18, 1),
        box(METAL, 147, 2, 2, 13), box(METAL, 141, 6, 14, 1),
        // funnel and aft mast
        plated('trim', [112, 56], [101, 31], [116, 31], [126, 56]),
        box(BLACK, 100, 27, 17, 5),
        line(METAL, 92, 56, 82, 25), line(METAL, 83, 31, 94, 31),
        // turrets: two forward (one raised), one aft
        ...[[178, 49, 1], [206, 56, 1], [60, 55, -1]].flatMap(([x, y, aim]) => [
            box(DARK, x + 5, y + 8, 16, 6),
            ...[0, 3, 6].map(dy => box(METAL, aim > 0 ? x + 22 : x - 24, y + 1 + dy, 28, 2)),
            plated('hull', [x, y + 9], [x + 4, y], [x + 22, y], [x + 27, y + 9]),
        ]),
        // hull and bulbous bow
        plated('hull', [22, 62], [120, 62], [200, 65], [274, 60], [262, 76], [30, 76], [22, 72]),
        plated(0x8e2f2a, [30, 75], [262, 75], [252, 82], [262, 84], [268, 88], [258, 91], [228, 87], [52, 88], [34, 82]),
        line(BLACK, 30, 75, 262, 75),
        ...Array.from({ length: 24 }, (_, i) => dots(AMBER, [46 + i * 9, 70])),
        // engines
        slab(DARK, 16, 64, 12, 10), slab(DARK, 20, 78, 16, 9),
        dots(0x9fd8ff, [144, 18], [147, 18], [150, 18], [140, 28], [144, 28], [148, 28], [152, 28], [136, 38], [141, 38], [146, 38], [151, 38], [156, 38]),
        text(0xe8e2c8, '704', 232, 66, 1),
        rust(96, 80, 9, 3), rust(204, 79, 7, 3), rust(70, 66, 4, 2),
        dots(RED, [147, 1], [273, 60]),
        flame(15, 69, 14, 10),
        flame(19, 82, 15, 9),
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
    const set = (column, y, color) => {
        const x = column + (art.shift ?? 0);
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
                if (pixels[y * width + x + (art.shift ?? 0)] == null) return;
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
            if (!filled(x, y) && (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1))) pixels[y * width + x] = BLACK;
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
