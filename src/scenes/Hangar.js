/**
 * NEWTON - Educational Math Game
 * Copyright (c) 2025 Christophe van Eysendyck
 * Licensed under the MIT License
 * https://github.com/Chris-van-Eysendyck/Newton-Game
 *
 * The hangar: spend stars on ships, paint, lasers, trails and explosions. Tap anything to
 * try it on in the preview (free, nothing changes), then KOPEN or GEBRUIKEN.
 * The rules (prices, medals, what may be bought) are in src/core/rewards.js.
 */

import {
    MEDALS, SLOTS, SLOT_NAMES, buyItem, equipItem, findItem, itemStatus, itemsFor,
} from '../core/rewards.js';
import { openProfileStore } from '../storage.js';
import { resolvePilot } from './pilot.js';
import { createStarfield, preloadSky } from './fx/starfield.js';
import { ENGINE_OFFSET, NOSE_OFFSET, addShip, barrelRoll, preloadShips } from './fx/ships.js';
import { ICON_COLORS, attachTrail, explode, fireLaser } from './fx/weapons.js';
import { sfx } from './fx/sfx.js';
import { FONT, ensureFxTextures, starPoints } from './fx/textures.js';
import { COLORS, addButton, addSoundToggle, addStarCounter, drawPanel, toast } from './ui/Button.js';

const PREVIEW = { x: 30, y: 92, width: 590, height: 360 };
const SHIP_AT = { x: 190, y: 270 };
const ROCK_AT = { x: 500, y: 270 };
const GRID = { x: 760, y: 262, dx: 196, dy: 160, cols: 3, card: { width: 182, height: 146 } };

const SLOT_ICONS = { ship: '🚀', paint: '🎨', laser: '⚡', trail: '✨', boom: '💥' };

const title = (size, color = '#ffffff') => ({
    fontSize: `${size}px`, fontFamily: FONT, fontStyle: 'bold', color, stroke: '#000000', strokeThickness: Math.max(3, Math.round(size / 8)),
});

export class Hangar extends Phaser.Scene {

    constructor() {
        super('Hangar');
    }

    preload() {
        preloadSky(this);
        preloadShips(this);
        if (!this.textures.exists('asteroid')) this.load.image('asteroid', 'assets/Asteroid2.png');
    }

    /** @param {{ back?: string }} data  where TERUG goes */
    create(data) {
        this.back = data?.back ?? 'Start';
        ensureFxTextures(this);
        this.sky = createStarfield(this, { speed: 0.5, planet: false });
        addButton(this, 90, 42, 150, 54, '◀ TERUG', () => this.scene.start(this.back), { fontSize: 24, color: COLORS.red });
        addSoundToggle(this, 1240, 690);

        const pilot = resolvePilot(this.registry);
        if (pilot.status === 'pick') {
            this.scene.start('ProfilePicker', { next: 'Hangar', direct: true });
            return;
        }
        try {
            if (pilot.status !== 'ok') throw pilot.error ?? new Error('No pilot');
            this.store = openProfileStore();
            this.profile = this.store.load(pilot.slug);
        } catch (error) {
            console.error(error);
            this.add.text(640, 340, 'De hangar kan in deze browser\nniet geopend worden.', {
                fontSize: '34px', fontFamily: 'Arial', color: '#ffffff', align: 'center',
            }).setOrigin(0.5);
            return;
        }
        this.hangar = this.profile.hangar;

        this.add.text(640, 34, 'HANGAR', title(48, '#7dff8a')).setOrigin(0.5);
        this.add.text(640, 72, `piloot ${this.profile.name}`, { fontSize: '20px', fontFamily: 'Arial', color: '#9fc8ff' }).setOrigin(0.5);
        this.starCounter = addStarCounter(this, 1180, 42, this.hangar.stars);

        this.buildPreview();
        this.buildTabs();
        this.buildMedals();

        this.slot = 'ship';
        this.selectItem(findItem('ship', this.hangar.equipped.ship));
    }

    /** Android's back button. */
    goBack() {
        this.scene.start(this.back);
    }

    update(time, delta) {
        this.sky?.update(delta);
        if (this.ship && !this.ship.rolling) this.ship.y = SHIP_AT.y + Math.sin(time / 500) * 8;
        if (this.rock?.active) this.rock.angle += 0.3;
    }

    // ------------------------------------------------------------------
    // Preview: the ship as it would look, with a rock to test-fire at
    // ------------------------------------------------------------------

