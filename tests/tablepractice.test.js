/** Tafeltrainer: one table in order, then shuffled. Run with `npm test`. */

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';

import { REQUEUE_GAP, createTableRun, tableLevelId, timesFinished } from '../src/core/tablepractice.js';
import { applyFinish, defaultHangar } from '../src/core/rewards.js';
import { createProfile, exportProfile, importProfile } from '../src/core/profile.js';

function mulberry32(seed) {
    return () => {
        seed = (seed + 0x6D2B79F5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const IN_ORDER = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const sorted = list => [...list].sort((a, b) => a - b);

function play(run, decide = () => true) {
    const asked = [];
    for (let q = run.next(); q; q = run.next()) {
        const ok = decide(q, asked.length);
        run.answer({ value: ok ? q.answer : q.answer + 1 });
        asked.push(q);
        assert.ok(asked.length < 500, 'run does not end');
    }
    return asked;
}

describe('tafeltrainer', () => {
    test('all right: ten in order, then the same ten shuffled, then done', () => {
        for (let table = 1; table <= 10; table++) {
            const run = createTableRun({ table, rng: mulberry32(table) });
            const asked = play(run);
            assert.deepEqual(asked.slice(0, 10).map(q => q.b), IN_ORDER);
            assert.deepEqual(asked.slice(0, 10).map(q => q.answer), IN_ORDER.map(b => b * table));
            const second = asked.slice(10).map(q => q.b);
            assert.notDeepEqual(second, IN_ORDER);
            assert.deepEqual(sorted(second), IN_ORDER);
            assert.ok(asked.every(q => !q.isRepeat));
            assert.equal(run.progress.completed, true);
        }
    });

    test('a miss in order comes back at the end of the round, before anything is shuffled', () => {
        const run = createTableRun({ table: 7, rng: mulberry32(1) });
        const asked = play(run, (q, i) => i !== 3);
        assert.deepEqual(asked.slice(0, 11).map(q => q.b), [...IN_ORDER, 4]);
        assert.equal(asked[10].isRepeat, true);
        assert.equal(asked[10].round, 0);
        assert.equal(asked[11].round, 1);
        assert.equal(run.progress.misses, 1);
    });

    test('a miss in the shuffled round comes back after exactly two others', () => {
        const run = createTableRun({ table: 7, rng: mulberry32(2) });
        const asked = play(run, (q, i) => i !== 12);
        assert.equal(asked[12 + 1 + REQUEUE_GAP].b, asked[12].b);
        assert.equal(asked[12 + 1 + REQUEUE_GAP].isRepeat, true);
    });

    test('missing the last sum puts one known sum in between, which moves nothing and pays nothing', () => {
        const run = createTableRun({ table: 7, rng: mulberry32(3) });
        const asked = play(run, (q, i) => i !== 9);
        assert.equal(asked[10].filler, true);
        assert.equal(asked[10].isRepeat, true);
        assert.equal(asked[11].b, 10);
        assert.equal(asked[12].round, 1);
    });

    test('lots of misses: never the same sum twice in a row, never backwards within a round, always ends', () => {
        for (let seed = 1; seed <= 300; seed++) {
            const rng = mulberry32(seed);
            const run = createTableRun({ table: 8, rng });
            let previous = null;
            let stop = 0;
            let round = 0;
            for (let q = run.next(), i = 0; q; q = run.next(), i++) {
                assert.ok(i < 1000);
                assert.notEqual(q.b, previous);
                previous = q.b;
                if (q.round !== round) {
                    round = q.round;
                    stop = 0;
                }
                run.answer({ value: rng() < 0.6 ? q.answer : -1 });
                assert.ok(run.progress.stop >= stop);
                stop = run.progress.stop;
            }
            assert.equal(run.progress.completed, true);
        }
    });

    test('progress stays at the sun until the shuffled round starts', () => {
        const run = createTableRun({ table: 2, rng: mulberry32(4) });
        for (let i = 0; i < 10; i++) run.answer({ value: run.next().answer });
        assert.equal(run.progress.fraction, 1);
        assert.equal(run.progress.roundOver, true);
        assert.equal(run.progress.completed, false);
        run.next();
        assert.equal(run.progress.fraction, 0);
        assert.equal(run.progress.round, 'dooreen');
    });

    test('leaves the maaltafels record alone, and works for a table that is not unlocked', () => {
        const profile = createProfile('Max');
        assert.ok(!profile.config.unlockedTables.includes(9));
        const run = createTableRun({ table: 9, profile, rng: mulberry32(5) });
        play(run);
        assert.equal(run.finish(), profile);
        assert.deepEqual(profile.facts, {});
    });

    test('a finished table is counted per table and survives saving', () => {
        const { hangar } = applyFinish(defaultHangar(), { levelId: tableLevelId(7), completed: true, misses: 0 });
        const profile = importProfile(exportProfile({ ...createProfile('Max'), hangar }));
        assert.equal(timesFinished(profile.hangar.stats.completed, 7), 1);
        assert.equal(timesFinished(profile.hangar.stats.completed, 8), 0);
    });

    test('an invalid table is refused', () => {
        assert.throws(() => createTableRun({ table: 11 }), /Invalid table/);
    });
});
