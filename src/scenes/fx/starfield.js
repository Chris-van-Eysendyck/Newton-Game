/**
 * NEWTON - Educational Math Game
 * Copyright (c) 2025 Christophe van Eysendyck
 * Licensed under the MIT License
 *
 * The moving sky: the original space backdrop plus two parallax star layers, a nebula,
 * a distant planet and the odd shooting star. `boost()` gives a short burst of speed on a hit.
 */

import { ensureFxTextures } from './textures.js';

export function preloadSky(scene) {
    if (!scene.textures.exists('background')) scene.load.image('background', 'assets/space.png');
}

export function createStarfield(scene, { width = 1280, height = 720, speed = 1, planet = { x: 1000, y: 92 } } = {}) {
    ensureFxTextures(scene);
    const layers = [
        { sprite: scene.add.tileSprite(width / 2, height / 2, width, height, 'background'), rate: 1.2 },
        { sprite: scene.add.tileSprite(width / 2, height * 0.42, width, 256, 'nebula').setAlpha(0.9), rate: 0.6 },
        { sprite: scene.add.tileSprite(width / 2, height / 2, width, height, 'stars-mid'), rate: 2.6 },
        { sprite: scene.add.tileSprite(width / 2, height / 2, width, height, 'stars-near'), rate: 5 },
    ];
    layers.forEach(layer => layer.sprite.setDepth(-100));

    let far = null;
    if (planet) {
        far = scene.add.image(planet.x, planet.y, 'planet-far').setAlpha(0.75).setScale(0.8).setDepth(-99);
    }

    let boost = 0;
    const shooting = scene.time.addEvent({
        delay: 3800,
        loop: true,
        callback: () => {
            const x = Phaser.Math.Between(width * 0.3, width * 1.1);
            const y = Phaser.Math.Between(-20, height * 0.4);
            const streak = scene.add.rectangle(x, y, 120, 2, 0xffffff, 0.9).setOrigin(0, 0.5).setRotation(Math.PI * 0.85).setDepth(-98);
            scene.tweens.add({
                targets: streak,
                x: x - 360,
                y: y + 180,
                alpha: 0,
                duration: 700,
                ease: 'Quad.easeIn',
                onComplete: () => streak.destroy(),
            });
        },
    });

    return {
        update(delta = 16.7) {
            const step = (delta / 16.7) * speed * (1 + boost);
            layers.forEach(layer => { layer.sprite.tilePositionX += layer.rate * step; });
            if (far) {
                far.x -= 0.05 * step;
                if (far.x < -150) far.x = width + 150;
            }
            boost = Math.max(0, boost - delta / 400);
        },
        /** A short surge of speed, decaying over ~0.4 s per unit. */
        boost(amount = 3) {
            boost = Math.max(boost, amount);
        },
        setSpeed(value) {
            speed = value;
        },
        destroy() {
            shooting.remove();
            layers.forEach(layer => layer.sprite.destroy());
            far?.destroy();
        },
    };
}
