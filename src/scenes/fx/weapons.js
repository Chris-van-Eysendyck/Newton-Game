/**
 * NEWTON - Educational Math Game
 * Copyright (c) 2025 Christophe van Eysendyck
 * Licensed under the MIT License
 *
 * Lasers, explosions and engine trails, one function per item in the hangar catalogue.
 * `power` (the combo, capped) makes the same weapon a little bigger: the thing the child is
 * building should feel like it.
 */

import { ensureFxTextures } from './textures.js';

const ADD = Phaser.BlendModes.ADD;
const RAINBOW = [0xff4d4d, 0xff9f40, 0xffe14d, 0x5be37a, 0x4da6ff, 0xb06cff];

/** Colours for the hangar's item cards, so the icons match what the item does. */
export const ICON_COLORS = {
    laser: {
        straal: [0x66ff66], dubbel: [0xff5555], plasma: [0x55ddff], bliksem: [0xc9b6ff],
        sterren: [0xffd23f], regenboog: RAINBOW,
    },
    trail: {
        standaard: [0x99ddff, 0xffffff], vuur: [0xffee88, 0xffaa33, 0xff5522], ijs: [0xffffff, 0xaaf0ff],
        bellen: [0xaaddff], sterretjes: [0xffd23f, 0xffffff], regenboog: RAINBOW,
    },
    boom: {
        klassiek: [0xffff66, 0xff9933, 0xa0a0a0], confetti: [0xff4d4d, 0x4da6ff, 0xffe14d, 0x5be37a],
        ringen: [0x55ddff, 0xff66cc, 0xffe14d], pixels: [0x9a9a9a, 0x6fdd86, 0xdddddd],
        sterren: [0xffd23f, 0xfff3b0], vuurwerk: [0xff4d4d, 0x4da6ff, 0xffe14d, 0xff66cc],
    },
};

const clampPower = power => Math.max(0, Math.min(10, power));

function beam(scene, from, to, { color, core = 0xffffff, width = 6, glow = 18, duration = 110 }, onDone) {
    const angle = Math.atan2(to.y - from.y, to.x - from.x);
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const outer = scene.add.rectangle(from.x, from.y, 0, glow, color, 0.45).setOrigin(0, 0.5)
        .setRotation(angle).setBlendMode(ADD);
    const inner = scene.add.rectangle(from.x, from.y, 0, width, core, 1).setOrigin(0, 0.5).setRotation(angle);
    scene.tweens.add({
        targets: [outer, inner],
        width: length,
        duration,
        ease: 'Power2',
        onComplete: () => {
            onDone?.();
            scene.tweens.add({
                targets: [outer, inner],
                alpha: 0,
                scaleY: 0.2,
                duration: 160,
                onComplete: () => {
                    outer.destroy();
                    inner.destroy();
                },
            });
        },
    });
}

function muzzle(scene, at, color) {
    const flash = scene.add.image(at.x, at.y, 'fx-dot').setTint(color).setBlendMode(ADD).setScale(0.6);
    scene.tweens.add({ targets: flash, scale: 2.2, alpha: 0, duration: 180, onComplete: () => flash.destroy() });
}

function projectiles(scene, from, to, { count, gap, duration, make, spin = 0, arc = 0 }, onHit) {
    for (let i = 0; i < count; i++) {
        scene.time.delayedCall(i * gap, () => {
            const shot = make(i);
            shot.setPosition(from.x, from.y);
            const offset = arc ? (i - (count - 1) / 2) * arc : 0;
            scene.tweens.add({
                targets: shot,
                x: to.x,
                duration,
                ease: 'Quad.easeIn',
                onComplete: () => {
                    shot.destroy();
                    if (i === count - 1) onHit?.();
                    else {
                        const spark = scene.add.image(to.x, to.y, 'fx-dot').setBlendMode(ADD).setTint(shot.tintTopLeft);
                        scene.tweens.add({ targets: spark, scale: 2, alpha: 0, duration: 200, onComplete: () => spark.destroy() });
                    }
                },
            });
            scene.tweens.add({ targets: shot, y: { from: from.y + offset, to: to.y }, duration, ease: 'Sine.easeOut' });
            if (spin) scene.tweens.add({ targets: shot, angle: spin, duration });
        });
    }
}

