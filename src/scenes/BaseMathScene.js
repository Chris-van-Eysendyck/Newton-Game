/**
 * NEWTON - Educational Math Game
 * Copyright (c) 2025 Christophe van Eysendyck
 * Licensed under the MIT License
 * https://github.com/Chris-van-Eysendyck/Newton-Game
 *
 * Shared base for every level: sky, ship, target, HUD, effects, stars, question lifecycle,
 * saving, docking. A level only adds its input and its run. See docs/maaltafels-handover.md §3, §10.
 *
 * The rules (what to ask, what counts, what gets saved) live in src/core/ (run.js for the
 * maaltafels, drills.js for level 1–4, rewards.js for stars). This file draws.
 *
 * Settled rules this scene keeps:
 *  - The ship flies itself. The only input is the answer. Nothing to steer or dodge.
 *  - A wrong answer never ends the run and never costs anything but the combo.
 *  - A miss shows the whole sum with the right answer.
 */

import { openProfileStore } from '../storage.js';
import { createLatencyClock } from '../core/clock.js';
import { ProfileError, createProfile } from '../core/profile.js';
import { RunError } from '../core/run.js';
import {
    MEDALS, SLOT_NAMES, affordable, applyAnswer, applyFinish, equippedItem, nextGoal,
} from '../core/rewards.js';
import { DEFAULT_PILOT, resolvePilot } from './pilot.js';
import { createStarfield, preloadSky } from './fx/starfield.js';
import { ENGINE_OFFSET, NOSE_OFFSET, addShip, preloadShips } from './fx/ships.js';
import { attachTrail, explode, fireLaser } from './fx/weapons.js';
import { addStation } from './fx/station.js';
import { sfx } from './fx/sfx.js';
import { FONT, ensureFxTextures } from './fx/textures.js';
import { COLORS, addButton, addStarCounter, drawPanel, toast } from './ui/Button.js';

const WIDTH = 1280;
const HEIGHT = 720;
const SHIP = { x: 170, y: 490 };
const TARGET = { x: 600, y: 490 };
export const PANEL = { x: 380, y: 215, width: 600, height: 240 };

/** The splitshuis inside the panel: total on top, two parts below. */
export const SPLIT = {
    top: { x: PANEL.x, y: PANEL.y - 62 },
    left: { x: PANEL.x - 110, y: PANEL.y + 58 },
    right: { x: PANEL.x + 110, y: PANEL.y + 58 },
    radius: 46,
};

const PRAISE = ['SUPER!', 'TOP!', 'GOED ZO!', 'KNAP!', 'RAAK!', 'YES!', 'WAUW!', 'PRIMA!'];
const PAUSE_AFTER_HIT_MS = 1100;
const PAUSE_AFTER_MISS_MS = 2200;  // long enough to read the whole sum

const PROBLEMS = {
    storage: 'Voortgang kan in deze browser\nniet bewaard worden.',
    profile: 'Dit profiel kan niet geladen worden.\nVraag een ouder om te kijken\nvia ⚙ op het startscherm.',
    'no-tables': 'Er zijn nog geen tafels vrijgegeven.\nVraag een ouder om er een aan te zetten\nvia ⚙ op het startscherm.',
    unknown: 'Er ging iets mis bij het starten.',
};

const textStyle = (size, color = '#ffffff', extra = {}) => ({
    fontSize: `${size}px`,
    fontFamily: FONT, fontStyle: 'bold',
    color,
    stroke: '#000000',
    strokeThickness: Math.max(3, Math.round(size / 9)),
    ...extra,
});

export class BaseMathScene extends Phaser.Scene {

    /**
     * @param {string} key  scene key
     * @param {object} level
     * @param {string} level.levelId     'reis', 'level1' … (also the key for stars and medals)
     * @param {string} level.title
     * @param {string} level.intro
     * @param {(options: { profile: object }) => object} level.createRun
     * @param {boolean} [level.needsProfile]  true: refuse to play without stored progress (maaltafels)
     * @param {string} [level.doneTitle]      heading on the summary
     * @param {boolean} [level.replay]        offer OPNIEUW on the summary
     * @param {{ label: string, scene: string }} [level.more]  an extra button on the summary
     * @param {object} [level.sky]            options for createStarfield
     * @param {string} [level.goodbye]        last line on the summary
     */
    constructor(key, level) {
        super(key);
        this.level = level;
    }

