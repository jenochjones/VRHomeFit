# Pulse — VR Boxing Workout

A high-cardio, Supernatural-style VR boxing workout for Meta Quest 2 and
later headsets — no install, no build step, no server. Open the page in
the Meta Quest Browser and play. Also playable on desktop for testing.

## Play it

**Hosted version (after GitHub Pages is enabled, see below):**

`https://jenochjones.github.io/VRHomeFit/`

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

All three are **real recordings** of public-domain classics, shipped in
the repo under `audio/` as 128 kbps MP3s (7.5 MB total) — no streaming, no
external audio at runtime. Source: **Musopen** (musopen.org) via
**Wikimedia Commons**. All three recordings are public domain and free to
reuse for any purpose.

| Song | Recording / performer | Licence | Trim | Length | Tempo (measured) | Scenery |
| --- | --- | --- | --- | --- | --- | --- |
| **Can-Can** — Offenbach, *Orpheus in the Underworld* | Musopen recording | Public domain | Whole file, kept as a short sprint (no loop — looping would repeat the finale) | 1:47 | ≈185 BPM (gallop pulse) | Paris at sunset |
| **William Tell Overture — Finale** — Rossini | U.S. Marine Band, 2000 | U.S. government work — public domain | Finale only, 7:30 → end of the full overture | 3:32 | 152 BPM | Alpine sunrise |
| **Symphony No. 5, 1st Movement** — Beethoven | Skidmore College Orchestra, via Musopen | Released into the public domain by the orchestra | Opening 0:00 → 2:32.5, faded out | 2:32 | ≈81 BPM (conducted pulse) | Storm-lit concert hall |

Source files (Wikimedia Commons):

* Can-Can: `Offenbach_-_Orpheus_in_the_Underworld_-_Overture,_Can_Can_section.ogg`
  — https://commons.wikimedia.org/wiki/File:Offenbach_-_Orpheus_in_the_Underworld_-_Overture,_Can_Can_section.ogg
* William Tell: `Gioachino_Rossini,_William_Tell_Overture_(military_band_version,_2000).ogg`
  — https://commons.wikimedia.org/wiki/File:Gioachino_Rossini,_William_Tell_Overture_(military_band_version,_2000).ogg
* Beethoven 5: `Ludwig_van_Beethoven_-_symphony_no._5_in_c_minor,_op._67_-_i._allegro_con_brio.ogg`
  — https://commons.wikimedia.org/wiki/File:Ludwig_van_Beethoven_-_symphony_no._5_in_c_minor,_op._67_-_i._allegro_con_brio.ogg

All three files were loudness-normalised to −16 LUFS (so the quieter
Marine Band recording is as loud as the others) and re-encoded at
128 kbps with short fade-ins/outs at the trim points.

Why these three? They are instantly recognizable, they are in the public
domain, and their rhythms are made for boxing: the Can-Can gallop and the
William Tell finale are fast, bouncy, and relentless, while Beethoven's
da-da-da-DAH gives big dramatic punches on the motif. Each song gets its
own scenery, so the world changes with the music.

## How beat sync works

Real orchestral recordings do **not** have a perfectly steady BPM — there
is rubato, and Beethoven's opening has fermatas — so there is no fixed
beat grid to reuse. Instead, each trimmed recording was analysed with
**librosa's beat tracker** (`librosa.beat.beat_track`), and the detected
beat times live in the song's `.pulse` chart file (`charts/<id>.pulse`),
in its `beats:` section (seconds from the start of the audio file). The
punch chart is read from that same file — one human-readable line per
target, in bar.beat time — and the recording is played with an
`AudioBufferSourceNode` on the same `AudioContext` clock as the chart:

* A target's hit time is `songStartTime + beatTime` (a detected beat, or
  a half-beat midpoint between two detected beats for bursts).
* It spawns `travel` seconds early (≈1.5 s for Can-Can, 1.8 s for William
  Tell, 2.0 s for Beethoven — about 4.5 beats ahead) and flies down the
  track so it arrives in the hit zone exactly on a real beat.
