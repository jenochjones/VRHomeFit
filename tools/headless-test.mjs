// Headless load + interaction test for workout.js. Run: node tools/headless-test.mjs
// Stubs the browser just enough to
// evaluate the module (real three.js, stub WebGLRenderer + DOM canvas),
// lets loadLibrary() fetch the real local .pulse files, and reports any
// load-time error. Does NOT run the animation loop or a VR session.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const TMP = os.tmpdir();
const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
const threePath = path.join(TMP, 'pulse-three.module.js');
if (!fs.existsSync(threePath)) {
  const res = await fetch(THREE_URL);
  if (!res.ok) throw new Error('Could not download three.js r160');
  fs.writeFileSync(threePath, Buffer.from(await res.arrayBuffer()));
}
const patchedPath = path.join(TMP, 'pulse-three-patched.mjs');
fs.writeFileSync(patchedPath, `
import * as THREE from '${threePath}';
export * from '${threePath}';
export class WebGLRenderer {
  constructor() {
    this.xr = {
      enabled: false,
      setReferenceSpaceType() {},
      getController() {
        const g = new THREE.Group();
        g.userData = {};
        g.addEventListener = () => {};
        return g;
      },
      getSession: () => null,
      setSession() {},
    };
  }
  setPixelRatio() {}
  setSize() {}
  setAnimationLoop() {}
  render() {}
}
`);
const { pathToFileURL } = await import('node:url');
const patchedUrl = pathToFileURL(patchedPath).href;


const errors = [];
process.on('unhandledRejection', (e) => { console.log('UNHANDLED REJECTION:', e?.stack || e); errors.push(e); });
process.on('uncaughtException', (e) => { console.log('UNCAUGHT:', e?.stack || e); errors.push(e); });

