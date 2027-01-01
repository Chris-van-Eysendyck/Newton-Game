/**
 * NEWTON - Educational Math Game
 * Copyright (c) 2025 Christophe van Eysendyck
 * Licensed under the MIT License
 *
 * Shared UI: a glossy button, the star counter, toasts and the sound switch.
 */

import { sfx } from '../fx/sfx.js';
import { FONT, shade } from '../fx/textures.js';

export const COLORS = {
    blue: 0x3d5afe,
    green: 0x2fb344,
    red: 0xd9433b,
    orange: 0xf08c1a,
    purple: 0x8a4dff,
    grey: 0x4a4f63,
    panel: 0x0b1030,
};

/**
 * The smallest side of anything tappable, in game pixels. The screen is 720 high and a phone
 * held sideways about 65 mm, so this is some 7 mm: a small finger hits it.
 */
const MIN_TAP = 80;

/** Make an object tappable over at least MIN_TAP × MIN_TAP, however small it is drawn. */
export function makeTappable(object, minWidth = MIN_TAP, minHeight = MIN_TAP) {
    const { width, height } = object;
    const w = Math.max(width, minWidth);
    const h = Math.max(height, minHeight);
    return object.setInteractive({
        hitArea: new Phaser.Geom.Rectangle((width - w) / 2, (height - h) / 2, w, h),
        hitAreaCallback: Phaser.Geom.Rectangle.Contains,
        useHandCursor: true,
    });
}

/** A rounded panel with a soft border; the look every box in the game shares. */
export function drawPanel(graphics, x, y, width, height, { fill = COLORS.panel, alpha = 0.82, border = 0x7fb8ff, radius = 22 } = {}) {
    graphics.fillStyle(0x000000, 0.35);
    graphics.fillRoundedRect(x + 4, y + 6, width, height, radius);
    graphics.fillStyle(fill, alpha);
    graphics.fillRoundedRect(x, y, width, height, radius);
    graphics.fillStyle(0xffffff, 0.06);
    graphics.fillRoundedRect(x + 6, y + 6, width - 12, height * 0.42, radius - 6);
    graphics.lineStyle(3, border, 0.75);
    graphics.strokeRoundedRect(x, y, width, height, radius);
    return graphics;
}

/**
 * @returns {Phaser.GameObjects.Container & { setEnabled(on: boolean): any, setLabel(text: string): any }}
 */
export function addButton(scene, x, y, width, height, label, onClick, {
    color = COLORS.blue, fontSize = 30, radius = 18, sub = null, subColor = '#ffe680', sound = true,
} = {}) {
    const container = scene.add.container(x, y);
    const g = scene.add.graphics();
    let enabled = true;
    let hover = false;

    const paint = () => {
        const base = enabled ? color : COLORS.grey;
        const fill = hover && enabled ? shade(base, 0.15) : base;
        g.clear();
        g.fillStyle(0x000000, 0.35);
        g.fillRoundedRect(-width / 2 + 3, -height / 2 + 6, width, height, radius);
        g.fillStyle(shade(fill, -0.3), 1);
        g.fillRoundedRect(-width / 2, -height / 2 + 4, width, height, radius);
        g.fillStyle(fill, 1);
        g.fillRoundedRect(-width / 2, -height / 2, width, height - 4, radius);
        g.fillStyle(0xffffff, 0.18);
        g.fillRoundedRect(-width / 2 + 6, -height / 2 + 5, width - 12, (height - 4) * 0.42, radius - 6);
        g.lineStyle(2, 0xffffff, enabled ? 0.6 : 0.25);
        g.strokeRoundedRect(-width / 2, -height / 2, width, height - 4, radius);
    };
    paint();

    const text = scene.add.text(0, sub ? -height * 0.14 : -2, label, {
        fontSize: `${fontSize}px`,
        fontFamily: FONT, fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#00000066',
        strokeThickness: 4,
        align: 'center',
    }).setOrigin(0.5);
    container.add([g, text]);

    let subText = null;
    if (sub) {
        subText = scene.add.text(0, height * 0.2, sub, {
            fontSize: `${Math.max(18, Math.round(fontSize * 0.5))}px`,
            fontFamily: 'Arial, sans-serif',
            color: subColor,
            fontStyle: 'bold',
            align: 'center',
        }).setOrigin(0.5);
        subText.setScale(Math.min(1, (width - 16) / subText.width));
        container.add(subText);
    }

    container.setSize(width, height);
    makeTappable(container);
    container.on('pointerover', () => { hover = true; paint(); });
    container.on('pointerout', () => { hover = false; paint(); });
    container.on('pointerdown', () => {
        if (!enabled) return;
        if (sound) sfx.click();
        scene.tweens.add({ targets: container, scale: 0.94, duration: 70, yoyo: true });
        onClick?.();
    });

    container.setEnabled = value => {
        enabled = value;
        paint();
        text.setAlpha(value ? 1 : 0.55);
        return container;
    };
    container.setLabel = value => {
        text.setText(value);
        return container;
    };
    container.setSub = value => {
        subText?.setText(value);
        return container;
    };
    container.label = text;
    return container;
}

