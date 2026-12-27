/**
 * NEWTON - Educational Math Game
 * Copyright (c) 2025 Christophe van Eysendyck
 * Licensed under the MIT License
 *
 * The hangar: stars, the catalogue of ships / paint / lasers / trails / explosions, medals.
 * Pure JS, no Phaser; the scenes draw what this file names.
 *
 * Rules, so nobody "simplifies" them away:
 *  - Stars come from a sum answered right on the FIRST try. A sum that comes back after a miss
 *    earns nothing, so guessing does not pay. Speed earns nothing either: the maaltafels already
 *    measure latency, and paying for it would teach rushing.
 *  - A miss never costs stars. Stars are never taken away, except by spending them.
 *  - Everything in the catalogue is cosmetic. There is no fail state to gain an advantage
 *    against, and "better" ships are better to look at, not to play with.
 *  - Some items need a medal as well as stars, so there is always something to aim for that
 *    money alone can't buy.
 */

export const SLOTS = Object.freeze(['ship', 'paint', 'laser', 'trail', 'boom']);

export const SLOT_NAMES = Object.freeze({
    ship: 'Schip',
    paint: 'Kleur',
    laser: 'Laser',
    trail: 'Spoor',
    boom: 'Knal',
});

/** Combo milestones pay a little extra: every 5 in a row. */
export const COMBO_STEP = 5;
export const COMBO_BONUS = 2;
/** Finishing a level, or docking at the end of a Reis leg. */
export const FINISH_BONUS = 5;
/** Finishing without a single miss. */
export const PERFECT_BONUS = 5;

/** Stars per first-try correct sum, per level. Harder levels pay more, so farming Level 1 isn't the best deal. */
export const STAR_VALUE = Object.freeze({ level1: 1, level2: 2, level3: 1, level4: 2, reis: 2, warp: 1 });

export const MEDALS = Object.freeze([
    { id: 'eerste-vlucht', name: 'Eerste vlucht', hint: 'Speel een level helemaal uit.' },
    { id: 'foutloos', name: 'Foutloos', hint: 'Speel een level uit zonder één fout.' },
    { id: 'combo-10', name: 'Combo 10', hint: 'Haal 10 sommen na elkaar juist.' },
    { id: 'alle-levels', name: 'Alle levels', hint: 'Speel level 1, 2, 3 en 4 uit.' },
    { id: 'reiziger', name: 'Reiziger', hint: 'Meer 5 keer aan op De Reis (maaltafels).' },
    { id: 'sterrenjager', name: 'Sterrenjager', hint: 'Verzamel in totaal 500 sterren.' },
].map(Object.freeze));

const item = (slot, id, name, price, extra = {}) => Object.freeze({ slot, id, name, price, ...extra });

/**
 * The catalogue. A saved hangar holds `slot:id`, so ids never change, even when a name or a look does.
 * Price 0 = owned from the start. `medal` = also needs that medal.
 * Prices are tuned so a first level (10 first-try sums + finish bonus = 15 stars) buys the first thing.
 */
export const CATALOGUE = Object.freeze([
    item('ship', 'newton', 'Newton', 0),
    item('ship', 'raket', 'Valk', 40),
    item('ship', 'schotel', 'Kanonboot', 80),
    item('ship', 'bij', 'Muskiet', 120),
    item('ship', 'pijl', 'Sikkel', 180),
    item('ship', 'walvis', 'Mammoet', 150, { medal: 'combo-10' }),
    item('ship', 'kristal', 'Slagschip', 250, { medal: 'reiziger' }),

    item('paint', 'origineel', 'Origineel', 0),
    item('paint', 'rood', 'Rood', 15, { color: 0xff4d4d }),
    item('paint', 'blauw', 'Blauw', 15, { color: 0x4da6ff }),
    item('paint', 'groen', 'Groen', 15, { color: 0x4ddc6a }),
    item('paint', 'geel', 'Geel', 20, { color: 0xffd23f }),
    item('paint', 'paars', 'Paars', 20, { color: 0xb06cff }),
    item('paint', 'roze', 'Roze', 20, { color: 0xff7ac8 }),
    item('paint', 'goud', 'Goud', 120, { color: 0xffc533, medal: 'foutloos' }),

    item('laser', 'straal', 'Blaster', 0),
    item('laser', 'dubbel', 'Dubbel', 30),
    item('laser', 'plasma', 'Plasma', 60),
    item('laser', 'bliksem', 'Bliksem', 100),
    item('laser', 'sterren', 'Torpedo', 140),
    item('laser', 'regenboog', 'Ionkanon', 200, { medal: 'alle-levels' }),

    item('trail', 'standaard', 'Ionen', 0),
    item('trail', 'vuur', 'Naverbrander', 25),
    item('trail', 'ijs', 'Cryo', 25),
    item('trail', 'bellen', 'Schokgolf', 50),
    item('trail', 'sterretjes', 'Vonken', 90),
    item('trail', 'regenboog', 'Hyperdrive', 160, { medal: 'sterrenjager' }),

    item('boom', 'klassiek', 'Klassiek', 0),
    item('boom', 'confetti', 'Brokstukken', 35),
    item('boom', 'ringen', 'Schildbreuk', 50),
    item('boom', 'pixels', 'Desintegratie', 70),
    item('boom', 'sterren', 'Supernova', 110),
    item('boom', 'vuurwerk', 'Kettingreactie', 150, { medal: 'eerste-vlucht' }),
]);