* Pausing suspends the `AudioContext`, freezing music and chart together,
  so they can never drift apart. The punch whoosh and count-in ticks are
  still synthesized — only the music is a recording.
* Punch density is set as punches-per-second, so the fast Can-Can
  (0.33 s beats) does not get an impossible density while the slower
  Beethoven (0.74 s beats) still feels full.

Measured beat maps (from the shipped files, verified after trimming and
normalising):

| Song | Beats detected | Median beat | Tempo range (p10–p90 of beat spacing) |
| --- | --- | --- | --- |
| Can-Can | 318 | 0.325 s | 0.302–0.348 s — very steady |
| William Tell | 507 | 0.395 s | 0.372–0.418 s — very steady |
| Beethoven 5 | 202 | 0.743 s | 0.697–0.789 s — steady to 2:32 |

**Beethoven caveat, read this before trusting the grid:** the beat tracker
locks onto a steady 0.74 s conducted pulse from the first beat (0.88 s)
through 2:32, interpolating through the held notes of the opening
fermatas — so punches land on the pulse *underneath* the motif, which is
what a boxer feels. After ~2:32 the tracker loses lock entirely (0 beats
detected in the last 28 s of the full first movement, in a quiet, rubato
passage), so the track is trimmed and faded out at 2:32.5 rather than
shipping a guessed grid for that passage.

One more honesty note: comparing beat-tracker runs on the pre- and
post-normalisation encodings, William Tell's grid agrees to within
0.02 s almost everywhere, but in three short passages (≈95 s, ≈122–127 s,
≈140–141 s in the trimmed file) the two runs differ by up to 0.21 s —
about half a beat. Targets there may land up to ~0.2 s off the true
downbeat: still inside the Good window (±0.25 s), but Perfects will be
harder to earn in those few seconds. The Can-Can and Beethoven grids
agree to within 0.02 s everywhere.

## Files

* `index.html` — menu, song cards, library search + tag chips, HUD,
  pause/summary overlays.
* `workout.js` — the whole game: `.pulse` parser, audio loading, Three.js
  + WebXR scene, scenery themes, scoring, desktop controls. No embedded
  beat maps or chart generator — those live in `charts/`.
* `charts/` — one `.pulse` notation file per song (`cancan.pulse`,
  `williamtell.pulse`, `beethoven5.pulse`), plus a short `charts/README.md`.
  Each file holds the song's metadata, its detected beat times, and its
  punch chart in human-readable bar.beat notation.
* `tools/` — `generate-notation.mjs` (the one-time migration that turned
  the old seeded-RNG charts into the three `.pulse` files) and
  `smoke-test.mjs` (parses every `.pulse` file with the shipped parser
  and checks beats, counts and round-trips — run with
  `node tools/smoke-test.mjs`).
* `audio/` — the three real recordings: `cancan.mp3` (1.7 MB),
  `beethoven5.mp3` (2.4 MB), `williamtell.mp3` (3.3 MB), all 128 kbps.
* `style.css` — menu, song library, and HUD styling.
* `.nojekyll` — lets GitHub Pages serve the files as-is.

## GitHub Pages setup

This repo is static, so Pages can serve it directly:

1. On GitHub, go to **Settings → Pages**.
2. Under **Build and deployment → Source**, choose **Deploy from a branch**.
3. Choose branch `main`, folder `/ (root)` — the site appears at
   `https://jenochjones.github.io/VRHomeFit/`.

## Local testing

```sh
python3 -m http.server 8000
# open http://localhost:8000/ — use desktop controls, or
# open the same URL from your Quest Browser on the same Wi-Fi network
```

WebXR requires a secure context (https, or `localhost`), which is why
the hosted GitHub Pages URL is the recommended way to play on Quest.

## The .pulse notation format

Every song's targets are written in a plain-text `.pulse` file, one file
per song in `charts/` — readable like sheet music, and the only thing the
app needs (besides the MP3) to add a song. The app fetches the file,
parses it with `parsePulse()` in `workout.js`, and synthesizes the
targets from it; nothing about the chart is hard-coded in JavaScript.