    preload() {
        preloadSky(this);
        preloadShips(this);
        if (!this.textures.exists('asteroid')) this.load.image('asteroid', 'assets/Asteroid2.png');
    }

    create() {
        this.phase = 'loading';  // loading → intro → play → dock → done, or problem
        this.clock = createLatencyClock();
        this.run = null;
        this.store = null;
        this.offline = false;
        this.question = null;
        this.target = null;
        this.saveWarning = null;
        this.misses = 0;
        this.runStars = 0;
        this.runMedals = [];
        this.anchor = { ...SHIP };  // where the ship hovers

        ensureFxTextures(this);
        this.sky = createStarfield(this, this.level.sky);

        addButton(this, 90, 42, 150, 54, '◀ STOP', () => this.scene.start('Start'), { fontSize: 24, color: COLORS.red });
        this.input.keyboard.on('keydown', this.handleKey, this);

        // Leaving mid-run still logs the session; closing the tab too.
        this.onPageHide = () => this.finishAndSave();
        this.onPageShow = event => event.persisted && this.scene.start('Start');
        window.addEventListener('pagehide', this.onPageHide);
        window.addEventListener('pageshow', this.onPageShow);
        // A phone app is sent to the background and maybe killed there, without a pagehide.
        this.hiddenAt = null;
        this.onVisibility = () => (document.hidden ? this.goneToBackground() : this.backFromBackground());
        document.addEventListener('visibilitychange', this.onVisibility);
        this.events.once('shutdown', this.cleanUp, this);

        const profile = this.loadProfile();
        if (!profile) return;

        try {
            this.run = this.level.createRun({ profile });
        } catch (error) {
            this.showProblem(error instanceof RunError ? PROBLEMS[error.code] ?? PROBLEMS.unknown : PROBLEMS.unknown, error);
            return;
        }

        this.pilotName = profile.name;
        this.hangar = profile.hangar;
        this.buildShip();
        this.buildHud();
        this.buildPlayfield();
        this.createInput();
        this.showIntro();

        if (this.offline) {
            this.add.text(640, 702, '⚠ Deze browser kan niets bewaren: je sterren blijven niet staan.', {
                fontSize: '20px', fontFamily: 'Arial', color: '#ffaa44',
            }).setOrigin(0.5);
        }
    }

    /** The pilot's profile, or null after showing why there is none. */
    loadProfile() {
        try {
            this.store = openProfileStore();
        } catch (error) {
            if (this.level.needsProfile) {
                this.showProblem(PROBLEMS.storage, error);
                return null;
            }
            // Level 1–4 still play without storage; they just can't keep the stars.
            this.offline = true;
            return createProfile(DEFAULT_PILOT);
        }

        let slug = this.registry.get('activeProfile');
        if (!slug) {
            const pilot = resolvePilot(this.registry);
            slug = pilot.status === 'ok' ? pilot.slug : null;
        }
        try {
            return this.store.load(slug);
        } catch (error) {
            this.showProblem(error instanceof ProfileError ? PROBLEMS.profile : PROBLEMS.unknown, error);
            return null;
        }
    }

    update(time, delta) {
        this.sky?.update(delta);
        if (this.ship && this.phase !== 'dock' && this.phase !== 'done') {
            if (!this.ship.flying) this.ship.y = this.anchor.y + Math.sin(time / 520) * 7;
            this.glow?.setPosition(this.ship.x, this.ship.y);
        }
        if (this.target?.active && !this.target.leaving) {
            this.target.angle += 0.25;
            this.target.y = TARGET.y + Math.sin(time / 700) * 9;
        }
    }

    // ------------------------------------------------------------------
    // Hooks for the level
    // ------------------------------------------------------------------