    buildPreview() {
        const g = this.add.graphics();
        drawPanel(g, PREVIEW.x, PREVIEW.y, PREVIEW.width, PREVIEW.height, { fill: 0x050818, alpha: 0.65 });
        this.itemTitle = this.add.text(PREVIEW.x + PREVIEW.width / 2, PREVIEW.y + 34, '', title(30)).setOrigin(0.5);
        this.itemInfo = this.add.text(PREVIEW.x + PREVIEW.width / 2, PREVIEW.y + 70, '', {
            fontSize: '20px', fontFamily: 'Arial', color: '#ffe680', align: 'center',
        }).setOrigin(0.5);

        this.testButton = addButton(this, PREVIEW.x + PREVIEW.width / 2, PREVIEW.y + PREVIEW.height - 44, 200, 62,
            'TEST ▶', () => this.testFire(), { fontSize: 26, color: COLORS.orange });

        this.action = addButton(this, PREVIEW.x + PREVIEW.width / 2, 515, 420, 88, '', () => this.doAction(), { fontSize: 34 });
        this.spawnRock();
    }

    /** The look being previewed: what is equipped, with the selected item swapped in. */
    previewLook() {
        const look = { ...this.hangar.equipped };
        if (this.selected) look[this.selected.slot] = this.selected.id;
        return look;
    }

    rebuildShip() {
        const look = this.previewLook();
        this.trail?.destroy();
        this.ship?.destroy();
        this.ship = addShip(this, SHIP_AT.x, SHIP_AT.y, look).setDepth(5);
        this.ship.setInteractive({ useHandCursor: true });
        this.ship.on('pointerdown', () => {
            sfx.whoosh();
            barrelRoll(this, this.ship);
        });
        this.trail = attachTrail(this, this.ship, look.trail, ENGINE_OFFSET[this.ship.shipId]);
        this.trail.setDepth(4);
    }

    spawnRock() {
        this.rock = this.add.image(ROCK_AT.x + 120, ROCK_AT.y, 'asteroid').setAlpha(0).setDepth(3);
        this.rock.setScale(110 / this.rock.width);
        this.tweens.add({ targets: this.rock, x: ROCK_AT.x, alpha: 1, duration: 400, ease: 'Sine.easeOut' });
    }

    testFire() {
        if (!this.rock?.active || this.firing) return;
        this.firing = true;
        const look = this.previewLook();
        const from = { x: this.ship.x + NOSE_OFFSET[this.ship.shipId], y: this.ship.y };
        sfx.laser(look.laser);
        fireLaser(this, look.laser, from, { x: ROCK_AT.x - 25, y: this.rock.y }, {
            power: 4,
            onHit: () => {
                sfx.boom(4);
                this.cameras.main.shake(140, 0.006);
                explode(this, look.boom, this.rock.x, this.rock.y, { power: 4 });
                this.rock.destroy();
                this.time.delayedCall(700, () => {
                    this.spawnRock();
                    this.firing = false;
                });
            },
        });
    }

    // ------------------------------------------------------------------
    // Tabs and cards
    // ------------------------------------------------------------------

    buildTabs() {
        this.tabs = {};
        SLOTS.forEach((slot, i) => {
            const x = 700 + i * 118;
            this.tabs[slot] = addButton(this, x, 128, 110, 64, `${SLOT_ICONS[slot]}`, () => this.showSlot(slot), {
                fontSize: 26, color: COLORS.grey, sub: SLOT_NAMES[slot], subColor: '#ffffff', radius: 14,
            });
        });
        this.cards = [];
    }

    showSlot(slot, keepSelection = false) {
        this.slot = slot;
        SLOTS.forEach(other => {
            this.tabs[other].setScale(other === slot ? 1.06 : 1);
            this.tabs[other].label.setColor(other === slot ? '#ffe680' : '#ffffff');
        });
        this.cards.forEach(card => card.destroy());
        this.cards = itemsFor(slot).map((item, i) => this.buildCard(item, i));
        if (!keepSelection) this.selectItem(findItem(slot, this.hangar.equipped[slot]));
    }

