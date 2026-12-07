// smoke-test.mjs — verifies the .pulse files and the parser in workout.js.
// Usage: node tools/smoke-test.mjs
// The parser + chart builder are extracted from workout.js source at test
// time (they are pure functions with no DOM/Three.js dependency), so this
// tests the real shipped code, not a copy.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = fs.readFileSync(path.join(ROOT, 'workout.js'), 'utf8');

function extract(startMarker, endMarker) {
  const a = src.indexOf(startMarker);
  const b = src.indexOf(endMarker, a);
  if (a < 0 || b < 0) throw new Error('Could not extract ' + startMarker + ' from workout.js');
  return src.slice(a, b);
}
// eslint-disable-next-line no-eval
const parsePulse = eval('(' + extract('function parsePulse(text) {', '\n// Loads + parses') + ')');
const parsePulseLine = eval('(' + extract('function parsePulseLine(line, beats) {', '\n// Parses a whole .pulse file') + ')');
const buildChartFromNotation = eval('(' + extract('function buildChartFromNotation(song, intensityMode, startTime) {', '\n// ---------------- Three.js scene') + ')');

const EXPECTED = {
  cancan: { beats: 318, high: 127, standard: 90, duck: 10, step: 3 },
  williamtell: { beats: 507, high: 225, standard: 164, duck: 16, step: 6 },
  beethoven5: { beats: 202, high: 176, standard: 129, duck: 6, step: 2 },
};
let failures = 0;
const check = (cond, msg) => {
  if (!cond) { failures++; console.error('FAIL: ' + msg); }
};
// Re-encode one parsed event exactly as tools/generate-notation.mjs does.
function barBeat(beatIdx) {
  const base = Math.floor(beatIdx);
  const half = beatIdx - base === 0.5;
  return `${Math.floor(base / 4) + 1}.${(base % 4) + 1}${half ? '+' : ''}`;
}
function encode(ev) {
  let line;
  if (ev.kind === 'punch') line = `${barBeat(ev.beat)} ${ev.hand} ${ev.type}`;
  else if (ev.kind === 'duck') line = `${barBeat(ev.beat)} DUCK`;
  else line = `${barBeat(ev.beat)} STEP ${ev.dir > 0 ? 'RIGHT' : 'LEFT'}`;
  if (ev.intensity !== 'both') line += ' ' + ev.intensity;
  return line;
}

for (const [id, exp] of Object.entries(EXPECTED)) {
  const file = path.join(ROOT, 'charts', id + '.pulse');
  const text = fs.readFileSync(file, 'utf8');
  const { meta, beats, events } = parsePulse(text);
  check(meta.title && meta.file === 'audio/' + id + '.mp3', `${id}: header file/title`);
  check(Array.isArray(meta.tags) && meta.tags.length >= 3, `${id}: at least 3 tags (got ${meta.tags})`);
  check(beats.length === exp.beats, `${id}: beats ${beats.length} != ${exp.beats}`);
  // Beats strictly increasing and in range.
  for (let i = 1; i < beats.length; i++) check(beats[i] > beats[i - 1], `${id}: beats not strictly increasing at ${i}`);
  check(beats[0] > 0 && beats[beats.length - 1] < meta.duration, `${id}: beats out of range (first ${beats[0]}, last ${beats.at(-1)}, duration ${meta.duration})`);
  // Chart lines in file order are time-sorted (beatTime non-decreasing).
  for (let i = 1; i < events.length; i++) check(events[i].beatTime >= events[i - 1].beatTime, `${id}: chart not time-sorted at line ${i}`);
  // Every punch time is a detected beat or a half-beat midpoint (<=0.002s).
  const beatSet = new Set(beats.map((b) => b.toFixed(3)));
  const midSet = new Set();
  for (let i = 0; i + 1 < beats.length; i++) midSet.add(((beats[i] + beats[i + 1]) / 2).toFixed(3));
  for (const ev of events) {
    if (ev.kind !== 'punch') continue;
    const t = ev.beatTime.toFixed(3);
    check(beatSet.has(t) || midSet.has(t), `${id}: punch at ${ev.beatTime} is not a beat or half-beat midpoint`);
  }
  // Round-trip: every chart line re-encodes to itself.
  const section = text.split('chart:')[1];
  const rawLines = section.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  check(rawLines.length === events.length, `${id}: chart lines ${rawLines.length} != parsed events ${events.length}`);
  rawLines.forEach((line, i) => check(encode(events[i]) === line, `${id}: round-trip mismatch line ${i + 1}: ${line} != ${encode(events[i])}`));
  // Counts per intensity, via the shipped chart builder (startTime = 0).
  const song = { ...meta, beats, rawEvents: events };
  for (const mode of ['high', 'standard']) {
    const chart = buildChartFromNotation(song, mode, 0);
    const punches = chart.filter((e) => e.kind === 'punch').length;
    const ducks = chart.filter((e) => e.kind === 'duck').length;
    const steps = chart.filter((e) => e.kind === 'step').length;
    check(punches === exp[mode], `${id} ${mode}: punches ${punches} != ${exp[mode]}`);
    check(ducks === exp.duck, `${id} ${mode}: ducks ${ducks} != ${exp.duck}`);
    check(steps === exp.step, `${id} ${mode}: steps ${steps} != ${exp.step}`);
    for (let i = 1; i < chart.length; i++) check(chart[i].time >= chart[i - 1].time, `${id} ${mode}: built chart not time-sorted`);
    // Every built event keeps the exact buildChart() shape.
    for (const ev of chart) {
      check(typeof ev.time === 'number' && ev.hit === false && ev.judged === false && ev.mesh === null, `${id} ${mode}: event shape wrong`);
      if (ev.kind === 'punch') check(typeof ev.x === 'number' && typeof ev.y === 'number' && (ev.hand === 'L' || ev.hand === 'R'), `${id} ${mode}: punch shape wrong`);
    }
  }
  console.log(`${id}: beats=${beats.length} events=${events.length} high=${EXPECTED[id].high} standard=${EXPECTED[id].standard} ducks=${exp.duck} steps=${exp.step} tags=[${meta.tags.join(', ')}] OK`);
}
// Parser rejects bad input.
for (const bad of ['1.5 L jab', '0.1 L jab', '1.1 L kick', '1.1 DUCK high extra', '99.1 L jab']) {
  let threw = false;
  try { parsePulseLine(bad, [0.1, 0.2, 0.3, 0.4, 0.5]); } catch (_) { threw = true; }
  check(threw, `parser should reject: ${bad}`);
}
console.log(failures === 0 ? 'SMOKE TEST PASSED' : `SMOKE TEST FAILED (${failures} failures)`);
process.exit(failures === 0 ? 0 : 1);
