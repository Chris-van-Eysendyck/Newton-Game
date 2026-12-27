/**
 * NEWTON - Educational Math Game
 * Copyright (c) 2025 Christophe van Eysendyck
 * Licensed under the MIT License
 *
 * The ships. Newton is the original animated sprite; the others are images in assets/ships/,
 * sized here. A paint tints them, the same way it tints Newton.
 */

import { findItem } from '../../core/rewards.js';
import { shade } from './textures.js';

/** On-screen width of each image ship. The height follows from the file. */
const WIDTHS = { raket: 210, schotel: 190, bij: 195, pijl: 170, walvis: 260, kristal: 270 };

const half = Object.fromEntries(Object.entries(WIDTHS).map(([id, width]) => [id, width / 2]));

/** Where the engine is, relative to the ship's centre: trails start here. */
export const ENGINE_OFFSET = { newton: -78, ...Object.fromEntries(Object.entries(half).map(([id, x]) => [id, 8 - x])) };
/** Where the gun is, relative to the ship's centre: lasers start here. */
export const NOSE_OFFSET = { newton: 70, ...half };

/**
 * The texture key for an image ship, scaled to its size the first time. Baked into the texture
 * so that callers can keep using setScale relative to 1, as they do for Newton.
 */
function shipTexture(scene, shipId) {
    const key = `ship-${shipId}`;
    if (!scene.textures.exists(key)) {
        const image = scene.textures.get(`${key}-source`).getSourceImage();
        const width = WIDTHS[shipId];
        const height = Math.round((image.height * width) / image.width);
        const texture = scene.textures.createCanvas(key, width, height);
        const ctx = texture.getContext();
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(image, 0, 0, width, height);
        texture.refresh();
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
    const shipId = WIDTHS[look.ship] ? look.ship : 'newton';
    let sprite;
    if (shipId === 'newton') {
        ensureNewtonAnim(scene);
        sprite = scene.add.sprite(x, y, 'ship').play('fly');
        const tint = newtonTint(look.paint);
        if (tint !== null) sprite.setTint(tint);
    } else {
        sprite = scene.add.image(x, y, shipTexture(scene, shipId));
        const paint = newtonTint(look.paint);
        if (paint !== null) sprite.setTint(paint);
    }
    sprite.shipId = shipId;
    return sprite;
}

/** Every scene that shows a ship loads them here. */
export function preloadShips(scene) {
    if (!scene.textures.exists('ship')) {
        scene.load.spritesheet('ship', 'assets/spaceship.png', { frameWidth: 176, frameHeight: 96 });
    }
    for (const id of Object.keys(WIDTHS)) {
        if (!scene.textures.exists(`ship-${id}-source`)) scene.load.image(`ship-${id}-source`, `assets/ships/${id}.png`);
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
