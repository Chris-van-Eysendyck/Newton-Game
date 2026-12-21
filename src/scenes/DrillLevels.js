/**
 * NEWTON - Educational Math Game
 * Copyright (c) 2025 Christophe van Eysendyck
 * Licensed under the MIT License
 * https://github.com/Chris-van-Eysendyck/Newton-Game
 *
 * Level 1–4, each a config over NumpadMathScene. The scene keys stay Level1…Level4, so the
 * start menu and HyperJump route to them as before. The sums are in src/core/drills.js.
 */

import { createDrillRun } from '../core/drills.js';
import { NumpadMathScene } from './NumpadMathScene.js';

const HOW = 'Tik het antwoord op de cijfers\nof typ het en druk op ENTER.';

function drillLevel(key, levelId, title, intro) {
    return class extends NumpadMathScene {
        constructor() {
            super(key, {
                levelId,
                title,
                intro: `${intro}\n\n${HOW}`,
                createRun: ({ profile }) => createDrillRun({ levelId, profile }),
                doneTitle: 'LEVEL VOLTOOID!',
                replay: true,
            });
        }
    };
}

export const Level1 = drillLevel('Level1', 'level1', 'LEVEL 1', 'Plus en min tot 10.\nWelkom, kapitein!');
export const Level2 = drillLevel('Level2', 'level2', 'LEVEL 2', 'Plus en min tot 20.');
export const Level3 = drillLevel('Level3', 'level3', 'LEVEL 3', 'Splitsen tot 10.\nWelk getal hoort in het lege bolletje?');
export const Level4 = drillLevel('Level4', 'level4', 'LEVEL 4', 'Splitsen tot 20.\nWelk getal hoort in het lege bolletje?');
