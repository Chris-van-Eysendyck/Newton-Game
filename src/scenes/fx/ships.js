/**
 * NEWTON - Educational Math Game
 * Copyright (c) 2025 Christophe van Eysendyck
 * Licensed under the MIT License
 *
 * The ships. Newton is the original pixel-art sprite; the others are drawn here at runtime,
 * in the paint the pilot chose, so a new colour costs no image file. All original shapes.
 */

import { findItem } from '../../core/rewards.js';
import { shade, starPoints } from './textures.js';

const W = 180;
const H = 100;

/** Where the engine is, relative to the ship's centre: trails start here. */
export const ENGINE_OFFSET = { newton: -78, raket: -66, schotel: -62, bij: -72, pijl: -70, walvis: -82, kristal: -74 };
/** Where the gun is, relative to the ship's centre: lasers start here. */
export const NOSE_OFFSET = { newton: 70, raket: 76, schotel: 66, bij: 72, pijl: 80, walvis: 64, kristal: 80 };

const GLASS = 0x9fe8ff;

const SHIPS = {
    raket: { color: 0xe84545, paint(g, c) {
        g.fillStyle(shade(c, -0.35), 1);
        g.fillTriangle(42, 34, 74, 34, 30, 8);
        g.fillTriangle(42, 66, 74, 66, 30, 92);
        g.fillStyle(0x666677, 1);
        g.fillRect(16, 40, 16, 20);
        g.fillStyle(0xdde3ea, 1);
        g.fillRoundedRect(28, 32, 110, 36, 16);
        g.fillStyle(c, 1);
        g.fillTriangle(132, 32, 170, 50, 132, 68);
        g.fillRect(56, 32, 14, 36);
        g.fillStyle(shade(c, 0.35), 1);
        g.fillRect(56, 34, 14, 6);
        g.fillStyle(0xffffff, 0.45);
        g.fillRoundedRect(36, 36, 90, 7, 3);
        g.fillStyle(0xffffff, 1);
        g.fillCircle(106, 50, 12);
        g.fillStyle(GLASS, 1);
        g.fillCircle(106, 50, 9);
        g.fillStyle(0xffffff, 0.8);
        g.fillCircle(103, 47, 3);
    } },

    schotel: { color: 0x3cc7b4, paint(g, c) {
        g.fillStyle(GLASS, 0.9);
        g.fillCircle(90, 50, 30);
        g.fillStyle(0xffffff, 0.6);
        g.fillCircle(80, 38, 8);
        g.fillStyle(shade(c, -0.4), 1);
        g.fillEllipse(90, 66, 120, 26);
        g.fillStyle(c, 1);
        g.fillEllipse(90, 58, 170, 34);
        g.fillStyle(shade(c, 0.35), 1);
        g.fillEllipse(90, 52, 150, 12);
        [26, 52, 90, 128, 154].forEach((x, i) => {
            g.fillStyle([0xffee55, 0xff6b6b, 0x7dff8a, 0xff6b6b, 0xffee55][i], 1);
            g.fillCircle(x, 60 + (i === 2 ? 4 : i % 2 ? 3 : 0), 5);
        });
    } },

    bij: { color: 0xffc533, paint(g, c) {
        g.fillStyle(0xffffff, 0.55);
        g.fillEllipse(78, 24, 54, 32);
        g.fillEllipse(104, 22, 46, 28);
        g.fillStyle(0x333333, 1);
        g.fillTriangle(30, 50, 8, 56, 30, 62);
        g.fillStyle(c, 1);
        g.fillEllipse(84, 56, 118, 62);
        g.fillStyle(0x2b2b2b, 1);
        g.fillEllipse(66, 56, 14, 58);
        g.fillEllipse(94, 56, 14, 60);
        g.fillStyle(shade(c, 0.45), 1);
        g.fillEllipse(84, 40, 80, 12);
        g.fillStyle(0x2b2b2b, 1);
        g.fillCircle(146, 54, 22);
        g.lineStyle(3, 0x2b2b2b, 1);
        g.lineBetween(150, 34, 160, 12);
        g.lineBetween(140, 34, 140, 10);
        g.fillCircle(160, 12, 4);
        g.fillCircle(140, 10, 4);
        g.fillStyle(0xffffff, 1);
        g.fillCircle(154, 48, 7);
        g.fillStyle(0x000000, 1);
        g.fillCircle(156, 48, 3.5);
        g.lineStyle(2, 0xffffff, 0.9);
        g.beginPath();
        g.arc(150, 58, 8, 0.2, 1.4);
        g.strokePath();
    } },

    pijl: { color: 0x4d7cff, paint(g, c) {
        g.fillStyle(shade(c, -0.35), 1);
        g.fillPoints([{ x: 62, y: 46 }, { x: 112, y: 46 }, { x: 52, y: 6 }, { x: 34, y: 6 }], true);
        g.fillPoints([{ x: 62, y: 54 }, { x: 112, y: 54 }, { x: 52, y: 94 }, { x: 34, y: 94 }], true);
        g.fillStyle(shade(c, 0.4), 1);
        g.fillTriangle(44, 8, 52, 8, 92, 44);
        g.fillStyle(0x666677, 1);
        g.fillRect(14, 42, 14, 16);
        g.fillStyle(c, 1);
        g.fillPoints([{ x: 22, y: 40 }, { x: 120, y: 38 }, { x: 174, y: 50 }, { x: 120, y: 62 }, { x: 22, y: 60 }], true);
        g.fillStyle(shade(c, 0.35), 1);
        g.fillPoints([{ x: 22, y: 40 }, { x: 120, y: 38 }, { x: 174, y: 50 }, { x: 22, y: 48 }], true);
        g.fillStyle(GLASS, 1);
        g.fillEllipse(122, 49, 36, 12);
        g.fillStyle(0xffffff, 0.7);
        g.fillEllipse(116, 46, 12, 4);
    } },

    walvis: { color: 0x3d6fd6, paint(g, c) {
        g.fillStyle(shade(c, -0.3), 1);
        g.fillTriangle(34, 52, 4, 22, 18, 52);
        g.fillTriangle(34, 56, 4, 86, 18, 56);
        g.fillStyle(c, 1);
        g.fillEllipse(98, 54, 144, 72);
        g.fillStyle(shade(c, 0.6), 1);
        g.fillEllipse(108, 72, 112, 30);
        g.fillStyle(shade(c, -0.3), 1);
        g.fillTriangle(84, 72, 108, 72, 92, 94);
        g.fillStyle(shade(c, 0.3), 0.6);
        g.fillEllipse(84, 36, 70, 14);
        g.fillStyle(GLASS, 1);
        g.fillCircle(84, 28, 11);
        g.fillStyle(0xffffff, 0.8);
        g.fillCircle(81, 25, 3);
        g.fillStyle(0xffffff, 1);
        g.fillCircle(146, 50, 8);
        g.fillStyle(0x000000, 1);
        g.fillCircle(148, 50, 4);
        g.lineStyle(3, shade(c, -0.5), 1);
        g.beginPath();
        g.arc(150, 62, 10, 0.3, 1.5);
        g.strokePath();
    } },

    kristal: { color: 0xb06cff, paint(g, c) {
        const outline = [{ x: 12, y: 50 }, { x: 70, y: 16 }, { x: 174, y: 50 }, { x: 70, y: 84 }];
        g.fillStyle(c, 1);
        g.fillPoints(outline, true);
        g.fillStyle(shade(c, 0.45), 1);
        g.fillPoints([{ x: 12, y: 50 }, { x: 70, y: 16 }, { x: 108, y: 50 }], true);
        g.fillStyle(shade(c, 0.7), 1);
        g.fillPoints([{ x: 70, y: 16 }, { x: 174, y: 50 }, { x: 108, y: 50 }], true);
        g.fillStyle(shade(c, -0.35), 1);
        g.fillPoints([{ x: 12, y: 50 }, { x: 108, y: 50 }, { x: 70, y: 84 }], true);
        g.lineStyle(2, 0xffffff, 0.7);
        g.strokePoints(outline, true);
        g.lineBetween(70, 16, 70, 84);
        g.fillStyle(0xffffff, 1);
        g.fillPoints(starPoints(96, 50, 10, 4, 4, 0), true);
    } },
};

/** Paint for a procedural ship: its own colour for 'origineel'. */
function paintColor(shipId, paintId) {
    const paint = findItem('paint', paintId);
    return paint?.color ?? SHIPS[shipId].color;
}

/** The texture key for a ship in a paint, drawing it the first time. Not for Newton. */
export function shipTexture(scene, shipId, paintId) {
    const key = `ship-${shipId}-${paintId}`;
    if (!scene.textures.exists(key)) {
        const g = scene.make.graphics({ x: 0, y: 0 }, false);
        SHIPS[shipId].paint(g, paintColor(shipId, paintId));
        g.generateTexture(key, W, H);
        g.destroy();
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
    const shipId = SHIPS[look.ship] ? look.ship : 'newton';
    let sprite;
    if (shipId === 'newton') {
        ensureNewtonAnim(scene);
        sprite = scene.add.sprite(x, y, 'ship').play('fly');
        const tint = newtonTint(look.paint);
        if (tint !== null) sprite.setTint(tint);
    } else {
        sprite = scene.add.image(x, y, shipTexture(scene, shipId, look.paint));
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
