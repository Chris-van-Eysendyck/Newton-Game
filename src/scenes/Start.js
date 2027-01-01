/**
 * NEWTON - Educational Math Game
 * Copyright (c) 2025 Christophe van Eysendyck
 * Licensed under the MIT License
 * https://github.com/Chris-van-Eysendyck/Newton-Game
 *
 * Main menu: levels, the hangar, who is flying. The ship can be tapped for a loop;
 * on the menu that is fine, during a sum it never is.
 */

import { SLOT_NAMES, affordable, nextGoal } from '../core/rewards.js';
import { peekPilot, pilotCount, resolvePilot } from './pilot.js';
import { createStarfield, preloadSky } from './fx/starfield.js';
import { ENGINE_OFFSET, NOSE_OFFSET, addShip, barrelRoll, preloadShips } from './fx/ships.js';
import { attachTrail, explode, fireLaser } from './fx/weapons.js';
import { sfx } from './fx/sfx.js';
import { FONT, ensureFxTextures } from './fx/textures.js';
import { COLORS, addButton, addSoundToggle, addStarCounter, drawPanel, makeTappable } from './ui/Button.js';
import { defaultHangar } from '../core/rewards.js';
import { FEEDBACK_MAIL, isApp } from '../platform.js';
import { MULTIPLIERS } from '../core/facts.js';
import { timesFinished } from '../core/tablepractice.js';

const LEVELS = [
    { name: 'LEVEL 1', description: 'Plus en min tot 10', scene: 'Level1', id: 'level1', color: 0x2f8cff },
    { name: 'LEVEL 2', description: 'Plus en min tot 20', scene: 'Level2', id: 'level2', color: 0x3d5afe },
    { name: 'LEVEL 3', description: 'Splitsen tot 10', scene: 'Level3', id: 'level3', color: 0x8a4dff },
    { name: 'LEVEL 4', description: 'Splitsen tot 20', scene: 'Level4', id: 'level4', color: 0xb03dd9 },
    { name: 'MAALTAFELS', description: 'De Reis: tafels oefenen', scene: 'ReisScene', id: 'reis', color: 0xf08c1a },
    { name: 'TAFELTRAINER', description: 'Kies een tafel en vlieg naar de zon', scene: 'TafelKiezer', direct: true, color: 0xd9572b },
];

export class Start extends Phaser.Scene {

    constructor() {
        super('Start');
    }

    preload() {
        preloadSky(this);
        preloadShips(this);
        if (!this.textures.exists('logo')) this.load.image('logo', 'assets/NEWTON.png');
    }

