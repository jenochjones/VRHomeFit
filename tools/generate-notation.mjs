// generate-notation.mjs — one-time migration: turn the old RNG charts into
// human-readable .pulse notation files (charts/*.pulse).
//
// Usage:  node tools/generate-notation.mjs
// Run from the VRWorkout folder (or anywhere; paths are resolved relative
// to this file).
//
// What it does:
//   1. Reads each song's metadata + detected beat times + seed. Source is
//      workout.js while it still embeds them (pre-notation version); if
//      that is gone it falls back to the beats/seed already in charts/*.pulse.
//   2. Runs the old buildChart() logic — copied verbatim from workout.js
//      before the notation refactor, with state.startTime = 0 — for both
//      'high' and 'standard'.
//   3. Merges the two charts into one union: an event in both charts is
//      written with no intensity word (plays in both); an event in only
//      one chart gets a trailing `high` or `standard` word.
//   4. Writes charts/<id>.pulse: header, beats:, then chart: in bar.beat
//      time (see README.md for the format spec).
//
// Why the union is mostly marked lines: the old generator used one seeded
// RNG stream whose decisions depend on the density, so High and Standard
// diverge after the first differing roll — only ~10-15% of events coincide.
// Marking each line with its intensity is what preserves both charts
// exactly. New songs should be written directly in .pulse (no RNG);
// this script is kept for provenance / regenerating these three charts.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function medianIBI(song) {
  const b = song.beats, d = [];
  for (let i = 1; i < b.length; i++) d.push(b[i] - b[i - 1]);
  d.sort((a, c) => a - c);
  return d[Math.floor(d.length / 2)];
}
const state = { startTime: 0 };

// --- buildChart: verbatim copy of the pre-notation generator in workout.js
function buildChart(song, intensityMode) {
  const beats = song.beats;
  const rng = mulberry32(song.seed);
  const densityMul = intensityMode === 'high' ? 1.0 : 0.68;
  const medianIbi = medianIBI(song);
  const events = [];
  let lastHand = rng() < 0.5 ? 'L' : 'R';
  const other = (h) => (h === 'L' ? 'R' : 'L');
  const intensityAt = (i) => {
    const p = i / Math.max(1, beats.length - 1);
    if (p < 0.12) return 0.45;
    if (p < 0.45) return 0.65;
    if (p < 0.70) return 0.8;
    if (p < 0.88) return 0.9;
    return 1.0;
  };
  const punch = (beatIdx, time, hand, type) => {
    const ev = {
      kind: 'punch', beat: beatIdx, hand, type,
      time: state.startTime + time,
      x: hand === 'L' ? -0.55 : 0.55,
      y: type === 'uppercut' ? 1.02 : 1.45,
      hit: false, judged: false, mesh: null,
    };
    if (type === 'hook') ev.x = hand === 'L' ? -0.85 : 0.85;
    events.push(ev);
  };
  for (let i = 0; i < beats.length; i++) {
    const t = beats[i];
    const inten = intensityAt(i);
    const inRest = (i % 32) >= 28;
    if (inRest) continue;
    if (i % 24 === 12 && inten > 0.4) { events.push({ kind: 'duck', beat: i, time: state.startTime + t, hit: false, judged: false, mesh: null }); continue; }
    if (i % 40 === 20 && inten > 0.5) { events.push({ kind: 'step', beat: i, dir: rng() < 0.5 ? -1 : 1, time: state.startTime + t, hit: false, judged: false, mesh: null }); continue; }
    const rate = (0.7 + inten * 0.85) * densityMul;
    const p = clamp(rate * medianIbi, 0.05, 0.95);
    if (rng() > p) continue;
    const roll = rng();
    if (roll < 0.10 && inten >= 0.75) {
      punch(i, t, 'L', 'jab'); punch(i, t, 'R', 'jab');
      lastHand = rng() < 0.5 ? 'L' : 'R';
    } else if (roll < 0.20 && inten >= 0.85 && i + 2 < beats.length) {
      const times = [t, (t + beats[i + 1]) / 2, beats[i + 1], (beats[i + 1] + beats[i + 2]) / 2];
      for (let k = 0; k < 4; k++) {
        lastHand = other(lastHand);
        punch(i + k * 0.5, times[k], lastHand, k % 2 === 0 ? 'jab' : 'hook');
      }
      i += 1;
    } else {
      lastHand = rng() < 0.78 ? other(lastHand) : lastHand;
      const typeRoll = rng();
      const type = typeRoll < 0.55 ? 'jab' : typeRoll < 0.82 ? 'hook' : 'uppercut';
      punch(i, t, lastHand, type);
    }
  }
  events.sort((a, b) => a.time - b.time);
  return events;
}