const LASERS = {
    straal(scene, from, to, power, onHit) {
        muzzle(scene, from, 0x66ff66);
        beam(scene, from, to, { color: 0x66ff66, width: 5 + power * 0.6, glow: 16 + power * 2 }, onHit);
    },
    dubbel(scene, from, to, power, onHit) {
        muzzle(scene, from, 0xff5555);
        const style = { color: 0xff5555, core: 0xffdddd, width: 4 + power * 0.4, glow: 12 + power };
        beam(scene, { x: from.x - 10, y: from.y - 16 }, to, style);
        beam(scene, { x: from.x - 10, y: from.y + 16 }, to, style, onHit);
    },
    plasma(scene, from, to, power, onHit) {
        muzzle(scene, from, 0x55ddff);
        projectiles(scene, from, to, {
            count: 3,
            gap: 70,
            duration: 170,
            make: () => scene.add.image(0, 0, 'fx-dot').setTint(0x55ddff).setBlendMode(ADD).setScale(1.3 + power * 0.08),
        }, onHit);
    },
    bliksem(scene, from, to, power, onHit) {
        muzzle(scene, from, 0xc9b6ff);
        const g = scene.add.graphics().setBlendMode(ADD);
        const strike = () => {
            g.clear();
            const points = [from];
            const steps = 9;
            for (let i = 1; i < steps; i++) {
                points.push({
                    x: from.x + ((to.x - from.x) * i) / steps,
                    y: from.y + ((to.y - from.y) * i) / steps + Phaser.Math.Between(-22, 22),
                });
            }
            points.push(to);
            g.lineStyle(10 + power, 0x8c6bff, 0.35);
            g.strokePoints(points);
            g.lineStyle(3 + power * 0.3, 0xffffff, 1);
            g.strokePoints(points);
        };
        strike();
        scene.time.addEvent({ delay: 45, repeat: 3, callback: strike });
        scene.time.delayedCall(60, () => onHit?.());
        scene.time.delayedCall(220, () => scene.tweens.add({ targets: g, alpha: 0, duration: 120, onComplete: () => g.destroy() }));
    },
    sterren(scene, from, to, power, onHit) {
        muzzle(scene, from, 0xffd23f);
        projectiles(scene, from, to, {
            count: 3,
            gap: 60,
            duration: 220,
            spin: 360,
            arc: 26,
            make: () => scene.add.image(0, 0, 'fx-star').setTint(0xffd23f).setScale(0.9 + power * 0.05),
        }, onHit);
    },
    regenboog(scene, from, to, power, onHit) {
        muzzle(scene, from, 0xffffff);
        RAINBOW.forEach((color, i) => {
            const y = from.y + (i - 2.5) * (3 + power * 0.2);
            beam(scene, { x: from.x, y }, { x: to.x, y: to.y + (i - 2.5) * 2 },
                { color, core: color, width: 3 + power * 0.2, glow: 8, duration: 130 },
                i === RAINBOW.length - 1 ? onHit : null);
        });
    },
};

/**
 * Fire a laser. `onHit` runs once, when it reaches the target.
 * @param {string} id  laser id from the catalogue
 */
export function fireLaser(scene, id, from, to, { power = 0, onHit } = {}) {
    ensureFxTextures(scene);
    (LASERS[id] ?? LASERS.straal)(scene, from, to, clampPower(power), onHit);
}

// ----------------------------------------------------------------------
// Explosions
// ----------------------------------------------------------------------

function burst(scene, x, y, texture, config, count) {
    const emitter = scene.add.particles(x, y, texture, { emitting: false, ...config });
    emitter.explode(count);
    const life = typeof config.lifespan === 'number' ? config.lifespan : config.lifespan?.max ?? 1000;
    scene.time.delayedCall(life + 200, () => emitter.destroy());
    return emitter;
}

function flash(scene, x, y, color, scale = 3) {
    const glow = scene.add.image(x, y, 'fx-dot').setTint(color).setBlendMode(ADD).setScale(1);
    scene.tweens.add({ targets: glow, scale: scale * 2, alpha: 0, duration: 380, onComplete: () => glow.destroy() });
}

