/**
 * NEWTON - Educational Math Game
 * Copyright (c) 2025 Christophe van Eysendyck
 * Licensed under the MIT License
 *
 * Sound effects, synthesised with Web Audio: no sound files to load. Short and soft.
 * A miss gets a gentle low tone, never a buzzer. The on/off switch is remembered per device.
 */

const STORAGE_KEY = 'newton.sound';

let context = null;
let muted = (() => {
    try {
        return window.localStorage.getItem(STORAGE_KEY) === 'off';
    } catch {
        return false;
    }
})();

function audio() {
    if (muted) return null;
    if (!context) {
        const Context = window.AudioContext || window.webkitAudioContext;
        if (!Context) return null;
        try {
            context = new Context();
        } catch {
            return null;
        }
    }
    if (context.state === 'suspended') context.resume();
    return context;
}

function tone({ freq, to = freq, duration = 0.15, type = 'sine', volume = 0.12, delay = 0 }) {
    const ctx = audio();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.05);
}

function noise({ duration = 0.4, volume = 0.18, from = 1800, to = 200, delay = 0 }) {
    const ctx = audio();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(from, start);
    filter.frequency.exponentialRampToValueAtTime(to, start + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(start);
}

const LASER_SOUNDS = {
    straal: () => tone({ freq: 1400, to: 300, duration: 0.18, type: 'square', volume: 0.05 }),
    dubbel: () => {
        tone({ freq: 1200, to: 260, duration: 0.16, type: 'square', volume: 0.04 });
        tone({ freq: 1500, to: 320, duration: 0.16, type: 'square', volume: 0.04, delay: 0.05 });
    },
    plasma: () => [0, 0.07, 0.14].forEach(delay => tone({ freq: 600, to: 1200, duration: 0.09, type: 'sine', volume: 0.08, delay })),
    bliksem: () => noise({ duration: 0.25, volume: 0.12, from: 6000, to: 1500 }),
    sterren: () => [0, 0.06, 0.12].forEach((delay, i) => tone({ freq: 1200 + i * 300, to: 2000 + i * 300, duration: 0.08, volume: 0.06, delay })),
    regenboog: () => [523, 659, 784, 1047].forEach((freq, i) => tone({ freq, duration: 0.12, type: 'triangle', volume: 0.06, delay: i * 0.03 })),
};

export const sfx = {
    laser(id) {
        (LASER_SOUNDS[id] ?? LASER_SOUNDS.straal)();
    },
    boom(power = 0) {
        noise({ duration: 0.45 + power * 0.02, volume: 0.16, from: 1400, to: 120 });
        tone({ freq: 120, to: 40, duration: 0.35, type: 'sine', volume: 0.15 });
    },
    coin(step = 0) {
        const base = 988 * 2 ** (Math.min(step, 12) / 24);
        tone({ freq: base, duration: 0.08, type: 'square', volume: 0.04 });
        tone({ freq: base * 1.5, duration: 0.14, type: 'square', volume: 0.04, delay: 0.07 });
    },
    miss() {
        tone({ freq: 330, to: 262, duration: 0.35, type: 'triangle', volume: 0.08 });
    },
    click() {
        tone({ freq: 700, duration: 0.04, type: 'triangle', volume: 0.06 });
    },
    key() {
        tone({ freq: 520, duration: 0.035, type: 'triangle', volume: 0.05 });
    },
    buy() {
        [523, 659, 784, 1047, 1319].forEach((freq, i) => tone({ freq, duration: 0.16, type: 'triangle', volume: 0.08, delay: i * 0.07 }));
    },
    medal() {
        [784, 988, 1175, 1568].forEach((freq, i) => tone({ freq, duration: 0.25, type: 'triangle', volume: 0.08, delay: i * 0.1 }));
    },
    whoosh() {
        noise({ duration: 0.6, volume: 0.08, from: 400, to: 3000 });
    },
    get muted() {
        return muted;
    },
    setMuted(value) {
        muted = value;
        try {
            window.localStorage.setItem(STORAGE_KEY, value ? 'off' : 'on');
        } catch {
            // Can't remember it on this device; it still applies until the page closes.
        }
        if (muted && context) context.suspend();
    },
};
