/**
 * NEWTON - Educational Math Game
 * Copyright (c) 2025 Christophe van Eysendyck
 * Licensed under the MIT License
 * https://github.com/Chris-van-Eysendyck/Newton-Game
 */


import { Start } from './scenes/Start.js';
import { HyperJump } from './scenes/HyperJump.js';   
import { Level1, Level2, Level3, Level4 } from './scenes/DrillLevels.js';
import { Hangar } from './scenes/Hangar.js';
import { ProfilePicker } from './scenes/ProfilePicker.js';
import { ParentConfig } from './scenes/ParentConfig.js';
import { ReisScene } from './scenes/ReisScene.js';
import { TafelKiezer } from './scenes/TafelKiezer.js';
import { TafelScene } from './scenes/TafelScene.js';
import { installBackButton } from './platform.js';

const config = {
    type: Phaser.AUTO,
    title: 'NEWTON',
    parent: 'game-container',

    width: 1280,
    height: 720,
    backgroundColor: '#000000',
    pixelArt: false,

    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
    },

    // A hand resting on the screen must not block the finger that taps.
    input: { activePointers: 3 },

    physics: {
        default: 'arcade'
    },

    // Scenes in correct order
    scene: [
        Start,       // Main menu
        HyperJump,  // Lightspeed transition
        Level1,    // Plus en min tot 10
        Level2,   // Plus en min tot 20
        Level3,  // Splitsen tot 10
        Level4,  // Splitsen tot 20
        Hangar,         // Stars, ships, skins, medals
        ProfilePicker,  // Wie speelt er?
        ParentConfig,   // Ouderscherm
        ReisScene,      // De Reis (maaltafels, typed)
        TafelKiezer,    // Welke tafel?
        TafelScene      // Tafeltrainer: one table, in order, then shuffled
    ]
};

// A handle for debugging in the browser console and for the screenshot checks.
window.newton = new Phaser.Game(config);
installBackButton(window.newton);