    /** Build the input controls, hidden until the first question. */
    createInput() {}

    /** A new question is on screen: reset and enable the input. */
    onQuestion(question) {}

    /** A key went down while playing. */
    onKey(event) {}

    /** The answer was judged; the base shows the feedback. */
    onAnswered(result) {}

    /** What a right answer sets off. Here: shoot the target. */
    hitEffect(result, stars) {
        this.shootTarget(result, stars);
    }

    /** The end of the level on screen; ends in showSummary(). Here: dock at the station. */
    arrive() {
        this.dockAtStation();
    }

    /** The leg is over: hide the input. */
    onDock() {}

    // ------------------------------------------------------------------
    // Building
    // ------------------------------------------------------------------

    buildShip() {
        const look = this.hangar.equipped;
        this.glow = this.add.image(this.anchor.x, this.anchor.y, 'fx-dot').setTint(0x66ccff).setBlendMode(Phaser.BlendModes.ADD)
            .setScale(5).setAlpha(0).setDepth(4);
        this.ship = addShip(this, -200, this.anchor.y, look).setDepth(5);
        this.trail = attachTrail(this, this.ship, equippedItem(this.hangar, 'trail').id, ENGINE_OFFSET[this.ship.shipId]);
        this.shield = this.add.circle(this.anchor.x, this.anchor.y, 88).setStrokeStyle(5, 0x66ccff).setAlpha(0).setDepth(6);
        this.tweens.add({ targets: this.ship, x: this.anchor.x, duration: 900, ease: 'Cubic.easeOut' });
    }

    buildHud() {
        this.starCounter = addStarCounter(this, 1180, 42, this.hangar.stars).setDepth(50);

        // The leg as a flight from here to the dock. Distance, never a mastery count.
        this.progress = this.add.container(0, 0).setVisible(false);
        const track = this.add.graphics();
        track.fillStyle(0x000000, 0.45).fillRoundedRect(350, 34, 580, 18, 9);
        track.lineStyle(2, 0x7fb8ff, 0.6).strokeRoundedRect(350, 34, 580, 18, 9);
        this.progressFill = this.add.rectangle(356, 43, 0, 8, 0x66ccff).setOrigin(0, 0.5);
        const dock = this.add.circle(930, 43, 14, 0x0b1030).setStrokeStyle(4, 0x66ccff);
        this.progressShip = addShip(this, 360, 43, this.hangar.equipped).setScale(0.28);
        this.progress.add([track, this.progressFill, dock, this.progressShip]);

        this.comboText = this.add.text(1240, 100, '', textStyle(30, '#ffdd44')).setOrigin(1, 0.5).setDepth(50);
    }

    buildPlayfield() {
        this.panel = this.add.graphics();
        drawPanel(this.panel, PANEL.x - PANEL.width / 2, PANEL.y - PANEL.height / 2, PANEL.width, PANEL.height, { radius: 26 });

        this.questionText = this.add.text(PANEL.x, PANEL.y - 45, '', textStyle(84)).setOrigin(0.5);

        // The splitshuis: lines first so the bubbles sit on top of them.
        const lines = this.add.graphics();
        lines.lineStyle(5, 0x6fdd86, 0.9);
        lines.lineBetween(SPLIT.top.x, SPLIT.top.y, SPLIT.left.x, SPLIT.left.y);
        lines.lineBetween(SPLIT.top.x, SPLIT.top.y, SPLIT.right.x, SPLIT.right.y);
        const bubble = (at, fill) => this.add.circle(at.x, at.y, SPLIT.radius, fill, 1).setStrokeStyle(4, 0xffffff, 0.85);
        this.splitBubbles = { top: bubble(SPLIT.top, 0x24306e), left: bubble(SPLIT.left, 0x24306e), right: bubble(SPLIT.right, 0x3a2a6e) };
        this.splitTop = this.add.text(SPLIT.top.x, SPLIT.top.y, '', textStyle(52)).setOrigin(0.5);
        this.splitLeft = this.add.text(SPLIT.left.x, SPLIT.left.y, '', textStyle(48, '#ffe680')).setOrigin(0.5);
        this.splitItems = [lines, ...Object.values(this.splitBubbles), this.splitTop, this.splitLeft];

        this.feedbackText = this.add.text(PANEL.x, PANEL.y + PANEL.height / 2 + 48, '', textStyle(46, '#6fdd86')).setOrigin(0.5);

        this.playfield = [this.panel, this.questionText, this.feedbackText, ...this.splitItems];
        this.playfield.forEach(item => item.setVisible(false));
    }