// --- 2D canvas context stub: every method a no-op, measureText sane ---
function ctxStub() {
  return new Proxy({}, {
    get(t, p) {
      if (p === 'measureText') return () => ({ width: 100 });
      if (p === 'createLinearGradient') return () => ({ addColorStop() {} });
      if (p === 'getChannelData') return () => new Float32Array(8);
      return () => {};
    },
    set() { return true; },
  });
}
function elStub(id) {
  return {
    id, textContent: '', innerHTML: '', style: {},
    classList: { add() {}, remove() {}, toggle() {} },
    addEventListener() {}, appendChild() {}, removeChild() {},
    getContext: () => ctxStub(),
    width: 1024, height: 256,
  };
}
globalThis.document = {
  getElementById: (id) => elStub(id),
  createElement: (tag) => elStub(tag),
};
class FakeAudio {
  constructor() { this.state = 'running'; this.currentTime = 0; this.sampleRate = 44100; this.destination = {}; }
  createGain() { return { gain: { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; }
  createBuffer(_ch, len) { return { getChannelData: () => new Float32Array(len) }; }
  createBufferSource() { return { buffer: null, connect() {}, start() {}, stop() {} }; }
  createOscillator() { return { type: '', frequency: { value: 0 }, connect() {}, start() {}, stop() {} }; }
  createBiquadFilter() { return { type: '', frequency: { value: 0 }, connect() {} }; }
  async decodeAudioData() { return { duration: 120 }; }
  async resume() { this.state = 'running'; }
  async suspend() { this.state = 'suspended'; }
}
globalThis.window = {
  innerWidth: 800, innerHeight: 600, devicePixelRatio: 1,
  addEventListener() {},
  AudioContext: FakeAudio,
};
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
// Note: no navigator stub — Node's real navigator has no xr, so the
// bottom support-check is skipped. (globalThis.navigator is read-only
// in Node 24, so it cannot be assigned.)
const chartDir = new URL('..', import.meta.url).pathname;
globalThis.fetch = async (url) => {
  const u = String(url);
  const path = u.startsWith('audio/') ? chartDir + u : chartDir + 'charts/' + u.split('/').pop();
  if (fs.existsSync(path)) return { ok: true, text: async () => fs.readFileSync(path, 'utf8'), arrayBuffer: async () => new ArrayBuffer(8) };
  throw new Error('stub fetch: no such file ' + url);
};

// --- Stub only the WebGL renderer via the patched three module ---
// (the ESM namespace object is frozen, so WebGLRenderer cannot be
// assigned on it; the app module is rewritten to import the patched
// module instead — see below).

// ---- Appended driver: runs inside the app module scope, so it can see
// state, the 3D groups and the UI handlers. Simulates: VR session start,
// laser-aim + trigger on a song panel, count-in -> playing, pause,
// resume, summary, quit to library, intensity toggle. ----
const DRIVER = `
// ---- appended test driver (same module scope) ----
setTimeout(async () => {
  const results = [];
  const check = (name, cond) => results.push((cond ? 'PASS' : 'FAIL') + ' ' + name);
  try {
    state.inVR = true;
    sync3dUi();
    check('library visible in VR menu', libraryGroup.visible === true);
    check('hud hidden in menu', hud3d.visible === false);
    check('3 song panels built', libraryGroup.children.filter((m) => m.userData.action?.type === 'song').length === 3);
    const panel = libraryGroup.children.find((m) => m.userData.action?.type === 'song');
    const c = controllers[0];
    const origin = new THREE.Vector3(0, 1.6, 0);
    const aimAt = (mesh) => {
      const target = new THREE.Vector3();
      mesh.getWorldPosition(target);
      const dir = target.clone().sub(origin).normalize();
      c.position.copy(origin);
      c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.clone().negate());
      c.updateMatrixWorld(true);
      scene.updateMatrixWorld(true);
    };
    aimAt(panel);
    check('laser raycast hits song panel', raycastUi(c) === panel);
    handleUiSelect(c);
    await new Promise((r) => setTimeout(r, 300));
    check('startWorkout entered countin', state.mode === 'countin');
    check('library hidden in countin', libraryGroup.visible === false);
    check('hud visible in countin', hud3d.visible === true);
    check('chart built from notation', state.chart.length > 100);
    await new Promise((r) => setTimeout(r, 1800));
    check('mode playing after count-in', state.mode === 'playing');
    pauseGame();
    check('pause panel visible', pauseGroup.visible === true && state.mode === 'paused');
    await resumeGame();
    check('resumed to playing', state.mode === 'playing' && pauseGroup.visible === false);
    showSummary();
    check('summary panel visible', summaryGroup.visible === true && state.mode === 'summary');
    quitToMenu();
    check('back to library after quit', state.mode === 'menu' && libraryGroup.visible === true);
    const before = state.intensityMode;
    const ipanel = libraryGroup.children.find((m) => m.userData.action?.type === 'intensity');
    aimAt(ipanel);
    check('laser raycast hits intensity panel', raycastUi(c) === ipanel);
    handleUiSelect(c);
    check('intensity toggle flips', state.intensityMode !== before);
    const epanel = libraryGroup.children.find((m) => m.userData.action?.type === 'exit');
    aimAt(epanel);
    check('laser raycast hits exit panel', raycastUi(c) === epanel);
  } catch (e) {
    results.push('FAIL driver threw: ' + (e?.stack || e));
  }
  console.log(results.join('\\n'));
  console.log(results.every((r) => r.startsWith('PASS')) ? 'DRIVER PASSED' : 'DRIVER FAILED');
}, 800);
`;
const src = fs.readFileSync(chartDir + 'workout.js', 'utf8')
  .replace("from 'three'", `from '${patchedUrl}'`);
fs.writeFileSync('/tmp/workout-test.mjs', src + DRIVER);
await import('/tmp/workout-test.mjs');
// loadLibrary() is async; give it time to fetch + parse + build panels.
await new Promise((r) => setTimeout(r, 500));
if (errors.length) {
  console.log('LOAD TEST FAILED');
  for (const e of errors) console.log(e);
  process.exit(1);
}
console.log('LOAD TEST PASSED: module evaluated, loadLibrary completed, no errors');
