/**
 * NEWTON - Educational Math Game
 * Copyright (c) 2025 Christophe van Eysendyck
 * Licensed under the MIT License
 * https://github.com/Chris-van-Eysendyck/Newton-Game
 *
 * The jump to light speed between the menu and a level: star streaks that stretch as the
 * ship speeds up, a flash, then the level. Drawn, so it needs no image file.
 */

import { sfx } from './fx/sfx.js';

const DURATION_MS = 2000;

export class HyperJump extends Phaser.Scene {

    constructor() {
        super('HyperJump');
    }

    create() {
        const { width, height } = this.scale;
        this.centre = { x: width / 2, y: height / 2 };
        this.targetLevel = this.registry.get('targetLevel') || 'Level1';
        this.elapsed = 0;
        this.graphics = this.add.graphics();
        this.stars = Array.from({ length: 260 }, () => this.newStar(true));

        sfx.whoosh();
        this.time.delayedCall(DURATION_MS - 250, () => {
            const flash = this.add.rectangle(width / 2, height / 2, width, height, 0xffffff, 0);
            this.tweens.add({ targets: flash, alpha: 1, duration: 250 });
        });
        this.time.delayedCall(DURATION_MS, () => this.scene.start(this.targetLevel));
    }

    newStar(anywhere = false) {
        return {
            angle: Math.random() * Math.PI * 2,
            distance: anywhere ? Math.random() * 500 : Math.random() * 20,
            speed: 0.4 + Math.random() * 1.4,
            color: [0xffffff, 0x9fd8ff, 0xc9b6ff, 0xfff2c9][Math.floor(Math.random() * 4)],
        };
    }

    update(time, delta) {
        this.elapsed += delta;
        // Ease in: slow at first, then faster and longer streaks.
        const t = Math.min(1, this.elapsed / DURATION_MS);
        const speed = 2 + 28 * t * t;
        const stretch = 1 + 40 * t * t;

        const g = this.graphics;
        g.clear();
        this.stars.forEach((star, i) => {
            star.distance += star.speed * speed * (delta / 16.7) * (0.3 + star.distance / 300);
            if (star.distance > 900) this.stars[i] = star = this.newStar();
            const cos = Math.cos(star.angle);
            const sin = Math.sin(star.angle);
            const tail = Math.max(0, star.distance - stretch * star.speed * (0.4 + star.distance / 400));
            g.lineStyle(1 + star.distance / 300, star.color, Math.min(1, 0.2 + star.distance / 300));
            g.lineBetween(
                this.centre.x + cos * tail, this.centre.y + sin * tail,
                this.centre.x + cos * star.distance, this.centre.y + sin * star.distance,
            );
        });
    }
}
