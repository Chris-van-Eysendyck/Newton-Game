/**
 * NEWTON - Educational Math Game
 * Copyright (c) 2025 Christophe van Eysendyck
 * Licensed under the MIT License
 *
 * The ships. Newton is the original pixel-art sprite; the others are drawn here at runtime,
 * in the paint the pilot chose (shipArt.js), so a new colour costs no image file.
 */

import { findItem } from '../../core/rewards.js';
import { FRAMES, SHIP_ART, artSize, rasterShip } from './shipArt.js';
import { hex, shade } from './textures.js';

/** Where the engine is, relative to the ship's centre: trails start here. */
export const ENGINE_OFFSET = { newton: -78, raket: -80, schotel: -76, bij: -84, pijl: -82, walvis: -124, kristal: -128 };
/** Where the gun is, relative to the ship's centre: lasers start here. */
export const NOSE_OFFSET = { newton: 70, raket: 88, schotel: 76, bij: 86, pijl: 56, walvis: 124, kristal: 134 };

/** The texture key for a ship in a paint, drawing it (all flame frames) the first time. Not for Newton. */
export function shipTexture(scene, shipId, paintId) {
    const key = `ship-${shipId}-${paintId}`;
    if (!scene.textures.exists(key)) {
        const art = artSize(shipId);
        const { pixel } = art;
        const width = art.width * pixel;
        const height = art.height * pixel;
        const texture = scene.textures.createCanvas(key, width * FRAMES, height);
        const ctx = texture.getContext();
        const paint = findItem('paint', paintId)?.color ?? null;
        for (let frame = 0; frame < FRAMES; frame++) {
            rasterShip(shipId, paint, frame).forEach((color, i) => {
                if (color === null) return;
                ctx.fillStyle = hex(color);
                ctx.fillRect(frame * width + (i % art.width) * pixel, Math.floor(i / art.width) * pixel, pixel, pixel);
            });
            texture.add(frame, 0, frame * width, 0, width, height);
        }
        texture.refresh();
        scene.anims.create({
            key,
            frames: Array.from({ length: FRAMES }, (_, frame) => ({ key, frame })),
            frameRate: 12,
            repeat: -1,
        });
    }
    return key;
}

/** Light tint for the Newton sprite: a full-strength tint would turn the pixel art muddy. */
export function newtonTint(paintId) {
    const paint = findItem('paint', paintId);
    return paint?.color ? shade(paint.color, 0.45) : null;
}

export function ensureNewtonAnim(scene) {
    if (!scene.anims.exists('fly')) {
        scene.anims.create({
            key: 'fly',
            frames: scene.anims.generateFrameNumbers('ship', { start: 0, end: 2 }),
            frameRate: 15,
            repeat: -1,
        });
    }
}

/**
 * A ship as a game object.
 * @param {{ ship: string, paint: string }} look  ids from the hangar
 */
export function addShip(scene, x, y, look) {
    const shipId = SHIP_ART[look.ship] ? look.ship : 'newton';
    let sprite;
    if (shipId === 'newton') {
        ensureNewtonAnim(scene);
        sprite = scene.add.sprite(x, y, 'ship').play('fly');
        const tint = newtonTint(look.paint);
        if (tint !== null) sprite.setTint(tint);
    } else {
        const key = shipTexture(scene, shipId, look.paint);
        sprite = scene.add.sprite(x, y, key, 0).play(key);
    }
    sprite.shipId = shipId;
    return sprite;
}

/** The Newton sprite must be loaded by the scene; everything else is drawn. */
export function preloadShips(scene) {
    if (!scene.textures.exists('ship')) {
        scene.load.spritesheet('ship', 'assets/spaceship.png', { frameWidth: 176, frameHeight: 96 });
    }
}

/** A little loop-the-loop: for tapping the ship on menus, never during a sum. */
export function barrelRoll(scene, sprite) {
    if (sprite.rolling) return;
    sprite.rolling = true;
    const baseScale = sprite.scaleY;
    scene.tweens.add({
        targets: sprite,
        scaleY: { from: baseScale, to: -baseScale },
        duration: 260,
        yoyo: true,
        repeat: 1,
        ease: 'Sine.easeInOut',
        onComplete: () => {
            sprite.scaleY = baseScale;
            sprite.rolling = false;
        },
    });
}
