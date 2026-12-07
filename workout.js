// ---------------------------------------------------------------------------
// Pulse — VR Boxing Workout. High-cardio, Supernatural-style boxing for
// Meta Quest 2+ (WebXR) and desktop. No build step, no server: static files
// for GitHub Pages. Three.js 0.160 via CDN importmap.
//
// MUSIC — REAL RECORDINGS, NOT SYNTH
//   Each song is a real public-domain recording (Musopen / Wikimedia
//   Commons), shipped in the repo under audio/ as a 128 kbps MP3. See
//   README.md for the per-track source, performer and licence.
//     cancan.mp3      Offenbach, Can-Can (Musopen, public domain) — whole file
//     beethoven5.mp3  Beethoven Sym. 5/I, Skidmore College Orchestra (public
//                     domain) — opening 0:00-2:32.5; beat tracking loses lock
//                     after ~2:32 in a quiet, rubato passage, so the track
//                     fades out there rather than shipping a guessed grid.
//     williamtell.mp3 Rossini, William Tell Overture finale, U.S. Marine Band
//                     (U.S. government, public domain) — finale only, 7:30-end
//
// HOW BEAT SYNC WORKS
//   Real orchestral recordings do NOT have a perfectly steady BPM (rubato,
//   fermatas), so there is no fixed beat grid. Each track was analysed with
//   librosa's beat tracker (see README.md): the detected beat times are
//   embedded in each song's `beats` array (seconds from the start of the
//   audio file). The punch chart is generated FROM those detected beats, and
//   the recording is played with an AudioBufferSourceNode on the same
//   AudioContext clock as the chart, so a target's hit time is
//   songStartTime + beatTime and it spawns `travel` seconds early, arriving
//   in the hit zone exactly on a real beat in the recording. Pausing
//   suspends the AudioContext, freezing music and chart together.
//   Floor-ring pulse and count-in use the measured AVERAGE bpm, which is
//   only cosmetic — the chart itself uses the detected beat times.
//
// HOW TO ADD A WORKOUT / SONG
//   Add ONE entry to SONGS below: id, title, composer, performer, file,
//   duration, bpm (measured average), beats (detected beat times, seconds),
//   seed, swatch colours and scenery theme. The chart generator, scenery
//   builder, scoring and summary all read from it. To make a beat map for a
//   new track, trim the recording, run librosa.beat.beat_track on it, and
//   paste the resulting beat times into `beats` (see README.md).
// ---------------------------------------------------------------------------

import * as THREE from 'three';

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

// Seeded RNG so every song's chart is the same every run (fair + testable).
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------- Note helpers ----------------
// midiToFreq is used by the count-in ticks and the cool-down pad.
const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);