    buildCard(item, index) {
        const { cols, dx, dy, card } = GRID;
        const x = GRID.x + (index % cols) * dx;
        const y = GRID.y + Math.floor(index / cols) * dy;
        const status = itemStatus(this.hangar, item);
        const selected = this.selected?.slot === item.slot && this.selected?.id === item.id;

        const container = this.add.container(x, y);
        const g = this.add.graphics();
        drawPanel(g, -card.width / 2, -card.height / 2, card.width, card.height, {
            radius: 18,
            fill: status === 'equipped' ? 0x0f3a24 : 0x0b1030,
            border: selected ? 0xffe680 : status === 'equipped' ? 0x7dff8a : 0x7fb8ff,
        });
        if (selected) {
            g.lineStyle(5, 0xffe680, 1);
            g.strokeRoundedRect(-card.width / 2 - 3, -card.height / 2 - 3, card.width + 6, card.height + 6, 20);
        }
        container.add(g);
        container.add(this.cardIcon(item, status));

        container.add(this.add.text(0, 28, item.name, {
            fontSize: '22px', fontFamily: FONT, fontStyle: 'bold', color: '#ffffff', stroke: '#000000', strokeThickness: 3,
        }).setOrigin(0.5));

        const [label, color] = {
            equipped: ['✔ IN GEBRUIK', '#7dff8a'],
            owned: ['van jou', '#ffffff'],
            buyable: [`⭐ ${item.price}`, '#ffe680'],
            'too-expensive': [`⭐ ${item.price}`, '#8a8fa8'],
            locked: ['🔒 medaille', '#ffb070'],
        }[status];
        container.add(this.add.text(0, 54, label, { fontSize: '19px', fontFamily: 'Arial', color, fontStyle: 'bold' }).setOrigin(0.5));

        container.setSize(card.width, card.height);
        container.setInteractive({ useHandCursor: true });
        container.on('pointerdown', () => {
            sfx.click();
            this.tweens.add({ targets: container, scale: 0.95, duration: 70, yoyo: true });
            this.selectItem(item);
        });
        return container;
    }

