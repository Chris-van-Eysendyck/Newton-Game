/**
 * NEWTON - Educational Math Game
 * Copyright (c) 2025 Christophe van Eysendyck
 * Licensed under the MIT License
 *
 * The solar system, drawn at runtime. ROUTE runs from Neptunus in to the sun: eleven stops, so
 * ten flights, one for each sum of a table. The sizes are for the eye, not to scale.
 * The sun is always ahead, on the right, so that is the side the light comes from.
 */

export const ROUTE = Object.freeze([
    { id: 'neptunus', name: 'Neptunus', radius: 62, color: '#3f66e0', bands: ['#5b86f5', '#3152c4'] },
    { id: 'uranus', name: 'Uranus', radius: 62, color: '#8fdfe6', bands: ['#a8ecf0', '#7fd0da'] },
    { id: 'saturnus', name: 'Saturnus', radius: 64, color: '#e3c78a', bands: ['#f2dca8', '#c9a866', '#eed49a'], ring: true },
    { id: 'jupiter', name: 'Jupiter', radius: 82, color: '#d9a878', bands: ['#f0d9b8', '#b87a4c', '#f3e2c8', '#a96a42', '#ead0aa'], spot: '#c4502e' },
    { id: 'gordel', name: 'Asteroïdengordel', radius: 80, rocks: true },
    { id: 'mars', name: 'Mars', radius: 50, color: '#cf5b35', blotches: '#a3401f', cap: true },
    { id: 'maan', name: 'Maan', radius: 38, color: '#c9ccd4', craters: '#a2a6b2' },
    { id: 'aarde', name: 'Aarde', radius: 58, color: '#2f7fe0', blotches: '#3fae5a', cap: true, clouds: true },
    { id: 'venus', name: 'Venus', radius: 55, color: '#ecc777', bands: ['#f6dda0', '#d9a951'] },
    { id: 'mercurius', name: 'Mercurius', radius: 42, color: '#a8988a', craters: '#82746a' },
    { id: 'zon', name: 'De Zon', radius: 96, sun: true, color: '#ffc52e' },
].map(Object.freeze));

export const SUN_INDEX = ROUTE.length - 1;

/** Dot colours for the little map in the HUD. */
export const mapColor = body => parseInt((body.color ?? '#9a8f86').slice(1), 16);

/** Seeded per body, so a planet looks the same every time. */
function seeded(seed) {
    return () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
    };
}

function disc(ctx, x, y, r, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
}