// ---------------- Songs ----------------
// Real recordings: each entry points at its MP3 in audio/ and carries the
// beat times detected from that recording (see the header comment).
const SONGS = [
  {
    id: 'cancan',
    title: 'Can-Can',
    composer: 'Jacques Offenbach — Orpheus in the Underworld',
    performer: 'Musopen recording — public domain',
    file: 'audio/cancan.mp3',
    duration: 106.89,
    bpm: 184.6, // measured average (gallop pulse); tempo is steady throughout
    seed: 1401,
    theme: 'paris',
    swatch: 'linear-gradient(90deg,#ff7ab8,#ffb347,#7b5cff)',
    intensity: 'High',
    desc: 'The famous Paris gallop, as a real recording. A short sprint — 1:47 of pure gallop, the highest punch rate of the three.',
    // Detected beat times (seconds from audio start), librosa beat tracking.
    beats: [
      0.139, 0.441, 0.743, 1.068, 1.393, 1.741, 2.067, 2.392, 2.694, 2.995, 3.297, 3.622,
      3.947, 4.296, 4.644, 4.946, 5.248, 5.550, 5.851, 6.153, 6.502, 6.850, 7.221, 7.570,
      7.895, 8.243, 8.591, 8.940, 9.288, 9.613, 9.961, 10.286, 10.612, 10.960, 11.285, 11.633,
      11.981, 12.330, 12.655, 12.980, 13.305, 13.653, 13.978, 14.303, 14.652, 14.977, 15.325, 15.650,
      15.975, 16.300, 16.625, 16.974, 17.345, 17.670, 18.019, 18.390, 18.739, 19.064, 19.412, 19.737,
      20.085, 20.434, 20.782, 21.130, 21.478, 21.804, 22.129, 22.454, 22.825, 23.174, 23.522, 23.870,
      24.218, 24.543, 24.869, 25.194, 25.565, 25.913, 26.239, 26.587, 26.935, 27.260, 27.632, 27.980,
      28.328, 28.677, 29.002, 29.327, 29.652, 29.977, 30.279, 30.604, 30.952, 31.277, 31.602, 31.927,
      32.253, 32.601, 32.926, 33.251, 33.576, 33.901, 34.249, 34.575, 34.876, 35.201, 35.527, 35.852,
      36.177, 36.479, 36.804, 37.129, 37.431, 37.756, 38.081, 38.406, 38.731, 39.056, 39.335, 39.613,
      39.915, 40.217, 40.542, 40.890, 41.215, 41.540, 41.842, 42.144, 42.446, 42.794, 43.143, 43.491,
      43.839, 44.141, 44.466, 44.791, 45.140, 45.441, 45.767, 46.092, 46.417, 46.719, 47.044, 47.345,
      47.671, 47.972, 48.298, 48.623, 48.948, 49.273, 49.575, 49.923, 50.248, 50.573, 50.898, 51.223,
      51.548, 51.850, 52.175, 52.477, 52.779, 53.081, 53.429, 53.754, 54.079, 54.404, 54.706, 55.008,
      55.333, 55.658, 55.983, 56.308, 56.633, 56.935, 57.237, 57.562, 57.864, 58.189, 58.491, 58.816,
      59.118, 59.443, 59.745, 60.047, 60.349, 60.651, 60.976, 61.301, 61.626, 61.951, 62.276, 62.601,
      62.926, 63.251, 63.576, 63.925, 64.226, 64.551, 64.877, 65.178, 65.503, 65.829, 66.154, 66.479,
      66.804, 67.129, 67.454, 67.802, 68.127, 68.452, 68.754, 69.079, 69.404, 69.706, 70.008, 70.333,
      70.658, 70.960, 71.262, 71.564, 71.866, 72.168, 72.493, 72.818, 73.143, 73.445, 73.747, 74.072,
      74.397, 74.699, 75.024, 75.349, 75.651, 75.952, 76.254, 76.556, 76.858, 77.183, 77.531, 77.857,
      78.182, 78.507, 78.809, 79.134, 79.459, 79.761, 80.062, 80.387, 80.713, 81.014, 81.316, 81.618,
      81.920, 82.222, 82.547, 82.872, 83.197, 83.499, 83.801, 84.126, 84.428, 84.730, 85.055, 85.380,
      85.682, 85.983, 86.309, 86.610, 86.936, 87.261, 87.562, 87.864, 88.166, 88.468, 88.747, 89.049,
      89.350, 89.652, 89.954, 90.233, 90.535, 90.813, 91.115, 91.417, 91.719, 92.044, 92.369, 92.694,
      93.019, 93.321, 93.623, 93.925, 94.227, 94.552, 94.900, 95.225, 95.550, 95.875, 96.177, 96.479,
      96.804, 97.129, 97.431, 97.756, 98.081, 98.383, 98.731, 99.056, 99.381, 99.706, 100.032, 100.357,
      100.682, 101.007, 101.332, 101.657, 101.959, 102.284,
    ],
  },
  {
    id: 'williamtell',
    title: 'William Tell Overture — Finale',
    composer: 'Gioachino Rossini',
    performer: 'U.S. Marine Band, 2000 — U.S. government, public domain',
    file: 'audio/williamtell.mp3',
    duration: 212.01,
    bpm: 152.0, // measured average; tempo is steady throughout the finale
    seed: 1522,
    theme: 'alps',
    swatch: 'linear-gradient(90deg,#ffd166,#7ee081,#38b6ff)',
    intensity: 'High',
    desc: 'The Lone Ranger gallop, as a real recording. Trimmed to the finale only (from 7:30 in the full overture) — driving and relentless.',
    beats: [
      0.859, 1.231, 1.602, 1.974, 2.345, 2.694, 3.065, 3.413, 3.785, 4.180, 4.551, 4.899,
      5.294, 5.666, 6.060, 6.432, 6.803, 7.175, 7.570, 7.941, 8.359, 8.754, 9.149, 9.520,
      9.915, 10.310, 10.681, 11.076, 11.471, 11.865, 12.260, 12.655, 13.050, 13.444, 13.839, 14.234,
      14.629, 15.000, 15.395, 15.790, 16.161, 16.556, 16.951, 17.345, 17.717, 18.112, 18.506, 18.878,
      19.296, 19.667, 20.062, 20.457, 20.852, 21.246, 21.618, 22.013, 22.407, 22.802, 23.197, 23.591,
      23.986, 24.381, 24.776, 25.170, 25.565, 25.960, 26.355, 26.773, 27.167, 27.655, 28.143, 28.537,
      28.932, 29.327, 29.745, 30.140, 30.534, 30.952, 31.324, 31.718, 32.113, 32.531, 32.926, 33.344,
      33.739, 34.133, 34.528, 34.923, 35.318, 35.736, 36.130, 36.525, 36.920, 37.314, 37.709, 38.104,
      38.475, 38.847, 39.195, 39.544, 39.938, 40.333, 40.728, 41.123, 41.517, 41.912, 42.330, 42.748,
      43.143, 43.514, 43.909, 44.304, 44.698, 45.116, 45.534, 45.952, 46.347, 46.742, 47.137, 47.531,
      47.926, 48.321, 48.715, 49.110, 49.505, 49.876, 50.271, 50.666, 51.084, 51.479, 51.873, 52.268,
      52.663, 53.058, 53.452, 53.847, 54.242, 54.637, 55.031, 55.426, 55.821, 56.216, 56.610, 56.982,
      57.400, 57.794, 58.189, 58.607, 59.025, 59.420, 59.768, 60.116, 60.465, 60.860, 61.254, 61.672,
      62.067, 62.485, 62.880, 63.298, 63.692, 64.087, 64.505, 64.900, 65.318, 65.736, 66.130, 66.548,
      66.966, 67.384, 67.779, 68.197, 68.615, 69.010, 69.428, 69.822, 70.217, 70.635, 71.053, 71.494,
      71.912, 72.307, 72.725, 73.120, 73.514, 73.932, 74.350, 74.745, 75.163, 75.558, 75.976, 76.370,
      76.788, 77.206, 77.648, 78.042, 78.437, 78.855, 79.273, 79.691, 80.109, 80.527, 80.945, 81.363,
      81.781, 82.222, 82.640, 83.058, 83.476, 83.894, 84.312, 84.730, 85.148, 85.566, 86.007, 86.425,
      86.843, 87.261, 87.679, 88.097, 88.491, 88.932, 89.374, 89.792, 90.210, 90.627, 91.045, 91.463,
      91.881, 92.299, 92.717, 93.135, 93.553, 93.971, 94.412, 94.830, 95.248, 95.666, 96.084, 96.502,
      96.920, 97.338, 97.756, 98.174, 98.592, 98.987, 99.405, 99.823, 100.241, 100.659, 101.100, 101.518,
      101.936, 102.377, 102.795, 103.236, 103.654, 104.049, 104.467, 104.885, 105.302, 105.720, 106.138, 106.556,
      106.974, 107.392, 107.810, 108.251, 108.669, 109.087, 109.482, 109.877, 110.295, 110.690, 111.107, 111.525,
      111.943, 112.338, 112.733, 113.128, 113.546, 113.940, 114.358, 114.776, 115.194, 115.589, 115.984, 116.378,
      116.773, 117.191, 117.609, 118.027, 118.422, 118.840, 119.234, 119.629, 120.024, 120.419, 120.837, 121.231,
      121.603, 121.974, 122.346, 122.717, 123.112, 123.530, 123.948, 124.389, 124.807, 125.225, 125.620, 126.038,
      126.433, 126.851, 127.269, 127.710, 128.151, 128.546, 128.940, 129.358, 129.753, 130.148, 130.566, 130.961,
      131.379, 131.773, 132.168, 132.586, 132.981, 133.399, 133.817, 134.211, 134.606, 135.024, 135.419, 135.814,
      136.231, 136.626, 137.021, 137.439, 137.834, 138.228, 138.646, 139.041, 139.436, 139.807, 140.179, 140.550,
      140.922, 141.293, 141.688, 142.060, 142.454, 142.872, 143.290, 143.685, 144.033, 144.382, 144.730, 145.125,
      145.519, 145.914, 146.332, 146.727, 147.145, 147.540, 147.958, 148.376, 148.770, 149.188, 149.583, 150.001,
      150.349, 150.698, 151.046, 151.441, 151.835, 152.253, 152.648, 153.020, 153.437, 153.879, 154.273, 154.668,
      155.063, 155.504, 155.922, 156.317, 156.735, 157.153, 157.571, 157.965, 158.383, 158.801, 159.196, 159.591,
      160.009, 160.427, 160.821, 161.216, 161.611, 162.029, 162.424, 162.818, 163.213, 163.585, 163.933, 164.281,
      164.676, 165.071, 165.465, 165.883, 166.278, 166.696, 167.091, 167.509, 167.903, 168.321, 168.716, 169.134,
      169.529, 169.877, 170.225, 170.574, 170.969, 171.363, 171.781, 172.199, 172.594, 172.989, 173.407, 173.825,
      174.219, 174.614, 175.032, 175.450, 175.845, 176.263, 176.704, 177.122, 177.517, 177.935, 178.352, 178.747,
      179.142, 179.537, 179.931, 180.349, 180.744, 181.139, 181.510, 181.905, 182.300, 182.671, 183.066, 183.461,
      183.856, 184.274, 184.692, 185.086, 185.481, 185.899, 186.270, 186.619, 186.990, 187.362, 187.733, 188.128,
      188.523, 188.918, 189.312, 189.707, 190.102, 190.497, 190.914, 191.309, 191.704, 192.099, 192.493, 192.911,
      193.306, 193.724, 194.119, 194.514, 194.908, 195.303, 195.698, 196.093, 196.487, 196.882, 197.277, 197.671,
      198.043, 198.415, 198.809, 199.181, 199.552, 199.924, 200.342, 200.760, 201.154, 201.526, 201.921, 202.315,
      202.710, 203.105, 203.500,
    ],
  },
  {
    id: 'beethoven5',
    title: 'Symphony No. 5 — 1st Movement',
    composer: 'Ludwig van Beethoven',
    performer: 'Skidmore College Orchestra via Musopen — public domain',
    file: 'audio/beethoven5.mp3',
    duration: 152.5,
    bpm: 80.7, // measured average (conducted half-note pulse); steady to 2:32
    seed: 1203,
    theme: 'concert',
    swatch: 'linear-gradient(90deg,#1b2a6b,#7b5cff,#ffd166)',
    intensity: 'High',
    desc: 'Da-da-da-DAH, played by a real orchestra. The opening fermatas are in the music — punches land on the steady conducted pulse underneath. Fades out at 2:32, where the recording moves into a quiet, rubato passage.',
    beats: [
      0.882, 1.509, 2.229, 2.926, 3.622, 4.319, 5.039, 5.735, 6.432, 7.129, 7.825, 8.522,
      9.334, 10.054, 10.774, 11.517, 12.260, 13.026, 13.793, 14.559, 15.302, 16.045, 16.765, 17.508,
      18.297, 19.017, 19.807, 20.480, 21.153, 21.827, 22.500, 23.243, 23.986, 24.752, 25.519, 26.262,
      27.005, 27.678, 28.375, 29.164, 29.931, 30.720, 31.509, 32.299, 33.088, 33.855, 34.644, 35.364,
      36.153, 36.920, 37.686, 38.429, 39.195, 39.938, 40.681, 41.424, 42.167, 42.887, 43.654, 44.397,
      45.140, 45.859, 46.626, 47.392, 48.135, 48.878, 49.621, 50.411, 51.107, 51.897, 52.686, 53.499,
      54.288, 55.078, 55.867, 56.633, 57.400, 58.166, 58.909, 59.652, 60.395, 61.138, 61.881, 62.624,
      63.367, 64.110, 64.877, 65.620, 66.339, 67.129, 67.895, 68.638, 69.381, 70.171, 70.983, 71.750,
      72.539, 73.305, 74.048, 74.838, 75.604, 76.370, 77.090, 77.810, 78.530, 79.296, 80.062, 80.829,
      81.572, 82.292, 83.035, 83.754, 84.497, 85.264, 86.007, 86.750, 87.493, 88.213, 88.956, 89.675,
      90.419, 91.162, 91.858, 92.555, 93.275, 94.041, 94.784, 95.504, 96.223, 96.990, 97.872, 98.638,
      99.428, 100.217, 101.007, 101.796, 102.586, 103.329, 104.095, 104.861, 105.628, 106.394, 107.183, 107.903,
      108.623, 109.343, 110.039, 110.736, 111.479, 112.245, 112.965, 113.685, 114.405, 115.125, 115.914, 116.657,
      117.400, 118.143, 118.909, 119.676, 120.465, 121.208, 122.067, 122.903, 123.739, 124.575, 125.318, 126.038,
      126.758, 127.478, 128.197, 128.894, 129.544, 130.241, 130.984, 131.727, 132.493, 133.259, 134.026, 134.792,
      135.558, 136.324, 137.067, 137.810, 138.553, 139.320, 140.040, 140.759, 141.502, 142.245, 142.988, 143.708,
      144.428, 145.148, 145.914, 146.657, 147.377, 148.143, 148.886, 149.606, 150.349, 151.115,
    ],
  },
];

