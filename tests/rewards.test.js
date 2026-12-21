/**
 * Drills (Level 1–4) and the hangar: stars, buying, medals, the v1 → v2 profile migration.
 * Run with `npm test`.
 */

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';

import { DRILLS, REQUEUE_GAP, createDrillRun, makeDrillQuestion } from '../src/core/drills.js';
import {
    CATALOGUE, FINISH_BONUS, PERFECT_BONUS, SLOTS, HangarError,
    applyAnswer, applyFinish, buyItem, defaultHangar, equipItem, equippedItem, findItem,
    hangarProblems, itemStatus, itemsFor, nextGoal, starsForAnswer,
} from '../src/core/rewards.js';
import { PROFILE_VERSION, createProfile, importProfile } from '../src/core/profile.js';

function mulberry32(seed) {
    return () => {
        seed = (seed + 0x6D2B79F5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const isHangarError = code => error => error instanceof HangarError && error.code === code;

describe('drills: the sums', () => {
    test('plus en min stay in range and never go negative', () => {
        for (const levelId of ['level1', 'level2']) {
            const drill = DRILLS[levelId];
            const rng = mulberry32(1);
            for (let i = 0; i < 2000; i++) {
                const q = makeDrillQuestion(drill, rng);
                const [a, op, b] = q.text.split(' ');
                assert.ok(['+', '-'].includes(op));
                assert.ok(q.answer >= 0 && q.answer <= drill.max, q.text);
                assert.equal(q.answer, op === '+' ? Number(a) + Number(b) : Number(a) - Number(b));
                assert.ok(Number(a) <= drill.max && Number(b) <= drill.max);
            }
        }
    });

    test('splitsen: both parts at least 1, total in range (a total of 1 can no longer appear)', () => {
        for (const levelId of ['level3', 'level4']) {
            const drill = DRILLS[levelId];
            const rng = mulberry32(2);
            for (let i = 0; i < 2000; i++) {
                const q = makeDrillQuestion(drill, rng);
                assert.equal(q.shape, 'split');
                assert.ok(q.total >= drill.min && q.total <= drill.max);
                assert.ok(q.left >= 1 && q.answer >= 1);
                assert.equal(q.left + q.answer, q.total);
            }
        }
    });
});

describe('drills: a run', () => {
    const play = (run, decide) => {
        const asked = [];
        for (let q = run.next(); q; q = run.next()) {
            const correct = decide(q, asked.length);
            run.answer({ value: correct ? q.answer : q.answer + 1 });
            asked.push(q);
        }
        return asked;
    };

    test('all correct: exactly the target, then null; never the same sum twice in a row', () => {
        const run = createDrillRun({ levelId: 'level1', rng: mulberry32(3) });
        const asked = play(run, () => true);
        assert.equal(asked.length, DRILLS.level1.target);
        asked.slice(1).forEach((q, i) => assert.notEqual(q.id, asked[i].id));
        assert.equal(run.progress.completed, true);
        assert.equal(run.progress.firstTryCorrect, 10);
    });

    test('a missed sum comes back after exactly two other sums, as a repeat', () => {
        const run = createDrillRun({ levelId: 'level2', rng: mulberry32(4) });
        const asked = play(run, (q, i) => i !== 0);
        assert.equal(asked[1 + REQUEUE_GAP].id, asked[0].id);
        assert.equal(asked[1 + REQUEUE_GAP].isRepeat, true);
        assert.equal(run.progress.misses, 1);
        // The repeat counts toward finishing but not as a first try.
        assert.equal(run.progress.correct, 10);
        assert.equal(run.progress.firstTryCorrect, 9);
    });

    test('a miss resets the combo and nothing else', () => {
        const run = createDrillRun({ levelId: 'level3', rng: mulberry32(5) });
        let q = run.next();
        assert.equal(run.answer({ value: q.answer }).combo, 1);
        q = run.next();
        const miss = run.answer({ value: q.answer + 1 });
        assert.equal(miss.correct, false);
        assert.equal(miss.combo, 0);
        assert.equal(run.progress.bestCombo, 1);
    });

    test('a drill leaves the profile untouched', () => {
        const profile = createProfile('Max');
        const run = createDrillRun({ levelId: 'level4', profile, rng: mulberry32(6) });
        play(run, () => true);
        assert.equal(run.finish(), profile);
    });
});

describe('hangar: catalogue', () => {
    test('every slot has exactly one free default, and ids are unique per slot', () => {
        for (const slot of SLOTS) {
            const items = itemsFor(slot);
            assert.equal(items.filter(entry => entry.price === 0).length, 1, slot);
            assert.equal(new Set(items.map(entry => entry.id)).size, items.length, slot);
        }
    });

    test('a new hangar owns and wears the defaults, and is valid', () => {
        const hangar = defaultHangar();
        assert.deepEqual(hangarProblems(hangar), []);
        for (const slot of SLOTS) assert.equal(itemStatus(hangar, equippedItem(hangar, slot)), 'equipped');
    });

    test('a first level (10 first-try sums + finish) can buy the cheapest item', () => {
        const cheapest = Math.min(...CATALOGUE.filter(entry => entry.price > 0 && !entry.medal).map(entry => entry.price));
        assert.ok(10 * 1 + FINISH_BONUS >= cheapest);
    });

    test('an equipped id that no longer exists falls back to the default', () => {
        const hangar = { ...defaultHangar(), equipped: { ...defaultHangar().equipped, laser: 'gone' } };
        assert.equal(equippedItem(hangar, 'laser').id, 'straal');
    });
});

describe('hangar: stars', () => {
    test('only a first-try correct answer pays; retries and misses pay nothing', () => {
        assert.equal(starsForAnswer({ correct: true, firstTry: true, combo: 1, levelId: 'level1' }), 1);
        assert.equal(starsForAnswer({ correct: true, firstTry: true, combo: 1, levelId: 'level2' }), 2);
        assert.equal(starsForAnswer({ correct: true, firstTry: false, combo: 1, levelId: 'level2' }), 0);
        assert.equal(starsForAnswer({ correct: false, firstTry: true, combo: 0, levelId: 'level2' }), 0);
    });

    test('every fifth in a row pays a bonus', () => {
        assert.equal(starsForAnswer({ correct: true, firstTry: true, combo: 5, levelId: 'level1' }), 3);
        assert.equal(starsForAnswer({ correct: true, firstTry: true, combo: 6, levelId: 'level1' }), 1);
    });

    test('a miss never takes stars away', () => {
        const hangar = { ...defaultHangar(), stars: 7, earned: 7 };
        const { hangar: after } = applyAnswer(hangar, { correct: false, firstTry: true, combo: 0, levelId: 'level1' });
        assert.equal(after.stars, 7);
    });

    test('finishing pays a bonus, a perfect run pays more, an abandoned run pays nothing', () => {
        const hangar = defaultHangar();
        assert.equal(applyFinish(hangar, { levelId: 'level1', completed: true, misses: 2 }).stars, FINISH_BONUS);
        assert.equal(applyFinish(hangar, { levelId: 'level1', completed: true, misses: 0 }).stars, FINISH_BONUS + PERFECT_BONUS);
        const abandoned = applyFinish(hangar, { levelId: 'level1', completed: false, misses: 0 });
        assert.equal(abandoned.stars, 0);
        assert.equal(abandoned.hangar, hangar);
    });
});

describe('hangar: medals', () => {
    test('first finish gives Eerste vlucht; perfect gives Foutloos', () => {
        const { hangar, medals } = applyFinish(defaultHangar(), { levelId: 'level3', completed: true, misses: 0 });
        assert.deepEqual(medals.sort(), ['eerste-vlucht', 'foutloos']);
        assert.deepEqual(applyFinish(hangar, { levelId: 'level3', completed: true, misses: 0 }).medals, []);
    });

    test('Alle levels needs each of level 1–4', () => {
        let hangar = defaultHangar();
        for (const levelId of ['level1', 'level2', 'level3']) {
            hangar = applyFinish(hangar, { levelId, completed: true, misses: 1 }).hangar;
        }
        assert.ok(!hangar.medals.includes('alle-levels'));
        hangar = applyFinish(hangar, { levelId: 'level4', completed: true, misses: 1 }).hangar;
        assert.ok(hangar.medals.includes('alle-levels'));
    });

    test('Combo 10 comes from the answer stream, even if the run is abandoned later', () => {
        const { hangar, medals } = applyAnswer(defaultHangar(), { correct: true, firstTry: true, combo: 10, levelId: 'reis' });
        assert.deepEqual(medals, ['combo-10']);
        assert.equal(hangar.stats.bestCombo, 10);
    });
});

describe('hangar: buying and equipping', () => {
    test('buy spends stars, owns and equips; it cannot be bought twice', () => {
        const hangar = { ...defaultHangar(), stars: 50, earned: 50 };
        const after = buyItem(hangar, 'laser', 'dubbel');
        assert.equal(after.stars, 50 - findItem('laser', 'dubbel').price);
        assert.equal(after.equipped.laser, 'dubbel');
        assert.equal(itemStatus(after, findItem('laser', 'dubbel')), 'equipped');
        assert.throws(() => buyItem(after, 'laser', 'dubbel'), isHangarError('owned'));
    });

    test('too expensive and medal-locked items are refused', () => {
        const hangar = { ...defaultHangar(), stars: 1000, earned: 1000 };
        assert.throws(() => buyItem(defaultHangar(), 'ship', 'raket'), isHangarError('too-expensive'));
        assert.throws(() => buyItem(hangar, 'ship', 'walvis'), isHangarError('locked'));
        assert.throws(() => buyItem(hangar, 'ship', 'nope'), isHangarError('unknown'));
    });

    test('equip only what you own; switching back to a default is free', () => {
        let hangar = buyItem({ ...defaultHangar(), stars: 100, earned: 100 }, 'ship', 'raket');
        assert.throws(() => equipItem(hangar, 'ship', 'schotel'), isHangarError('not-owned'));
        hangar = equipItem(hangar, 'ship', 'newton');
        assert.equal(hangar.equipped.ship, 'newton');
        assert.equal(hangar.stars, 60);
    });

    test('next goal: the cheapest thing not yet affordable', () => {
        assert.equal(nextGoal(defaultHangar()).price, 15);
    });
});

describe('profile v2', () => {
    test('a new profile has an empty hangar', () => {
        const profile = createProfile('Noor');
        assert.equal(profile.version, PROFILE_VERSION);
        assert.deepEqual(profile.hangar, defaultHangar());
    });

    test('a v1 profile migrates: progress kept, hangar added', () => {
        const { hangar, ...rest } = createProfile('Noor');
        const v1 = { ...rest, version: 1, facts: {} };
        const migrated = importProfile(JSON.stringify(v1));
        assert.equal(migrated.version, 2);
        assert.deepEqual(migrated.hangar, defaultHangar());
        assert.equal(migrated.name, 'Noor');
    });

    test('a broken hangar is refused, not reset', () => {
        const profile = createProfile('Noor');
        profile.hangar.stars = -3;
        assert.throws(() => importProfile(JSON.stringify(profile)), /hangar\.stars/);
    });
});