// --- Read song sources ---
const TAGS = {
  cancan: 'classical, fast, gallop, paris, sprint',
  williamtell: 'classical, fast, gallop, alps, finale',
  beethoven5: 'classical, dramatic, orchestral, concert, slower',
};
function songsFromWorkoutJs() {
  const src = fs.readFileSync(path.join(ROOT, 'workout.js'), 'utf8');
  const m = src.match(/const SONGS = (\[[\s\S]*?\n\];)/);
  if (!m || !/beats:\s*\[/.test(m[1])) return null;
  const songs = eval(m[1]); // eslint-disable-line no-eval — literal array, local file
  return songs.map((s) => ({ ...s, tags: TAGS[s.id] || '' }));
}
function songsFromPulseFiles() {
  const out = [];
  for (const id of Object.keys(TAGS)) {
    const file = path.join(ROOT, 'charts', id + '.pulse');
    if (!fs.existsSync(file)) return null;
    const text = fs.readFileSync(file, 'utf8');
    const meta = {};
    const beats = [];
    let section = 'header';
    for (const raw of text.split('\n')) {
      const line = raw.trim();
      if (!line || line.startsWith('#')) continue;
      if (line === 'beats:') { section = 'beats'; continue; }
      if (line === 'chart:') break;
      if (section === 'header') {
        const i = line.indexOf(':');
        if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
      } else if (section === 'beats') {
        beats.push(parseFloat(line));
      }
    }
    out.push({
      id, title: meta.title, composer: meta.composer, performer: meta.performer,
      file: meta.file, duration: parseFloat(meta.duration), bpm: parseFloat(meta.bpm),
      seed: parseInt(meta.seed, 10), theme: meta.theme, swatch: meta.swatch,
      intensity: meta.intensity, desc: meta.desc, tags: meta.tags, beats,
    });
  }
  return out;
}
const songs = songsFromWorkoutJs() || songsFromPulseFiles();
if (!songs) throw new Error('No song source: workout.js has no embedded beats and charts/*.pulse is missing.');

// --- Encode one event as a .pulse chart line ---
function barBeat(beatIdx) {
  const base = Math.floor(beatIdx);
  const half = beatIdx - base === 0.5;
  const bar = Math.floor(base / 4) + 1;
  const beat = (base % 4) + 1;
  return `${bar}.${beat}${half ? '+' : ''}`;
}
const evKey = (ev) => [ev.kind, ev.time.toFixed(3), ev.hand || '', ev.type || '', ev.dir ?? ''].join('|');
function chartLine(ev, intensity) {
  let line;
  if (ev.kind === 'punch') line = `${barBeat(ev.beat)} ${ev.hand} ${ev.type}`;
  else if (ev.kind === 'duck') line = `${barBeat(ev.beat)} DUCK`;
  else line = `${barBeat(ev.beat)} STEP ${ev.dir > 0 ? 'RIGHT' : 'LEFT'}`;
  if (intensity !== 'both') line += ' ' + intensity;
  return line;
}

for (const song of songs) {
  const hi = buildChart(song, 'high');
  const st = buildChart(song, 'standard');
  const hiSet = new Set(hi.map(evKey));
  const stSet = new Set(st.map(evKey));
  const merged = [];
  for (const ev of hi) merged.push({ ev, intensity: stSet.has(evKey(ev)) ? 'both' : 'high' });
  for (const ev of st) if (!hiSet.has(evKey(ev))) merged.push({ ev, intensity: 'standard' });
  // Stable sort by time; ties keep High-chart order, then Standard-only.
  merged.sort((a, b) => a.ev.time - b.ev.time);
  const count = (list, kind) => list.filter((e) => e.kind === kind).length;
  const lines = [];
  lines.push(`# Pulse chart — ${song.title}`);
  lines.push('# Sheet-music-style target notation for Pulse VR Boxing Workout.');
  lines.push('# See README.md ("The .pulse notation format") and charts/README.md.');
  lines.push('# Time is bar.beat in 4/4: 12.3 = bar 12, beat 3. A trailing +');
  lines.push('# means the half-beat after that beat (midpoint to the next');
  lines.push('# detected beat). A line with no intensity word plays in both');
  lines.push('# intensities; a trailing `high` plays only on High Cardio,');
  lines.push('# a trailing `standard` only on Standard.');
  lines.push(`title: ${song.title}`);
  lines.push(`composer: ${song.composer}`);
  lines.push(`performer: ${song.performer}`);
  lines.push(`file: ${song.file}`);
  lines.push(`duration: ${song.duration}`);
  lines.push(`bpm: ${song.bpm}`);
  lines.push(`theme: ${song.theme}`);
  lines.push(`intensity: ${song.intensity}`);
  lines.push(`swatch: ${song.swatch}`);
  lines.push(`seed: ${song.seed}`);
  lines.push(`tags: ${song.tags}`);
  lines.push(`desc: ${song.desc}`);
  lines.push('');
  lines.push('beats:');
  for (const b of song.beats) lines.push(b.toFixed(3));
  lines.push('');
  lines.push('chart:');
  let lastBar = 0;
  for (const { ev, intensity } of merged) {
    const bar = Math.floor(Math.floor(ev.beat) / 4) + 1;
    if (bar !== lastBar) { lines.push(`# bar ${bar}`); lastBar = bar; }
    lines.push(chartLine(ev, intensity));
  }
  const out = path.join(ROOT, 'charts', song.id + '.pulse');
  fs.writeFileSync(out, lines.join('\n') + '\n');
  const hiP = hi.filter((e) => e.kind === 'punch').length;
  const stP = st.filter((e) => e.kind === 'punch').length;
  console.log(`${song.id}: beats=${song.beats.length} high punches=${hiP} ducks=${count(hi, 'duck')} steps=${count(hi, 'step')} | standard punches=${stP} ducks=${count(st, 'duck')} steps=${count(st, 'step')} | union lines=${merged.length} -> ${out}`);
}