// Median inter-beat interval (seconds) for a song's detected beat map.
function medianIBI(song) {
  const b = song.beats, d = [];
  for (let i = 1; i < b.length; i++) d.push(b[i] - b[i - 1]);
  d.sort((a, c) => a - c);
  return d[Math.floor(d.length / 2)];
}

function fmtTime(sec) {
  sec = Math.max(0, Math.round(sec));
  return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
}

// ---------------- State ----------------
const state = {
  mode: 'menu', // menu | countin | playing | paused | cooldown | summary
  song: null,
  chart: [],
  intensityMode: 'high', // 'standard' | 'high'
  startTime: 0,          // AudioContext time of beat 0
  songDuration: 0,
  pausedAt: 0,           // audio-clock time when paused
  score: 0, combo: 0, maxCombo: 0,
  perfect: 0, good: 0, miss: 0, punches: 0,
  calories: 0,
  ducked: 0, steps: 0,
  lastHand: 'R',
  vrSupported: false,
  inVR: false,
  desktop: false,
  cooldownEnd: 0,
  chartIndex: 0,
  travel: 1.8,        // target flight time for the current song (s)
};
const TRAVEL = (song) => clamp(medianIBI(song) * 4.5, 1.5, 2.0); // target flight time: ~4.5 beats ahead
const HIT_Z = -1.05;      // hit-zone plane in front of the player
const SPAWN_Z = -8;       // where targets appear
const PERFECT_WIN = 0.12, GOOD_WIN = 0.25;

// ---------------- Audio engine ----------------
// One AudioContext; everything (music, count-in, cooldown pad) is scheduled
// against audioCtx.currentTime, and the chart uses the same clock.
let audioCtx = null, masterGain = null, noiseBuf = null;
let musicSource = null; // current AudioBufferSourceNode (null when stopped)
const musicCache = {}; // song id -> decoded AudioBuffer (decoded once, reused)
function ensureAudio() {
  if (audioCtx) return;
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  masterGain = audioCtx.createGain();
  masterGain.gain.value = 0.9;
  masterGain.connect(audioCtx.destination);
  // 1s of white noise, reused by snare / hi-hat.
  noiseBuf = audioCtx.createBuffer(1, audioCtx.sampleRate, audioCtx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
function playTone({ freq, time, dur, type = 'triangle', vol = 0.2, attack = 0.01, filterFreq = 0 }) {
  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  osc.type = type; osc.frequency.value = freq;
  g.gain.setValueAtTime(0, time);
  g.gain.linearRampToValueAtTime(vol, time + attack);
  g.gain.exponentialRampToValueAtTime(0.001, time + dur);
  let node = osc;
  if (filterFreq > 0) {
    const f = audioCtx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = filterFreq;
    osc.connect(f); f.connect(g); node = f;
  } else { osc.connect(g); }
  g.connect(masterGain);
  osc.start(time); osc.stop(time + dur + 0.05);
}
function playNoise({ time, dur, vol = 0.15, filterType = 'highpass', freq = 6000 }) {
  const src = audioCtx.createBufferSource();
  src.buffer = noiseBuf;
  const f = audioCtx.createBiquadFilter();
  f.type = filterType; f.frequency.value = freq;
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(vol, time);
  g.gain.exponentialRampToValueAtTime(0.001, time + dur);
  src.connect(f); f.connect(g); g.connect(masterGain);
  src.start(time); src.stop(time + dur + 0.02);
}
// Load + decode a song's real recording (cached per song after first play).
// Returns the decoded AudioBuffer, or null on failure (caller shows an error).
async function loadMusic(song) {
  if (musicCache[song.id]) return musicCache[song.id];
  try {
    const res = await fetch(song.file);
    if (!res.ok) throw new Error('HTTP ' + res.status + ' fetching ' + song.file);
    const decoded = await audioCtx.decodeAudioData(await res.arrayBuffer());
    musicCache[song.id] = decoded;
    return decoded;
  } catch (err) {
    console.error('Could not load music for', song.id, err);
    return null;
  }
}
function stopMusic() {
  if (musicSource) { try { musicSource.stop(); } catch (_) { /* already stopped */ } musicSource = null; }
}
// Short synthesized whoosh for a landed punch (SFX only — the music is real).
function playWhoosh() {
  if (!audioCtx || !noiseBuf) return;
  playNoise({ time: audioCtx.currentTime, dur: 0.12, vol: 0.18, filterType: 'bandpass', freq: 1200 });
}
// Count-in tick (SFX only — the music is real). Accent on beat 1.
function playTick(time, accent = false) {
  if (!audioCtx) return;
  playTone({ freq: accent ? 880 : 660, time, dur: 0.08, type: 'sine', vol: 0.25 });
}

// ---------------- Chart generator ----------------
// Builds the full punch chart BEFORE the song starts, FROM the detected
// beat times in song.beats (seconds from the start of the recording):
// singles on beats, alternating L/R, doubles on strong phrases, bursts of
// half-beat punches in the finale, a 4-beat breathing gap every 32 beats,
// and duck bars / side-steps sprinkled in. Every event's hit time is
// songStartTime + beatTime, so it lands exactly on a real beat.
// Punch density is set as punches-per-second (rate * median beat length),
// so the fast Can-Can (0.33 s beats) does not get an impossible density
// while the slower Beethoven (0.74 s beats) still feels full.
function buildChart(song, intensityMode) {
  const beats = song.beats;
  const rng = mulberry32(song.seed);
  const densityMul = intensityMode === 'high' ? 1.0 : 0.68;
  const medianIbi = medianIBI(song);
  const events = [];
  let lastHand = rng() < 0.5 ? 'L' : 'R';
  const other = (h) => (h === 'L' ? 'R' : 'L');
  // Intensity ramps with progress through the track.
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
    const inRest = (i % 32) >= 28; // 4-beat breather every 32 beats
    if (inRest) continue;
    // Duck bar: every 24 beats, offset from step prompts.
    if (i % 24 === 12 && inten > 0.4) { events.push({ kind: 'duck', beat: i, time: state.startTime + t, hit: false, judged: false, mesh: null }); continue; }
    // Side-step: every 40 beats.
    if (i % 40 === 20 && inten > 0.5) { events.push({ kind: 'step', beat: i, dir: rng() < 0.5 ? -1 : 1, time: state.startTime + t, hit: false, judged: false, mesh: null }); continue; }
    const rate = (0.7 + inten * 0.85) * densityMul; // punches per second
    const p = clamp(rate * medianIbi, 0.05, 0.95); // per-beat punch probability
    if (rng() > p) continue;
    const roll = rng();
    if (roll < 0.10 && inten >= 0.75) {
      // Double: both hands on the same beat (strong phrase).
      punch(i, t, 'L', 'jab'); punch(i, t, 'R', 'jab');
      lastHand = rng() < 0.5 ? 'L' : 'R';
    } else if (roll < 0.20 && inten >= 0.85 && i + 2 < beats.length) {
      // Burst: 4 punches across this beat and the next, at the actual
      // half-beat midpoints (beat lengths vary in a real recording, so
      // midpoints are computed from the detected beat times, not assumed).
      const times = [t, (t + beats[i + 1]) / 2, beats[i + 1], (beats[i + 1] + beats[i + 2]) / 2];
      for (let k = 0; k < 4; k++) {
        lastHand = other(lastHand);
        punch(i + k * 0.5, times[k], lastHand, k % 2 === 0 ? 'jab' : 'hook');
      }
      i += 1; // consume the extra beat
    } else {
      // Single, usually alternating hands; sometimes a same-hand repeat.
      lastHand = rng() < 0.78 ? other(lastHand) : lastHand;
      const typeRoll = rng();
      const type = typeRoll < 0.55 ? 'jab' : typeRoll < 0.82 ? 'hook' : 'uppercut';
      punch(i, t, lastHand, type);
    }
  }
  events.sort((a, b) => a.time - b.time);
  return events;
}

// ---------------- Three.js scene ----------------
const canvas = $('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b0e1a);
scene.fog = new THREE.Fog(0x0b0e1a, 18, 70);

const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.05, 200);
camera.position.set(0, 1.6, 0);
const rig = new THREE.Group();
rig.add(camera);
scene.add(rig);

const hemi = new THREE.HemisphereLight(0xdde8ff, 0x1a1208, 0.9);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff2cc, 1.1);
sun.position.set(8, 18, 6);
scene.add(sun);
const flashLight = new THREE.PointLight(0xbfd4ff, 0, 40); // storm lightning
flashLight.position.set(0, 14, -10);
scene.add(flashLight);

