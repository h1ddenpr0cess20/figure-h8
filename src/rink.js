/**
 * The sheet: ice with what is under it and on it, and the boards. What stands on the ice is built twice, once the right way
 * up and once hanging under it, and the ice is let show it through: a reflection, without drawing anything to a picture first.
 */
import { RINK, along, round } from './plan.js';
import { AD, ADS, paintAd, paintCenterIce } from './ads.js';
import { ICE_ORDER } from './skater.js';

const HX = RINK.length / 2, HZ = RINK.width / 2;
const LINE = '#8fb9e6', ROSE = '#e58fb4';

/** A geometry from lists of numbers. */
export function geometry(GFX, { p, n, u = null, i, c = null }) {
  const g = new GFX.BufferGeometry();
  g.setAttribute('position', new GFX.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new GFX.Float32BufferAttribute(n, 3));
  if (u) g.setAttribute('uv', new GFX.Float32BufferAttribute(u, 2));
  if (c) g.setAttribute('color', new GFX.Float32BufferAttribute(c, 3));
  g.setIndex(new GFX.BufferAttribute(new Uint32Array(i), 1));
  return g;
}
/**
 * A strip along `path` between two rails, each [how far in from the path, how high]: seen from the side that `left` to
 * `right` turns toward (`up`: from above). Texture runs once across it, and `per` meters to a turn along it.
 */
export function strip(GFX, path, a, b, { per = 1, from = path[0].s, up = false } = {}) {
  const p = [], n = [], u = [], i = [];
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ni = dy / l, ny = -dx / l;
  path.forEach((q, k) => {
    for (const [r, v] of [[a, 0], [b, 1]]) { p.push(q.x + q.nx * r[0], r[1], q.z + q.nz * r[0]); n.push(q.nx * ni, ny, q.nz * ni); u.push((q.s - from) / per, v); }
    if (k) { const o = 2 * (k - 1); i.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  });
  if (up) for (let k = 0; k < i.length; k += 3) { [i[k + 1], i[k + 2]] = [i[k + 2], i[k + 1]]; for (let j = 0; j < 3; j++) n[3 * i[k + j] + 1] = 1; }
  return geometry(GFX, { p, n, u, i });
}

export function texture(GFX, canvas, { repeat = false, linear = false } = {}) {
  const t = new GFX.CanvasTexture(canvas);
  if (!linear) t.colorSpace = GFX.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = GFX.RepeatWrapping;
  return t;
}
const canvasOf = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
let seed = 7;
const rand = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; };

/** Six meters of skated ice: the cuts skates leave, going nowhere in particular, and the snow between them. Tiles. */
function skated(size = 2048) {
  const c = canvasOf(size), g = c.getContext('2d');
  g.fillStyle = '#e6eef3'; g.fillRect(0, 0, size, size);
  const wrapped = (draw) => { for (const x of [-size, 0, size]) for (const y of [-size, 0, size]) { g.save(); g.translate(x, y); draw(); g.restore(); } };
  for (let i = 0; i < 60; i++) {
    const x = rand(0, size), y = rand(0, size), r = rand(90, 420), a = rand(0.02, 0.07), w = rand() < 0.6;
    wrapped(() => { const s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, w ? `rgba(255,255,255,${a * 3})` : `rgba(150,180,200,${a})`); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fillRect(x - r, y - r, 2 * r, 2 * r); });
  }
  for (let i = 0; i < 620; i++) {
    const x = rand(0, size), y = rand(0, size), turn = rand(0, 7), len = rand(60, 760) ** 1, bend = rand(-0.9, 0.9), w = rand(0.6, 1.9), light = rand() < 0.62;
    const ex = Math.cos(turn) * len, ey = Math.sin(turn) * len, mx = ex / 2 - ey * bend * 0.4, my = ey / 2 + ex * bend * 0.4, twice = rand() < 0.35;
    wrapped(() => {
      g.lineWidth = w; g.lineCap = 'round';
      g.strokeStyle = light ? `rgba(255,255,255,${0.35 + 0.5 * ((i * 7) % 10) / 10})` : `rgba(120,150,172,${0.1 + 0.2 * ((i * 3) % 10) / 10})`;
      for (const o of twice ? [0, 11] : [0]) { g.beginPath(); g.moveTo(x + o, y); g.quadraticCurveTo(x + mx + o, y + my, x + ex + o, y + ey); g.stroke(); }
    });
  }
  return c;
}

