/**
 * NEWTON - Educational Math Game
 * Copyright (c) 2025 Christophe van Eysendyck
 * Licensed under the MIT License
 * https://github.com/Chris-van-Eysendyck/Newton-Game
 *
 * De Reis: typed answers on the numpad, no clock, one leg of 20 questions, then dock.
 * The only level that can earn beheerst. See docs/maaltafels-handover.md §10.
 */

import { createRun } from '../core/run.js';
import { NumpadMathScene } from './NumpadMathScene.js';

export class ReisScene extends NumpadMathScene {

    constructor() {
        super('ReisScene', {
            levelId: 'reis',
            title: 'DE REIS',
            intro: 'Typ het antwoord op elke som.\nNa 20 sommen meren we aan.',
            createRun: ({ profile }) => createRun({ profile, levelId: 'reis' }),
            needsProfile: true,
            goodbye: 'Tot morgen, {name}!',
        });
    }
}