const ground = new THREE.Mesh(
  new THREE.CircleGeometry(34, 64),
  new THREE.MeshStandardMaterial({ color: 0x1c2233, roughness: 1 })
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

// Pulsing floor ring — the world visibly breathes with the beat.
const floorRing = new THREE.Mesh(
  new THREE.RingGeometry(2.6, 2.9, 64),
  new THREE.MeshBasicMaterial({ color: 0x38e1ff, transparent: true, opacity: 0.75, side: THREE.DoubleSide })
);
floorRing.rotation.x = -Math.PI / 2; floorRing.position.y = 0.02;
scene.add(floorRing);
const floorRing2 = new THREE.Mesh(
  new THREE.RingGeometry(4.4, 4.5, 64),
  new THREE.MeshBasicMaterial({ color: 0xff5d8f, transparent: true, opacity: 0.4, side: THREE.DoubleSide })
);
floorRing2.rotation.x = -Math.PI / 2; floorRing2.position.y = 0.02;
scene.add(floorRing2);

// Floating dust / firefly particles, drifting slowly.
const PARTICLE_COUNT = 220;
const particleGeo = new THREE.BufferGeometry();
const particlePos = new Float32Array(PARTICLE_COUNT * 3);
const particleSeed = [];
for (let i = 0; i < PARTICLE_COUNT; i++) {
  particlePos[i * 3] = (Math.random() - 0.5) * 30;
  particlePos[i * 3 + 1] = Math.random() * 6 + 0.3;
  particlePos[i * 3 + 2] = (Math.random() - 0.5) * 30;
  particleSeed.push(Math.random() * Math.PI * 2);
}
particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePos, 3));
const particles = new THREE.Points(particleGeo, new THREE.PointsMaterial({ color: 0xffe9a8, size: 0.07, transparent: true, opacity: 0.8 }));
scene.add(particles);

// ---------------- Scenery themes ----------------
// All scenery lives in one group rebuilt per song, so sky, fog, lighting,
// ground and props change together. Everything is low-poly primitives —
// Quest 2 friendly: two lights, fog, no textures.
const sceneryGroup = new THREE.Group();
scene.add(sceneryGroup);
const themeState = { id: 'paris', birds: [], lightningAt: 0, nextFlash: 6 };
function std(color, opts = {}) { return new THREE.MeshStandardMaterial({ color, roughness: 1, ...opts }); }
function basic(color, opts = {}) { return new THREE.MeshBasicMaterial({ color, ...opts }); }
function prop(geo, mat, x, y, z, rotY = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = rotY;
  sceneryGroup.add(m); return m;
}
function boxAt(w, h, d, color, x, y, z, rotY = 0) { return prop(new THREE.BoxGeometry(w, h, d), std(color), x, y, z, rotY); }
function cylAt(rt, rb, h, color, x, y, z, seg = 10) { return prop(new THREE.CylinderGeometry(rt, rb, h, seg), std(color), x, y, z); }
function sphAt(r, color, x, y, z, mat = null) { return prop(new THREE.SphereGeometry(r, 14, 10), mat || std(color), x, y, z); }
function coneAt(r, h, color, x, y, z, seg = 8) { return prop(new THREE.ConeGeometry(r, h, seg), std(color), x, y, z); }

function buildParis() {
  // Paris at sunset: pink/purple sky, glowing sun, Eiffel silhouette,
  // string lights, warm cobblestone floor ring.
  scene.background = new THREE.Color(0x3d1e4d);
  scene.fog = new THREE.Fog(0x3d1e4d, 18, 70);
  hemi.color.set(0xffc9e0); hemi.groundColor.set(0x2a1a2e); hemi.intensity = 0.9;
  sun.color.set(0xff9e5e); sun.intensity = 1.4; sun.position.set(-14, 9, -24);
  ground.material.color.set(0x4a3548);
  floorRing.material.color.set(0xffb347);
  floorRing2.material.color.set(0xff7ab8);
  // Glowing sun low on the horizon.
  sphAt(3.2, 0xffb347, -16, 7, -30, basic(0xffc46b));
  sphAt(4.2, 0xff9e5e, -16, 7, -30, basic(0xff9e5e, { transparent: true, opacity: 0.25 }));
  // Eiffel-tower silhouette: stacked tapering boxes + spire, dark against the sky.
  const iron = 0x1c1020;
  boxAt(7, 1.2, 7, iron, 10, 0.6, -26);
  boxAt(5, 4, 5, iron, 10, 3.2, -26);
  boxAt(3.4, 5, 3.4, iron, 10, 7.7, -26);
  boxAt(2, 5, 2, iron, 10, 12.7, -26);
  coneAt(0.7, 4, iron, 10, 17.2, -26, 4);
  // Haussmann rooftops ringing the arena.
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.3;
    const x = Math.cos(a) * 26, z = Math.sin(a) * 26;
    if (Math.abs(x - 10) < 6 && z < -18) continue; // keep the tower clear
    boxAt(5, 3 + (i % 3), 4, 0x2e1f38, x, 1.8, z, -a);
    coneAt(3.4, 1.6, 0x3a2547, x, 4.6 + (i % 3) * 0.5, z, 4);
  }
  // String lights: catenary-ish arcs of warm bulbs between poles.
  for (let s = 0; s < 6; s++) {
    const a0 = (s / 6) * Math.PI * 2, a1 = ((s + 1) / 6) * Math.PI * 2;
    const x0 = Math.cos(a0) * 12, z0 = Math.sin(a0) * 12, x1 = Math.cos(a1) * 12, z1 = Math.sin(a1) * 12;
    cylAt(0.06, 0.06, 4.2, 0x241428, x0, 2.1, z0);
    cylAt(0.06, 0.06, 4.2, 0x241428, x1, 2.1, z1);
    for (let k = 1; k < 8; k++) {
      const t = k / 8;
      const sag = Math.sin(t * Math.PI) * 0.9;
      sphAt(0.09, 0xffd166, lerp(x0, x1, t), 4.2 - sag, lerp(z0, z1, t), basic(0xffd166));
    }
  }
}

function buildAlps() {
  // Alpine sunrise: mountains, pines, a lake, golden light, drifting
  // clouds and circling birds.
  scene.background = new THREE.Color(0x87b5d6);
  scene.fog = new THREE.Fog(0x9cc3de, 20, 80);
  hemi.color.set(0xeaf4ff); hemi.groundColor.set(0x2e4a2e); hemi.intensity = 1.0;
  sun.color.set(0xffe9a8); sun.intensity = 1.5; sun.position.set(14, 16, -10);
  ground.material.color.set(0x3d6b3a);
  floorRing.material.color.set(0xffd166);
  floorRing2.material.color.set(0x7ee081);
  sphAt(2.6, 0xfff3c4, 18, 12, -28, basic(0xfff3c4));
  // Snow-capped mountains ringing the arena.
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.15;
    const x = Math.cos(a) * 30, z = Math.sin(a) * 30;
    const h = 12 + (i % 3) * 5;
    coneAt(9, h, 0x5a6b7a, x, h / 2 - 0.5, z, 5);
    coneAt(3.2, h * 0.32, 0xf4f8ff, x, h - h * 0.16 - 0.5, z, 5);
  }
  // Pine trees.
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + 0.4;
    const r = 13 + (i % 4) * 3;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    cylAt(0.18, 0.28, 1.2, 0x5a3a22, x, 0.6, z);
    coneAt(1.3, 2.6, 0x1e4d24, x, 2.2, z, 7);
    coneAt(0.95, 2.0, 0x27602e, x, 3.6, z, 7);
  }
  // Lake: a reflective blue disc to the side.
  const lake = new THREE.Mesh(new THREE.CircleGeometry(7, 40), std(0x3f8fbf, { roughness: 0.25, metalness: 0.4 }));
  lake.rotation.x = -Math.PI / 2; lake.position.set(-14, 0.03, 12);
  sceneryGroup.add(lake);
  // Drifting clouds: clusters of white spheres.
  for (let i = 0; i < 6; i++) {
    const cx = -20 + i * 8, cz = -18 - (i % 3) * 6, cy = 11 + (i % 2) * 2;
    for (let k = 0; k < 4; k++) {
      sphAt(1.4 + (k % 2) * 0.7, 0xffffff, cx + k * 1.8 - 2, cy + (k % 2) * 0.5, cz, basic(0xffffff, { transparent: true, opacity: 0.85 }));
    }
  }
  // Birds: three small V shapes circling overhead.
  themeState.birds = [];
  for (let i = 0; i < 3; i++) {
    const bird = new THREE.Group();
    const wingMat = basic(0x222222);
    const w1 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.12), wingMat);
    const w2 = w1.clone(); w1.rotation.z = 0.5; w2.rotation.z = -0.5;
    w1.position.x = -0.22; w2.position.x = 0.22;
    bird.add(w1); bird.add(w2);
    bird.userData = { angle: (i / 3) * Math.PI * 2, radius: 9 + i * 2, height: 8 + i, speed: 0.25 + i * 0.05 };
    sceneryGroup.add(bird);
    themeState.birds.push(bird);
  }
}

