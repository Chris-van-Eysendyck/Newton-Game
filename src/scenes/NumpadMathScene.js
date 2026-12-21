/**
 * NEWTON - Educational Math Game
 * Copyright (c) 2025 Christophe van Eysendyck
 * Licensed under the MIT License
 * https://github.com/Chris-van-Eysendyck/Newton-Game
 *
 * A level where the answer is typed: on the on-screen numpad or the keyboard. Level 1–4 and
 * De Reis are all this, each with its own run. See BaseMathScene for everything else.
 */

import { BaseMathScene, PANEL, SPLIT } from './BaseMathScene.js';
import { createNumpad } from './ui/Numpad.js';
import { FONT } from './fx/textures.js';

const MAX_DIGITS = 3;  // 10 × 10 = 100

export class NumpadMathScene extends BaseMathScene {

    createInput() {
        this.entry = '';
        this.entryText = this.add.text(PANEL.x, PANEL.y + 55, '', {
            fontSize: '72px',
            fontFamily: FONT, fontStyle: 'bold',
            color: '#ffff00',
            stroke: '#000000',
            strokeThickness: 7,
        }).setOrigin(0.5).setVisible(false).setDepth(2);

        this.yourAnswer = this.add.text(SPLIT.right.x + SPLIT.radius + 16, SPLIT.right.y, '', {
            fontSize: '26px', fontFamily: 'Arial', color: '#ffb3b3', fontStyle: 'bold',
        }).setOrigin(0, 0.5).setVisible(false).setDepth(2);

        this.numpad = createNumpad(this, {
            x: 1030,
            y: 200,
            onDigit: digit => this.typeDigit(digit),
            onDelete: () => this.deleteDigit(),
            onSubmit: () => this.submitEntry(),
        });
        this.numpad.setVisible(false);
    }

    /** Where the typed answer goes: under the sum, or in the empty splitshuis bubble. */
    placeEntry(question) {
        const split = question.shape === 'split';
        this.entryText.setPosition(split ? SPLIT.right.x : PANEL.x, split ? SPLIT.right.y : PANEL.y + 55);
        this.entrySize = split ? 52 : 72;
    }

    onQuestion(question) {
        this.entry = '';
        this.placeEntry(question);
        this.showEntry();
        this.entryText.setColor('#ffff00').setVisible(true);
        this.yourAnswer.setVisible(false);
        this.numpad.setVisible(true);
        this.numpad.setEnabled(true);
    }

    onKey(event) {
        if (/^[0-9]$/.test(event.key)) {
            this.numpad.flash(event.key);
            this.typeDigit(Number(event.key));
        } else if (event.key === 'Backspace' || event.key === 'Delete') {
            this.numpad.flash('del');
            this.deleteDigit();
        } else if (event.key === 'Enter') {
            this.numpad.flash('ok');
            this.submitEntry();
        }
    }

    onAnswered(result) {
        this.numpad.setEnabled(false);
        if (result.question.shape === 'split') {
            // The bubble shows the right answer; what he typed goes underneath.
            this.entryText.setText(String(result.answer)).setColor(result.correct ? '#ffffff' : '#ffdd44');
            if (!result.correct) this.yourAnswer.setText(`jij: ${this.entry}`).setVisible(true);
        } else if (result.correct) {
            this.entryText.setVisible(false);  // the sum itself now shows the answer
        } else {
            this.entryText.setText(`jij: ${this.entry}`).setColor('#ffb3b3').setFontSize(40);
        }
    }

    onDock() {
        this.numpad.setVisible(false);
        this.entryText.setVisible(false);
        this.yourAnswer.setVisible(false);
    }

    typeDigit(digit) {
        if (!this.question || this.entry.length >= MAX_DIGITS) return;
        // The latency clock stops here, on the first key, not on OK.
        this.markInput();
        this.entry = this.entry === '0' ? String(digit) : this.entry + digit;
        this.showEntry();
        this.tweens.add({ targets: this.entryText, scale: 1.2, duration: 80, yoyo: true });
    }

    deleteDigit() {
        if (!this.question || this.entry === '') return;
        this.entry = this.entry.slice(0, -1);
        this.showEntry();
    }

    submitEntry() {
        if (!this.question || this.entry === '') return;
        this.submit(Number(this.entry));
    }

    showEntry() {
        this.entryText.setFontSize(this.entrySize ?? 72).setText(this.entry === '' ? '_' : this.entry);
    }
}
