/**
 * NEWTON - Educational Math Game
 * Copyright (c) 2025 Christophe van Eysendyck
 * Licensed under the MIT License
 * https://github.com/Chris-van-Eysendyck/Newton-Game
 *
 * On-screen numpad: 1–9 in a phone layout, then ⌫ 0 OK. Big buttons, because on a phone
 * the 1280×720 canvas is scaled down a long way.
 */

import { sfx } from '../fx/sfx.js';
import { COLORS, addButton } from './Button.js';

const LAYOUT = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
    ['del', '0', 'ok'],
];

const STYLES = {
    digit: { color: COLORS.blue },
    del: { color: COLORS.red, label: '⌫' },
    ok: { color: COLORS.green, label: 'OK' },
};

/**
 * @param {Phaser.Scene} scene
 * @param {object} options
 * @param {number} options.x  centre of the middle column
 * @param {number} options.y  centre of the top row
 * @param {(digit: number) => void} options.onDigit
 * @param {() => void} options.onDelete
 * @param {() => void} options.onSubmit
 */
export function createNumpad(scene, { x, y, size = 105, gap = 15, onDigit, onDelete, onSubmit }) {
    const items = [];
    const byKey = {};
    let enabled = true;

    LAYOUT.forEach((row, r) => row.forEach((key, c) => {
        const style = STYLES[key] ?? STYLES.digit;
        const button = addButton(scene, x + (c - 1) * (size + gap), y + r * (size + gap), size, size, style.label ?? key, () => {
            if (!enabled) return;
            sfx.key();
            if (key === 'ok') onSubmit();
            else if (key === 'del') onDelete();
            else onDigit(Number(key));
        }, { color: style.color, fontSize: 46, sound: false, radius: 20 });
        items.push(button);
        byKey[key] = button;
    }));

    return {
        setEnabled(value) {
            enabled = value;
            items.forEach(item => item.setAlpha(value ? 1 : 0.55));
        },
        setVisible(value) {
            items.forEach(item => item.setVisible(value));
        },
        /** Light up a key, so typing on a keyboard shows on the screen too. */
        flash(key) {
            const button = byKey[key];
            if (button) scene.tweens.add({ targets: button, scale: 0.9, duration: 70, yoyo: true });
        },
        destroy() {
            items.forEach(item => item.destroy());
            items.length = 0;
        },
    };
}