export function createRink(GFX, scene) {
  const root = new GFX.Group(), mirror = new GFX.Group();
  mirror.scale.y = -1;
  scene.add(root, mirror);
  /** Puts `mesh` up, and its reflection. */
  const both = (mesh, { order = 0, reflect = true } = {}) => {
    mesh.renderOrder = order;
    root.add(mesh);
    if (reflect) { const m = new GFX.Mesh(mesh.geometry, mesh.material); m.position.copy(mesh.position); m.quaternion.copy(mesh.quaternion); m.renderOrder = ICE_ORDER - 10 + order; mirror.add(m); mesh.userData.twin = m; }
    return mesh;
  };
  const std = (color, o = {}) => new GFX.MeshStandardMaterial({ color: new GFX.Color(color), roughness: 0.5, ...o });

  // ———— the ice
  const path = round(0, 0.45), all = path.at(-1).s;
  const cuts = texture(GFX, skated(), { repeat: true });
  const iceMaterial = std('#ffffff', { name: 'ice', map: cuts, roughness: 0.2, metalness: 0, transparent: true, opacity: 0.86, envMapIntensity: 0.55 });
  {
    const p = [0, 0, 0], n = [0, 1, 0], u = [0, 0], i = [];
    path.forEach((q, k) => { p.push(q.x, 0, q.z); n.push(0, 1, 0); u.push(q.x / 6, q.z / 6); if (k) i.push(0, k + 1, k); });
    const flip = (() => { const a = path[0], b = path[1]; return a.x * b.z - a.z * b.x > 0; })();
    if (!flip) for (let k = 0; k < i.length; k += 3) [i[k + 1], i[k + 2]] = [i[k + 2], i[k + 1]];
    const ice = new GFX.Mesh(geometry(GFX, { p, n, u, i }), iceMaterial);
    ice.receiveShadow = true;
    ice.renderOrder = ICE_ORDER;
    root.add(ice);
  }
  // ———— what is painted under it: shapes, not a picture, so an edge is an edge from an inch away
  const paint = new Map(), lines = (color) => { if (!paint.has(color)) paint.set(color, { p: [], n: [], i: [], u: [] }); return paint.get(color); };
  const ring = (color, x, z, r0, r1, from = 0, to = Math.PI * 2) => {
    const s = lines(color), N = Math.max(10, Math.round((to - from) * r1 * 14)), o = s.p.length / 3;
    for (let k = 0; k <= N; k++) { const a = from + (to - from) * k / N, c = Math.cos(a), d = Math.sin(a); s.p.push(x + c * r0, 0, z + d * r0, x + c * r1, 0, z + d * r1); s.n.push(0, 1, 0, 0, 1, 0); if (k) { const q = o + 2 * (k - 1); s.i.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }
  };
  // The figure the whole thing is named for: two circles that meet in the middle, traced the way it used to be marked, three
  // times round and never quite the same. A smaller one stands at each end.
  const eight = (color, x, z, R, wide, turned = 0) => { for (const m of [-1, 1]) ring(color, x + m * R * Math.cos(turned), z + m * R * Math.sin(turned), R - wide / 2, R + wide / 2); };
  eight(LINE, 0, 0, 6.2, 0.1); eight(LINE, 0.03, 0.05, 6.32, 0.025); eight(LINE, -0.04, -0.06, 6.05, 0.025);
  for (const m of [-1, 1]) { eight(ROSE, m * 20.5, 0, 2.6, 0.07, Math.PI / 2); eight(ROSE, m * 20.5, 0.03, 2.7, 0.02, Math.PI / 2); }
  let level = 0;
  for (const [color, s] of paint) {
    level++;
    // (Face up, whichever way round each was drawn.)
    for (let k = 0; k < s.i.length; k += 3) {
      const [a, b, c] = [0, 1, 2].map((e) => s.i[k + e] * 3), P = s.p;
      if ((P[b + 2] - P[a + 2]) * (P[c] - P[a]) - (P[b] - P[a]) * (P[c + 2] - P[a + 2]) < 0) [s.i[k + 1], s.i[k + 2]] = [s.i[k + 2], s.i[k + 1]];
    }
    s.u = s.p.filter((_, k) => k % 3 !== 1).map((v) => v / 6);
    // (Under ice, paint is paler than it is in the can, and the cuts run over it.)
    const m = new GFX.Mesh(geometry(GFX, s), std(color, { name: 'paint', map: cuts, roughness: 0.22, transparent: true, opacity: 0.6, depthWrite: false, envMapIntensity: 0.5 }));
    m.position.y = 0.0012 * level;
    m.receiveShadow = true;
    m.renderOrder = ICE_ORDER + level;
    root.add(m);
  }
  const logo = new GFX.Mesh(new GFX.CircleGeometry(3.4, 96), new GFX.MeshStandardMaterial({ name: 'center ice', map: texture(GFX, paintCenterIce()), roughness: 0.22, transparent: true, opacity: 0.74, depthWrite: false, envMapIntensity: 0.5 }));
  logo.rotation.x = -Math.PI / 2;
  logo.position.y = 0.002;
  logo.receiveShadow = true;
  logo.renderOrder = ICE_ORDER + 5;
  root.add(logo);

  // ———— the boards
  const H = RINK.boards, white = std('#f4f6f8', { name: 'boards', roughness: 0.28 }), kick = std('#cfe2f5', { name: 'kickplate', roughness: 0.4 }), rail = std('#7a4fd0', { name: 'rail', roughness: 0.35 });
  const wall = (a, b, m, o) => { const s = both(new GFX.Mesh(strip(GFX, path, a, b), m), o); s.receiveShadow = true; return s; };
  wall([0.012, 0], [0.012, RINK.kick], kick);
  wall([0.012, RINK.kick], [0, RINK.kick + 0.012], kick);
  wall([0, RINK.kick], [0, H - 0.03], white);
  wall([0.03, H - 0.03], [0.03, H + 0.03], rail);
  wall([0, H - 0.03], [0.03, H - 0.03], rail);
  wall([0.03, H + 0.03], [-0.14, H + 0.03], rail);
  // The seams between the panels, eight feet apart.
  {
    const p = [], n = [], i = [];
    for (let s = 1.2; s < all; s += 2.44) {
      const a = along(path, s), b = along(path, s + 0.007), o = p.length / 3;
      for (const q of [a, b]) for (const y of [RINK.kick, H - 0.03]) { p.push(q.x + q.nx * 0.003, y, q.z + q.nz * 0.003); n.push(q.nx, 0, q.nz); }
      i.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
    }
    both(new GFX.Mesh(geometry(GFX, { p, n, i }), std('#9aa3ab', { name: 'seams' })));
  }
  const stretch = (from, to) => { const out = [{ ...along(path, from), s: from }]; for (const turn of [0, all]) for (const q of path.slice(0, -1)) if (q.s + turn > from + 0.01 && q.s + turn < to - 0.01) out.push({ ...q, s: q.s + turn }); return [...out, { ...along(path, to), s: to }]; };
  {
    // As many ads as go round, evenly.
    const n = Math.floor(all / (AD.meters + 0.4)), slots = Array.from({ length: n }, (_, k) => k * all / n + 0.2);
    const tall = AD.meters * AD.h / AD.w, low = (RINK.kick + H - 0.02) / 2 - tall / 2;
    slots.forEach((s, k) => {
      const ad = ADS[(k * 5) % ADS.length];
      ad.map ??= texture(GFX, paintAd(ad), { repeat: true });
      ad.material ??= std('#ffffff', { name: `ad ${ad.id}`, map: ad.map, roughness: 0.3 });
      const m = both(new GFX.Mesh(strip(GFX, stretch(s, s + AD.meters), [0.004, low], [0.004, low + tall], { per: -AD.meters }), ad.material));
      m.receiveShadow = true;
    });
  }

  return {
    root, mirror, path, iceMaterial,
    /** How much of what stands on the ice shows in it, from how steeply it is looked at (radians down): more, the flatter. */
    look(pitch) { iceMaterial.opacity = 0.97 - 0.2 * Math.exp(-Math.max(0, pitch) * 2.4); },
    reflect(on) { mirror.visible = on; },
  };
}
