/**
 * One skater, in a thread of her own. The engine's figure skater is a quarter of a million points posed on the CPU, and takes
 * seconds to build: here neither ever holds up the game. The body is made and moved in here, and what changed is posted to
 * skater.js, which draws it.
 *
 * The engine paints on canvases and decodes images as a page does, so the two things it asks of a page are stood in for.
 */
import { blobOf } from './blob-of.js';

const canvas = () => new OffscreenCanvas(1, 1);
globalThis.document = { createElement: canvas };
globalThis.Image = function Image() {
  const c = canvas();
  c.decode = async () => {
    const bitmap = await createImageBitmap(await blobOf(c.src));
    c.width = bitmap.width; c.height = bitmap.height;
    c.getContext('2d').drawImage(bitmap, 0, 0);
  };
  return c;
};

const { expressionOf } = await import('madness-engine/people/human/face');
const GFX = await import('madness-engine/gfx');
const { createFigureSkater } = await import('madness-engine/people/figure-skater');
const { about, alone, carry, clasp, girthOf, part } = await import('./apart.js');
const { tailor } = await import('./tailor.js');

let player = null, rival = null, baton = null, version = 0;
const known = new Map(), sent = new Map(), spare = [];
let mouth = null, expression = 'neutral';
let ids = 0, layout = [], whole = null, girth = null, fit = () => {};

/** What a material is, as plain data; its pictures go once each. */
async function material(m) {
  const out = { type: m.type, id: m.id, set: {} };
  for (const [k, v] of Object.entries(m)) {
    if (k === 'id' || k === 'version' || k === 'userData' || k === 'type' || k.startsWith('_') || typeof v === 'function') continue;
    if (v?.isColor) out.set[k] = { color: [v.r, v.g, v.b] };
    else if (v?.isVector2) out.set[k] = { pair: [v.x, v.y] };
    else if (v instanceof GFX.Texture) out.set[k] = { texture: await texture(v) };
    else if (v === null || typeof v !== 'object' || Array.isArray(v)) out.set[k] = v;
  }
  return out;
}
async function texture(t) {
  const known = sent.get(t.id);
  if (known) return { id: t.id };
  sent.set(t.id, t);
  const { wrapS, wrapT, magFilter, minFilter, anisotropy, flipY, generateMipmaps, colorSpace, mipmaps, format } = t;
  const image = t.image?.data ? { data: t.image.data, width: t.image.width, height: t.image.height } : await createImageBitmap(t.image);
  return { id: t.id, image, repeat: [t.repeat.x, t.repeat.y], set: { wrapS, wrapT, magFilter, minFilter, anisotropy, flipY, generateMipmaps, colorSpace, mipmaps, ...(format && { format }) } };
}

/** What has come on, gone or shown since the last time: posted in full, once. */
async function sync(op, more = {}) {
  const add = [], now = new Set();
  layout = [];
  const all = [];
  player.group.traverse((o) => {
    if (o.isMesh && o.name === 'mouth') mouth = o;
    if (o.isMesh && (o.visible || o === mouth)) all.push(o);
  });
  for (const mesh of all) {
    const on = baton && isIn(mesh, baton);
    // (A picture repainted is a new mesh as far as the page knows.)
    const key = `${mesh.uuid ?? mesh.id}:${mesh.material.map?.id ?? 0}`;
    let id = known.get(key);
    if (id === undefined) {
      id = ids++;
      known.set(key, id);
      const g = mesh.geometry, read = (name) => g.getAttribute(name)?.array.slice() ?? null;
      const mine = on ? relative(mesh, baton) : null;
      add.push({ id, name: mesh.name, baton: Boolean(on), at: mine, castShadow: mesh.castShadow, receiveShadow: mesh.receiveShadow, renderOrder: mesh.renderOrder, material: await material(mesh.material), position: read('position'), normal: read('normal'), uv: read('uv'), color: read('color'), index: g.index?.array.slice() ?? null });
    }
    now.add(id);
    if (!on) layout.push(mesh);
  }
  const remove = [];
  for (const [key, id] of known) if (!now.has(id)) { remove.push(id); known.delete(key); }
  version++;
  postMessage({ op, version, add, remove, order: layout.map((m) => known.get(`${m.uuid ?? m.id}:${m.material.map?.id ?? 0}`)), ...more });
}
const isIn = (o, group) => { for (let p = o; p; p = p.parent) if (p === group) return true; return false; };
function relative(o, group) { group.updateWorldMatrix(true, true); return new GFX.Matrix4().copy(group.matrixWorld).invert().multiply(o.matrixWorld).elements.slice(); }