A file has three parts, in order: a header, a `beats:` section, and a
`chart:` section. `#` starts a comment, blank lines are ignored.

### Header

`key: value` lines at the top of the file. All fields except `seed` are
used by the app; `seed` is provenance (the seed the old RNG chart for
this song was generated from — see `tools/generate-notation.mjs`).

| Field | Example | Used for |
| --- | --- | --- |
| `title` | `Can-Can` | Song card |
| `composer` | `Jacques Offenbach — Orpheus in the Underworld` | Song card |
| `performer` | `Musopen recording — public domain` | Song card / search |
| `file` | `audio/cancan.mp3` | Which recording to play |
| `duration` | `106.89` | Card length, progress bar (seconds) |
| `bpm` | `184.6` | Count-in + floor pulse (cosmetic); the chart uses `beats:` |
| `theme` | `paris` | Scenery: `paris` \| `alps` \| `concert` |
| `intensity` | `High` | Badge on the song card |
| `swatch` | `linear-gradient(90deg,#ff7ab8,#ffb347,#7b5cff)` | Card accent bar |
| `seed` | `1401` | Provenance only (optional) |
| `tags` | `classical, fast, gallop, paris, sprint` | Tag chips + search |
| `desc` | `The famous Paris gallop, as a real recording…` | Song card / search |

**Tags** are a comma-separated list. Every unique tag across all songs
becomes a filter chip in the song library, and the search box matches
against title, composer, performer, description **and** tags — so a
tag like `fast`, `paris` or `finale` is how a player finds a song.
Keep tags short, lowercase, and shared across songs where they mean the
same thing (e.g. use `fast` on every fast song, not `fast` on one and
`speedy` on another).

### Beats