function paintSphere(ctx, body, c, rnd) {
    const r = body.radius;
    ctx.save();
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = body.color;
    ctx.fillRect(c - r, c - r, r * 2, r * 2);

    if (body.bands) {
        const height = (r * 2) / (body.bands.length * 2);
        for (let i = 0; i < body.bands.length * 2; i++) {
            ctx.fillStyle = body.bands[i % body.bands.length];
            ctx.globalAlpha = 0.65;
            ctx.beginPath();
            ctx.ellipse(c, c - r + (i + 0.5) * height, r * 1.2, height * 0.42, 0, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
    }
    if (body.spot) {
        ctx.fillStyle = body.spot;
        ctx.beginPath();
        ctx.ellipse(c + r * 0.3, c + r * 0.35, r * 0.24, r * 0.13, 0, 0, Math.PI * 2);
        ctx.fill();
    }
    if (body.blotches) {
        for (let i = 0; i < 7; i++) {
            const x = c + (rnd() - 0.5) * r * 1.7;
            const y = c + (rnd() - 0.5) * r * 1.3;
            for (let j = 0; j < 5; j++) {
                disc(ctx, x + (rnd() - 0.5) * r * 0.45, y + (rnd() - 0.5) * r * 0.3, r * (0.1 + rnd() * 0.12), body.blotches);
            }
        }
    }
    if (body.craters) {
        for (let i = 0; i < 11; i++) {
            const x = c + (rnd() - 0.5) * r * 1.7;
            const y = c + (rnd() - 0.5) * r * 1.7;
            const size = r * (0.07 + rnd() * 0.13);
            disc(ctx, x, y, size, body.craters);
            disc(ctx, x - size * 0.2, y + size * 0.2, size * 0.7, 'rgba(255,255,255,0.15)');
        }
    }
    if (body.cap) {
        ctx.fillStyle = '#f4f8ff';
        ctx.beginPath();
        ctx.ellipse(c, c - r, r * 0.5, r * 0.2, 0, 0, Math.PI * 2);
        ctx.fill();
    }
    if (body.clouds) {
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        for (let i = 0; i < 6; i++) {
            ctx.beginPath();
            ctx.ellipse(c + (rnd() - 0.5) * r * 1.5, c + (rnd() - 0.5) * r * 1.4, r * (0.2 + rnd() * 0.25), r * 0.06, 0, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    // Day side toward the sun, night side away from it.
    const shadow = ctx.createRadialGradient(c + r * 0.45, c - r * 0.35, r * 0.1, c + r * 0.3, c - r * 0.2, r * 1.5);
    shadow.addColorStop(0, 'rgba(255,255,255,0.35)');
    shadow.addColorStop(0.35, 'rgba(255,255,255,0)');
    shadow.addColorStop(1, 'rgba(0,0,20,0.8)');
    ctx.fillStyle = shadow;
    ctx.fillRect(c - r, c - r, r * 2, r * 2);
    ctx.restore();
}

/** Half of Saturn's ring: the far half goes behind the planet, the near half in front. */
function paintRing(ctx, body, c, near) {
    [[1.95, 0.16, '#d8c08c'], [1.6, 0.12, '#b89a62']].forEach(([size, width, color]) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = body.radius * width;
        ctx.beginPath();
        ctx.ellipse(c, c, body.radius * size, body.radius * size * 0.26, -0.2, near ? 0 : Math.PI, near ? Math.PI : Math.PI * 2);
        ctx.stroke();
    });
}

function paintRocks(ctx, body, c, rnd) {
    for (let i = 0; i < 17; i++) {
        const angle = rnd() * Math.PI * 2;
        const far = Math.sqrt(rnd()) * body.radius * 1.15;
        const x = c + Math.cos(angle) * far;
        const y = c + Math.sin(angle) * far * 0.75;
        const size = 6 + rnd() * 15;
        const points = Array.from({ length: 8 }, (_, k) => {
            const a = (k / 8) * Math.PI * 2;
            const d = size * (0.75 + rnd() * 0.4);
            return [x + Math.cos(a) * d, y + Math.sin(a) * d];
        });
        const fill = ctx.createLinearGradient(x + size, y - size, x - size, y + size);
        fill.addColorStop(0, '#cbbba9');
        fill.addColorStop(1, '#4a4038');
        ctx.fillStyle = fill;
        ctx.beginPath();
        points.forEach(([px, py], k) => (k ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
        ctx.closePath();
        ctx.fill();
    }
}

function paintSun(ctx, body, c) {
    const r = body.radius;
    const glow = ctx.createRadialGradient(c, c, r * 0.8, c, c, c);
    glow.addColorStop(0, 'rgba(255,190,60,0.75)');
    glow.addColorStop(0.4, 'rgba(255,130,30,0.25)');
    glow.addColorStop(1, 'rgba(255,100,20,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, c * 2, c * 2);
    const surface = ctx.createRadialGradient(c, c, 0, c, c, r);
    surface.addColorStop(0, '#fffbe0');
    surface.addColorStop(0.55, '#ffd94a');
    surface.addColorStop(1, '#ff9a1f');
    disc(ctx, c, c, r, surface);
}

/** Half the width of a body's texture: room for the ring and the glow. */
const halfSize = body => Math.ceil(body.radius * (body.ring ? 2.15 : body.sun ? 1.7 : 1.4));

/** One stop of the route as an image. */
export function addBody(scene, x, y, index) {
    const body = ROUTE[index];
    const key = `body-${body.id}`;
    if (!scene.textures.exists(key)) {
        const c = halfSize(body);
        const texture = scene.textures.createCanvas(key, c * 2, c * 2);
        const ctx = texture.getContext();
        const rnd = seeded(1000 + index * 77);
        if (body.sun) paintSun(ctx, body, c);
        else if (body.rocks) paintRocks(ctx, body, c, rnd);
        else {
            if (body.ring) paintRing(ctx, body, c, false);
            paintSphere(ctx, body, c, rnd);
            if (body.ring) paintRing(ctx, body, c, true);
        }
        texture.refresh();
    }
    return scene.add.image(x, y, key);
}
