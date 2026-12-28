/**
 * NEWTON - Educational Math Game
 * Copyright (c) 2025 Christophe van Eysendyck
 * Licensed under the MIT License
 *
 * Tafeltrainer: one table, chosen by the child. Round 1 asks it in order (× 1 … × 10); once all
 * ten are right, round 2 asks the same ten shuffled. Pure JS, no Phaser.
 *
 * A run has the same shape as core/run.js and core/drills.js (next / answer / finish / progress).
 *
 * Rules:
 *  - A round is over when all ten sums have been answered right. A miss never restarts it.
 *  - In order: a missed sum comes back at the end of the round, so the sequence stays intact.
 *  - Shuffled: it comes back after two other sums, like everywhere else in the game.
 *  - A missed sum is never re-asked straight away (the answer was just on screen). When it is the
 *    only one left, one sum he already had goes in between. That filler moves nothing.
 *  - Nothing here touches the mastery record. Reciting in order is counting on, not retrieval, and
 *    the first answer of the day is the only one that can earn credit in De Reis: practice must
 *    not use it up.
 */

import { MULTIPLIERS, factId, makeQuestion } from './facts.js';

export const ROUNDS = Object.freeze(['volgorde', 'dooreen']);
export const REQUEUE_GAP = 2;

/** The key for stars and finished counts in the hangar. */
export const tableLevelId = table => `tafel-${table}`;

/** How often a table was finished, from hangar.stats.completed. */
export const timesFinished = (completed, table) => completed[tableLevelId(table)] ?? 0;

function shuffled(list, rng) {
    const result = [...list];
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
}

/**
 * @param {object} options
 * @param {number} options.table  1–10
 * @param {object|null} [options.profile]  passed through untouched
 * @param {() => number} [options.rng]
 */
export function createTableRun({ table, profile = null, rng = Math.random }) {
    if (!MULTIPLIERS.includes(table)) throw new Error(`Invalid table: ${table}`);

    let round = 0;
    let pending = [...MULTIPLIERS];  // multipliers still to get right this round, in asking order
    let missed = new Set();          // multipliers missed this round
    let question = null;
    let last = null;
    let answered = 0;
    let correctCount = 0;
    let misses = 0;
    let combo = 0;
    let bestCombo = 0;
    let finished = false;

    const roundOver = () => pending.length === 0;
    const completed = () => roundOver() && round === ROUNDS.length - 1;

    return {
        table,

        /** The next sum, or null when both rounds are done. Moves on to the shuffled round by itself. */
        next() {
            if (finished) throw new Error('Run is finished');
            if (question) throw new Error('Answer the current question first');
            if (completed()) return null;

            if (roundOver()) {
                round += 1;
                missed = new Set();
                pending = shuffled(MULTIPLIERS, rng);
                if (pending[0] === last) pending.push(pending.shift());
            }

            let b = pending[0];
            const filler = b === last;
            if (filler) {
                const others = MULTIPLIERS.filter(other => other !== last);
                b = others[Math.floor(rng() * others.length)];
            }
            last = b;
            question = { ...makeQuestion(factId(table, b)), b, round, filler, isRepeat: filler || missed.has(b) };
            return question;
        },

        answer({ value }) {
            if (!question) throw new Error('No question to answer');
            const asked = question;
            question = null;

            const correct = Number(value) === asked.answer;
            answered += 1;
            if (!asked.filler) pending.shift();
            if (correct) {
                correctCount += 1;
                combo += 1;
                bestCombo = Math.max(bestCombo, combo);
            } else {
                misses += 1;
                combo = 0;
                if (!asked.filler) {
                    missed.add(asked.b);
                    pending.splice(ROUNDS[round] === 'volgorde' ? pending.length : REQUEUE_GAP, 0, asked.b);
                }
            }
            return { correct, answer: asked.answer, question: asked, combo, firstTry: !asked.isRepeat };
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
            const stop = MULTIPLIERS.length - pending.length;
            return {
                phase: completed() ? 'end' : 'main',
                round: ROUNDS[round],
                stop,  // sums right this round: how many planets the ship has flown past
                fraction: stop / MULTIPLIERS.length,
                roundOver: roundOver(),
                answered,
                correct: correctCount,
                misses,
                combo,
                bestCombo,
                completed: completed(),
                finished,
            };
        },
    };
}
