# charts/ — .pulse notation files

One file per song. Each file is the whole song as far as the app is
concerned: header metadata (title, composer, recording, tempo, scenery
theme, tags), the detected beat times, and the punch chart in
human-readable bar.beat notation.

* `cancan.pulse` — Can-Can (Offenbach), 318 beats
* `williamtell.pulse` — William Tell Overture, Finale (Rossini), 507 beats
* `beethoven5.pulse` — Symphony No. 5, 1st Movement (Beethoven), 202 beats

**Full format spec:** README.md, "The .pulse notation format" (grammar,
header fields, tags, annotated example, and how to add a new song).

**How these three were made:** they were generated from the old
seeded-RNG charts by `tools/generate-notation.mjs` (kept for provenance).
New songs are written directly in `.pulse` — no RNG involved.

**Check a file after editing it:** `node tools/smoke-test.mjs` parses
every `.pulse` file with the shipped parser and verifies the beats,
the High/Standard punch counts, and that every chart line round-trips.