const BY_ID = new Map(CATALOGUE.map(entry => [`${entry.slot}:${entry.id}`, entry]));

export function findItem(slot, id) {
    return BY_ID.get(`${slot}:${id}`) ?? null;
}

export function itemsFor(slot) {
    return CATALOGUE.filter(entry => entry.slot === slot);
}

const DEFAULTS = Object.fromEntries(SLOTS.map(slot => [slot, itemsFor(slot).find(entry => entry.price === 0).id]));
const key = entry => `${entry.slot}:${entry.id}`;

export function defaultHangar() {
    return {
        stars: 0,
        earned: 0,
        owned: CATALOGUE.filter(entry => entry.price === 0).map(key),
        equipped: { ...DEFAULTS },
        medals: [],
        stats: { completed: {}, perfect: 0, bestCombo: 0 },
    };
}

const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const isCount = value => Number.isInteger(value) && value >= 0;

/** Problems with a stored hangar, as a list of paths. Empty means valid. */
export function hangarProblems(hangar) {
    if (!isObject(hangar)) return ['hangar'];
    const problems = [];
    if (!isCount(hangar.stars)) problems.push('hangar.stars');
    if (!isCount(hangar.earned)) problems.push('hangar.earned');
    if (!Array.isArray(hangar.owned) || !hangar.owned.every(entry => typeof entry === 'string')) problems.push('hangar.owned');
    if (!Array.isArray(hangar.medals)) problems.push('hangar.medals');
    if (!isObject(hangar.equipped) || !SLOTS.every(slot => typeof hangar.equipped[slot] === 'string')) {
        problems.push('hangar.equipped');
    }
    const stats = hangar.stats;
    if (!isObject(stats) || !isObject(stats.completed) || !isCount(stats.perfect) || !isCount(stats.bestCombo)) {
        problems.push('hangar.stats');
    }
    return problems;
}

/**
 * The item the scenes should draw for a slot. An equipped id the catalogue no longer has
 * (a later version removed it) falls back to the free default rather than drawing nothing.
 */
export function equippedItem(hangar, slot) {
    return findItem(slot, hangar.equipped[slot]) ?? findItem(slot, DEFAULTS[slot]);
}

export function owns(hangar, entry) {
    return hangar.owned.includes(key(entry));
}

/**
 * @returns {'equipped'|'owned'|'buyable'|'too-expensive'|'locked'}
 *  locked = needs a medal the pilot doesn't have yet.
 */
export function itemStatus(hangar, entry) {
    if (hangar.equipped[entry.slot] === entry.id && owns(hangar, entry)) return 'equipped';
    if (owns(hangar, entry)) return 'owned';
    if (entry.medal && !hangar.medals.includes(entry.medal)) return 'locked';
    return hangar.stars >= entry.price ? 'buyable' : 'too-expensive';
}

export class HangarError extends Error {
    /** @param {'unknown'|'locked'|'too-expensive'|'not-owned'|'owned'} code */
    constructor(code, message) {
        super(message);
        this.name = 'HangarError';
        this.code = code;
    }
}

const lookup = (slot, id) => {
    const entry = findItem(slot, id);
    if (!entry) throw new HangarError('unknown', `No ${slot} "${id}"`);
    return entry;
};

