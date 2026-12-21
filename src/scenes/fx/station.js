/**
 * NEWTON - Educational Math Game
 * Copyright (c) 2025 Christophe van Eysendyck
 * Licensed under the MIT License
 *
 * The space station the ship docks at after a level or a Reis leg. Drawn once into a texture
 * (hull, habitat ring, solar wings, docking port facing left), with blinking lights and a
 * pulsing docking bay on top. Original design.
 */

import { ensureFxTextures, shade } from './textures.js';

const W = 470;
const H = 340;
/** The hub's centre in the texture: the station's origin. */
const HUB = { x: 240, y: 170 };
/** Mouth of the docking port in the texture. */
const PORT = { x: 62, y: 170 };

const HULL = 0xd3d9e6;
const HULL_DARK = 0x8d96ab;
const METAL = 0x6c7488;
const PANEL = 0x1d3577;
const GLASS = 0x7fe3ff;

function solarArray(g, x, y, w, h) {
    g.fillStyle(0xc9a43b, 1).fillRect(x - 3, y - 3, w + 6, h + 6);       // gold frame
    g.fillStyle(PANEL, 1).fillRect(x, y, w, h);
    g.lineStyle(1.5, 0x4f74d6, 0.9);
    for (let gx = x + w / 3; gx < x + w - 1; gx += w / 3) g.lineBetween(gx, y, gx, y + h);
    for (let gy = y + h / 6; gy < y + h - 1; gy += h / 6) g.lineBetween(x, gy, x + w, gy);
    g.fillStyle(0xffffff, 0.12);                                          // sheen
    g.fillTriangle(x, y, x + w * 0.7, y, x, y + h * 0.45);
}

function module(g, x, y, w, h, color = HULL) {
    g.fillStyle(shade(color, -0.35), 1).fillRoundedRect(x, y + 3, w, h, h * 0.3);
    g.fillStyle(color, 1).fillRoundedRect(x, y, w, h, h * 0.3);
    g.fillStyle(shade(color, -0.18), 1).fillRect(x + 4, y + h * 0.62, w - 8, h * 0.28);
    g.fillStyle(0xffffff, 0.35).fillRect(x + 6, y + h * 0.14, w - 12, h * 0.14);
    g.lineStyle(2, shade(color, -0.3), 1);
    for (let bx = x + 18; bx < x + w - 10; bx += 22) g.lineBetween(bx, y + 2, bx, y + h - 2);
}

function drawStation(scene) {
    if (scene.textures.exists('station')) return;
    const g = scene.make.graphics({ x: 0, y: 0 }, false);

    // Solar wings on a mast at the back.
    g.fillStyle(METAL, 1).fillRect(396, 8, 9, 324);
    solarArray(g, 340, 14, 50, 122);
    solarArray(g, 411, 14, 50, 122);
    solarArray(g, 340, 204, 50, 122);
    solarArray(g, 411, 204, 50, 122);

    // Truss from the hub to the mast, with lattice.
    g.fillStyle(METAL, 1).fillRect(260, 162, 140, 16);
    g.lineStyle(2, 0xaab2c6, 1);
    for (let x = 262; x < 396; x += 16) {
        g.lineBetween(x, 162, x + 16, 178);
        g.lineBetween(x, 178, x + 16, 162);
    }

    // Habitat ring, seen at an angle, with spokes to the hub.
    g.lineStyle(6, METAL, 1);
    g.lineBetween(HUB.x, HUB.y, HUB.x, 30);
    g.lineBetween(HUB.x, HUB.y, HUB.x, 310);
    g.lineStyle(22, HULL_DARK, 1).strokeEllipse(HUB.x, HUB.y, 120, 284);
    g.lineStyle(14, HULL, 1).strokeEllipse(HUB.x, HUB.y, 120, 284);
    g.lineStyle(3, 0xffffff, 0.4).strokeEllipse(HUB.x - 3, HUB.y, 112, 278);
    for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2;
        g.fillStyle(0xffe58a, 0.95).fillRect(HUB.x + Math.cos(a) * 60 - 2, HUB.y + Math.sin(a) * 142 - 2, 4, 4);
    }

    // Antenna and dish on top of the hub.
    g.lineStyle(3, METAL, 1).lineBetween(270, 136, 282, 92);
    g.fillStyle(HULL, 1).fillEllipse(286, 88, 34, 14);
    g.fillStyle(HULL_DARK, 1).fillEllipse(286, 91, 26, 8);
    g.fillStyle(0xff6b6b, 1).fillCircle(286, 80, 3);

    // Main hull: a big module, a smaller one in front, the docking port at the front.
    module(g, 170, 134, 150, 72);
    module(g, 112, 146, 64, 48, 0xc3cbdb);
    g.fillStyle(0xe2b04a, 1).fillRect(170, 160, 6, 22);                   // a gold coupling ring
    // Windows along the big module, lit from inside.
    for (let x = 186; x < 310; x += 16) {
        g.fillStyle(0x10203f, 1).fillRoundedRect(x, 146, 10, 12, 3);
        g.fillStyle(GLASS, 0.9).fillRoundedRect(x + 1, 147, 8, 7, 2);
    }
    // Station stripe and number, in the house colours.
    g.fillStyle(0x3d5afe, 1).fillRect(176, 186, 138, 6);
    g.fillStyle(0xff8a3d, 1).fillRect(176, 192, 138, 3);

    // Docking port: a funnel narrowing toward the hull, glowing mouth facing the ship.
    g.fillStyle(shade(HULL, -0.25), 1).fillPoints([
        { x: 114, y: 154 }, { x: PORT.x + 6, y: 136 }, { x: PORT.x + 6, y: 204 }, { x: 114, y: 186 },
    ], true);
    g.fillStyle(HULL, 1).fillPoints([
        { x: 114, y: 154 }, { x: PORT.x + 6, y: 136 }, { x: PORT.x + 6, y: 150 }, { x: 114, y: 162 },
    ], true);
    g.fillStyle(0xe2b04a, 1).fillRect(PORT.x, 132, 10, 76);              // port rim
    g.fillStyle(0x0b1838, 1).fillEllipse(PORT.x + 2, PORT.y, 16, 62);
    g.fillStyle(GLASS, 0.85).fillEllipse(PORT.x + 2, PORT.y, 8, 48);
    // Hazard ticks on the rim, so it reads as "park here".
    for (let y = 136; y < 206; y += 12) g.fillStyle(0x222222, 1).fillRect(PORT.x, y, 10, 5);

    g.generateTexture('station', W, H);
    g.destroy();
}

