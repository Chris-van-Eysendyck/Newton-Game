/**
 * NEWTON - Educational Math Game
 * Copyright (c) 2025 Christophe van Eysendyck
 * Licensed under the MIT License
 *
 * What differs between the website and the Android app (android/), which shows the same files
 * in a WebView under its own address.
 */

export const isApp = window.location.hostname === 'appassets.androidplatform.net';

export const FEEDBACK_MAIL = 'ravendatainsight@gmail.com';

/**
 * Android's back button. MainActivity calls newtonBack(): true means the game went back a screen,
 * false that it is on the start screen and the app should step aside.
 * A scene that returns somewhere else than the start screen has a goBack().
 */
export function installBackButton(game) {
    window.newtonBack = () => {
        const [scene] = game.scene.getScenes(true);
        if (!scene) return true;  // between two scenes: nothing to go back from yet
        if (scene.sys.settings.key === 'Start') return false;
        if (scene.goBack) scene.goBack();
        else scene.scene.start('Start');
        return true;
    };
}