function buildConcert() {
  // Dramatic concert hall in a storm: dark blue/purple, gold spotlights,
  // floating gold particles, storm clouds with lightning glow.
  scene.background = new THREE.Color(0x0d0d24);
  scene.fog = new THREE.Fog(0x0d0d24, 16, 60);
  hemi.color.set(0x8f9bff); hemi.groundColor.set(0x0a0a18); hemi.intensity = 0.55;
  sun.color.set(0xffd166); sun.intensity = 0.7; sun.position.set(0, 20, -4);
  ground.material.color.set(0x14142c);
  floorRing.material.color.set(0xffd166);
  floorRing2.material.color.set(0x7b5cff);
  // Gold spotlights: cones of light angling down at the player.
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const x = Math.cos(a) * 10, z = Math.sin(a) * 10;
    const cone = prop(new THREE.ConeGeometry(2.6, 16, 16, 1, true), basic(0xffd166, { transparent: true, opacity: 0.10, side: THREE.DoubleSide, depthWrite: false }), x / 2, 8, z / 2);
    cone.rotation.z = Math.atan2(x, 16) * 0.9;
    cone.rotation.x = -Math.atan2(z, 16) * 0.9;
    sphAt(0.35, 0xffd166, x, 15.5, z, basic(0xffe9a8));
  }
  // Colonnade + organ pipes behind the player.
  for (let i = -4; i <= 4; i++) {
    cylAt(0.35, 0.45, 9, 0x2a2a4d, i * 2.6, 4.5, -20);
    boxAt(1.6, 1, 1.6, 0x3a2f5e, i * 2.6, 9.5, -20);
  }
  for (let i = 0; i < 7; i++) {
    cylAt(0.28, 0.28, 4 + (i % 3) * 1.5, 0xd4af37, -9 + i * 1.2, 3 + (i % 3) * 0.5, -21.5, 8);
  }
  // Storm clouds: dark heavy spheres overhead.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    sphAt(4 + (i % 3), 0x1a1a33, Math.cos(a) * 18, 15 + (i % 2) * 2, Math.sin(a) * 18, basic(0x23234a, { transparent: true, opacity: 0.9 }));
  }
  themeState.nextFlash = 5;
}

function buildScenery(themeId) {
  while (sceneryGroup.children.length) {
    const c = sceneryGroup.children.pop();
    c.traverse?.((o) => { o.geometry?.dispose?.(); });
  }
  themeState.id = themeId;
  themeState.birds = [];
  if (themeId === 'paris') buildParis();
  else if (themeId === 'alps') buildAlps();
  else buildConcert();
}
buildScenery('paris'); // menu backdrop

// ---------------- 3D HUD ----------------
// A floating panel in the scene (score, combo, progress) so the player
// never has to look away from the targets in VR. Same state as the DOM HUD.
const hudCanvas = document.createElement('canvas');
hudCanvas.width = 1024; hudCanvas.height = 256;
const hudCtx = hudCanvas.getContext('2d');
const hudTex = new THREE.CanvasTexture(hudCanvas);
const hud3d = new THREE.Mesh(
  new THREE.PlaneGeometry(2.2, 0.55),
  new THREE.MeshBasicMaterial({ map: hudTex, transparent: true, depthWrite: false })
);
hud3d.position.set(0, 2.45, -3.2);
scene.add(hud3d);
let lastHudDraw = 0;
function drawHud3d(now) {
  if (now - lastHudDraw < 0.2) return;
  lastHudDraw = now;
  const c = hudCtx;
  c.clearRect(0, 0, 1024, 256);
  c.fillStyle = 'rgba(6,8,20,0.55)';
  c.beginPath(); c.roundRect(8, 8, 1008, 240, 28); c.fill();
  c.fillStyle = '#fff'; c.textAlign = 'left'; c.textBaseline = 'middle';
  c.font = '900 64px system-ui, sans-serif';
  c.fillText('SCORE  ' + state.score.toLocaleString(), 40, 70);
  c.fillStyle = state.combo >= 10 ? '#ffd166' : '#38e1ff';
  c.font = '900 64px system-ui, sans-serif';
  c.fillText('COMBO ×' + state.combo, 40, 150);
  const total = state.songDuration || 1;
  const elapsed = state.mode === 'playing' || state.mode === 'cooldown'
    ? clamp((audioCtx ? audioCtx.currentTime : 0) - state.startTime, 0, total) : 0;
  c.fillStyle = 'rgba(255,255,255,0.25)';
  c.beginPath(); c.roundRect(40, 200, 944, 22, 11); c.fill();
  c.fillStyle = '#38e1ff';
  c.beginPath(); c.roundRect(40, 200, 944 * clamp(elapsed / total, 0, 1), 22, 11); c.fill();
  c.fillStyle = '#fff'; c.textAlign = 'right'; c.font = '700 40px system-ui, sans-serif';
  c.fillText(fmtTime(elapsed) + ' / ' + fmtTime(total), 984, 70);
  hudTex.needsUpdate = true;
}

// ---------------- Targets & obstacles ----------------
const targetGroup = new THREE.Group();
scene.add(targetGroup);
const HAND_COLOR = { L: 0x38c8ff, R: 0xff5d3d };
const HAND_HEX = { L: '#38c8ff', R: '#ff5d3d' };
const targetGeo = new THREE.SphereGeometry(0.22, 20, 16);
const ringGeo = new THREE.TorusGeometry(0.32, 0.035, 10, 32);
const coneGeo = new THREE.ConeGeometry(0.13, 0.3, 12);
const barGeo = new THREE.BoxGeometry(3.4, 0.14, 0.14);

function makeTargetMesh(ev) {
  const g = new THREE.Group();
  const color = HAND_COLOR[ev.hand];
  const orb = new THREE.Mesh(targetGeo, new THREE.MeshBasicMaterial({ color }));
  g.add(orb);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.22 }));
  g.add(halo);
  const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
  g.add(ring);
  // Direction arrow: jab = cone pointing at the player, hook = cone
  // pointing sideways (in from the side), uppercut = cone pointing up.
  const arrow = new THREE.Mesh(coneGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
  if (ev.type === 'jab') { arrow.rotation.x = Math.PI / 2; arrow.position.z = 0.32; }
  else if (ev.type === 'hook') { arrow.rotation.z = ev.hand === 'L' ? -Math.PI / 2 : Math.PI / 2; arrow.position.x = ev.hand === 'L' ? 0.34 : -0.34; }
  else { arrow.rotation.x = Math.PI; arrow.position.y = -0.34; }
  g.add(arrow);
  // Hand label: a small floating "L" / "R" sprite drawn on a canvas.
  const lc = document.createElement('canvas'); lc.width = 128; lc.height = 128;
  const lctx = lc.getContext('2d');
  lctx.fillStyle = '#fff'; lctx.font = '900 92px system-ui, sans-serif';
  lctx.textAlign = 'center'; lctx.textBaseline = 'middle';
  lctx.fillText(ev.hand, 64, 70);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(lc), transparent: true, depthWrite: false }));
  sprite.scale.set(0.3, 0.3, 1); sprite.position.set(0, 0.42, 0);
  g.add(sprite);
  return g;
}
function makeDuckMesh() {
  const g = new THREE.Group();
  const bar = new THREE.Mesh(barGeo, new THREE.MeshBasicMaterial({ color: 0xffd166 }));
  g.add(bar);
  const glow = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.3, 0.3), new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.25 }));
  g.add(glow);
  const lc = document.createElement('canvas'); lc.width = 512; lc.height = 128;
  const lctx = lc.getContext('2d');
  lctx.fillStyle = '#fff'; lctx.font = '900 72px system-ui, sans-serif';
  lctx.textAlign = 'center'; lctx.textBaseline = 'middle';
  lctx.fillText('▼ DUCK ▼', 256, 68);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(lc), transparent: true, depthWrite: false }));
  sprite.scale.set(1.6, 0.4, 1); sprite.position.set(0, 0.45, 0);
  g.add(sprite);
  return g;
}
function makeStepMesh(dir) {
  const g = new THREE.Group();
  const arrow = new THREE.Mesh(coneGeo, new THREE.MeshBasicMaterial({ color: 0x7ee081 }));
  arrow.scale.set(2.2, 3.2, 1);
  arrow.rotation.z = dir > 0 ? -Math.PI / 2 : Math.PI / 2;
  g.add(arrow);
  const lc = document.createElement('canvas'); lc.width = 512; lc.height = 128;
  const lctx = lc.getContext('2d');
  lctx.fillStyle = '#fff'; lctx.font = '900 64px system-ui, sans-serif';
  lctx.textAlign = 'center'; lctx.textBaseline = 'middle';
  lctx.fillText(dir > 0 ? 'STEP RIGHT →' : '← STEP LEFT', 256, 68);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(lc), transparent: true, depthWrite: false }));
  sprite.scale.set(1.8, 0.45, 1); sprite.position.set(0, 0.6, 0);
  g.add(sprite);
  return g;
}
function spawnEvent(ev) {
  if (ev.kind === 'punch') ev.mesh = makeTargetMesh(ev);
  else if (ev.kind === 'duck') ev.mesh = makeDuckMesh();
  else ev.mesh = makeStepMesh(ev.dir);
  ev.mesh.visible = false;
  targetGroup.add(ev.mesh);
}
function clearTargets() {
  while (targetGroup.children.length) {
    const c = targetGroup.children.pop();
    c.traverse?.((o) => { if (o.material?.map) o.material.map.dispose?.(); o.geometry?.dispose?.(); });
  }
}