/**
 * Add the station. Returns a container with the station's hub at (x, y), and:
 *  - portAt(): world position of the docking port's mouth
 *  - dock(ship, noseOffset, onDocked): guide the ship in with a tractor beam, then clamp
 */
export function addStation(scene, x, y, { scale = 0.85 } = {}) {
    ensureFxTextures(scene);
    drawStation(scene);
    const ADD = Phaser.BlendModes.ADD;

    const container = scene.add.container(x, y).setScale(scale);
    const image = scene.add.image(0, 0, 'station').setOrigin(HUB.x / W, HUB.y / H);
    const local = (tx, ty) => ({ x: tx - HUB.x, y: ty - HUB.y });
    container.add(image);

    // Soft glow in the docking bay, breathing.
    const port = local(PORT.x, PORT.y);
    const bay = scene.add.image(port.x, port.y, 'fx-dot').setTint(0x66e0ff).setBlendMode(ADD).setScale(2.2, 3.4).setAlpha(0.6);
    container.add(bay);
    scene.tweens.add({ targets: bay, alpha: 0.25, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    // Navigation lights: red top, green bottom, white at the wing tips, blinking out of step.
    const lights = [
        [HUB.x, 28, 0xff4d4d, 0], [HUB.x, 312, 0x4dff88, 400],
        [365, 12, 0xffffff, 200], [436, 330, 0xffffff, 700],
        [PORT.x + 5, 132, 0xffd23f, 0], [PORT.x + 5, 208, 0xffd23f, 0],
    ].map(([tx, ty, color, delay]) => {
        const at = local(tx, ty);
        const light = scene.add.image(at.x, at.y, 'fx-dot').setTint(color).setBlendMode(ADD).setScale(0.7);
        container.add(light);
        scene.tweens.add({ targets: light, alpha: 0.15, scale: 0.4, duration: 500, delay, yoyo: true, repeat: -1, hold: 300 });
        return light;
    });

    // A slow drift, so it feels like it floats.
    scene.tweens.add({ targets: container, angle: { from: -1.5, to: 1.5 }, duration: 4000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    container.portAt = () => ({ x: container.x + port.x * container.scaleX, y: container.y + port.y * container.scaleY });

    container.dock = (ship, noseOffset, onDocked) => {
        const mouth = container.portAt();
        const beam = scene.add.rectangle(mouth.x, mouth.y, 0, 46, 0x66e0ff, 0.22).setOrigin(1, 0.5).setBlendMode(ADD);
        const core = scene.add.rectangle(mouth.x, mouth.y, 0, 8, 0xbff4ff, 0.6).setOrigin(1, 0.5).setBlendMode(ADD);
        const reach = mouth.x - (ship.x + noseOffset);
        scene.tweens.add({ targets: [beam, core], width: reach, duration: 350, ease: 'Sine.easeOut' });
        scene.tweens.add({ targets: beam, alpha: 0.1, duration: 300, yoyo: true, repeat: -1 });

        scene.tweens.add({
            targets: ship,
            x: mouth.x - noseOffset + 4,
            y: mouth.y,
            duration: 1500,
            delay: 300,
            ease: 'Sine.easeInOut',
            onUpdate: () => {
                const left = ship.x + noseOffset;
                beam.width = core.width = Math.max(0, mouth.x - left);
            },
            onComplete: () => {
                beam.destroy();
                core.destroy();
                // Clamp: the port lights go green and a ring of light pulses out.
                lights.slice(4).forEach(light => light.setTint(0x4dff88));
                const ring = scene.add.image(mouth.x, mouth.y, 'fx-ring').setTint(0x66e0ff).setBlendMode(ADD).setScale(0.4);
                scene.tweens.add({ targets: ring, scale: 2.4, alpha: 0, duration: 600, onComplete: () => ring.destroy() });
                scene.cameras.main.shake(120, 0.004);
                onDocked?.();
            },
        });
    };

    return container;
}