/** The star counter: a gold star and a number that counts up as stars arrive. */
export function addStarCounter(scene, x, y, value, { scale = 1 } = {}) {
    const container = scene.add.container(x, y);
    const g = scene.add.graphics();
    g.fillStyle(0x000000, 0.45);
    g.fillRoundedRect(-70 * scale, -26 * scale, 150 * scale, 52 * scale, 26 * scale);
    g.lineStyle(2, 0xffd23f, 0.8);
    g.strokeRoundedRect(-70 * scale, -26 * scale, 150 * scale, 52 * scale, 26 * scale);
    const star = scene.add.image(-44 * scale, 0, 'star-coin').setScale(0.85 * scale);
    const text = scene.add.text(-14 * scale, 0, String(value), {
        fontSize: `${Math.round(30 * scale)}px`,
        fontFamily: FONT, fontStyle: 'bold',
        color: '#ffe680',
        stroke: '#000000',
        strokeThickness: 4,
    }).setOrigin(0, 0.5);
    container.add([g, star, text]);

    let shown = value;
    container.star = star;
    /** World position of the star icon: where flying stars should land. */
    container.target = () => ({ x: x + star.x, y });
    container.set = next => {
        shown = next;
        text.setText(String(next));
        return container;
    };
    container.bump = (by = 1) => {
        container.set(shown + by);
        scene.tweens.add({ targets: star, scale: 1.25 * scale, angle: '+=72', duration: 120, yoyo: true });
        scene.tweens.add({ targets: text, scale: 1.15, duration: 100, yoyo: true });
    };
    Object.defineProperty(container, 'shown', { get: () => shown });
    return container;
}

/** A banner that drops in, holds, and leaves. For medals and purchases. */
export function toast(scene, title, subtitle = '', { y = 120, color = 0xffd23f, hold = 2200 } = {}) {
    // One at a time: a new toast replaces the one on screen.
    if (scene.currentToast?.active) scene.currentToast.destroy();
    const container = scene.add.container(640, -80).setDepth(1000);
    scene.currentToast = container;
    const width = 560;
    const g = scene.add.graphics();
    drawPanel(g, -width / 2, -45, width, 90, { fill: 0x1a1240, border: color, alpha: 0.95 });
    const icon = scene.add.image(-width / 2 + 52, 0, 'star-coin').setScale(1.05);
    const head = scene.add.text(-width / 2 + 96, subtitle ? -16 : 0, title, {
        fontSize: '30px', fontFamily: FONT, fontStyle: 'bold', color: '#ffe680', stroke: '#000000', strokeThickness: 4,
    }).setOrigin(0, 0.5);
    container.add([g, icon, head]);
    if (subtitle) {
        container.add(scene.add.text(-width / 2 + 96, 20, subtitle, {
            fontSize: '20px', fontFamily: 'Arial, sans-serif', color: '#ffffff',
        }).setOrigin(0, 0.5));
    }
    scene.tweens.add({ targets: icon, angle: 360, duration: 1200, repeat: -1 });
    scene.tweens.add({
        targets: container,
        y,
        duration: 420,
        ease: 'Back.easeOut',
        onComplete: () => scene.time.delayedCall(hold, () => scene.tweens.add({
            targets: container,
            y: -100,
            duration: 300,
            ease: 'Quad.easeIn',
            onComplete: () => container.destroy(),
        })),
    });
    return container;
}

/** The 🔊 / 🔇 switch. */
export function addSoundToggle(scene, x, y) {
    const text = scene.add.text(x, y, sfx.muted ? '🔇' : '🔊', { fontSize: '34px' }).setOrigin(0.5);
    makeTappable(text, 72);
    text.on('pointerdown', () => {
        sfx.setMuted(!sfx.muted);
        text.setText(sfx.muted ? '🔇' : '🔊');
        sfx.click();
    });
    return text;
}
