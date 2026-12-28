/**
 * NEWTON - Educational Math Game
 * Copyright (c) 2025 Christophe van Eysendyck
 * Licensed under the MIT License
 * https://github.com/Chris-van-Eysendyck/Newton-Game
 *
 * Tafeltrainer: one table, in order and then shuffled (rules in core/tablepractice.js). Every sum
 * answered right flies the ship one stop closer to the sun, so each round is one trip from Neptunus.
 * The table comes from the registry ('practiceTable'), set by TafelKiezer.
 */

import { createTableRun, tableLevelId } from '../core/tablepractice.js';
import { NumpadMathScene } from './NumpadMathScene.js';
import { PANEL } from './BaseMathScene.js';
import { ROUTE, SUN_INDEX, addBody, mapColor } from './fx/planets.js';
import { explode } from './fx/weapons.js';
import { sfx } from './fx/sfx.js';
import { FONT } from './fx/textures.js';
import { equippedItem } from '../core/rewards.js';

const HERE = { x: 170, y: 565 };
const THERE = { x: 640, y: 565 };
const SHIP_Y = 460;
const LABEL_Y = 684;
// Together shorter than the pause after a hit, so the ship is home before the next sum.
const FLY_MS = 520;
const PAN_MS = 380;
const INTERLUDE_MS = 3000;

const ROUND_LABELS = { volgorde: 'OP VOLGORDE', dooreen: 'DOOR ELKAAR' };

export class TafelScene extends NumpadMathScene {

    constructor() {
        super('TafelScene', {});
    }

    init() {
        this.table = this.registry.get('practiceTable') ?? 1;
        this.level = {
            levelId: tableLevelId(this.table),
            title: `TAFEL VAN ${this.table}`,
            intro: 'Eerst op volgorde, dan door elkaar.\nElke juiste som brengt je\ndichter bij de zon!\n\nTik het antwoord en druk op OK.',
            createRun: ({ profile }) => createTableRun({ table: this.table, profile }),
            doneTitle: 'JE BENT BIJ DE ZON!',
            replay: true,
            more: { label: 'TAFELS', scene: 'TafelKiezer' },
            sky: { planet: null },  // the planets here are the real ones
        };
        this.stop = 0;
        this.here = null;
        this.there = null;
        this.interludeDone = false;
    }

    // ------------------------------------------------------------------
    // Building
    // ------------------------------------------------------------------

    buildShip() {
        this.anchor.y = SHIP_Y;
        super.buildShip();
    }

    /** The progress bar becomes a map: a dot per stop, the sun at the end. */
    buildHud() {
        super.buildHud();
        ROUTE.forEach((body, i) => {
            const dot = this.add.circle(360 + 57 * i, 43, body.sun ? 17 : 8, mapColor(body)).setStrokeStyle(2, 0xffffff, 0.8);
            this.progress.add(dot);
        });
        this.progress.bringToTop(this.progressShip);
        this.roundText = this.add.text(640, 77, '', {
            fontSize: '20px', fontFamily: FONT, fontStyle: 'bold', color: '#ffe680', stroke: '#000000', strokeThickness: 4,
        }).setOrigin(0.5);
        this.progress.add(this.roundText);
    }

    updateHud() {
        super.updateHud();
        this.roundText.setText(`TAFEL VAN ${this.table}  ·  ${ROUND_LABELS[this.run.progress.round]}`);
    }

    /** No asteroid to shoot: the next planet is the target. */
    spawnTarget() {
        this.placeAt(0);
    }