const BOOMS = {
    klassiek(scene, x, y, power) {
        flash(scene, x, y, 0xffff66, 3 + power * 0.2);
        burst(scene, x, y, 'fx-dot', {
            speed: { min: 120, max: 340 }, lifespan: 700, scale: { start: 1.1, end: 0 },
            tint: [0x8a8a8a, 0xa0a0a0, 0xff9933, 0xffcc55],
        }, 22 + power * 2);
        burst(scene, x, y, 'fx-dot', {
            speed: { min: 20, max: 80 }, lifespan: 900, scale: { start: 2, end: 3 }, alpha: { start: 0.35, end: 0 },
            tint: 0x777777,
        }, 6);
    },
    confetti(scene, x, y, power) {
        flash(scene, x, y, 0xffffff, 2);
        burst(scene, x, y, 'fx-square', {
            speed: { min: 180, max: 420 }, lifespan: 1300, gravityY: 420, rotate: { min: 0, max: 360 },
            scale: { start: 1.2, end: 0.6 }, tint: ICON_COLORS.boom.confetti,
        }, 40 + power * 3);
    },
    ringen(scene, x, y, power) {
        ICON_COLORS.boom.ringen.forEach((color, i) => {
            scene.time.delayedCall(i * 90, () => {
                const ring = scene.add.image(x, y, 'fx-ring').setTint(color).setBlendMode(ADD).setScale(0.3);
                scene.tweens.add({ targets: ring, scale: 2.6 + power * 0.15, alpha: 0, duration: 600, onComplete: () => ring.destroy() });
            });
        });
        flash(scene, x, y, 0x99eeff, 2.5);
    },
    pixels(scene, x, y, power) {
        burst(scene, x, y, 'fx-square', {
            speed: { min: 100, max: 300 }, lifespan: 800, scale: { start: 2, end: 2 }, alpha: { start: 1, end: 0 },
            tint: ICON_COLORS.boom.pixels,
        }, 26 + power * 2);
    },
    sterren(scene, x, y, power) {
        flash(scene, x, y, 0xffe680, 2.5);
        burst(scene, x, y, 'fx-star', {
            speed: { min: 140, max: 320 }, lifespan: 1000, rotate: { min: 0, max: 360 },
            scale: { start: 1, end: 0.2 }, tint: ICON_COLORS.boom.sterren,
        }, 18 + power * 2);
    },
    vuurwerk(scene, x, y, power) {
        flash(scene, x, y, 0xffffff, 2);
        [[0, 0], [-60, -50], [60, -40], [0, -80]].forEach(([dx, dy], i) => {
            scene.time.delayedCall(i * 140, () => burst(scene, x + dx, y + dy, 'fx-dot', {
                speed: { min: 90, max: 200 }, lifespan: 900, gravityY: 120, scale: { start: 0.6, end: 0 },
                blendMode: 'ADD', tint: ICON_COLORS.boom.vuurwerk[i % 4],
            }, 24 + power));
        });
    },
};

/** Blow up whatever was at (x, y), in the pilot's chosen style. */
export function explode(scene, id, x, y, { power = 0 } = {}) {
    ensureFxTextures(scene);
    (BOOMS[id] ?? BOOMS.klassiek)(scene, x, y, clampPower(power));
}

// ----------------------------------------------------------------------
// Engine trails
// ----------------------------------------------------------------------

const TRAILS = {
    standaard: ['fx-dot', { speedX: { min: -260, max: -160 }, speedY: { min: -15, max: 15 }, lifespan: 320,
        scale: { start: 0.55, end: 0 }, alpha: { start: 0.9, end: 0 }, blendMode: 'ADD', frequency: 22,
        tint: ICON_COLORS.trail.standaard }],
    vuur: ['fx-dot', { speedX: { min: -300, max: -180 }, speedY: { min: -25, max: 25 }, lifespan: 420,
        scale: { start: 0.8, end: 0.1 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD', frequency: 14,
        tint: ICON_COLORS.trail.vuur }],
    ijs: ['fx-star', { speedX: { min: -220, max: -140 }, speedY: { min: -30, max: 30 }, lifespan: 650,
        scale: { start: 0.35, end: 0 }, rotate: { min: 0, max: 360 }, alpha: { start: 1, end: 0 }, frequency: 30,
        tint: ICON_COLORS.trail.ijs }],
    bellen: ['fx-ring', { speedX: { min: -120, max: -70 }, speedY: { min: -30, max: 10 }, lifespan: 1100,
        scale: { start: 0.12, end: 0.4 }, alpha: { start: 0.9, end: 0 }, frequency: 90,
        tint: ICON_COLORS.trail.bellen }],
    sterretjes: ['fx-star', { speedX: { min: -240, max: -140 }, speedY: { min: -40, max: 40 }, lifespan: 750,
        scale: { start: 0.5, end: 0 }, rotate: { min: 0, max: 360 }, frequency: 35,
        tint: ICON_COLORS.trail.sterretjes }],
    regenboog: ['fx-dot', { speedX: { min: -260, max: -200 }, speedY: { min: -6, max: 6 }, lifespan: 520,
        scale: { start: 0.5, end: 0.25 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD', frequency: 8,
        tint: RAINBOW }],
};

/**
 * Attach an engine trail behind a ship. Returns the emitter; it follows the ship around.
 * @param {number} offsetX  engine position relative to the ship's centre (negative = behind)
 */
export function attachTrail(scene, ship, id, offsetX, scale = 1) {
    ensureFxTextures(scene);
    const [texture, config] = TRAILS[id] ?? TRAILS.standaard;
    const scaled = scale === 1 ? config : {
        ...config,
        scale: { start: config.scale.start * scale, end: config.scale.end * scale },
        speedX: { min: config.speedX.min * scale, max: config.speedX.max * scale },
    };
    const emitter = scene.add.particles(0, 0, texture, scaled);
    emitter.startFollow(ship, offsetX * scale, 0);
    emitter.setDepth((ship.depth ?? 0) - 1);
    return emitter;
}
