# Pulse — VR Boxing Workout

A high-cardio, Supernatural-style VR boxing workout for Meta Quest 2 and
later headsets — no install, no build step, no server. Open the page in
the Meta Quest Browser and play. Also playable on desktop for testing.

## Play it

**Hosted version (after GitHub Pages is enabled, see below):**

`https://jenochjones.github.io/VRWorkout/`

**On Quest 2+:**

1. Open the link above in the Meta Quest Browser.
2. Choose an intensity (**Standard** or **High Cardio**) and tap a song card.
3. Tap **Enter VR (Quest 2+)** and allow VR. The page starts in 2D — that
   is normal. Once a workout starts, the **Enter VR** button stays in the
   bottom-right corner, so you can switch into VR at any time, and
   **Exit VR** brings you back to 2D.
4. A 4-beat count-in ticks, then the targets start flying.

**On desktop:**

Tap **Play on Desktop**, then pick a song card. Controls:

| Key | Action |
| --- | ------ |
| J | Left punch |
| K | Right punch |
| Space | Duck |
| A / D | Step left / right |
| P or Esc | Pause / resume |
| Mouse click | Punch with the nearest glove |

## How a workout works

* **Punch the orbs on the beat.** Blue orbs = left hand, red orbs = right
  hand. Punch through the orb right as it reaches you. Arrows show the
  punch type: straight **jab**, side **hook**, or **uppercut** from below.
* **Duck the bars.** When a gold bar sweeps toward you, duck under it —
  your headset height is tracked (Space on desktop).
* **Step prompts.** Green arrows tell you to shift left or right.
* **Scoring.** Perfect (±0.12 s) = 100 pts, Good (±0.25 s) = 50 pts, with
  a combo multiplier that grows with your streak. Misses reset the combo.
  Punch power comes from your controller speed.
* **Rest gaps.** Every 32 beats there is a 4-beat breather. Intensity
  ramps up through each song — the finale is the hardest part.
* **Pause.** Grip button (or menu button) on either controller, or P on
  desktop. Music and targets freeze together and resume in sync.
* **Cool-down.** After the song ends, a 30-second guided cool-down with
  slow music and breathing/stretch prompts, then your summary.
* **Summary.** Score, accuracy, max combo, punches landed, Perfect count,
  and calories. Your best score per song is saved on the device
  (localStorage) and shown on the song card.

## The three songs

All three are public-domain classics, and all music is **synthesized live
in your browser with the Web Audio API** — there are no audio files to
download, no streaming, and no copyright risk. The melodies are
simplified arrangements of the real themes: the famous hooks are
note-accurate, and surrounding bars are arranged in the same key and
rhythm so the track holds together for a full workout.

| Song | BPM | Length | Scenery |
| --- | --- | --- | --- |
| **Can-Can** — Offenbach, *Orpheus in the Underworld* | 140 | ~2:58 | Paris at sunset: pink sky, glowing sun, Eiffel-tower silhouette, string lights |
| **William Tell Overture — Finale** — Rossini | 152 | ~2:44 | Alpine sunrise: snow-capped mountains, pines, a lake, clouds, circling birds |
| **Symphony No. 5, 1st Movement** — Beethoven | 120 | ~2:56 | Dramatic concert hall in a storm: gold spotlights, organ pipes, lightning |

Why these three? They are instantly recognizable, they are in the public
domain, and their rhythms are made for boxing: the Can-Can gallop and the
William Tell finale are fast, bouncy, and relentless, while Beethoven's
da-da-da-DAH gives big dramatic punches on the motif. Each song gets its
own scenery, so the world changes with the music.

## How beat sync works

One `AudioContext` clock is the master clock for everything. The music
scheduler (lead, bass, kick/snare/hats) and the punch chart both read it:

* A target's hit time is `songStartTime + beat × secondsPerBeat`.
* It spawns `travelTime` (≈1.6–2.0 s, faster at higher BPM) early and
  flies down the track so it arrives in the hit zone exactly on its beat.
* The chart is generated from the song's beat grid **before** the song
  starts, with a fixed seed per song, so the chart is the same every run.
* Pausing suspends the audio clock and shifts the chart by the paused
  duration, so music and targets can never drift apart.

The world breathes with the music too: the floor rings pulse on every
beat, the lights swell, and particles drift.

## Files

* `index.html` — menu, song cards, HUD, pause/summary overlays.
* `workout.js` — the whole game: music engine, chart generator, Three.js
  + WebXR scene, scenery themes, scoring, desktop controls.
* `style.css` — menu and HUD styling.
* `.nojekyll` — lets GitHub Pages serve the files as-is.

## GitHub Pages setup

This repo is static, so Pages can serve it directly:

1. On GitHub, go to **Settings → Pages**.
2. Under **Build and deployment → Source**, choose **Deploy from a branch**.
3. Choose branch `main`, folder `/ (root)` — the site appears at
   `https://jenochjones.github.io/VRWorkout/`.

## Local testing

```sh
python3 -m http.server 8000
# open http://localhost:8000/ — use desktop controls, or
# open the same URL from your Quest Browser on the same Wi-Fi network
```

WebXR requires a secure context (https, or `localhost`), which is why
the hosted GitHub Pages URL is the recommended way to play on Quest.

## How to add a new workout / song

Adding a song is adding **one entry** to the `SONGS` array in
`workout.js`. Everything else — music, chart, scenery, scoring, summary,
best-score tracking — reads from it:

```js
{
  id: 'my-song',                 // unique, used for the best-score key
  title: 'My Song',
  composer: 'Composer — Work',
  bpm: 130,                      // drives beat grid, drums, target speed
  seed: 1309,                    // fixed seed → same chart every run
  theme: 'paris',                // 'paris' | 'alps' | 'concert'
  swatch: 'linear-gradient(...)',// song-card accent
  intensity: 'High',
  desc: 'One-line description for the card.',
  bars: {                        // 4-beat melody patterns, ['Note', beats]
    A: [['C5', 0.5], ['D5', 0.5], /* ... sums to 4 beats ... */],
    B: [/* ... */],
  },
  bassBars: {                    // 4-beat bass patterns, one per key used
    C: [['C3', 1], ['G2', 1], ['C3', 1], ['G2', 1]],
  },
  sections: [                    // seq = bar keys, repeats = loops,
    { seq: ['A', 'B'], repeats: 2, intensity: 0.5, bass: 'C', name: 'Warm-up' },
    // intensity 0..1 drives chart density and drum energy
  ],
}
```

To add a **new scenery theme**, write a `build<Theme>()` function next to
`buildParis()` / `buildAlps()` / `buildConcert()` in `workout.js`, add it
to `buildScenery()`, and reference its id from the song's `theme` field.
To add a **new workout type** (e.g. squats, knee strikes), add a new event
`kind` in `buildChart()` plus a mesh maker and a judgement branch in
`updateEvents()`.

## Known limits / next steps

* Melodies are simplified arrangements, not full scores — the famous hooks
  are exact, the rest is arranged to fit a ~3-minute workout.
* Desktop mode is for testing the chart and music; real punch detection
  (controller velocity + proximity) only runs in VR.
* Ideas for later: more songs (add one `SONGS` entry each), more workout
  types (squats, knee strikes, speed-bag rounds), per-song leaderboards,
  and a warm-up track.