/** Buy and equip in one go: a child who buys something wants to see it. */
export function buyItem(hangar, slot, id) {
    const entry = lookup(slot, id);
    const status = itemStatus(hangar, entry);
    if (status === 'owned' || status === 'equipped') throw new HangarError('owned', `Already own ${slot} "${id}"`);
    if (status === 'locked') throw new HangarError('locked', `${slot} "${id}" needs the medal ${entry.medal}`);
    if (status === 'too-expensive') throw new HangarError('too-expensive', `${slot} "${id}" costs ${entry.price}`);
    return {
        ...hangar,
        stars: hangar.stars - entry.price,
        owned: [...hangar.owned, key(entry)],
        equipped: { ...hangar.equipped, [slot]: id },
    };
}

export function equipItem(hangar, slot, id) {
    const entry = lookup(slot, id);
    if (!owns(hangar, entry)) throw new HangarError('not-owned', `Don't own ${slot} "${id}"`);
    return { ...hangar, equipped: { ...hangar.equipped, [slot]: id } };
}

/** Medals the hangar has earned by its stats but not been given yet. */
function dueMedals(hangar) {
    const { completed, perfect, bestCombo } = hangar.stats;
    const earned = {
        'eerste-vlucht': Object.values(completed).some(count => count > 0),
        foutloos: perfect > 0,
        'combo-10': bestCombo >= 10,
        'alle-levels': ['level1', 'level2', 'level3', 'level4'].every(level => (completed[level] ?? 0) > 0),
        reiziger: (completed.reis ?? 0) >= 5,
        sterrenjager: hangar.earned >= 500,
    };
    return MEDALS.map(medal => medal.id).filter(id => earned[id] && !hangar.medals.includes(id));
}

function award(hangar) {
    const fresh = dueMedals(hangar);
    return { hangar: fresh.length ? { ...hangar, medals: [...hangar.medals, ...fresh] } : hangar, medals: fresh };
}

function earn(hangar, stars) {
    return stars > 0 ? { ...hangar, stars: hangar.stars + stars, earned: hangar.earned + stars } : hangar;
}

/** Stars for one answer. Only a first-try correct answer pays; every 5th in a row pays a bonus. */
export function starsForAnswer({ correct, firstTry, combo, levelId }) {
    if (!correct || !firstTry) return 0;
    const base = STAR_VALUE[levelId] ?? 1;
    return base + (combo > 0 && combo % COMBO_STEP === 0 ? COMBO_BONUS : 0);
}

/**
 * Apply one answer: stars, best combo, any medal that brings.
 * @returns {{ hangar: object, stars: number, medals: string[] }}
 */
export function applyAnswer(hangar, { correct, firstTry, combo, levelId }) {
    const stars = starsForAnswer({ correct, firstTry, combo, levelId });
    let next = earn(hangar, stars);
    if (combo > next.stats.bestCombo) next = { ...next, stats: { ...next.stats, bestCombo: combo } };
    const { hangar: awarded, medals } = award(next);
    return { hangar: awarded, stars, medals };
}

/**
 * The end of a level or a Reis leg. Only a completed one pays the bonus and counts.
 * @returns {{ hangar: object, stars: number, medals: string[] }}
 */
export function applyFinish(hangar, { levelId, completed, misses }) {
    if (!completed) return { hangar, stars: 0, medals: [] };
    const perfect = misses === 0;
    const stars = FINISH_BONUS + (perfect ? PERFECT_BONUS : 0);
    let next = earn(hangar, stars);
    next = {
        ...next,
        stats: {
            ...next.stats,
            completed: { ...next.stats.completed, [levelId]: (next.stats.completed[levelId] ?? 0) + 1 },
            perfect: next.stats.perfect + (perfect ? 1 : 0),
        },
    };
    const { hangar: awarded, medals } = award(next);
    return { hangar: awarded, stars, medals };
}

/** The cheapest thing the pilot can't afford yet but could earn: the next goal to show. */
export function nextGoal(hangar) {
    return CATALOGUE
        .filter(entry => itemStatus(hangar, entry) === 'too-expensive')
        .sort((a, b) => a.price - b.price)[0] ?? null;
}

/** Things the pilot can buy right now. */
export function affordable(hangar) {
    return CATALOGUE.filter(entry => itemStatus(hangar, entry) === 'buyable');
}
