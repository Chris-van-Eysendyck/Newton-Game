/**
 * NEWTON - Educational Math Game
 * Copyright (c) 2025 Christophe van Eysendyck
 * Licensed under the MIT License
 * https://github.com/Chris-van-Eysendyck/Newton-Game
 *
 * "Welke tafel?" One tap picks a table for the Tafeltrainer and takes off. All ten are open here:
 * the switches on the parent screen are for De Reis only.
 */

import { MULTIPLIERS } from '../core/facts.js';
import { timesFinished } from '../core/tablepractice.js';
import { peekPilot } from './pilot.js';
import { createStarfield, preloadSky } from './fx/starfield.js';
import { FONT, ensureFxTextures } from './fx/textures.js';
import { COLORS, addButton } from './ui/Button.js';

export class TafelKiezer extends Phaser.Scene {

    constructor() {
        super('TafelKiezer');
    }

    preload() {
        preloadSky(this);
    }

    create() {
        ensureFxTextures(this);
        this.sky = createStarfield(this, { planet: { x: 1120, y: 620 } });

        this.add.text(640, 100, 'WELKE TAFEL?', {
            fontSize: '54px', fontFamily: FONT, fontStyle: 'bold', color: '#7dff8a', stroke: '#000000', strokeThickness: 7,
        }).setOrigin(0.5);
        this.add.text(640, 160, 'Eerst op volgorde, dan door elkaar.', {
            fontSize: '26px', fontFamily: 'Arial', color: '#ffe680',
        }).setOrigin(0.5);

        const completed = peekPilot(this.registry)?.hangar.stats.completed ?? {};
        MULTIPLIERS.forEach((table, i) => {
            const done = timesFinished(completed, table);
            addButton(this, 200 + (i % 5) * 220, 300 + Math.floor(i / 5) * 190, 190, 160, String(table), () => this.choose(table), {
                fontSize: 68,
                radius: 26,
                color: done > 0 ? COLORS.green : COLORS.blue,
                sub: done > 0 ? `✔ ${done}×` : ' ',
            });
        });

        addButton(this, 110, 660, 180, 64, '◀ TERUG', () => this.scene.start('Start'), { fontSize: 26, color: COLORS.red });
        this.input.keyboard.on('keydown-ESC', () => this.scene.start('Start'));
    }

    update(time, delta) {
        this.sky.update(delta);
    }

    choose(table) {
        this.registry.set('practiceTable', table);
        this.registry.set('targetLevel', 'TafelScene');
        this.scene.start('HyperJump');
    }
}
