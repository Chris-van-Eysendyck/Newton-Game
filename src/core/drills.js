/**
 * NEWTON - Educational Math Game
 * Copyright (c) 2025 Christophe van Eysendyck
 * Licensed under the MIT License
 *
 * Level 1–4: plus en min, splitsen. The sums and ranges are the ones the old Level1–4 scenes
 * used; what changed is what happens on a miss. Pure JS, no Phaser.
 *
 * A run has the same shape as core/run.js (next / answer / finish / progress), so the same
 * scene can play both. Unlike the maaltafels, drills keep no per-sum mastery: nothing here
 * writes to the profile.
 *
 * A miss shows the answer (the scene does that) and the sum comes back after exactly two other
 * sums, the same correction rule as the maaltafels. The old levels re-asked the same sum straight
 * away until it was hit, so guessing eventually always won; here a re-asked sum still counts
 * toward finishing, but it is marked as a repeat and earns no stars.
 */

export const DRILLS = Object.freeze({
    level1: Object.freeze({ id: 'level1', kind: 'plusmin', max: 10, target: 10, starValue: 1 }),
    level2: Object.freeze({ id: 'level2', kind: 'plusmin', max: 20, target: 10, starValue: 2 }),
    level3: Object.freeze({ id: 'level3', kind: 'split', min: 5, max: 10, target: 10, starValue: 1 }),
    // The old Level4 drew the total from 1–20, and a total of 1 cannot be split into two parts
    // of at least 1. It starts at 2 now.
    level4: Object.freeze({ id: 'level4', kind: 'split', min: 2, max: 20, target: 10, starValue: 2 }),
});

/** Sums that come back after a miss wait this many other sums first. */
export const REQUEUE_GAP = 2;

const between = (rng, min, max) => min + Math.floor(rng() * (max - min + 1));

/** One sum for a drill. Never negative, never out of range. */
export function makeDrillQuestion(drill, rng = Math.random) {
    if (drill.kind === 'plusmin') {
        if (rng() < 0.5) {
            const a = between(rng, 0, drill.max);
            const b = between(rng, 0, drill.max - a);
            return { id: `${a}+${b}`, shape: 'text', text: `${a} + ${b} = ?`, answer: a + b };
        }
        const a = between(rng, 1, drill.max);
        const b = between(rng, 0, a);
        return { id: `${a}-${b}`, shape: 'text', text: `${a} - ${b} = ?`, answer: a - b };
    }
    if (drill.kind === 'split') {
        const total = between(rng, drill.min, drill.max);
        const left = between(rng, 1, total - 1);
        return {
            id: `${total}=${left}+`,
            shape: 'split',
            text: `${total} = ${left} + ?`,
            total,
            left,
            answer: total - left,
        };
    }
    throw new Error(`Unknown drill kind: ${drill.kind}`);
}

/**
 * @param {object} options
 * @param {string} options.levelId  a key of DRILLS
 * @param {object|null} [options.profile]  passed through untouched
 * @param {() => number} [options.rng]
 */
export function createDrillRun({ levelId, profile = null, rng = Math.random }) {
    const drill = DRILLS[levelId];
    if (!drill) throw new Error(`Unknown drill: ${levelId}`);

    let question = null;
    let lastId = null;
    let queue = [];  // [{ question, wait }]
    let answered = 0;
    let correctCount = 0;
    let firstTryCorrect = 0;
    let misses = 0;
    let combo = 0;
    let bestCombo = 0;
    let finished = false;

    const fresh = () => {
        // Never the same sum twice in a row; give up after a few tries on tiny ranges.
        let candidate = makeDrillQuestion(drill, rng);
        for (let i = 0; i < 10 && (candidate.id === lastId || queue.some(q => q.question.id === candidate.id)); i++) {
            candidate = makeDrillQuestion(drill, rng);
        }
        return { ...candidate, isRepeat: false };
    };

    return {
        drill,

        next() {
            if (finished) throw new Error('Run is finished');
            if (question) throw new Error('Answer the current question first');
            if (correctCount >= drill.target) return null;

            const due = queue.findIndex(entry => entry.wait <= 0 && entry.question.id !== lastId);
            let picked;
            if (due >= 0) {
                picked = { ...queue[due].question, isRepeat: true };
                queue.splice(due, 1);
            } else {
                picked = fresh();
            }
            queue = queue.map(entry => ({ ...entry, wait: entry.wait - 1 }));
            question = picked;
            lastId = picked.id;
            return picked;
        },

        answer({ value }) {
            if (!question) throw new Error('No question to answer');
            const asked = question;
            question = null;

            const correct = Number(value) === asked.answer;
            const firstTry = !asked.isRepeat;
            answered += 1;
            if (correct) {
                correctCount += 1;
                if (firstTry) firstTryCorrect += 1;
                combo += 1;
                bestCombo = Math.max(bestCombo, combo);
            } else {
                misses += 1;
                combo = 0;
                queue.push({ question: { ...asked, isRepeat: true }, wait: REQUEUE_GAP });
            }
            return { correct, answer: asked.answer, question: asked, combo, firstTry };
        },

        finish() {
            finished = true;
            question = null;
            return profile;
        },

        get profile() {
            return profile;
        },

        get progress() {
            return {
                phase: correctCount >= drill.target ? 'end' : 'main',
                target: drill.target,
                fraction: Math.min(1, correctCount / drill.target),
                answered,
                correct: correctCount,
                firstTryCorrect,
                misses,
                combo,
                bestCombo,
                completed: correctCount >= drill.target,
                finished,
            };
        },
    };
}
