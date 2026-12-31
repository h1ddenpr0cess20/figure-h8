/**
 * A skater as the page has her: her meshes, and a wire to the worker that builds and moves her (skater.worker.js). She is
 * posed with the last thing asked for whenever her thread is free, so a slow computer sees her move in bigger steps and
 * her position on the ice follows the simulation every frame. Each mesh is also hung, on the same points, in `mirror`: the skater upside down under the ice.
 */

/** What is on her head, by the engine's names for it. */
const CROWN = /^(tiara|headband)/;

/** Where the ice is drawn in the order of see-through things: what is under it goes before, what is on it after. */
export const ICE_ORDER = -50;

let turns = 0;
export function createSkater(GFX, { design = {} }) {
  const worker = new Worker(new URL('./skater.worker.js', import.meta.url), { type: 'module' });
  const group = new GFX.Group(), body = new GFX.Group(), mirror = new GFX.Group(), under = new GFX.Group(), rod = new GFX.Group(), glint = new GFX.Group();
  group.add(body); mirror.add(under); body.add(rod); under.add(glint);
  mirror.scale.y = -1;
  rod.visible = glint.visible = false;
  for (const g of [rod, glint]) g.matrixAutoUpdate = false;
  const textures = new Map(), materials = new Map(), meshes = new Map();
  let order = [], version = -1, busy = true, back = null, want = null, freeze = false, using = null, mate = null, since = 0, heldAt = 0, settle = null, fail = null;
  let requested = null, placed = null, location = 0, sentAt = 0, shownAt = -1;
  const v = new GFX.Vector3(), tilt = new GFX.Euler();

  function texture({ id, image, set, repeat }) {
    if (textures.has(id)) return textures.get(id);
    let t;
    if (image.data) t = new GFX.DataTexture(image.data, image.width, image.height, set.format);
    else {
      // (On a canvas: a bitmap is not turned over on its way to the GPU, as everything else is.)
      const c = document.createElement('canvas');
      c.width = image.width; c.height = image.height;
      c.getContext('2d').drawImage(image, 0, 0);
      image.close();
      t = new GFX.Texture(c);
    }
    Object.assign(t, set);
    t.repeat.set(...repeat);
    t.needsUpdate = true;
    textures.set(id, t);
    return t;
  }
  function material({ id, type, set }) {
    // (Its pictures first: one is sent only the once, whether or not the material is new.)
    const values = Object.entries(set).map(([k, x]) => [k, x?.texture ? texture(x.texture) : x]);
    if (materials.has(id)) { const m = materials.get(id); for (const [k, x] of values) if (x?.color) m[k].setRGB(...x.color); return m; }
    const m = new GFX[type]();
    for (const [k, x] of values) {
      if (x?.color) m[k].setRGB(...x.color);
      else if (x?.pair) m[k].set(...x.pair);
      else m[k] = x;
    }
    materials.set(id, m);
    return m;
  }

  /** Puts on what has come on and takes off what has gone; what has gone is handed to `shed`, as it last was in the world. */
  function change({ add, remove, order: next, version: now, why }) {
    const off = [];
    for (const id of remove) {
      const m = meshes.get(id);
      if (!m) continue;
      meshes.delete(id);
      m.mesh.parent.remove(m.mesh);
      m.twin.parent.remove(m.twin);
      off.push(m);
    }
    for (const a of add) {
      const g = new GFX.BufferGeometry();
      for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) if (a[name]) g.setAttribute(name, new GFX.BufferAttribute(a[name], size));
      if (a.index) g.setIndex(new GFX.BufferAttribute(a.index, 1));
      g.boundingSphere = new GFX.Sphere(new GFX.Vector3(0, 1, 0), 3);
      const look = material(a.material), mesh = new GFX.Mesh(g, look), twin = new GFX.Mesh(g, look);
      for (const m of [mesh, twin]) { m.name = a.name; m.renderOrder = a.renderOrder; }
      Object.assign(mesh, { castShadow: a.castShadow, receiveShadow: a.receiveShadow });
      twin.renderOrder = ICE_ORDER - 10 + a.renderOrder;
      if (a.at) for (const m of [mesh, twin]) { m.matrixAutoUpdate = false; m.matrix.fromArray(a.at); }
      (a.baton ? rod : body).add(mesh);
      (a.baton ? glint : under).add(twin);
      meshes.set(a.id, { mesh, twin });
    }
    order = next.map((id) => meshes.get(id));
    version = now;
    const gone = why === 'crown' ? off.filter((m) => CROWN.test(m.mesh.name)) : [];
    for (const m of off) if (!gone.includes(m)) m.mesh.geometry.dispose();
    if (gone.length) { const things = shedding(gone); if (api.shed) api.shed(why, things); for (const m of gone) m.mesh.geometry.dispose(); }
  }

  /** What came off, in lumps: all of a tiara is one thing, about its own middle, in the world. */
  function shedding(off) {
    const lumps = [];
    group.updateMatrixWorld(true);
    const box = new GFX.Box3();
    const placed = off.map(({ mesh }) => {
      const M = new GFX.Matrix4().copy(group.matrixWorld).multiply(body.matrix);
      const P = mesh.geometry.getAttribute('position'), N = mesh.geometry.getAttribute('normal'), p = new Float32Array(P.count * 3), n = new Float32Array(P.count * 3);
      const turn = new GFX.Matrix3().setFromMatrix4(M);
      box.makeEmpty();
      for (let i = 0; i < P.count; i++) {
        v.set(P.getX(i), P.getY(i), P.getZ(i)).applyMatrix4(M); p.set([v.x, v.y, v.z], 3 * i); box.expandByPoint(v);
        v.set(N.getX(i), N.getY(i), N.getZ(i)).applyMatrix3(turn).normalize(); n.set([v.x, v.y, v.z], 3 * i);
      }
      return { mesh, p, n };
    });
    if (placed.length) lumps.push({ parts: placed });
    return lumps.map((l) => {
      box.makeEmpty();
      for (const { p } of l.parts) for (let i = 0; i < p.length; i += 3) box.expandByPoint(v.set(p[i], p[i + 1], p[i + 2]));
      const mid = box.getCenter(new GFX.Vector3()), g = new GFX.Group(), points = [];
      for (const { mesh, p, n } of l.parts) {
        for (let i = 0; i < p.length; i += 3) { p[i] -= mid.x; p[i + 1] -= mid.y; p[i + 2] -= mid.z; }
        for (let i = 0; i < p.length; i += 3 * Math.max(1, Math.floor(p.length / 900))) points.push([p[i], p[i + 1], p[i + 2]]);
        const geometry = new GFX.BufferGeometry();
        geometry.setAttribute('position', new GFX.BufferAttribute(p, 3));
        geometry.setAttribute('normal', new GFX.BufferAttribute(n, 3));
        if (mesh.geometry.getAttribute('uv')) geometry.setAttribute('uv', mesh.geometry.getAttribute('uv'));
        if (mesh.geometry.index) geometry.setIndex(mesh.geometry.index);
        const m = new GFX.Mesh(geometry, mesh.material);
        m.castShadow = mesh.castShadow; m.receiveShadow = true;
        g.add(m);
      }
      g.position.copy(mid);
      return { kind: 'crown', group: g, points };
    });
  }

  function place(g, [x, z, yaw, ahead = 0, aside = 0]) { g.position.set(x, 0, z); g.rotation.set(ahead, yaw, -aside, 'YXZ'); }

  function move(root) {
    placed = root;
    for (const g of [group, mirror]) place(g, root);
    if (api.stood) api.stood.root = root;
  }

  /** One of two: neither is shown till both can be, or they would be a frame apart. */
  function posed(d) {
    busy = false;
    // (One from before they were put together is nobody's half.)
    if (!d.pair || !mate || d.pair <= since) { shown(d); return; }
    api.held = d; heldAt = performance.now();
    if (mate.held) { mate.settle(); api.settle(); }
  }
  function shown(d) {
    if (d.version === version) {
      const all = new Float32Array(d.points);
      let o = 0;
      for (const { mesh, twin } of order) {
        if (mesh.name === 'mouth') mesh.visible = twin.visible = d.mouth;
        for (const name of ['position', 'normal']) {
          const a = mesh.geometry.getAttribute(name), n = a.count * 3;
          a.array = all.subarray(o, o + n);
          a.needsUpdate = true;
          o += n;
        }
      }
      back = using;
      using = d.points;
    } else back = d.points;
    for (const g of [body, under]) { g.position.y = d.body[0]; g.scale.setScalar(d.body[1]); }
    for (const g of [rod, glint]) { g.visible = Boolean(d.baton); if (d.baton) { g.matrix.fromArray(d.baton); g.matrixWorldNeedsUpdate = true; } }
    api.stood = { matrices: d.matrices, root: d.root, body: d.body, pivots: api.skeleton.pivots, girth: api.girth };
    // Never rewind to the position the worker saw. After a cut, wait for
    // the first pose from the new location before moving the skater there.
    if (sentAt === location) move(requested ?? d.root);
    else move(shownAt === sentAt ? placed : d.root);
    shownAt = sentAt;
    send();
  }
  function send() {
    if (busy || !want || api.held) return;
    if (want.pair) {
      // (Both together, or not at all.)
      if (!mate) { want.pair = null; } else if (!mate.free(want.pair)) return; else if (!want.pair.going) { want.pair.going = true; mate.send(); }
    }
    busy = true; sentAt = location;
    worker.postMessage({ op: 'pose', ...want, pair: want.pair && { turn: want.pair.turn, first: want.first }, freeze, back }, back ? [back] : []);
    want = null; freeze = false; back = null;
  }

  worker.onmessage = ({ data }) => {
    if (data.op === 'awake') worker.postMessage({ op: 'build', design });
    else if (data.op === 'built') { Object.assign(api, { skeleton: data.skeleton, height: data.height, girth: data.girth, clips: data.clips }); change(data); busy = false; settle(api); }
    else if (data.op === 'changed') change(data);
    else if (data.op === 'posed') posed(data);
    else if (data.op === 'failed') { console.error(`figure h8: a skater fell over: ${data.message}`); busy = false; mate?.settle(); fail(new Error(data.message)); }
  };
  worker.onerror = (e) => fail(new Error(e.message || 'the skater\'s thread would not start'));

  const api = {
    send,
    /** Whether she has nothing to do but her half of `pair`. */
    free: (pair) => pair.going || (!busy && !api.held && want?.pair === pair),
    /** Shows what she was keeping back for the other's half, if anything: she is not to wait for it any more. */
    settle() { const d = api.held; api.held = null; if (d) shown(d); },
    group, mirror, down: false, stood: null, held: null, shed: null,
    /** Asks for a pose: `state` as the engine's, `root` where she is ([x, z, yaw, lean ahead, lean to her left]), `bend` the same two from the waist, `foe` whom she is up against (a skater), to be kept out of, `aim`: her blades go to her; `down`: she is on the ice, or going there; `pair`: her half of a pose for two (pairOf). `armed`: with the baton in her hand. `cut`: what comes next is mixed from how she is now. */
    pose(state, root, { foe = null, pair = null, first = true, aim = false, cut = false, bend = null, down = false, clock = 0, armed = false } = {}) {
      freeze ||= cut;
      // (Whatever became of the other half, nobody stands about for it.)
      if (api.held && performance.now() - heldAt > 700) api.settle();
      api.down = down;
      if (!requested || Math.hypot(root[0] - requested[0], root[1] - requested[1]) > 1) location++;
      requested = root;
      if (shownAt === location) move(root);
      want = { state, root, bend, aim, down, clock, armed, pair, first, foe: foe?.stood ?? null };
      send();
    },
    /** Where a point of bone `name` is in the world: `by` meters from its joint, in the bone's own way. */
    point(name, by = [0, 0, 0], out = new GFX.Vector3()) {
      const s = api.stood, i = api.skeleton.names.indexOf(name);
      if (!s || i < 0) return out.set(group.position.x, 1.5, group.position.z);
      const o = i * 12, M = s.matrices, p = api.skeleton.pivots[i].map((x, a) => x + by[a]);
      out.set(...[0, 4, 8].map((r) => M[o + r] * p[0] + M[o + r + 1] * p[1] + M[o + r + 2] * p[2] + M[o + r + 3])).multiplyScalar(s.body[1]);
      out.y += s.body[0];
      return out.applyEuler(tilt.set(s.root[3] ?? 0, s.root[2], -(s.root[4] ?? 0), 'YXZ')).add(v.set(s.root[0], 0, s.root[1]));
    },
    /** Whom she is fighting: their threads talk to each other from here on. */
    link(other, port) { mate = other; since = turns; api.settle(); if (port) worker.postMessage({ op: 'link', port }, [port]); },
    /** Knocks whatever is on her head off it: `shed` is handed it. */
    crown() { worker.postMessage({ op: 'crown' }); },
    /** All of it back on, for the next bout. */
    fresh() { worker.postMessage({ op: 'fresh' }); },
    show(on) { group.visible = mirror.visible = on; },
    dispose() {
      worker.terminate();
      for (const g of [group, mirror]) g.parent?.remove(g);
      for (const { mesh } of meshes.values()) mesh.geometry.dispose();
      for (const m of materials.values()) m.dispose();
      for (const t of textures.values()) t.dispose();
    },
  };
  api.ready = new Promise((resolve, reject) => { settle = resolve; fail = reject; });
  return api;
}

/** Lets two skaters pose together. */
export function link(a, b) { const { port1, port2 } = new MessageChannel(); a.link(b, port1); b.link(a, port2); }
export function unlink(a, b) { for (const s of [a, b]) s.link(null); }
/** One pose for the two of them: hand it to both, the one of them as `first`. */
export const pairOf = () => ({ turn: ++turns, going: false });