    /** A small picture of what the item does, in its own colours. */
    cardIcon(item, status) {
        const dim = status === 'locked' ? 0.45 : 1;
        const look = { ...this.hangar.equipped };
        if (item.slot === 'ship' || item.slot === 'paint') {
            look[item.slot] = item.id;
            const ship = addShip(this, 0, -26, look).setScale(0.55).setAlpha(dim);
            if (ship.anims) ship.anims.stop();
            return ship;
        }
        const g = this.add.graphics({ x: 0, y: -26 }).setAlpha(dim);
        const colors = ICON_COLORS[item.slot][item.id] ?? [0xffffff];
        const pick = i => colors[i % colors.length];

        const bar = (color, x, y, width, height) => {
            g.fillStyle(color, 0.45).fillRect(x, y - height, width, height * 2);
            g.fillStyle(0xffffff, 1).fillRect(x + 3, y - height / 3, width - 6, (height * 2) / 3);
        };
        const ray = (color, angle, inner, outer, thick = 3) => g.lineStyle(thick, color, 1).lineBetween(
            Math.cos(angle) * inner, Math.sin(angle) * inner * 0.8, Math.cos(angle) * outer, Math.sin(angle) * outer * 0.8);
        const shard = (color, x, y, size, turn) => g.fillStyle(color, 1).fillPoints(starPoints(x, y, size, size / 2, 2, turn), true);

        if (item.slot === 'laser') {
            if (item.id === 'straal') {
                [-62, 14].forEach(x => bar(pick(0), x, 0, 48, 7));
            } else if (item.id === 'dubbel') {
                [[-64, -10], [-42, 10], [8, -10], [30, 10]].forEach(([x, y]) => bar(pick(0), x, y, 36, 6));
            } else if (item.id === 'plasma') {
                [-40, 0, 40].forEach(x => { g.fillStyle(pick(0), 0.4).fillCircle(x, 0, 14); g.fillStyle(0xffffff, 1).fillCircle(x, 0, 6); });
            } else if (item.id === 'sterren') {
                [[-20, -9], [30, 9]].forEach(([x, y]) => {
                    [1, 2, 3].forEach(i => g.fillStyle(0x8a8f9c, 0.55 - i * 0.12).fillCircle(x - i * 14, y, 5 + i));
                    g.fillStyle(pick(0), 0.6).fillEllipse(x, y, 30, 15);
                    g.fillStyle(0xffffff, 1).fillEllipse(x + 3, y, 14, 7);
                });
            } else if (item.id === 'bliksem') {
                const points = [-70, -45, -20, 5, 30, 55, 70].map((x, i) => ({ x, y: i % 2 ? -12 : 12 }));
                g.lineStyle(9, pick(0), 0.4).strokePoints(points);
                g.lineStyle(3, 0xffffff, 1).strokePoints(points);
            } else {
                bar(pick(0), -68, 0, 136, 12);
                [-30, 4, 38].forEach(x => g.lineStyle(3, 0x9fc4ff, 1).strokeEllipse(x, 0, 11, 38));
            }
        } else if (item.slot === 'trail') {
            if (item.id === 'regenboog') {
                [-14, -7, 0, 7, 14].forEach((y, i) => g.lineStyle(3, pick(i), 1).lineBetween(-66 + (i % 2) * 22, y, 66 - (i % 3) * 16, y));
                return g;
            }
            for (let i = 0; i < 7; i++) {
                const x = 60 - i * 20;
                const size = 12 - i * 1.3;
                const alpha = 1 - i * 0.12;
                const y = Math.sin(i * 1.7) * 9;
                if (item.id === 'bellen') g.lineStyle(3, pick(i), alpha).strokeEllipse(x, 0, 9, 14 + i * 5);
                else if (item.id === 'ijs') shard(pick(i), x, y, size + 2, i);
                else if (item.id === 'sterretjes') g.lineStyle(3, pick(i), alpha).lineBetween(x - 10, y * 1.6, x + 8, y * 0.8);
                else g.fillStyle(pick(i), alpha).fillCircle(x, 0, size);
            }
        } else if (item.slot === 'boom') {
            if (item.id === 'ringen') {
                g.lineStyle(4, pick(0), 1).strokeCircle(0, 0, 26);
                g.lineStyle(4, pick(1), 1).strokeEllipse(0, 0, 100, 18);
                g.fillStyle(0xffffff, 1).fillCircle(0, 0, 10);
            } else if (item.id === 'sterren') {
                for (let i = 0; i < 16; i++) ray(pick(i), (i / 16) * Math.PI * 2, 14, i % 2 ? 40 : 58);
                g.fillStyle(0xaad4ff, 0.5).fillCircle(0, 0, 20);
                g.fillStyle(0xffffff, 1).fillCircle(0, 0, 11);
            } else if (item.id === 'vuurwerk') {
                [[-34, 8, 14], [-8, -10, 18], [26, 6, 22], [40, -16, 10]].forEach(([x, y, r]) => {
                    g.fillStyle(pick(2), 0.8).fillCircle(x, y, r);
                    g.fillStyle(pick(0), 1).fillCircle(x, y, r * 0.55);
                    g.fillStyle(0xffffff, 1).fillCircle(x, y, r * 0.22);
                });
            } else if (item.id === 'pixels') {
                for (let i = 0; i < 34; i++) {
                    const x = -34 + ((i * 29) % 70);
                    const y = 26 - ((i * 17) % 52);
                    const size = 3 + ((y + 26) / 12);
                    g.fillStyle(pick(i), 1).fillRect(x, y, size, size);
                }
            } else {
                for (let i = 0; i < 10; i++) {
                    const angle = (i / 10) * Math.PI * 2;
                    const x = Math.cos(angle) * 42;
                    const y = Math.sin(angle) * 30;
                    if (item.id === 'confetti') shard(pick(i), x, y, i % 2 ? 9 : 13, i);
                    else g.fillStyle(pick(i), 1).fillCircle(x, y, i % 2 ? 6 : 9);
                }
                g.fillStyle(item.id === 'confetti' ? pick(3) : pick(0), 1).fillCircle(0, 0, 14);
            }
        }
        return g;
    }

    // ------------------------------------------------------------------
    // Selecting, buying, equipping
    // ------------------------------------------------------------------

    selectItem(item) {
        const previous = this.selected;
        this.selected = { slot: item.slot, id: item.id };
        if (this.slot !== item.slot) this.slot = item.slot;
        this.showSlot(item.slot, true);

        const changesShip = !previous || !this.ship || ['ship', 'paint', 'trail'].includes(item.slot)
            || ['ship', 'paint', 'trail'].includes(previous.slot);
        if (changesShip) this.rebuildShip();
        if (previous && (item.slot === 'laser' || item.slot === 'boom')) this.testFire();

        this.refreshAction();
    }