    showIntro() {
        this.phase = 'intro';
        const box = this.add.graphics();
        drawPanel(box, 300, 110, 680, 420, { radius: 30 });
        const title = this.add.text(640, 175, this.level.title, textStyle(64, '#7dff8a')).setOrigin(0.5);
        const hello = this.add.text(640, 255, `Hallo ${this.pilotName}!`, textStyle(40)).setOrigin(0.5);
        const intro = this.add.text(640, 300, this.level.intro, {
            fontSize: '28px', fontFamily: 'Arial', color: '#ffe680', align: 'center', lineSpacing: 10,
        }).setOrigin(0.5, 0);
        const button = addButton(this, 640, 600, 300, 96, 'START ▶', () => this.begin(), { fontSize: 40, color: COLORS.green });
        this.tweens.add({ targets: button, scale: 1.05, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        this.introItems = [box, title, hello, intro, button];
        this.introItems.forEach(item => {
            item.setAlpha(0);
            this.tweens.add({ targets: item, alpha: 1, duration: 400, delay: 300 });
        });
    }

    begin() {
        if (this.phase !== 'intro') return;
        this.introItems.forEach(item => item.destroy());
        this.phase = 'play';
        sfx.whoosh();
        this.sky.boost(4);
        this.progress.setVisible(true);
        this.playfield.forEach(item => item.setVisible(true));
        this.spawnTarget();
        this.askNext();
        try {
            window.goatcounter?.count?.({ path: `start-${this.level.levelId}`, title: this.level.title, event: true });
        } catch {
            // Analytics never get in the way of a sum.
        }
    }

    // ------------------------------------------------------------------
    // Question lifecycle
    // ------------------------------------------------------------------

    askNext() {
        if (this.phase !== 'play') return;
        const question = this.run.next();
        if (!question) {
            this.dock();
            return;
        }
        this.question = question;
        this.clock.reset();
        this.feedbackText.setText('');
        this.renderQuestion(question);
        this.updateHud();
        this.onQuestion(question);

        // The clock starts once the question is actually drawn, not when it is chosen.
        this.game.events.once(Phaser.Core.Events.POST_RENDER, () => {
            if (this.question === question) this.clock.start();
        });
    }

    renderQuestion(question) {
        const split = question.shape === 'split';
        this.splitItems.forEach(item => item.setVisible(split));
        this.questionText.setVisible(!split);
        if (split) {
            this.splitTop.setText(String(question.total)).setColor('#ffffff');
            this.splitLeft.setText(String(question.left));
            this.splitBubbles.right.setFillStyle(0x3a2a6e);
            this.tweens.add({ targets: [this.splitTop, this.splitLeft], scale: { from: 0.4, to: 1 }, duration: 260, ease: 'Back.easeOut' });
        } else {
            this.questionText.setText(question.text).setColor('#ffffff');
            this.tweens.add({ targets: this.questionText, scale: { from: 0.85, to: 1 }, duration: 220, ease: 'Back.easeOut' });
        }
    }

    /** The level calls this on the first keypress or tap of an answer. */
    markInput() {
        this.clock.mark();
    }

    /** The level calls this with the child's answer. */
    submit(value) {
        if (this.phase !== 'play' || !this.question) return;
        this.clock.mark();
        const result = this.run.answer({ value, latencyMs: this.clock.latencyMs });
        this.question = null;

        const firstTry = result.firstTry ?? !result.question.isRepeat;
        const reward = applyAnswer(this.hangar, {
            correct: result.correct, firstTry, combo: result.combo, levelId: this.level.levelId,
        });
        this.hangar = reward.hangar;
        this.runStars += reward.stars;
        if (!result.correct) this.misses += 1;
        this.save(this.currentProfile());

        this.onAnswered(result);
        if (result.correct) this.hit(result, reward.stars);
        else this.miss(result);
        this.updateHud();
        this.celebrateMedals(reward.medals);

        this.time.delayedCall(result.correct ? PAUSE_AFTER_HIT_MS : PAUSE_AFTER_MISS_MS, () => this.askNext());
    }

    currentProfile() {
        return { ...this.run.profile, hangar: this.hangar };
    }

    updateHud() {
        const progress = this.run.progress;
        let done;
        if (progress.fraction !== undefined) {
            done = progress.fraction;
        } else {
            const { phase, mainAsked, legLength } = progress;
            done = phase === 'end' || this.phase !== 'play' || !legLength
                ? 1
                : Math.max(0, mainAsked - (this.question ? 1 : 0)) / legLength;
        }
        done = Math.min(1, done);
        this.tweens.add({ targets: this.progressShip, x: 360 + 570 * done, duration: 300 });
        this.tweens.add({ targets: this.progressFill, width: 568 * done, duration: 300 });

        const combo = progress.combo;
        this.comboText.setText(combo >= 2 ? `COMBO ×${combo}` : '');
        // The ship glows brighter as the combo builds.
        this.tweens.add({ targets: this.glow, alpha: Math.min(0.55, combo * 0.06), duration: 250 });
    }

    // ------------------------------------------------------------------
    // Feedback
    // ------------------------------------------------------------------

    hit(result, stars) {
        this.feedbackText.setText(Phaser.Utils.Array.GetRandom(PRAISE)).setColor('#6fdd86').setScale(0);
        this.tweens.add({ targets: this.feedbackText, scale: 1, duration: 260, ease: 'Back.easeOut' });

        if (result.question.shape === 'split') {
            this.splitBubbles.right.setFillStyle(0x1f7a3a);
        } else {
            this.questionText.setText(result.question.text.replace('?', String(result.answer))).setColor('#7dff8a');
        }
        if (result.combo >= 2) {
            this.tweens.add({ targets: this.comboText, scale: 1.35, duration: 120, yoyo: true });
        }

        this.hitEffect(result, stars);
    }

    shootTarget(result, stars) {
        const power = Math.min(10, result.combo);
        const nose = { x: this.ship.x + NOSE_OFFSET[this.ship.shipId], y: this.ship.y };
        const target = this.target ?? { x: TARGET.x, y: TARGET.y };
        const laser = equippedItem(this.hangar, 'laser').id;
        sfx.laser(laser);
        this.tweens.add({ targets: this.ship, x: this.anchor.x - 10, duration: 60, yoyo: true });
        fireLaser(this, laser, nose, { x: target.x - 30, y: target.y }, {
            power,
            onHit: () => {
                // The shake grows with the combo: the thing he is building should feel like it.
                this.cameras.main.shake(170, Math.min(0.014, 0.003 + power * 0.001));
                this.sky.boost(1.5 + power * 0.25);
                sfx.boom(power);
                const at = this.explodeTarget(power);
                if (stars > 0 && at) this.flyStars(stars, at);
            },
        });
    }

    /** Show the whole sum, flicker the shield. No damage, no lost life, no red. */
    miss(result) {
        sfx.miss();
        if (result.question.shape === 'split') {
            this.splitBubbles.right.setFillStyle(0x7a5a10);
        } else {
            this.questionText.setText(result.question.text.replace('?', String(result.answer))).setColor('#ffdd44');
        }
        this.feedbackText.setText('KIJK GOED!').setColor('#ffdd44').setScale(1);

        this.shield.setPosition(this.ship.x, this.ship.y).setAlpha(0.9);
        this.tweens.add({
            targets: this.shield,
            alpha: 0.15,
            duration: 110,
            yoyo: true,
            repeat: 4,
            onComplete: () => this.shield.setAlpha(0),
        });
    }

    /** Stars pop out of the explosion and fly to the counter, one coin sound each. */
    flyStars(count, from) {
        const visible = Math.min(count, 6);
        const shares = Array.from({ length: visible }, (_, i) => Math.floor(count / visible) + (i < count % visible ? 1 : 0));
        const to = this.starCounter.target();

        const plus = this.add.text(from.x, from.y - 70, `+${count}`, textStyle(40, '#ffe680')).setOrigin(0.5).setDepth(60);
        this.tweens.add({ targets: plus, y: from.y - 130, alpha: 0, duration: 1000, ease: 'Sine.easeOut', onComplete: () => plus.destroy() });

        shares.forEach((share, i) => {
            const star = this.add.image(from.x, from.y, 'star-coin').setScale(0.2).setDepth(60);
            const angle = (i / visible) * Math.PI * 2 - Math.PI / 2;
            this.tweens.add({
                targets: star,
                x: from.x + Math.cos(angle) * 70,
                y: from.y + Math.sin(angle) * 70,
                scale: 0.9,
                angle: 180,
                duration: 280,
                ease: 'Back.easeOut',
                onComplete: () => this.tweens.add({
                    targets: star,
                    x: to.x,
                    y: to.y,
                    scale: 0.5,
                    duration: 520,
                    delay: i * 90,
                    ease: 'Cubic.easeIn',
                    onComplete: () => {
                        star.destroy();
                        sfx.coin(i);
                        this.starCounter.bump(share);
                    },
                }),
            });
        });
    }

    celebrateMedals(ids) {
        ids.forEach((id, i) => {
            this.runMedals.push(id);
            const medal = MEDALS.find(entry => entry.id === id);
            this.time.delayedCall(600 + i * 2800, () => {
                sfx.medal();
                toast(this, `MEDAILLE: ${medal.name.toUpperCase()}!`, 'Kijk in de hangar wat je nu kan kopen.', { y: 640 });
            });
        });
    }

    spawnTarget() {
        this.target = this.add.image(TARGET.x + 260, TARGET.y, 'asteroid').setAlpha(0);
        this.target.setScale(Phaser.Math.FloatBetween(130, 160) / this.target.width);
        this.target.setTint(Phaser.Utils.Array.GetRandom([0xffffff, 0xffe6cc, 0xd6e6ff, 0xe6ffd6]));
        this.tweens.add({ targets: this.target, x: TARGET.x, alpha: 1, duration: 520, ease: 'Sine.easeOut' });
    }

    explodeTarget(power) {
        const target = this.target;
        if (!target?.active) return null;
        const at = { x: target.x, y: target.y };
        explode(this, equippedItem(this.hangar, 'boom').id, at.x, at.y, { power });
        target.destroy();
        this.target = null;
        this.time.delayedCall(380, () => {
            if (this.phase === 'play') this.spawnTarget();
        });
        return at;
    }

    // ------------------------------------------------------------------
    // End of the leg
    // ------------------------------------------------------------------

    dock() {
        this.phase = 'dock';

        // A finished level pays its bonus; leaving early never does.
        const finish = applyFinish(this.hangar, { levelId: this.level.levelId, completed: true, misses: this.misses });
        this.hangar = finish.hangar;
        this.finishBonus = finish.stars;
        this.runStars += finish.stars;
        finish.medals.forEach(id => this.runMedals.push(id));

        this.finishAndSave();
        this.onDock();
        this.updateHud();

        this.playfield.forEach(item => item.setVisible(false));
        this.comboText.setText('');
        if (this.target) {
            this.target.leaving = true;
            this.tweens.add({ targets: this.target, alpha: 0, duration: 300 });
        }

        this.arrive();
    }

    dockAtStation() {
        // The station glides in from the right; the ship is pulled into its docking port.
        const station = addStation(this, 1560, this.anchor.y - 40, { scale: 0.8 });
        this.sky.setSpeed(0.4);
        this.tweens.add({
            targets: station,
            x: 1085,
            duration: 1400,
            ease: 'Sine.easeOut',
            onComplete: () => station.dock(this.ship, NOSE_OFFSET[this.ship.shipId], () => {
                sfx.coin(6);
                this.time.delayedCall(1100, () => this.showSummary());  // a moment to see it docked
            }),
        });
    }

    showSummary() {
        this.phase = 'done';
        const { correct, bestCombo } = this.run.progress;

        // Stars still in flight land anyway; the counter ends on what is saved, bonus included.
        this.time.delayedCall(1800, () => this.starCounter.set(this.hangar.stars));
        this.tweens.add({ targets: this.glow, alpha: 0, duration: 300 });

        const box = this.add.graphics().setDepth(20);
        drawPanel(box, 250, 70, 780, 530, { radius: 32, border: 0xffd23f, alpha: 0.94 });
        const items = [box];
        const add = item => {
            item.setDepth(21);
            items.push(item);
            return item;
        };

        add(this.add.text(640, 128, this.level.doneTitle ?? 'AANGEMEERD!', textStyle(62, '#7dff8a')).setOrigin(0.5));

        const lines = [`${correct} ${correct === 1 ? 'som' : 'sommen'} juist`];
        if (bestCombo >= 2) lines.push(`Beste combo: ×${bestCombo}`);
        add(this.add.text(640, 205, lines.join('   ·   '), { fontSize: '28px', fontFamily: 'Arial', color: '#ffffff', fontStyle: 'bold' }).setOrigin(0.5));

        // The star tally counts up, so the reward lands.
        add(this.add.image(560, 285, 'star-coin').setScale(1.5));
        const tally = add(this.add.text(600, 285, '+0', textStyle(58, '#ffe680')).setOrigin(0, 0.5));
        this.tweens.addCounter({
            from: 0,
            to: this.runStars,
            duration: Math.min(1600, 120 * this.runStars + 200),
            onUpdate: tween => tally.setText(`+${Math.round(tween.getValue())}`),
            onComplete: () => this.runStars > 0 && sfx.coin(8),
        });
        const bonus = [];
        if (this.finishBonus) bonus.push(this.misses === 0 ? `uitgespeeld + foutloos: +${this.finishBonus}` : `uitgespeeld: +${this.finishBonus}`);
        if (bonus.length) add(this.add.text(640, 340, bonus.join(''), { fontSize: '22px', fontFamily: 'Arial', color: '#ffe680' }).setOrigin(0.5));

        let y = 385;
        this.runMedals.forEach(id => {
            const medal = MEDALS.find(entry => entry.id === id);
            add(this.add.text(640, y, `🏅 Nieuwe medaille: ${medal.name}`, { fontSize: '26px', fontFamily: 'Arial', color: '#ffffff', fontStyle: 'bold' }).setOrigin(0.5));
            y += 34;
        });

        // What next: something to buy now, or how far to the next thing.
        const canBuy = affordable(this.hangar).length > 0;
        const goal = nextGoal(this.hangar);
        if (canBuy) {
            add(this.add.text(640, y + 18, 'Je kan iets nieuws kopen in de hangar!', textStyle(26, '#7dff8a')).setOrigin(0.5));
        } else if (goal) {
            const missing = goal.price - this.hangar.stars;
            add(this.add.text(640, y + 6, `Nog ${missing} ⭐ tot ${goal.name} (${SLOT_NAMES[goal.slot].toLowerCase()})`, {
                fontSize: '24px', fontFamily: 'Arial', color: '#ffffff',
            }).setOrigin(0.5));
            const bar = add(this.add.graphics());
            bar.fillStyle(0x000000, 0.5).fillRoundedRect(440, y + 28, 400, 16, 8);
            bar.fillStyle(0xffd23f, 1).fillRoundedRect(440, y + 28, Math.max(16, 400 * (this.hangar.stars / goal.price)), 16, 8);
        }

        if (this.level.goodbye) {
            add(this.add.text(640, 520, this.level.goodbye.replace('{name}', this.pilotName), {
                fontSize: '28px', fontFamily: 'Arial', color: '#ffffff', fontStyle: 'bold',
            }).setOrigin(0.5));
        }

        const buttons = [
            ['MENU', COLORS.blue, () => this.scene.start('Start')],
            ['HANGAR', COLORS.purple, () => this.scene.start('Hangar', { back: 'Start' })],
        ];
        if (this.level.more) buttons.push([this.level.more.label, COLORS.orange, () => this.scene.start(this.level.more.scene)]);
        if (this.level.replay) buttons.push(['OPNIEUW', COLORS.green, () => this.scene.restart()]);
        const spacing = 250;
        buttons.forEach(([label, color, onClick], i) => {
            const x = 640 + (i - (buttons.length - 1) / 2) * spacing;
            const button = add(addButton(this, x, 645, 220, 80, label, onClick, { fontSize: 32, color }));
            if (label === 'HANGAR' && canBuy) {
                this.tweens.add({ targets: button, scale: 1.08, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
            }
        });

        items.forEach((item, i) => {
            item.setAlpha(0);
            this.tweens.add({ targets: item, alpha: 1, duration: 300, delay: i * 40 });
        });

        [[330, 160], [640, 90], [950, 160]].forEach(([x, y2], i) => {
            this.time.delayedCall(i * 260, () => explode(this, 'vuurwerk', x, y2));
        });
        this.time.delayedCall(200, () => sfx.medal());
    }

    // ------------------------------------------------------------------
    // Plumbing
    // ------------------------------------------------------------------

    handleKey(event) {
        if (event.repeat) return;
        if (event.key === 'Escape') {
            this.scene.start('Start');
        } else if (event.key === 'Enter' && this.phase === 'intro') {
            this.begin();
        } else if (event.key === 'Enter' && this.phase === 'done') {
            this.scene.start('Start');
        } else if (this.phase === 'play') {
            this.onKey(event);
        }
    }

    /** Log the session once. Runs on docking, on leaving the scene and when the tab closes. */
    finishAndSave() {
        if (!this.run || this.run.progress.finished) return;
        const { answered } = this.run.progress;
        this.run.finish();
        if (answered > 0) this.save(this.currentProfile());
    }

    /** Keep what is done so far, session included; the level waits where it was. */
    goneToBackground() {
        this.hiddenAt = Date.now();
        this.clock.interrupt();
        if (!this.run?.checkpoint || this.run.progress.finished || this.run.progress.answered === 0) return;
        this.save({ ...this.run.checkpoint(), hangar: this.hangar });
    }

    backFromBackground() {
        if (this.hiddenAt !== null) this.run?.addAway?.(Date.now() - this.hiddenAt);
        this.hiddenAt = null;
    }

    /** A failed save must be visible: a data gap never passes as a clean report. */
    save(profile) {
        if (this.offline) return;
        try {
            this.store.save(profile);
        } catch (error) {
            console.error('Saving the profile failed', error);
            if (this.saveWarning || !this.sys.isActive()) return;
            this.saveWarning = this.add.text(640, 702, '⚠ Voortgang kon niet bewaard worden. Vraag een ouder om te kijken.', {
                fontSize: '22px',
                fontFamily: 'Arial',
                color: '#ffaa44',
            }).setOrigin(0.5).setDepth(100);
        }
    }

    showProblem(text, error) {
        console.error(error);
        this.phase = 'problem';
        const box = this.add.graphics();
        drawPanel(box, 290, 190, 700, 280, { border: 0xffaa44 });
        this.add.text(640, 330, text, {
            fontSize: '34px',
            fontFamily: 'Arial',
            color: '#ffffff',
            align: 'center',
            lineSpacing: 8,
        }).setOrigin(0.5);
        addButton(this, 640, 560, 280, 80, '◀ TERUG', () => this.scene.start('Start'), { fontSize: 32 });
    }

    cleanUp() {
        this.finishAndSave();
        window.removeEventListener('pagehide', this.onPageHide);
        window.removeEventListener('pageshow', this.onPageShow);
        document.removeEventListener('visibilitychange', this.onVisibility);
    }
}