// ---------------- Controllers, gloves, haptics ----------------
const controllers = [];
const gloveMeshes = { L: null, R: null };
const ctrlState = {
  L: { pos: new THREE.Vector3(), prev: new THREE.Vector3(), vel: new THREE.Vector3(), speed: 0, gamepad: null },
  R: { pos: new THREE.Vector3(), prev: new THREE.Vector3(), vel: new THREE.Vector3(), speed: 0, gamepad: null },
};
function makeGlove(hand) {
  const g = new THREE.Group();
  const color = HAND_COLOR[hand];
  const fist = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), new THREE.MeshStandardMaterial({ color, roughness: 0.6 }));
  fist.scale.set(1, 0.85, 1.15);
  g.add(fist);
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.12, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }));
  cuff.rotation.x = Math.PI / 2; cuff.position.z = 0.14;
  g.add(cuff);
  return g;
}
for (const i of [0, 1]) {
  const c = renderer.xr.getController(i);
  const hand = i === 0 ? 'L' : 'R';
  c.userData.hand = hand;
  const glove = makeGlove(hand);
  c.add(glove);
  gloveMeshes[hand] = glove;
  c.addEventListener('connected', (e) => { ctrlState[hand].gamepad = e.data.gamepad; });
  c.addEventListener('squeezestart', () => { if (state.mode === 'playing') pauseGame(); });
  c.addEventListener('selectstart', () => { if (state.mode === 'playing') tryPunch(hand, 3); });
  controllers.push(c);
  rig.add(c);
}
// Desktop gloves: two gloves floating in front of the camera that lunge
// forward when you punch with J / K (or click).
const desktopGloves = {};
for (const hand of ['L', 'R']) {
  const g = makeGlove(hand);
  g.position.set(hand === 'L' ? -0.45 : 0.45, 1.35, -0.7);
  g.visible = false;
  g.userData.lunge = 0;
  rig.add(g);
  desktopGloves[hand] = g;
}
function pulseHaptic(hand, strength, ms) {
  const gp = ctrlState[hand]?.gamepad;
  try { gp?.hapticActuators?.[0]?.pulse?.(strength, ms); } catch (_) { /* no haptics */ }
}

// ---------------- Scoring ----------------
function addHit(ev, dt, power) {
  const perfect = Math.abs(dt) <= PERFECT_WIN;
  const base = perfect ? 100 : 50;
  state.combo += 1;
  state.maxCombo = Math.max(state.maxCombo, state.combo);
  const mult = 1 + Math.min(state.combo, 50) * 0.02;
  const pts = Math.round(base * mult);
  state.score += pts;
  state.punches += 1;
  state.calories += 0.4 + power * 0.15;
  if (perfect) state.perfect += 1; else state.good += 1;
  ev.hit = true; ev.judged = true;
  showToast((perfect ? 'PERFECT' : 'GOOD') + '  +' + pts + (power >= 7 ? '  💥 POWER ' + power.toFixed(0) : ''));
  pulseHaptic(ev.hand, perfect ? 0.9 : 0.6, perfect ? 90 : 60);
  playWhoosh();
  if (ev.mesh) {
    // Pop: flash white, then remove.
    ev.mesh.traverse((o) => { if (o.isMesh) o.material = o.material.clone(), o.material.color?.set?.(0xffffff); });
    setTimeout(() => { if (ev.mesh?.parent) targetGroup.remove(ev.mesh); }, 120);
    ev.mesh = null;
  }
  updateHud();
}
function registerMiss(ev, reason) {
  if (ev.judged) return;
  ev.judged = true;
  state.miss += 1;
  state.combo = 0;
  showToast(reason || 'MISS');
  if (ev.kind === 'punch') pulseHaptic(ev.hand, 0.25, 60);
  if (ev.mesh?.parent) targetGroup.remove(ev.mesh);
  ev.mesh = null;
  updateHud();
}
// Punch attempt from a controller (VR) or a key/click (desktop).
// Finds the nearest unjudged target for that hand inside the hit window
// and judges it by timing error.
function tryPunch(hand, power) {
  if (state.mode !== 'playing' || !audioCtx) return;
  const now = audioCtx.currentTime;
  let best = null, bestErr = Infinity;
  for (const ev of state.chart) {
    if (ev.kind !== 'punch' || ev.hand !== hand || ev.judged) continue;
    const err = Math.abs(now - ev.time);
    if (err < bestErr) { bestErr = err; best = ev; }
  }
  if (best && bestErr <= GOOD_WIN) addHit(best, now - best.time, power ?? 5);
}
function updateHud() {
  const total = state.perfect + state.good + state.miss;
  const acc = total ? Math.round(((state.perfect + state.good) / total) * 100) : 100;
  $('hud-score').textContent = state.score.toLocaleString();
  $('hud-combo').textContent = '×' + state.combo;
  $('hud-acc').textContent = 'Accuracy ' + acc + '%';
  $('hud-cal').textContent = Math.round(state.calories) + ' kcal';
  const elapsed = state.songDuration ? clamp((audioCtx ? audioCtx.currentTime : 0) - state.startTime, 0, state.songDuration) : 0;
  $('hud-progress').style.width = (state.songDuration ? (elapsed / state.songDuration) * 100 : 0) + '%';
  $('hud-time').textContent = fmtTime(elapsed) + ' / ' + fmtTime(state.songDuration);
}
let toastTimer = null;
function showToast(text) {
  const t = $('toast');
  t.textContent = text; t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 900);
}
let bannerTimer = null;
function showBanner(text, ms = 1200) {
  const b = $('banner');
  b.textContent = text; b.classList.add('show');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => b.classList.remove('show'), ms);
}

// ---------------- Game flow ----------------
function bestKey(songId) { return 'pulse-best-' + songId; }
function getBest(songId) {
  try { return JSON.parse(localStorage.getItem(bestKey(songId)) || 'null'); } catch (_) { return null; }
}
function saveBest(songId, result) {
  const prev = getBest(songId);
  if (!prev || result.score > prev.score) {
    try { localStorage.setItem(bestKey(songId), JSON.stringify(result)); } catch (_) {}
    return true;
  }
  return false;
}