/** Stands `group` at [x, z, yaw, how far it leans ahead, how far to its left]: over on her skates, all of her. */
function place(group, [x, z, yaw, ahead = 0, aside = 0]) { group.position.set(x, 0, z); group.rotation.set(ahead, yaw, -aside, 'YXZ'); }

/** The other skater, as far as blades need her: her skeleton as she last stood, and where she was. */
function stand(foe) {
  if (!rival) {
    const s = player.skeleton, group = new GFX.Group(), body = new GFX.Group();
    group.add(body);
    rival = { group, body, skeleton: Object.assign(Object.create(Object.getPrototypeOf(s)), { names: s.names, index: s.index, parents: s.parents, matrices: new Float32Array(s.matrices.length) }) };
  }
  rival.skeleton.pivots = foe.pivots;
  rival.skeleton.matrices.set(foe.matrices);
  place(rival.group, foe.root);
  rival.body.position.y = foe.body[0];
  rival.body.scale.setScalar(foe.body[1]);
  rival.group.updateMatrixWorld(true);
  return rival;
}

/** How big around she is, in what she has on. (Not the skirt: it gives.) */
function measure() {
  player.pose({ clip: 'idle', t: 0, time: 0 });
  const clothes = [], steel = [];
  player.group.traverse((o) => { const list = !o.isMesh ? null : /^(costume|shirt|tights|trousers|catsuit legs)$/.test(o.name) ? clothes : o.name === 'skate steel' ? steel : null; if (list) { const p = o.geometry.getAttribute('position').array; for (let i = 0; i < p.length; i++) list.push(p[i]); } });
  return girthOf(player.skeleton, clothes, steel);
}

/** What she has on, as it was cut: posed with every bone as it was made, which is how tailor.js wants it. */
function fitting() {
  player.pose({ clip: 'idle', t: 0, time: 0, settle(k) { for (let i = 0; i < k.matrices.length; i++) k.matrices[i] = i % 12 % 5 ? 0 : 1; } });
  const pieces = [];
  player.group.traverse((o) => { if (o.isMesh && o.visible) pieces.push({ name: o.name, position: o.geometry.getAttribute('position').array, normal: o.geometry.getAttribute('normal').array, index: o.geometry.index?.array ?? [] }); });
  return tailor(pieces);
}

