/**
 * NEWTON - Educational Math Game
 * Copyright (c) 2025 Christophe van Eysendyck
 * Licensed under the MIT License
 *
 * Small textures drawn at runtime: particles, parallax star layers. No image files needed,
 * and they are generated once per game, whichever scene asks first.
 */

export const FONT = '"Arial Black", "Arial Bold", Arial, sans-serif';
export const FONT_PLAIN = 'Arial, sans-serif';

/** Mix a colour toward white (amount > 0) or black (amount < 0). amount in -1…1. */
export function shade(color, amount) {
    const r = (color >> 16) & 255;
    const g = (color >> 8) & 255;
    const b = color & 255;
    const target = amount > 0 ? 255 : 0;
    const t = Math.abs(amount);
    const mix = c => Math.round(c + (target - c) * t);
    return (mix(r) << 16) | (mix(g) << 8) | mix(b);
}

export const hex = color => `#${color.toString(16).padStart(6, '0')}`;

/** Points of an n-pointed star, for Graphics.fillPoints. */
export function starPoints(cx, cy, outer, inner, points = 5, rotation = -Math.PI / 2) {
    const result = [];
    for (let i = 0; i < points * 2; i++) {
        const radius = i % 2 === 0 ? outer : inner;
        const angle = rotation + (i * Math.PI) / points;
        result.push({ x: cx + Math.cos(angle) * radius, y: cy + Math.sin(angle) * radius });
    }
    return result;
}

function draw(scene, key, width, height, paint) {
    if (scene.textures.exists(key)) return;
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    paint(g);
    g.generateTexture(key, width, height);
    g.destroy();
}

/** Seeded so the star layers look the same every time. */
function seeded(seed) {
    return () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
    };
}

export function ensureFxTextures(scene) {
    // Soft round particle: concentric circles, brighter toward the middle.
    draw(scene, 'fx-dot', 32, 32, g => {
        for (let r = 16; r > 0; r -= 2) {
            g.fillStyle(0xffffff, 0.08 + (1 - r / 16) * 0.5);
            g.fillCircle(16, 16, r);
        }
    });
    draw(scene, 'fx-star', 32, 32, g => {
        g.fillStyle(0xffffff, 1);
        g.fillPoints(starPoints(16, 16, 15, 6.5), true);
    });
    draw(scene, 'fx-ring', 64, 64, g => {
        g.lineStyle(5, 0xffffff, 1);
        g.strokeCircle(32, 32, 28);
    });
    draw(scene, 'fx-square', 10, 10, g => {
        g.fillStyle(0xffffff, 1);
        g.fillRect(0, 0, 10, 10);
    });
    // A jagged splinter of hull, or ice.
    draw(scene, 'fx-shard', 24, 24, g => {
        g.fillStyle(0xffffff, 1);
        g.fillPoints([{ x: 2, y: 9 }, { x: 14, y: 3 }, { x: 22, y: 14 }, { x: 9, y: 19 }], true);
    });
    // A streak of light, pointing right.
    draw(scene, 'fx-streak', 64, 8, g => {
        g.fillStyle(0xffffff, 0.35);
        g.fillEllipse(32, 4, 64, 7);
        g.fillStyle(0xffffff, 1);
        g.fillEllipse(32, 4, 48, 3);
    });
    // The star the child collects: gold with a highlight.
    draw(scene, 'star-coin', 48, 48, g => {
        g.fillStyle(0xb8860b, 1);
        g.fillPoints(starPoints(24, 25, 23, 10.5), true);
        g.fillStyle(0xffd23f, 1);
        g.fillPoints(starPoints(24, 24, 21, 9.5), true);
        g.fillStyle(0xfff3b0, 1);
        g.fillPoints(starPoints(21, 20, 8, 3.5), true);
    });

    // Parallax layers. Tiled, so they scroll forever.
    const layer = (key, count, sizes, seed) => draw(scene, key, 512, 512, g => {
        const rnd = seeded(seed);
        for (let i = 0; i < count; i++) {
            const size = sizes[Math.floor(rnd() * sizes.length)];
            g.fillStyle([0xffffff, 0xcfe8ff, 0xfff2c9, 0xbfd6ff][Math.floor(rnd() * 4)], 0.35 + rnd() * 0.65);
            g.fillCircle(rnd() * 512, rnd() * 512, size);
        }
    });
    layer('stars-mid', 70, [0.8, 1, 1.2], 11);
    layer('stars-near', 26, [1.4, 1.8, 2.2], 29);

    // A faint nebula band, to give the black some colour.
    draw(scene, 'nebula', 512, 256, g => {
        const rnd = seeded(5);
        for (let i = 0; i < 70; i++) {
            const color = [0x5b2a86, 0x1f4e8c, 0x2a7a8c, 0x86315b][i % 4];
            const radius = 20 + rnd() * 50;
            const x = rnd() * 512;
            // Stay clear of the top and bottom edge, and wrap left/right, so the tile has no seams.
            const y = 128 + (rnd() - 0.5) * (240 - radius * 2 - 16);
            g.fillStyle(color, 0.045);
            [x - 512, x, x + 512].forEach(cx => g.fillCircle(cx, y, radius));
        }
    });

    // A distant ringed planet for the background.
    draw(scene, 'planet-far', 220, 120, g => {
        const ring = from => Array.from({ length: 41 }, (_, i) => {
            const angle = from + (i / 40) * Math.PI;
            return { x: 110 + Math.cos(angle) * 100, y: 62 + Math.sin(angle) * 17 };
        });
        g.lineStyle(6, 0xd9c7ff, 0.55);
        g.strokePoints(ring(Math.PI), false);   // back half, behind the planet
        g.fillStyle(0x6b4fa8, 1);
        g.fillCircle(110, 60, 42);
        g.fillStyle(0x8a6bd1, 1);
        g.fillCircle(100, 50, 32);
        g.fillStyle(0xa58be6, 0.7);
        g.fillCircle(92, 42, 16);
        g.lineStyle(6, 0xd9c7ff, 0.8);
        g.strokePoints(ring(0), false);         // front half, over it
    });
}