async function startWorkout(song) {
  ensureAudio();
  if (audioCtx.state === 'suspended') await audioCtx.resume();
  // Load + decode the real recording first (cached after the first play).
  // The menu stays up with a loading note until the audio is ready.
  $('menu-error').textContent = 'Loading ' + song.title + ' — decoding audio…';
  const buffer = await loadMusic(song);
  if (!buffer) {
    $('menu-error').textContent = 'Could not load the music for ' + song.title + '. Check your connection and try again.';
    return;
  }
  $('menu-error').textContent = '';
  stopMusic();
  state.song = song;
  state.songDuration = song.duration;
  state.travel = TRAVEL(song);
  state.score = 0; state.combo = 0; state.maxCombo = 0;
  state.perfect = 0; state.good = 0; state.miss = 0; state.punches = 0;
  state.calories = 0; state.ducked = 0; state.steps = 0;
  state.chartIndex = 0;
  clearTargets();
  buildScenery(song.theme);
  $('hud-song').textContent = song.title + ' — ' + song.composer.split(' — ')[0];
  $('menu').classList.add('hidden');
  $('summary').classList.add('hidden');
  $('hud').classList.remove('hidden');
  $('vr-bar').classList.remove('hidden');
  $('hud-prompt').textContent = '';
  updateHud();

  // 4-beat count-in (average beat length) on the music clock; the chart is
  // built against the same startTime, and the recording starts exactly at
  // beat 0 — the first detected beat time — when the count-in ends.
  const spb = 60 / song.bpm;
  state.startTime = audioCtx.currentTime + spb * 4 + 0.15;
  state.chart = buildChart(song, state.intensityMode);
  for (const ev of state.chart) spawnEvent(ev);
  state.mode = 'countin';
  musicSource = audioCtx.createBufferSource();
  musicSource.buffer = buffer;
  musicSource.connect(masterGain);
  musicSource.start(state.startTime, 0);
  for (let i = 0; i < 4; i++) {
    playTick(state.startTime - spb * (4 - i), i === 0);
    pulseHaptic('L', 0.4, 40); pulseHaptic('R', 0.4, 40);
  }
  // Count-in numbers, one per beat.
  for (let i = 0; i < 4; i++) {
    const t = (state.startTime - spb * (4 - i) - audioCtx.currentTime) * 1000;
    setTimeout(() => { if (state.mode === 'countin') showBanner(String(4 - i), 500); }, Math.max(0, t));
  }
  setTimeout(() => {
    if (state.mode !== 'countin') return;
    state.mode = 'playing';
    showBanner('GO!', 1400);
  }, (state.startTime - audioCtx.currentTime) * 1000);
}

function pauseGame() {
  if (state.mode !== 'playing') return;
  state.mode = 'paused';
  state.pausedAt = audioCtx.currentTime;
  audioCtx.suspend();
  $('pause-info').textContent = state.song.title + ' — ' + $('hud-time').textContent;
  $('pause').classList.remove('hidden');
}
async function resumeGame() {
  if (state.mode !== 'paused') return;
  $('pause').classList.add('hidden');
  await audioCtx.resume();
  // Shift the whole timeline forward by the paused duration so music and
  // chart stay locked together.
  const shift = audioCtx.currentTime - state.pausedAt;
  state.startTime += shift;
  for (const ev of state.chart) ev.time += shift;
  state.cooldownEnd += shift;
  state.mode = 'playing';
}
function quitToMenu() {
  stopMusic();
  state.mode = 'menu';
  state.chart = [];
  clearTargets();
  $('pause').classList.add('hidden');
  $('summary').classList.add('hidden');
  $('hud').classList.add('hidden');
  $('vr-bar').classList.add('hidden');
  $('menu').classList.remove('hidden');
  buildScenery('paris');
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  buildSongCards();
}

function endSong() {
  // Song over → 30-second cool-down: slow breathing pad + stretch prompts.
  state.mode = 'cooldown';
  state.cooldownEnd = audioCtx.currentTime + 30;
  state.calories += 2.5; // cool-down movement
  showBanner('COOL DOWN', 2000);
  $('hud-prompt').textContent = 'Breathe in… and out. Slow march in place.';
  // Gentle pad: slow C-major-ish chords, one every 4 seconds.
  const padChords = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]];
  padChords.forEach((chord, i) => {
    const t = audioCtx.currentTime + i * 4 + 0.5;
    for (const m of chord) playTone({ freq: midiToFreq(m), time: t, dur: 3.6, type: 'sine', vol: 0.06 });
  });
  const prompts = [
    'Roll your shoulders…',
    'Reach both arms up high…',
    'Slow twist, left… then right…',
    'Shake out your hands…',
    'Deep breath in… slow breath out…',
  ];
  prompts.forEach((p, i) => {
    setTimeout(() => { if (state.mode === 'cooldown') $('hud-prompt').textContent = p; }, i * 5500 + 2500);
  });
  setTimeout(() => { if (state.mode === 'cooldown') showSummary(); }, 30000);
}

function showSummary() {
  state.mode = 'summary';
  clearTargets();
  $('hud').classList.add('hidden');
  const total = state.perfect + state.good + state.miss;
  const acc = total ? Math.round(((state.perfect + state.good) / total) * 100) : 100;
  const result = {
    score: state.score, acc, maxCombo: state.maxCombo,
    punches: state.punches, calories: Math.round(state.calories),
    date: new Date().toISOString().slice(0, 10),
  };
  const isNewBest = saveBest(state.song.id, result);
  $('sum-title').textContent = isNewBest ? 'New Personal Best! 🎉' : 'Workout Complete';
  $('sum-song').textContent = state.song.title + ' — ' + state.song.composer;
  $('sum-stats').innerHTML = [
    [state.score.toLocaleString(), 'SCORE'],
    [acc + '%', 'ACCURACY'],
    ['×' + state.maxCombo, 'MAX COMBO'],
    [state.punches, 'PUNCHES LANDED'],
    [state.perfect, 'PERFECT'],
    [Math.round(state.calories) + ' kcal', 'CALORIES'],
  ].map(([v, k]) => `<div class="stat"><span class="v">${v}</span><span class="k">${k}</span></div>`).join('');
  const prev = getBest(state.song.id);
  $('sum-best').textContent = prev
    ? 'Best for this song: ' + prev.score.toLocaleString() + ' pts (' + prev.acc + '% accuracy, ' + prev.date + ')'
    : '';
  $('summary').classList.remove('hidden');
  $('vr-bar').classList.add('hidden');
}

// ---------------- Menu ----------------
function buildSongCards() {
  const wrap = $('song-cards');
  wrap.innerHTML = '';
  for (const song of SONGS) {
    const dur = fmtTime(song.duration);
    const best = getBest(song.id);
    const card = document.createElement('div');
    card.className = 'song-card';
    card.innerHTML = `
      <div class="swatch" style="background:${song.swatch}"></div>
      <h3>${song.title}</h3>
      <div class="composer">${song.composer}</div>
      <div class="meta"><span>♩ ≈${song.bpm} BPM</span><span>🎙 Real recording</span><span>⏱ ${dur}</span><span>🔥 ${song.intensity}</span></div>
      <p class="desc">${song.desc}</p>
      <div class="best">${best ? '★ Best: ' + best.score.toLocaleString() + ' pts · ' + best.acc + '% · ' + best.date : 'No workout yet — set your first score!'}</div>
      <span class="play">▶ Start workout</span>`;
    card.addEventListener('click', () => startWorkout(song));
    wrap.appendChild(card);
  }
}
$('int-std').addEventListener('click', () => {
  state.intensityMode = 'standard';
  $('int-std').classList.add('active'); $('int-high').classList.remove('active');
});
$('int-high').addEventListener('click', () => {
  state.intensityMode = 'high';
  $('int-high').classList.add('active'); $('int-std').classList.remove('active');
});
$('btn-resume').addEventListener('click', resumeGame);
$('btn-quit').addEventListener('click', quitToMenu);
$('btn-again').addEventListener('click', () => { $('summary').classList.add('hidden'); startWorkout(state.song); });
$('btn-summary-menu').addEventListener('click', quitToMenu);
buildSongCards();

// ---------------- WebXR / VR ----------------
async function enterVR() {
  if (!('xr' in navigator)) { $('vr-status').textContent = 'WebXR is not available in this browser.'; return; }
  try {
    const ok = await navigator.xr.isSessionSupported('immersive-vr');
    if (!ok) { $('vr-status').textContent = 'No VR headset found. Try the Meta Quest Browser.'; return; }
    const session = await navigator.xr.requestSession('immersive-vr', {
      optionalFeatures: ['local-floor', 'dom-overlay'],
      domOverlay: { root: $('hud') },
    });
    renderer.xr.setSession(session);
    state.inVR = true;
    $('btn-vr-float').classList.add('hidden');
    $('btn-exit-vr').classList.remove('hidden');
    $('vr-status').textContent = '';
    session.addEventListener('end', () => {
      state.inVR = false;
      $('btn-vr-float').classList.remove('hidden');
      $('btn-exit-vr').classList.add('hidden');
    });
  } catch (err) {
    $('vr-status').textContent = 'Could not start VR: ' + (err?.message || err);
  }
}
async function exitVR() {
  const session = renderer.xr.getSession();
  if (session) await session.end();
}
$('btn-vr').addEventListener('click', enterVR);
$('btn-vr-float').addEventListener('click', enterVR);
$('btn-exit-vr').addEventListener('click', exitVR);
$('btn-desktop').addEventListener('click', () => {
  state.desktop = true;
  for (const hand of ['L', 'R']) desktopGloves[hand].visible = true;
  showToast('Desktop mode: pick a song card to start. J = left punch, K = right punch.');
});

