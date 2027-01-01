# Newton-Game

A first maths & logic game for 5–7 year olds, or whoever wants to learn. Enjoy mateys!

**Play:** https://newton-the-game.netlify.app

## Levels

| Level | Content |
| :-- | :-- |
| 1 | Plus en min (0–10) |
| 2 | Plus en min (0–20) |
| 3 | Splitsen (5–10), as a splitshuis |
| 4 | Splitsen (2–20), as a splitshuis |
| Maaltafels | De Reis: typed tafels practice with a mastery engine (in progress) |
| Tafeltrainer | Pick one table: 1 × 7 to 10 × 7 in order, then the same ten shuffled. Each right answer flies the ship one planet closer to the sun |

Every level runs on the same scene (`BaseMathScene`), with the on-screen numpad and the keyboard.
A miss shows the right answer, and the sum comes back two sums later.

## Hangar and stars

Each pilot (profile) has a hangar. **Stars** come only from sums answered right on the first
try, plus a bonus for every 5 in a row and for finishing a level. A sum that comes back after a
miss earns nothing, so guessing doesn't pay, and a miss never costs stars. Stars buy cosmetics:
7 ships, 8 paints, 6 lasers, 6 engine trails and 6 explosions. Some items also need a
**medal** (e.g. 10 in a row, every level finished, 5 Reis legs). Prices, medals and payouts
are in `src/core/rewards.js`.

With no profiles, the first level played creates one called "Piloot". With several profiles,
"Wie speelt er?" asks once per visit.

## Run locally

No build step: plain ES modules, with Phaser 3.80.1 in `vendor/`. Serve the repo root
and open http://localhost:8080:

```bash
python tools/serve.py
```

It is `http.server` with caching turned off. The plain `python -m http.server` sends no cache
headers, so browsers keep running stale scene files after an edit.

Core engine tests (Node 20+, no dependencies):

```bash
npm test
```

Opening `index.html` directly from disk will not work, because browsers block ES modules on `file://`.

## Android app

`android/` is a thin shell: one full-screen WebView showing the same files as the website, packed
into the app. Landscape, touch only, works offline. It has no internet permission, so nothing
leaves the device (no visitor counter either). Needs Android 7 or newer.

Build it with [Android Studio](https://developer.android.com/studio) (open the `android` folder),
or with JDK 17+ and the Android SDK:

```bash
cd android && ./gradlew assembleDebug
```

The result is `android/app/build/outputs/apk/debug/app-debug.apk`. The build copies `index.html`,
`src/`, `assets/` and `vendor/` from the repo root, so a change to the game needs only a rebuild.

- **Updating keeps the progress**, as long as the app is signed with the same key. That is why
  `debug.keystore` is in the repo. Anyone can sign with it, so it is for your own devices only;
  a store release needs its own private key.
- **Uninstalling deletes the progress.** Export the profiles first (⚙ on the start screen).
- **Website and app keep separate profiles.** Move one with export and import on the parent screen.

## Layout

```
index.html        entry point
src/main.js       Phaser config and scene list
src/core/         rules: pure JS, no Phaser, tested under node
                  (maaltafels engine, drills.js for level 1–4,
                  tablepractice.js for the Tafeltrainer, rewards.js for the hangar)
src/scenes/       Start, HyperJump, Hangar, ProfilePicker, ParentConfig,
                  BaseMathScene → NumpadMathScene → DrillLevels (Level1–4), ReisScene and
                  TafelScene (Tafeltrainer; the table is picked in TafelKiezer)
src/scenes/fx/    ships, lasers, explosions, trails, starfield, sound: all drawn or
                  synthesised at runtime, no extra asset files
src/scenes/ui/    buttons, star counter, numpad
tests/            node tests for src/core
docs/             maaltafels design handover
assets/           images
vendor/           Phaser
android/          the Android app
src/platform.js   what differs between website and app
project.config    Phaser Editor project file
```

## Deploy

Netlify deploys `main` from the repo root (see `netlify.toml`); there is no build command.
Work happens on feature branches. The tag `live-2026-01-18` marks the last manual deploy
before the repo was connected.

## License

MIT, © Christophe van Eysendyck