    create() {
        ensureFxTextures(this);
        this.sky = createStarfield(this, { planet: { x: 150, y: 80 } });

        // The logo's letters sit between y 209 and 455 of an 813 px square: centre on them.
        const logo = this.add.image(640, 92, 'logo').setOrigin(0.5, 332 / 813).setScale(0.58);
        this.tweens.add({ targets: logo, y: 82, duration: 1600, ease: 'Sine.inOut', yoyo: true, loop: -1 });

        // Who is flying. Nobody chosen yet with several pilots: the picker comes on the first level.
        const pilot = resolvePilot(this.registry, { create: false });
        const profile = pilot.status === 'ok' ? peekPilot(this.registry) : null;
        const hangar = profile?.hangar ?? defaultHangar();
        this.buildPilotBadge(profile, pilot.status);

        this.buildShip(hangar);
        this.buildLevels(hangar);

        // Hangar
        const canBuy = profile && affordable(hangar).length > 0;
        const hangarButton = addButton(this, 1130, 205, 210, 84, '🚀 HANGAR', () => this.go('Hangar', true), {
            fontSize: 28, color: COLORS.purple,
            sub: canBuy ? 'iets nieuws te koop!' : profile ? this.goalLine(hangar) : 'skins en sterren',
        });
        if (canBuy) this.tweens.add({ targets: hangarButton, scale: 1.07, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

        // Footer. In the app this link is on the parent screen: a child shouldn't land in the mail.
        if (!isApp) {
            this.add.text(640, 668, `Feedback? ${FEEDBACK_MAIL}`, {
                fontSize: '18px', fontFamily: 'Arial', color: '#6f86b8',
            }).setOrigin(0.5)
                .setInteractive({ useHandCursor: true })
                .on('pointerdown', () => { window.location.href = `mailto:${FEEDBACK_MAIL}?subject=Newton Game Feedback`; });
        }

        addSoundToggle(this, 1180, 690);
        // Parent screen: reachable from the start screen, deliberately not prominent
        const gear = this.add.text(1262, 704, '⚙', { fontSize: '30px', fontFamily: 'Arial', color: '#666666' }).setOrigin(1);
        makeTappable(gear, 72)
            .on('pointerdown', () => this.scene.start('ParentConfig'));
    }

    update(time, delta) {
        this.sky.update(delta);
        if (this.ship && !this.ship.rolling && !this.ship.flying) this.ship.y = 205 + Math.sin(time / 600) * 10;
    }

    goalLine(hangar) {
        const goal = nextGoal(hangar);
        return goal ? `nog ${goal.price - hangar.stars} ⭐ tot ${goal.name}` : 'alles gekocht!';
    }

    buildPilotBadge(profile, status) {
        const g = this.add.graphics();
        drawPanel(g, 20, 168, 250, 76, { radius: 18 });
        const name = profile?.name ?? (status === 'pick' ? 'Wie speelt er?' : 'Piloot');
        this.add.text(40, 190, '👤', { fontSize: '26px' }).setOrigin(0, 0.5);
        this.add.text(78, 190, name, { fontSize: '24px', fontFamily: FONT, fontStyle: 'bold', color: '#ffffff' }).setOrigin(0, 0.5);
        if (profile) addStarCounter(this, 120, 224, profile.hangar.stars, { scale: 0.6 });

        if (pilotCount() > 1) {
            const swap = addButton(this, 220, 224, 84, 36, 'wissel', () => {
                this.registry.remove('activeProfile');
                this.scene.start('ProfilePicker', { next: 'Start', direct: true });
            }, { fontSize: 16, color: COLORS.grey, radius: 10 });
            swap.setDepth(2);
        }
    }

    buildShip(hangar) {
        this.ship = addShip(this, 360, 205, hangar.equipped).setScale(0.9).setDepth(5);
        this.trail = attachTrail(this, this.ship, hangar.equipped.trail, ENGINE_OFFSET[this.ship.shipId], 0.9);
        this.ship.setInteractive({ useHandCursor: true });
        this.ship.on('pointerdown', () => {
            sfx.whoosh();
            barrelRoll(this, this.ship);
            // A shot at a passing rock: just for fun, on the menu.
            const from = { x: this.ship.x + NOSE_OFFSET[this.ship.shipId] * 0.9, y: this.ship.y };
            const to = { x: from.x + 330, y: this.ship.y };
            this.time.delayedCall(450, () => {
                sfx.laser(hangar.equipped.laser);
                fireLaser(this, hangar.equipped.laser, from, to, {
                    power: 3,
                    onHit: () => explode(this, hangar.equipped.boom, to.x, to.y, { power: 3 }),
                });
            });
        });
        this.tweens.add({ targets: this.ship, x: { from: -150, to: 360 }, duration: 1100, ease: 'Cubic.easeOut' });
    }

    buildLevels(hangar) {
        const completed = hangar.stats.completed;
        const width = 380;
        const height = 104;
        LEVELS.forEach((level, i) => {
            const x = i % 2 === 0 ? 430 : 850;
            const y = 330 + Math.floor(i / 2) * 120;
            const button = addButton(this, x, y, width, height, level.name, () => this.go(level.scene, level.direct), {
                fontSize: 34, color: level.color, sub: level.description, radius: 22,
            });
            // The Tafeltrainer counts per table; its badge is the total.
            const done = level.id
                ? completed[level.id] ?? 0
                : MULTIPLIERS.reduce((sum, table) => sum + timesFinished(completed, table), 0);
            if (done > 0) {
                const badge = this.add.text(x + width / 2 - 14, y - height / 2 + 8, `✔ ${done}×`, {
                    fontSize: '18px', fontFamily: 'Arial', color: '#7dff8a', fontStyle: 'bold', stroke: '#000000', strokeThickness: 3,
                }).setOrigin(1, 0);
                badge.setDepth(2);
            }
            button.setAlpha(0);
            this.tweens.add({ targets: button, alpha: 1, y: { from: y + 30, to: y }, duration: 400, delay: 150 + i * 70, ease: 'Back.easeOut' });
        });
    }

    /**
     * Every level needs a pilot (that is where the stars go). Several pilots and none chosen:
     * ask first, then carry on to where the child was going.
     */
    go(sceneKey, direct = false) {
        const pilot = resolvePilot(this.registry);
        if (pilot.status === 'pick') {
            this.scene.start('ProfilePicker', { next: sceneKey, direct });
            return;
        }
        if (direct) {
            this.scene.start(sceneKey);
            return;
        }
        this.registry.set('targetLevel', sceneKey);
        this.scene.start('HyperJump');
    }
}