/** The baton: a foot and a half of somebody else's problem. Everybody has one, for when she needs it. */
function takeBaton() {
  baton = new GFX.Group();
  const black = new GFX.MeshStandardMaterial({ name: 'baton grip', color: new GFX.Color('#15161a'), roughness: 0.7 }), steel = new GFX.MeshStandardMaterial({ name: 'baton steel', color: new GFX.Color('#aab0b8'), roughness: 0.28, metalness: 0.9 });
  for (const [r0, r1, from, to, m] of [[0.0135, 0.0135, -0.06, 0.12, black], [0.0095, 0.0095, 0.12, 0.27, steel], [0.007, 0.007, 0.27, 0.41, steel], [0.005, 0.005, 0.41, 0.53, steel], [0.0085, 0.0085, 0.53, 0.546, steel]]) {
    const o = new GFX.Mesh(new GFX.CylinderGeometry(r1, r0, to - from, 16), m);
    o.position.z = (from + to) / 2; o.rotation.x = Math.PI / 2; o.castShadow = true;
    baton.add(o);
  }
  baton.matrixAutoUpdate = false;
  player.group.children[0].add(baton);
}
/** How the baton was last turned in her hand to keep it off her, as the hand sees it; whose hand, and when. */
let held = null;
/** In her hand `S` (L or R), across the palm: the way her thumb points, or as near as leaves it out of her own face. */
function grip(S, clock) {
  const { index, matrices: M, pivots } = player.skeleton, i = index.get(`hand${S}`), o = i * 12, A = pivots[i], B = pivots[index.get(`middle1${S}`)];
  const p = [0, 1, 2].map((c) => A[c] + (B[c] - A[c]) * 0.92);
  p[0] -= (S === 'L' ? 1 : -1) * 0.022;
  const at = [0, 4, 8].map((r) => M[o + r] * p[0] + M[o + r + 1] * p[1] + M[o + r + 2] * p[2] + M[o + r + 3]);
  const out = (v) => [0, 4, 8].map((r) => M[o + r] * v[0] + M[o + r + 1] * v[1] + M[o + r + 2] * v[2]), back = (v) => [0, 1, 2].map((c) => M[o + c] * v[0] + M[o + 4 + c] * v[1] + M[o + 8 + c] * v[2]);
  // (It eases back to where her thumb points, and does not jump there.)
  const dt = clock - (held?.clock ?? 0), was = held?.S === S && dt >= 0 && dt < 0.25 ? out(held.turn.map((v) => v * Math.exp(-6 * dt))) : null;
  const { turn } = carry(player.skeleton, girth, S, at, out([0, 0, 1]), [-0.06, 0.546], was);
  held = { S, clock, turn: back(turn) };
  const [x, y, z] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((v) => about(out(v), turn));
  baton.matrix.set(x[0], y[0], z[0], at[0], x[1], y[1], z[1], at[1], x[2], y[2], z[2], at[2], 0, 0, 0, 1);
}

/**
 * She is a big download, and every skater asks for it at once: a small cache (a private window's) can drop one of them, and a
 * poor connection anything. So again, a little later each time.
 */
async function make(create, tries = 4) {
  for (let n = 1; ; n++) {
    try { return await create(); } catch (err) { if (n >= tries || !/fetch|import|load/i.test(err.message)) throw err; await new Promise((r) => setTimeout(r, 400 * n)); }
  }
}
async function build({ design }) {
  player = await make(() => createFigureSkater(GFX, design));
  girth = measure();
  fit = fitting();
  takeBaton();
  player.pose({ clip: 'ready', time: 0 });
  fit();
  await sync('built', { clips: player.clips, skeleton: { names: player.skeleton.names, pivots: player.skeleton.pivots }, height: player.height, girth });
}

/** What takes a point of `from`'s space to `to`'s. */
function between(from, to) { const M = new GFX.Matrix4().copy(to.matrixWorld).invert().multiply(from.matrixWorld).elements; return (p) => [0, 1, 2].map((r) => M[r] * p[0] + M[4 + r] * p[1] + M[8 + r] * p[2] + M[12 + r]); }
const over = ({ matrixWorld: { elements: M } }) => [M[1], M[5], M[9], M[13]];

// The other skater's thread, for as long as they are fighting: each tells the other how she means to stand, and both then work out
// how the two of them can.
let line = null;
const heard = new Map(), waiting = new Map();
function link({ port }) {
  line = port;
  heard.clear();
  port.onmessage = ({ data }) => { const f = waiting.get(data.turn); if (f) { waiting.delete(data.turn); f(data); } else heard.set(data.turn, data); };
}
/** What she said on `turn`; null if nothing has come of it in a while. */
const hear = (turn) => new Promise((done) => {
  for (const t of heard.keys()) if (t < turn) heard.delete(t);
  if (heard.has(turn)) { done(heard.get(turn)); heard.delete(turn); return; }
  waiting.set(turn, done);
  setTimeout(() => { if (waiting.delete(turn)) done(null); }, 400);
});
const ENOUGH = Symbol('as far as the bones');