    makeStop(at, index) {
        const body = addBody(this, at.x, at.y, index).setDepth(-2);
        const label = this.add.text(at.x, LABEL_Y, ROUTE[index].name, {
            fontSize: '22px', fontFamily: FONT, fontStyle: 'bold', color: '#cfe0ff', stroke: '#000000', strokeThickness: 4,
        }).setOrigin(0.5).setDepth(-1);
        if (ROUTE[index].sun) {
            this.tweens.add({ targets: body, scale: 1.05, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        }
        return [body, label];
    }

    clearStops() {
        for (const item of [...(this.here ?? []), ...(this.there ?? [])]) {
            this.tweens.killTweensOf(item);
            item.destroy();
        }
        this.here = null;
        this.there = null;
    }

    /** Put the ship at a stop, with the next one ahead. */
    placeAt(index) {
        this.clearStops();
        this.stop = index;
        this.here = this.makeStop(HERE, index);
        this.there = index < SUN_INDEX ? this.makeStop(THERE, index + 1) : null;
        [...this.here, ...(this.there ?? [])].forEach(item => {
            item.setAlpha(0);
            this.tweens.add({ targets: item, alpha: 1, duration: 400 });
        });
    }

    // ------------------------------------------------------------------
    // Flying
    // ------------------------------------------------------------------

    hitEffect(result, stars) {
        if (stars > 0) this.flyStars(stars, { x: this.ship.x + 60, y: this.ship.y });
        if (this.run.progress.stop > this.stop) this.flyToNext();
        else sfx.coin(2);  // a sum in between: right, but not a new stop
    }

    /** Dive between the planets to the next one, then the view moves along. */
    flyToNext() {
        const from = this.anchor.x;
        this.ship.flying = true;
        this.stop += 1;
        sfx.whoosh();
        this.sky.boost(5);
        this.tweens.addCounter({
            from: 0,
            to: 1,
            duration: FLY_MS,
            ease: 'Sine.easeInOut',
            onUpdate: tween => {
                const t = tween.getValue();
                this.ship.setPosition(from + (THERE.x - from) * t, SHIP_Y + Math.sin(t * Math.PI) * 60);
                this.ship.setAngle(Math.cos(t * Math.PI) * 14 * Math.sin(t * Math.PI));
            },
            onComplete: () => this.pan(),
        });
    }

    pan() {
        this.ship.setAngle(0);
        const left = this.here;
        this.here = this.there;
        this.there = this.stop < SUN_INDEX ? this.makeStop({ x: THERE.x + 470, y: THERE.y }, this.stop + 1) : null;
        const slide = (targets, x, extra = {}) =>
            this.tweens.add({ targets, x, duration: PAN_MS, ease: 'Sine.easeInOut', ...extra });
        slide(left, HERE.x - 470, { onComplete: () => left.forEach(item => item.destroy()) });
        slide(this.here, HERE.x);
        if (this.there) slide(this.there, THERE.x);
        slide(this.ship, this.anchor.x, { onComplete: () => { this.ship.flying = false; } });
    }

    // ------------------------------------------------------------------
    // Between the rounds, and the end
    // ------------------------------------------------------------------

    askNext() {
        const { roundOver, completed } = this.run.progress;
        if (this.phase === 'play' && roundOver && !completed && !this.interludeDone) {
            this.interludeDone = true;
            this.interlude();
            return;
        }
        super.askNext();
    }

    /** At the sun after the round in order: jump back to Neptunus for the shuffled one. */
    interlude() {
        this.questionText.setVisible(false);
        this.feedbackText.setText('');
        const say = (y, text, size, color) => this.add.text(PANEL.x, y, text, {
            fontSize: `${size}px`, fontFamily: FONT, fontStyle: 'bold', color, stroke: '#000000', strokeThickness: 6, align: 'center',
        }).setOrigin(0.5).setDepth(3);
        const lines = [
            say(PANEL.y - 55, 'BIJ DE ZON!', 58, '#7dff8a'),
            say(PANEL.y + 35, 'Terug naar Neptunus:\nnu alles door elkaar!', 34, '#ffe680'),
        ];
        this.tweens.add({ targets: lines, scale: { from: 0.6, to: 1 }, duration: 300, ease: 'Back.easeOut' });
        sfx.medal();

        this.time.delayedCall(INTERLUDE_MS * 0.45, () => {
            this.ship.flying = true;
            sfx.whoosh();
            this.sky.boost(16);
            this.tweens.add({
                targets: this.ship,
                x: 1500,
                duration: 600,
                ease: 'Quad.easeIn',
                onComplete: () => {
                    this.placeAt(0);
                    this.ship.x = -200;
                    this.tweens.add({
                        targets: this.ship,
                        x: this.anchor.x,
                        duration: 600,
                        ease: 'Cubic.easeOut',
                        onComplete: () => { this.ship.flying = false; },
                    });
                },
            });
        });
        this.time.delayedCall(INTERLUDE_MS, () => {
            lines.forEach(line => line.destroy());
            super.askNext();
        });
    }

    /** No station here: a lap of honour around the sun. */
    arrive() {
        this.roundText.setText('');
        const [sun, label] = this.here;
        label.setVisible(false);
        this.ship.flying = true;
        this.tweens.add({ targets: sun, x: 640, y: 400, duration: 900, ease: 'Sine.easeInOut' });
        this.tweens.killTweensOf(this.glow);
        this.glow.setAlpha(0);  // the base only moves it along while playing
        const orbit = t => {
            const angle = Math.PI + t * Math.PI * 2;
            return { x: 640 + Math.cos(angle) * 290, y: 400 + Math.sin(angle) * 130 };
        };
        this.tweens.add({ targets: this.ship, x: orbit(0).x, y: orbit(0).y, duration: 900, ease: 'Sine.easeInOut' });
        this.time.delayedCall(950, () => {
            sfx.whoosh();
            this.tweens.addCounter({
                from: 0,
                to: 1,
                duration: 1900,
                ease: 'Sine.easeInOut',
                onUpdate: tween => {
                    const t = tween.getValue();
                    const at = orbit(t);
                    this.ship.setPosition(at.x, at.y);
                    // Over the top flying right, in front; back behind the sun flying left.
                    const back = t > 0.5;
                    this.ship.setFlipX(back).setDepth(back ? -3 : 5);
                    this.trail.emitting = !back;  // the trail only knows how to blow to the left
                },
                onComplete: () => {
                    this.ship.setFlipX(false).setDepth(5);
                    this.trail.emitting = true;
                    explode(this, equippedItem(this.hangar, 'boom').id, 640, 400, { power: 8 });
                    sfx.coin(6);
                    this.time.delayedCall(500, () => this.showSummary());
                },
            });
        });
    }
}