// ---------------- Desktop input ----------------
function desktopPunch(hand) {
  const g = desktopGloves[hand];
  if (g) g.userData.lunge = 1;
  tryPunch(hand, 5 + Math.random() * 3);
}
let duckKey = false, stepKey = 0;
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === 'j') desktopPunch('L');
  else if (k === 'k') desktopPunch('R');
  else if (k === ' ') { duckKey = true; e.preventDefault(); }
  else if (k === 'a') stepKey = -1;
  else if (k === 'd') stepKey = 1;
  else if (k === 'p' || k === 'escape') {
    if (state.mode === 'playing') pauseGame();
    else if (state.mode === 'paused') resumeGame();
  }
});
window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  if (k === ' ') duckKey = false;
  if ((k === 'a' && stepKey === -1) || (k === 'd' && stepKey === 1)) stepKey = 0;
});
canvas.addEventListener('click', () => {
  if (state.mode !== 'playing') return;
  // Click punches with whichever glove is closer to the nearest target.
  let best = null, bestErr = Infinity;
  const now = audioCtx.currentTime;
  for (const ev of state.chart) {
    if (ev.kind !== 'punch' || ev.judged) continue;
    const err = Math.abs(now - ev.time);
    if (err < bestErr) { bestErr = err; best = ev; }
  }
  if (best) desktopPunch(best.hand);
});
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---------------- Per-frame update ----------------
const clock = new THREE.Clock();
const tmpV = new THREE.Vector3();
let headY = 1.6, headX = 0, duckBaseline = 1.6;

function updateControllerVelocity(dt) {
  for (const hand of ['L', 'R']) {
    const c = controllers[hand === 'L' ? 0 : 1];
    c.getWorldPosition(tmpV);
    const s = ctrlState[hand];
    s.vel.copy(tmpV).sub(s.prev).divideScalar(Math.max(dt, 0.001));
    s.speed = s.vel.length();
    s.prev.copy(tmpV);
    s.pos.copy(tmpV);
  }
}
function checkControllerHits() {
  if (state.mode !== 'playing' || !audioCtx) return;
  const now = audioCtx.currentTime;
  for (const hand of ['L', 'R']) {
    const s = ctrlState[hand];
    if (s.speed < 1.2) continue; // need a real punch, not a drift
    for (const ev of state.chart) {
      if (ev.kind !== 'punch' || ev.hand !== hand || ev.judged || !ev.mesh) continue;
      const err = now - ev.time;
      if (Math.abs(err) > GOOD_WIN) continue;
      ev.mesh.getWorldPosition(tmpV);
      if (tmpV.distanceTo(s.pos) < 0.5) {
        const power = clamp(s.speed / 1.6, 1, 10);
        addHit(ev, err, power);
        break;
      }
    }
  }
}
function updateEvents(now, dt) {
  const travel = state.travel;
  // Spawn / move / judge every chart event.
  for (let i = state.chartIndex; i < state.chart.length; i++) {
    const ev = state.chart[i];
    const spawnAt = ev.time - travel;
    if (now < spawnAt) break; // chart is time-sorted
    state.chartIndex = i + 1;
    if (!ev.mesh) continue;
    ev.mesh.visible = true;
  }
  for (const ev of state.chart) {
    if (!ev.mesh || !ev.mesh.visible) continue;
    const t = clamp((now - (ev.time - travel)) / travel, 0, 1.15);
    if (ev.kind === 'punch') {
      ev.mesh.position.set(ev.x, ev.y, lerp(SPAWN_Z, HIT_Z, t));
      const s = 0.7 + 0.5 * t;
      ev.mesh.scale.setScalar(s);
      // Miss if it flew past the hit zone unjudged.
      if (now > ev.time + GOOD_WIN && !ev.judged) registerMiss(ev, 'MISS');
    } else if (ev.kind === 'duck') {
      ev.mesh.position.set(0, 1.35, lerp(SPAWN_Z, 0.6, t));
      if (now > ev.time + 0.15 && !ev.judged) {
        if (headY < 1.15) { ev.judged = true; state.ducked += 1; state.combo += 1; showToast('NICE DUCK'); if (ev.mesh.parent) targetGroup.remove(ev.mesh); ev.mesh = null; }
        else registerMiss(ev, 'STAY LOW — DUCK!');
      }
    } else if (ev.kind === 'step') {
      ev.mesh.position.set(0, 1.5, lerp(SPAWN_Z, HIT_Z, t));
      if (now > ev.time + GOOD_WIN && !ev.judged) {
        const moved = state.inVR ? headX * ev.dir > 0.25 : stepKey === ev.dir;
        if (moved) { ev.judged = true; state.steps += 1; state.combo += 1; showToast('GOOD STEP'); if (ev.mesh.parent) targetGroup.remove(ev.mesh); ev.mesh = null; }
        else registerMiss(ev, 'STEP ' + (ev.dir > 0 ? 'RIGHT' : 'LEFT'));
      }
    }
  }
  // Song finished → cool-down.
  if (state.songDuration && now >= state.startTime + state.songDuration) endSong();
}

function animate() {
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.1);
    const now = audioCtx ? audioCtx.currentTime : 0;
    // Head tracking (duck / step detection).
    camera.getWorldPosition(tmpV);
    headY = tmpV.y; headX = tmpV.x;
    if (state.mode === 'menu') duckBaseline = headY;
    updateControllerVelocity(dt);
    if (state.mode === 'playing') {
      checkControllerHits();
      updateEvents(now, dt);
      updateHud();
    }
    // During the count-in, targets for the first beats are already flying
    // in (they spawn ~travel seconds before their hit time), so run the
    // event updater then too — otherwise the first targets would pop in
    // right on top of the player when the music starts. No hits are
    // checked in count-in, and no event can be missed yet (all hit times
    // are at or after startTime).
    if (state.mode === 'countin') {
      updateEvents(now, dt);
      updateHud();
    }
    if (state.mode === 'cooldown') updateHud();
    // Desktop gloves: lunge forward on punch, then ease back.
    for (const hand of ['L', 'R']) {
      const g = desktopGloves[hand];
      if (!g.visible) continue;
      g.userData.lunge = Math.max(0, g.userData.lunge - dt * 3);
      const lunge = Math.sin(g.userData.lunge * Math.PI) * 0.45;
      g.position.z = -0.7 - lunge;
      g.position.x = (hand === 'L' ? -0.45 : 0.45) + (duckKey ? 0 : 0);
    }
    // Beat-reactive world: floor rings pulse, particles drift, birds circle,
    // lightning flashes in the concert hall.
    const spb = state.song ? 60 / state.song.bpm : 0.5;
    const beatPhase = state.mode === 'playing' && audioCtx
      ? ((now - state.startTime) / spb) % 1 : 0.5;
    const pulse = state.mode === 'playing' ? Math.exp(-beatPhase * 4) : 0;
    floorRing.scale.setScalar(1 + pulse * 0.08);
    floorRing.material.opacity = 0.5 + pulse * 0.45;
    floorRing2.scale.setScalar(1 + pulse * 0.05);
    sun.intensity = (themeState.id === 'concert' ? 0.7 : themeState.id === 'paris' ? 1.4 : 1.5) * (1 + pulse * 0.12);
    const pos = particleGeo.attributes.position.array;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      pos[i * 3 + 1] += Math.sin(now * 0.5 + particleSeed[i]) * 0.0006;
      pos[i * 3] += Math.cos(now * 0.3 + particleSeed[i]) * 0.0004;
    }
    particleGeo.attributes.position.needsUpdate = true;
    for (const bird of themeState.birds) {
      const u = bird.userData;
      u.angle += dt * u.speed;
      bird.position.set(Math.cos(u.angle) * u.radius, u.height + Math.sin(now + u.angle) * 0.4, Math.sin(u.angle) * u.radius - 4);
      bird.rotation.y = -u.angle;
    }
    if (themeState.id === 'concert' && state.mode === 'playing') {
      if (now > themeState.nextFlash) {
        flashLight.intensity = 6;
        themeState.nextFlash = now + 7 + Math.random() * 9;
      }
      flashLight.intensity = Math.max(0, flashLight.intensity - dt * 14);
    }
    drawHud3d(now);
    renderer.render(scene, camera);
  });
}
animate();

// WebXR support check (runs once; the buttons stay usable on desktop either way).
if ('xr' in navigator) {
  navigator.xr.isSessionSupported('immersive-vr').then((ok) => {
    state.vrSupported = ok;
    $('vr-status').textContent = ok ? '' : 'No VR headset detected — desktop mode works fine.';
    if (!ok) $('menu-error').textContent = 'No VR headset detected in this browser. You can still play on desktop — open this page in the Meta Quest Browser on your Quest to play in VR.';
  }).catch(() => {});
}
