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

/** Colours for the hangar's item cards, so the icons match what the item does. */
export const ICON_COLORS = {
    laser: {
        straal: [0xff3b30], dubbel: [0x4dff6a], plasma: [0x55ddff], bliksem: [0xc9b6ff],
        sterren: [0xffa640], regenboog: [0x7a5cff],
    },
    trail: {
        standaard: [0x99ddff, 0xffffff], vuur: [0xffee88, 0xffaa33, 0xff5522], ijs: [0xffffff, 0xaaf0ff, 0x55bbff],
        bellen: [0x66ccff, 0xaee6ff], sterretjes: [0xffd23f, 0xff8a30, 0xffffff], regenboog: [0xffffff, 0x9fc4ff, 0x5b7cff],
    },
    boom: {
        klassiek: [0xffff66, 0xff9933, 0xa0a0a0], confetti: [0x9aa0ad, 0x6b7080, 0xc4cad6, 0xff8a30],
        ringen: [0x55ddff, 0x9fe8ff, 0x3b7bff], pixels: [0x66ffcc, 0x33ddaa, 0xccffee],
        sterren: [0xffffff, 0xaad4ff, 0xfff0c0], vuurwerk: [0xffdd55, 0xff7a2a, 0xff3b1f, 0xffffff],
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

/** Short, fast bolts of light, one after the other. */
function bolts(scene, from, to, { color, offsets, gap, width, power }, onHit) {
    const angle = Math.atan2(to.y - from.y, to.x - from.x);
    offsets.forEach((dy, i) => {
        scene.time.delayedCall(i * gap, () => {
            const start = { x: from.x, y: from.y + dy };
            const outer = scene.add.rectangle(start.x, start.y, 70, width * 2.6, color, 0.5).setRotation(angle).setBlendMode(ADD);
            const inner = scene.add.rectangle(start.x, start.y, 56, width, 0xffffff, 1).setRotation(angle);
            muzzle(scene, start, color);
            scene.tweens.add({
                targets: [outer, inner],
                x: to.x,
                y: to.y,
                duration: 150 + power,
                onComplete: () => {
                    outer.destroy();
                    inner.destroy();
                    if (i === offsets.length - 1) onHit?.();
                    else flash(scene, to.x, to.y, color, 1);
                },
            });
        });
    });
}

const LASERS = {
    straal(scene, from, to, power, onHit) {
        bolts(scene, from, to, { color: 0xff3b30, offsets: [0, 0], gap: 80, width: 5 + power * 0.4, power }, onHit);
    },
    dubbel(scene, from, to, power, onHit) {
        bolts(scene, from, to, { color: 0x4dff6a, offsets: [-16, 16, -16, 16], gap: 55, width: 4 + power * 0.4, power }, onHit);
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
    // Torpedo: two slow, heavy warheads with a smoke trail.
    sterren(scene, from, to, power, onHit) {
        muzzle(scene, from, 0xffa640);
        [-14, 14].forEach((dy, i) => {
            scene.time.delayedCall(i * 110, () => {
                const head = scene.add.image(from.x, from.y + dy, 'fx-dot').setTint(0xffa640).setBlendMode(ADD)
                    .setScale(1.2 + power * 0.06, 0.8);
                const smoke = scene.add.particles(0, 0, 'fx-dot', {
                    lifespan: 380, scale: { start: 0.5, end: 1 }, alpha: { start: 0.5, end: 0 }, tint: 0x8a8f9c,
                    speed: { min: 5, max: 30 }, frequency: 16,
                });
                smoke.startFollow(head, -14, 0);
                scene.tweens.add({ targets: head, y: to.y, duration: 340, ease: 'Sine.easeInOut' });
                scene.tweens.add({
                    targets: head,
                    x: to.x,
                    duration: 340,
                    ease: 'Cubic.easeIn',
                    onComplete: () => {
                        head.destroy();
                        smoke.stop();
                        scene.time.delayedCall(450, () => smoke.destroy());
                        if (i === 1) onHit?.();
                        else flash(scene, to.x, to.y, 0xffa640, 1.5);
                    },
                });
            });
        });
    },
    // Ion cannon: charge first, then one fat beam with rings running along it.
    regenboog(scene, from, to, power, onHit) {
        const charge = scene.add.image(from.x, from.y, 'fx-dot').setTint(0x7a5cff).setBlendMode(ADD).setScale(3.5);
        scene.tweens.add({
            targets: charge,
            scale: 1,
            duration: 160,
            onComplete: () => {
                charge.destroy();
                muzzle(scene, from, 0xb6a5ff);
                beam(scene, from, to, { color: 0x7a5cff, core: 0xe6f0ff, width: 10 + power * 0.8, glow: 34 + power * 2, duration: 140 }, onHit);
                [0, 1, 2].forEach(i => {
                    const ring = scene.add.image(from.x, from.y, 'fx-ring').setTint(0x9fc4ff).setBlendMode(ADD)
                        .setScale(0.2, 0.7);
                    scene.tweens.add({
                        targets: ring, x: to.x, y: to.y, alpha: 0.2, delay: i * 40, duration: 180,
                        onComplete: () => ring.destroy(),
                    });
                });
            },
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

/** Keeps a streak pointing the way it flies. The velocity is only known after the particle has left. */
const outward = {
    onEmit: () => 0,
    onUpdate: particle => Phaser.Math.RadToDeg(Math.atan2(particle.velocityY, particle.velocityX)),
};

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
    // Debris: tumbling hull shards and a short fireball.
    confetti(scene, x, y, power) {
        flash(scene, x, y, 0xffa640, 2.5);
        burst(scene, x, y, 'fx-shard', {
            speed: { min: 140, max: 420 }, lifespan: 1100, rotate: { start: 0, end: 540 },
            scale: { start: 1.2, end: 0.5 }, alpha: { start: 1, end: 0.2 }, tint: [0x9aa0ad, 0x6b7080, 0xc4cad6],
        }, 26 + power * 2);
        burst(scene, x, y, 'fx-dot', {
            speed: { min: 60, max: 220 }, lifespan: 550, scale: { start: 1.3, end: 0 }, blendMode: 'ADD',
            tint: [0xffdd55, 0xff7a2a],
        }, 20 + power);
    },
    // Shield break: one flat shockwave and two upright rings.
    ringen(scene, x, y, power) {
        flash(scene, x, y, 0x99eeff, 3);
        [[1, 1], [1.7, 0.35], [0.6, 1.4]].forEach(([wide, tall], i) => {
            const ring = scene.add.image(x, y, 'fx-ring').setTint(ICON_COLORS.boom.ringen[i]).setBlendMode(ADD)
                .setScale(0.3 * wide, 0.3 * tall);
            const size = 3 + power * 0.15;
            scene.tweens.add({
                targets: ring, scaleX: size * wide, scaleY: size * tall, alpha: 0, delay: i * 60, duration: 560,
                ease: 'Cubic.easeOut', onComplete: () => ring.destroy(),
            });
        });
        burst(scene, x, y, 'fx-streak', {
            speed: { min: 260, max: 460 }, lifespan: 380, scale: { start: 0.6, end: 0 }, blendMode: 'ADD',
            rotate: outward,
            tint: 0x9fe8ff,
        }, 14 + power);
    },
    // Disintegration: the target falls apart into glowing dust that drifts up.
    pixels(scene, x, y, power) {
        flash(scene, x, y, 0x66ffcc, 2);
        burst(scene, x, y, 'fx-square', {
            speed: { min: 20, max: 150 }, lifespan: 1100, gravityY: -90, scale: { start: 0.9, end: 0 },
            blendMode: 'ADD', tint: ICON_COLORS.boom.pixels,
        }, 70 + power * 4);
    },
    // Supernova: blinding core, then a wide ring and white-hot streaks.
    sterren(scene, x, y, power) {
        flash(scene, x, y, 0xffffff, 5 + power * 0.2);
        const ring = scene.add.image(x, y, 'fx-ring').setTint(0xaad4ff).setBlendMode(ADD).setScale(0.4);
        scene.tweens.add({ targets: ring, scale: 5, alpha: 0, duration: 750, ease: 'Quad.easeOut', onComplete: () => ring.destroy() });
        burst(scene, x, y, 'fx-streak', {
            speed: { min: 180, max: 520 }, lifespan: 700, scale: { start: 0.9, end: 0 }, blendMode: 'ADD',
            rotate: outward,
            tint: ICON_COLORS.boom.sterren,
        }, 30 + power * 2);
    },
    // Chain reaction: one blast sets off the next.
    vuurwerk(scene, x, y, power) {
        [[0, 0], [-45, -30], [40, 25], [50, -45], [-20, 40], [0, -10]].forEach(([dx, dy], i) => {
            scene.time.delayedCall(i * 110, () => {
                const big = i === 5 ? 1.8 : 1;
                flash(scene, x + dx, y + dy, 0xffaa33, 1.6 * big);
                burst(scene, x + dx, y + dy, 'fx-dot', {
                    speed: { min: 60, max: 220 * big }, lifespan: 600, scale: { start: 1.1 * big, end: 0 },
                    blendMode: 'ADD', tint: ICON_COLORS.boom.vuurwerk,
                }, 14 + power);
                burst(scene, x + dx, y + dy, 'fx-shard', {
                    speed: { min: 120, max: 300 }, lifespan: 700, rotate: { start: 0, end: 360 },
                    scale: { start: 0.8, end: 0.2 }, tint: 0x8a8f9c,
                }, 4);
            });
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
    ijs: ['fx-shard', { speedX: { min: -240, max: -150 }, speedY: { min: -25, max: 25 }, lifespan: 600,
        scale: { start: 0.55, end: 0 }, rotate: { min: 0, max: 360 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD',
        frequency: 22, tint: ICON_COLORS.trail.ijs }],
    bellen: ['fx-ring', { speedX: { min: -190, max: -190 }, speedY: { min: 0, max: 0 }, lifespan: 600,
        scale: { start: 0.22, end: 0.5 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD', frequency: 80,
        tint: ICON_COLORS.trail.bellen }],
    sterretjes: ['fx-streak', { speedX: { min: -380, max: -200 }, speedY: { min: -70, max: 70 }, lifespan: 450,
        scale: { start: 0.45, end: 0 }, blendMode: 'ADD', frequency: 16,
        tint: ICON_COLORS.trail.sterretjes }],
    regenboog: ['fx-streak', { speedX: { min: -620, max: -480 }, speedY: { min: -3, max: 3 }, lifespan: 340,
        scale: { start: 1.1, end: 0.4 }, alpha: { start: 0.9, end: 0 }, blendMode: 'ADD',
        emitZone: { type: 'random', source: { getRandomPoint: point => point.setTo(Math.random() * 30 - 15, Math.random() * 40 - 20) } },
        frequency: 34, tint: ICON_COLORS.trail.regenboog }],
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