/** What was last done to keep her out of things (apart.js), and when. */
let was = null, then = 0;
/** What she does with her hands where they are meant to be: on her own blade, her own face, or the ice. */
const loose = new Set(['biellmann', 'layback', 'scratch', 'lace', 'sob', 'blowkiss', 'guillotine', 'headbutt', 'sitspin', 'fall', 'down', 'getup', 'cover']);
// The engine holds a face until it changes. Only change it on the way into a new expression.
const emotions = {
  hit: 'pain', hitlow: 'pain', spiraled: 'surprise', dizzy: 'tired', fall: 'pain', down: 'sadness', getup: 'strain',
  sob: 'grief', lace: 'worry', bow: 'pride', blowkiss: 'smirk', win: 'joy',
};
async function pose({ state, freeze, root, bend, aim, down, clock, foe, pair, back, armed }) {
  if (back) spare.push(back);
  if (freeze) player.freeze();
  const next = emotions[state.clip] ?? 'neutral';
  if (next !== expression) {
    player.face(expressionOf(next, 0.8));
    expression = next;
  }
  place(player.group, root);
  player.group.updateMatrixWorld(true);
  const frame = player.group.children[0], asked = { ...state, ...(foe && aim && { foe: stand(foe) }) };
  // (Frozen, that is in the pose she goes from.)
  const dt = clock - then, mine = { bend, down, bare: !loose.has(state.clip), girth, was: dt > 0.25 || dt < 0 ? null : was, dt };
  then = clock;
  let him = null;
  if (pair && line) {
    // How she would stand if she were alone: the bones, and nothing skinned to them.
    let bones = null;
    try { player.pose({ ...asked, settle(k) { bones = k.matrices.slice(); throw ENOUGH; } }); } catch (err) { if (err !== ENOUGH) throw err; }
    line.postMessage({ turn: pair.turn, matrices: bones, root, body: [frame.position.y, frame.scale.x], ...mine, pivots: player.skeleton.pivots });
    him = await hear(pair.turn);
  }
  player.pose({ ...asked, settle(k) {
    if (!girth) return;
    const one = { ...mine, skeleton: k, up: over(frame) };
    if (!him) alone(one);
    else {
      const other = stand(him), two = { ...him, skeleton: other.skeleton, up: over(other.body), T: between(frame, other.body) };
      one.T = between(other.body, frame);
      if (/^spiral|^deathspiral/.test(state.clip)) clasp(one, two, Math.min(1, Math.max(0, (state.t - 0.02) / 0.1)) * Math.min(1, Math.max(0, (0.8 - state.t) / 0.03)));
      else if (pair.first) part(one, two); else part(two, one);
    }
    was = one.now;
  } });
  fit();
  // The engine only builds the teeth and tongue the first time the jaw opens.
  if (!mouth && player.group.children[0].children.some((o) => o.name === 'mouth')) await sync('changed');
  let size = 0;
  for (const m of layout) size += m.geometry.getAttribute('position').array.length * 2;
  let out = spare.pop();
  while (out && out.byteLength !== size * 4) out = spare.pop();
  out ??= new ArrayBuffer(size * 4);
  const all = new Float32Array(out);
  let o = 0;
  for (const m of layout) {
    for (const name of ['position', 'normal']) { const a = m.geometry.getAttribute(name).array; all.set(a, o); o += a.length; }
  }
  const body = player.group.children[0], hand = armed && (state.side === 'left' && state.clip === 'whack' ? 'L' : 'R');
  if (hand) grip(hand, clock);
  postMessage({ op: 'posed', version, mouth: !!mouth?.visible, points: out, matrices: player.skeleton.matrices.slice(), root, pair: pair?.turn ?? 0, body: [body.position.y, body.scale.x], baton: hand ? baton.matrix.elements.slice() : null }, [out]);
}

const jobs = {
  async build(job) { whole = job; await build(job); },
  pose, link,
  /** There goes the tiara. */
  async crown() { player.setGear({ Headpiece: 'None' }); await sync('changed', { why: 'crown' }); },
  /** As she was built, for the next bout. */
  async fresh() { player.setGear({ ...player.defaults.gear, ...whole.design.gear }); await sync('changed', { why: 'fresh' }); },
};
// One thing at a time, in the order it was asked for.
let queue = Promise.resolve();
onmessage = ({ data }) => { queue = queue.then(() => jobs[data.op](data)).catch((err) => postMessage({ op: 'failed', message: `${data.op}: ${err.stack ?? err}` })); };
postMessage({ op: 'awake' });