    refreshAction() {
        const item = findItem(this.selected.slot, this.selected.id);
        const status = itemStatus(this.hangar, item);
        this.itemTitle.setText(`${item.name}`);

        const medal = item.medal ? MEDALS.find(entry => entry.id === item.medal) : null;
        const info = {
            equipped: 'Dit gebruik je nu.',
            owned: 'Van jou! Tik GEBRUIKEN.',
            buyable: `Kost ${item.price} ⭐. Je hebt er ${this.hangar.stars}.`,
            'too-expensive': `Kost ${item.price} ⭐. Nog ${item.price - this.hangar.stars} sterren sparen!`,
            locked: medal ? `Medaille nodig: ${medal.name}.\n${medal.hint}` : '',
        }[status];
        this.itemInfo.setText(info);

        const [label, color, enabled] = {
            equipped: ['IN GEBRUIK ✔', COLORS.green, false],
            owned: ['GEBRUIKEN', COLORS.green, true],
            buyable: [`KOPEN  ⭐ ${item.price}`, COLORS.orange, true],
            'too-expensive': [`NOG ${item.price - this.hangar.stars} ⭐ NODIG`, COLORS.grey, false],
            locked: ['🔒 MEDAILLE NODIG', COLORS.grey, false],
        }[status];
        this.action.setLabel(label).setEnabled(enabled);
        this.actionStatus = status;
        this.tweens.killTweensOf(this.action);
        this.action.setScale(1);
        if (status === 'buyable') this.tweens.add({ targets: this.action, scale: 1.05, duration: 600, yoyo: true, repeat: -1 });
    }

    doAction() {
        const { slot, id } = this.selected;
        try {
            if (this.actionStatus === 'buyable') {
                const item = findItem(slot, id);
                this.commit(buyItem(this.hangar, slot, id));
                this.starCounter.set(this.hangar.stars);
                sfx.buy();
                explode(this, 'ringen', SHIP_AT.x, SHIP_AT.y - 40, { power: 6 });
                toast(this, `${item.name.toUpperCase()} GEKOCHT!`, 'Het zit al op je schip.', { y: 630 });
            } else if (this.actionStatus === 'owned') {
                this.commit(equipItem(this.hangar, slot, id));
                explode(this, 'sterren', SHIP_AT.x, SHIP_AT.y, { power: 2 });
            } else {
                return;
            }
        } catch (error) {
            console.error(error);
            return;
        }
        this.showSlot(slot, true);
        this.rebuildShip();
        this.refreshAction();
    }

    /** Save first; only show the change once it is stored. A failed save is visible. */
    commit(hangar) {
        const profile = { ...this.profile, hangar };
        try {
            this.profile = this.store.save(profile);
        } catch (error) {
            this.add.text(640, 700, '⚠ Kon niet bewaard worden. Vraag een ouder om te kijken.', {
                fontSize: '20px', fontFamily: 'Arial', color: '#ffaa44',
            }).setOrigin(0.5);
            throw error;
        }
        this.hangar = this.profile.hangar;
    }

    // ------------------------------------------------------------------
    // Medals
    // ------------------------------------------------------------------

    buildMedals() {
        this.add.text(PREVIEW.x + 10, 590, 'MEDAILLES', title(22, '#ffe680')).setOrigin(0, 0.5);
        MEDALS.forEach((medal, i) => {
            const earned = this.hangar.medals.includes(medal.id);
            const x = PREVIEW.x + 50 + i * 98;
            const y = 652;
            const g = this.add.graphics({ x, y });
            g.fillStyle(earned ? 0xc98a1a : 0x2a2f45, 1).fillCircle(0, 2, 34);
            g.fillStyle(earned ? 0xffd23f : 0x3a4060, 1).fillCircle(0, 0, 32);
            g.lineStyle(3, earned ? 0xfff3b0 : 0x59607e, 1).strokeCircle(0, 0, 32);
            g.fillStyle(earned ? 0xffffff : 0x59607e, earned ? 0.9 : 1).fillPoints(starPoints(0, 0, 18, 8), true);
            const hit = this.add.circle(x, y, 34, 0x000000, 0.001).setInteractive({ useHandCursor: true });
            hit.on('pointerdown', () => {
                sfx.click();
                toast(this, earned ? `${medal.name} ✔` : medal.name, medal.hint, { y: 630, color: earned ? 0xffd23f : 0x7fb8ff, hold: 1800 });
            });
            if (earned) this.tweens.add({ targets: g, angle: { from: -6, to: 6 }, duration: 900 + i * 80, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        });
    }
}
