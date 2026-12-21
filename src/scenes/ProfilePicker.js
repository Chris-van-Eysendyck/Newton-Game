/**
 * NEWTON - Educational Math Game
 * Copyright (c) 2025 Christophe van Eysendyck
 * Licensed under the MIT License
 * https://github.com/Chris-van-Eysendyck/Newton-Game
 *
 * "Wie speelt er?" Shown when there are several pilots and none is chosen yet, or when a
 * child taps "wissel" on the start screen. Kids only pick; profiles are created on the
 * parent screen.
 */

import { openProfileStore } from '../storage.js';
import { createStarfield, preloadSky } from './fx/starfield.js';
import { addShip, preloadShips } from './fx/ships.js';
import { FONT, ensureFxTextures } from './fx/textures.js';
import { COLORS, addButton } from './ui/Button.js';

const MAX_BUTTONS = 8;

export class ProfilePicker extends Phaser.Scene {

    constructor() {
        super('ProfilePicker');
    }

    preload() {
        preloadSky(this);
        preloadShips(this);
    }

    /**
     * @param {{ next?: string, direct?: boolean }} data  scene to go to once a pilot is chosen;
     *   direct: start it straight away instead of flying there through HyperJump
     */
    create(data) {
        const { width, height } = this.scale;
        this.next = data?.next ?? 'Start';
        this.direct = data?.direct ?? false;

        ensureFxTextures(this);
        this.sky = createStarfield(this, { planet: { x: 1120, y: 620 } });

        this.add.text(width / 2, 90, 'WIE SPEELT ER?', {
            fontSize: '54px', fontFamily: FONT, fontStyle: 'bold', color: '#7dff8a', stroke: '#000000', strokeThickness: 7,
        }).setOrigin(0.5);

        addButton(this, 110, 660, 180, 64, '◀ TERUG', () => this.scene.start('Start'), { fontSize: 26, color: COLORS.red });

        let entries;
        let store;
        try {
            store = openProfileStore();
            entries = store.list();
        } catch (error) {
            console.error('Profiles unavailable', error);
            this.message('Profielen kunnen op dit toestel\nniet geladen worden.');
            return;
        }

        if (entries.length === 0) {
            this.message('Nog geen piloten.\nVraag een ouder om er een te maken\nvia ⚙ op het startscherm.');
            return;
        }

        if (entries.length === 1 && entries[0].ok) {
            this.choose(entries[0]);
            return;
        }

        entries.slice(0, MAX_BUTTONS).forEach((entry, i) => {
            const alone = i === entries.length - 1 && i % 2 === 0;
            const x = alone ? width / 2 : (i % 2 === 0 ? width * 0.3 : width * 0.7);
            const y = 220 + Math.floor(i / 2) * 115;
            // A broken profile stays visible so the gap is noticed, but it cannot be played.
            let profile = null;
            if (entry.ok) {
                try {
                    profile = store.load(entry.slug);
                } catch {
                    profile = null;
                }
            }
            const label = entry.ok ? entry.name : `${entry.slug} ⚠`;
            const button = addButton(this, x, y, 440, 96, label, entry.ok ? () => this.choose(entry) : null, {
                fontSize: 34,
                color: entry.ok ? COLORS.blue : COLORS.grey,
                sub: profile ? `⭐ ${profile.hangar.stars}` : 'beschadigd',
            });
            if (!entry.ok) button.setEnabled(false);
            if (profile) {
                const ship = addShip(this, x - 160, y, profile.hangar.equipped).setScale(0.42);
                ship.anims?.stop?.();
            }
        });

        if (entries.some(entry => !entry.ok)) {
            this.add.text(width / 2, height * 0.86, '⚠ = profiel beschadigd, bekijk het ouderscherm', {
                fontSize: '20px',
                fontFamily: 'Arial',
                color: '#ffaa44',
            }).setOrigin(0.5);
        }
    }

    update(time, delta) {
        this.sky?.update(delta);
    }

    choose(entry) {
        this.registry.set('activeProfile', entry.slug);
        if (this.direct) {
            this.scene.start(this.next);
            return;
        }
        this.registry.set('targetLevel', this.next);
        this.scene.start('HyperJump');
    }

    message(text) {
        const { width, height } = this.scale;
        this.add.text(width / 2, height * 0.45, text, {
            fontSize: '32px',
            fontFamily: 'Arial',
            color: '#ffffff',
            align: 'center'
        }).setOrigin(0.5);
    }
}
