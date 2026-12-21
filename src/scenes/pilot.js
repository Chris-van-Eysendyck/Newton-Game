/**
 * NEWTON - Educational Math Game
 * Copyright (c) 2025 Christophe van Eysendyck
 * Licensed under the MIT License
 * https://github.com/Chris-van-Eysendyck/Newton-Game
 *
 * Who is flying. Every level uses the pilot's profile now, because that is where the hangar
 * lives. The rules:
 *  - no profiles yet: one called "Piloot" is made, so a first visit just plays;
 *  - one profile: it is used, no question asked;
 *  - more than one: "Wie speelt er?" once, then the choice holds until the page reloads
 *    or the child taps their name on the start screen.
 */

import { slugify } from '../core/profile.js';
import { openProfileStore } from '../storage.js';

export const DEFAULT_PILOT = 'Piloot';

/**
 * @param {{ create?: boolean }} [options]  create: make "Piloot" when there are no profiles
 * @returns {{ status: 'ok', slug: string } | { status: 'pick' } | { status: 'none' }
 *   | { status: 'offline', error: Error }}
 *   none: no profiles and create was false. offline: this browser can't store anything.
 */
export function resolvePilot(registry, { create = true } = {}) {
    let store;
    let entries;
    try {
        store = openProfileStore();
        entries = store.list();
    } catch (error) {
        return { status: 'offline', error };
    }

    const active = registry.get('activeProfile');
    if (active && entries.some(entry => entry.slug === active && entry.ok)) return { status: 'ok', slug: active };

    if (entries.length === 0) {
        // Only when someone actually goes to play: just looking at the menu creates nothing.
        if (!create) return { status: 'none' };
        try {
            const slug = slugify(store.create(DEFAULT_PILOT).name);
            registry.set('activeProfile', slug);
            return { status: 'ok', slug };
        } catch (error) {
            return { status: 'offline', error };
        }
    }

    if (entries.length === 1 && entries[0].ok) {
        registry.set('activeProfile', entries[0].slug);
        return { status: 'ok', slug: entries[0].slug };
    }
    return { status: 'pick' };
}

/** The active pilot's profile, or null when there is none (yet) or it can't be read. */
export function peekPilot(registry) {
    const slug = registry.get('activeProfile');
    if (!slug) return null;
    try {
        return openProfileStore().load(slug);
    } catch {
        return null;
    }
}

/** How many profiles there are, so the start screen knows whether "wissel" makes sense. */
export function pilotCount() {
    try {
        return openProfileStore().list().length;
    } catch {
        return 0;
    }
}