One detected beat time per line, in seconds from the start of the audio
file, strictly increasing. These are machine-generated (see "How to add
a new song" below) — you do not write them by hand, but you can read
them: the first line is the first beat of the recording.

```pulse
beats:
0.139
0.441
0.743
1.068
```

### Chart

One event per line. Time is **bar.beat in 4/4**: `12.3` means bar 12,
beat 3. Beat 1 of bar 1 is the first detected beat, so bar.beat converts
to a beat index as `(bar − 1) × 4 + (beat − 1)`, and the hit time is that
beat's detected time. A `+` after the beat means the **half-beat** after
it — the midpoint between that beat and the next detected beat.

Grammar (one line):

```
<bar>.<beat>[+] <event> [<intensity>]

<event>     ::= L jab | L hook | L uppercut
              | R jab | R hook | R uppercut
              | DUCK
              | STEP LEFT | STEP RIGHT
<intensity> ::= high | standard        (absent = plays on both)
```

* `L` / `R` is the hand (blue = left, red = right). Punch types are
  `jab` (straight), `hook` (from the side), `uppercut` (from below).
* `DUCK` is a gold bar to duck under; `STEP LEFT` / `STEP RIGHT` is a
  side-step prompt.
* A trailing `high` means the line plays only on **High Cardio**; a
  trailing `standard` means only on **Standard**. No word means the line
  plays on **both** intensities. (The three shipped charts were
  generated from the old RNG charts, whose High and Standard versions
  diverge after the first differing roll, so most of their lines carry
  an intensity word and only ~10–15% are shared. A chart written by
  hand will usually be the opposite: mostly shared lines, with a few
  extra `high` lines for the harder version.)

Annotated example — the opening bars of the Can-Can chart:

```pulse
chart:
# bar 1
1.1 L jab            # bar 1, beat 1 — left jab, both intensities
1.2 R jab            # bar 1, beat 2 — right jab, both intensities
# bar 3
3.1 L jab high       # bar 3, beat 1 — left jab, High Cardio only
# bar 4
4.1 DUCK             # bar 4, beat 1 — duck under the bar, both intensities
4.3 R jab high       # bar 4, beat 3 — right jab, High Cardio only
# bar 5
5.1 R hook high      # bar 5, beat 1 — right hook, High Cardio only
5.2 L jab            # bar 5, beat 2 — left jab, both intensities
5.4 R uppercut high  # bar 5, beat 4 — right uppercut, High Cardio only
5.4 L hook standard  # same moment, Standard only — left hook instead
# bar 6
6.3 R jab high       # bar 6, beat 3 — right jab, High Cardio only
```

A half-beat line looks the same with a `+` — this one is from a burst
in the Can-Can finale (bar 60), where four punches land across two beats:

```pulse
60.3+ R hook high    # bar 60, half-beat after beat 3 — right hook, High only
```

Notes for hand-writing a chart:

* Leave a 4-beat breather every 32 beats (no events on beats 29–32 of
  each 32-beat block) — that is the rest gap the shipped charts use.
* Put a `DUCK` roughly every 24 beats and a `STEP` roughly every 40
  beats, offset from each other, and keep them off the breather beats.
* Do not put a half-beat (`+`) on the last beat of the beat map — there
  is no next beat to take the midpoint with, and the parser rejects it.
* A line the parser cannot read (bad time, unknown punch type, beat
  past the end of the map) stops that song from starting and shows an
  error on the menu — run `node tools/smoke-test.mjs` after editing a
  chart to catch that before shipping it.

## How to add a new workout / song

1. **Drop the MP3 in `audio/`** — 128 kbps, loudness-normalised to
   −16 LUFS so it matches the other recordings, with short fades at any
   trim points.
2. **Generate the beat map with librosa** on the **trimmed** file and
   check it before shipping:
   ```python
   import librosa, numpy as np
   y, sr = librosa.load('my-song.mp3', sr=22050, mono=True)
   tempo, beats = librosa.beat.beat_track(y=y, sr=sr, units='time', start_bpm=130)
   ib = np.diff(beats)
   print('tempo', tempo, 'beats', len(beats),
         'IBI median', np.median(ib), 'p10/p90', np.percentile(ib, 10), np.percentile(ib, 90))
   ```
   The beat count should cover the whole track (no long gap with zero
   beats), and the p10–p90 inter-beat range should be tight — if the
   tracker loses lock part-way (like Beethoven after 2:32), trim the
   track to the steady section instead of shipping a guessed grid.
   Paste the beat times (one per line, 3 decimals) into the `beats:`
   section of the new `.pulse` file.
3. **Write the `.pulse` file** in `charts/` — header (see the table
   above, including `tags:`), the `beats:` section from step 2, and a
   `chart:` section, one line per target in bar.beat notation. You can
   write it by hand, or generate a first draft from the beat map and
   then edit it like sheet music. Verify it with
   `node tools/smoke-test.mjs` (it checks beats, counts and round-trips)
   after adding the file to the test's expected-counts table — or, for a
   quick check, just open the app and watch the menu error if the file
   fails to parse.
4. **Add one line to `SONGS`** in `workout.js`:
   ```js
   { id: 'my-song', chart: 'charts/my-song.pulse' },
   ```
   Everything else — title, beats, chart, tags, scenery theme — is read
   from the `.pulse` file, so that one line is the whole code change.

To add a **new scenery theme**, write a `build<Theme>()` function next to
`buildParis()` / `buildAlps()` / `buildConcert()` in `workout.js`, add it
to `buildScenery()`, and reference its id from the song's `theme` field
in the `.pulse` header.
To add a **new workout type** (e.g. squats, knee strikes), add a new event
`kind` to the `.pulse` grammar and `parsePulseLine()`, plus a mesh maker
and a judgement branch in `updateEvents()`.

## Known limits / next steps

* Beat maps are detected, not hand-annotated — see the Beethoven caveat
  and the William Tell note above. If a passage feels off-beat, the beat
  map for that passage is the first suspect, not the game code.
* The Can-Can is a 1:47 sprint by design (the source file is only that
  long); the other two tracks are 2:32 and 3:32.
* Desktop mode is for testing the chart and music; real punch detection
  (controller velocity + proximity) only runs in VR.
* Ideas for later: more songs (one `.pulse` file + MP3 + one `SONGS` line
  each), more workout types (squats, knee strikes, speed-bag rounds),
  per-song leaderboards, and a warm-up track.
