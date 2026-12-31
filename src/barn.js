/**
 * The arena round the ice: two tiers of seats with people in them, the ribbon of lights between, what hangs from the roof,
 * the clock over center ice, the judges at their table, and a sofa to wait for them on. The people are baked (tools/bake-crowd.mjs) and drawn many at a time; who is on their feet
 * is only how many of the sitting ones are drawn and how many of the standing.
 */
import { crowdView } from './crowd-view.js';
import { RINK, along, round } from './plan.js';
import { geometry, strip, texture } from './rink.js';
import { DISPLAY, words } from './ads.js';
import { emblem } from 'madness-engine/people/athlete/art';
import { JUDGES } from './judges.js';
import crowdUrl from './assets/crowd.bin?url';

const HX = RINK.length / 2, HZ = RINK.width / 2;
/** The tiers: how far out and how high the first row is, how many rows, and how deep and tall each is. */
const LOWER = { out: 2.1, high: 0.42, rows: 13, deep: 0.84, rise: 0.33 };
const UPPER = { out: 11.8, high: 7.6, rows: 9, deep: 0.8, rise: 0.5 };
const FANS = ['#8f6fd0', '#e07aa8', '#f2f2f2', '#f2f2f2', '#5f8fd6', '#c9b6e8', '#22262e', '#2a3a5c', '#b3476e', '#5a5f68', '#e8c98a', '#7a2a4a'];

const canvasOf = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

async function figures(GFX) {
  const buffer = await (await fetch(crowdUrl)).arrayBuffer(), size = new DataView(buffer).getUint32(0, true), base = 4 + size;
  const list = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, size))), out = new Map();
  for (const f of list) {
    const pos = new Int16Array(buffer, base + f.pos, f.points * 3), nor = new Int8Array(buffer, base + f.nor, f.points * 3), col = new Uint8Array(buffer, base + f.col, f.points * 3);
    out.set(`${f.who} ${f.pose} ${f.level} ${f.part}`, geometry(GFX, { p: Array.from(pos, (v) => v / 8000), n: Array.from(nor, (v) => v / 127), c: Array.from(col, (v) => (v / 255) ** 2), i: new Uint16Array(buffer, base + f.idx, f.tris * 3) }));
  }
  return out;
}

export async function createBarn(GFX, scene, { full = 1 } = {}) {
  const root = new GFX.Group();
  scene.add(root);
  const std = (color, o = {}) => new GFX.MeshStandardMaterial({ color: new GFX.Color(color), roughness: 0.8, ...o });
  const put = (mesh) => { root.add(mesh); return mesh; };
  const people = await figures(GFX);
  let seed = 99;
  const rand = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; };

  // ———— the steps the seats are on, the wall behind the last row, and the walk round the glass
  const concrete = std('#3a3d44', { name: 'concrete' }), riser = std('#2b2e35', { name: 'riser' }), seatBlue = std('#4a2f86', { name: 'seat', roughness: 0.55 });
  const walk = round(0, 0.8);
  put(new GFX.Mesh(strip(GFX, walk, [-0.16, 0.02], [-LOWER.out - 0.2, 0.02], { up: true }), concrete));
  const tiers = [];
  for (const [tier, name] of [[LOWER, 'lower'], [UPPER, 'upper']]) {
    for (let r = 0; r < tier.rows; r++) {
      const out = tier.out + r * tier.deep, y = tier.high + r * tier.rise, path = round(out, 0.8);
      put(new GFX.Mesh(strip(GFX, path, [0, y], [-tier.deep, y], { up: true }), concrete));
      put(new GFX.Mesh(strip(GFX, path, [0, y - tier.rise - (r ? 0 : 0.6)], [0, y]), riser));
      tiers.push({ tier, name, r, y, path: round(out + 0.42, 0.8), length: 0 });
    }
  }
  const back = LOWER.out + LOWER.rows * LOWER.deep, backY = LOWER.high + LOWER.rows * LOWER.rise;
  const wallMat = std('#1b1d24', { name: 'concourse' });
  put(new GFX.Mesh(strip(GFX, round(back, 1), [0, backY - 0.4], [0, UPPER.high]), wallMat));
  put(new GFX.Mesh(strip(GFX, round(UPPER.out + UPPER.rows * UPPER.deep, 1), [0, UPPER.high], [0, 21]), std('#0c0d12', { name: 'far wall' })));
  // Doors to the hot dogs: warm light in the back wall.
  {
    const p = [], n = [], i = [], path = round(back - 0.03, 0.6), all = path.at(-1).s;
    for (let k = 0; k < 22; k++) { const s = (k + 0.5) * all / 22, a = along(path, s - 1.1), b = along(path, s + 1.1), o = p.length / 3; for (const q of [a, b]) for (const y of [backY - 0.3, backY + 1.9]) { p.push(q.x, y, q.z); n.push(q.nx, 0, q.nz); } i.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    put(new GFX.Mesh(geometry(GFX, { p, n, i }), new GFX.MeshBasicMaterial({ name: 'doors', color: new GFX.Color('#765339') })));
  }
  // Aisles: lit edges to the steps, every so far.
  const AISLE = 9.2;

  // ———— the people
  const crowdMat = { top: std('#ffffff', { name: 'fans', roughness: 0.85, vertexColors: true }), rest: std('#ffffff', { name: 'fans', roughness: 0.85, vertexColors: true }) };
  const chair = (() => {
    const p = [], n = [], i = [], box = (x0, y0, z0, x1, y1, z1) => { const g = new GFX.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), P = g.getAttribute('position'), N = g.getAttribute('normal'), o = p.length / 3; for (let k = 0; k < P.count; k++) { p.push(P.getX(k) + (x0 + x1) / 2, P.getY(k) + (y0 + y1) / 2, P.getZ(k) + (z0 + z1) / 2); n.push(N.getX(k), N.getY(k), N.getZ(k)); } i.push(...Array.from(g.index.array, (v) => v + o)); };
    box(-0.22, 0.38, -0.22, 0.22, 0.43, 0.2); box(-0.22, 0.4, -0.27, 0.22, 0.86, -0.22);
    return geometry(GFX, { p, n, i });
  })();
  /** A block of seats: its people, sitting and standing, in `parts` that bob out of step. */
  const blocks = new Map();
  const blockOf = (q, name) => { const key = `${name} ${Math.floor((Math.atan2(q.z * 1.6, q.x) + Math.PI) / (Math.PI / 5))}`; if (!blocks.has(key)) blocks.set(key, { fans: [], seats: [], name, x: 0, z: 0 }); return blocks.get(key); };
  for (const t of tiers) {
    const all = t.path.at(-1).s, n = Math.floor(all / 0.62), level = t.name === 'upper' ? 'high' : t.r < 3 ? 'near' : 'far';
    for (let k = 0; k < n; k++) {
      const s = (k + 0.5) * all / n, q = along(t.path, s), bank = blockOf(q, t.name);
      if ((s / all * Math.round(all / AISLE)) % 1 < 1.2 / AISLE) continue;
      // (Where the judges are, and the sofa, nobody is let sit.)
      if (t.name === 'lower' && t.r < 1 && Math.abs(q.x) < 7.5 && Math.abs(q.z) > HZ) continue;
      const yaw = Math.atan2(q.nx, q.nz);
      bank.seats.push([q.x, t.y, q.z, yaw]);
      if (rand() > (t.name === 'upper' ? 0.8 : 0.94) * full) continue;
      const u = rand();
      bank.fans.push({ at: [q.x + q.nx * 0.05, t.y, q.z + q.nz * 0.05, yaw + rand(-0.25, 0.25)], who: u < 0.32 ? 'varsity' : u < 0.62 ? 'henley' : 'knit', level, tint: FANS[Math.floor(rand(0, FANS.length))], bright: rand(0.26, 0.44) * (t.name === 'upper' ? 0.48 : 1 - t.r * 0.036), tone: rand(0.45, 1.2), size: rand(0.9, 1.035), keen: rand(), stand: rand() < 0.55 ? 'cheer' : 'yell' });
    }
  }
  const color = new GFX.Color(), groups = [], view = crowdView(GFX);
  const seatMesh = (list) => { const m = new GFX.InstancedMesh(chair, seatBlue, list.length); for (const s of list) m.add(...s, 1, [0.42, 0.42, 0.42]); m.update(); return m; };
  for (const b of blocks.values()) {
    const block = new GFX.Group();
    root.add(block);
    const n = b.fans.length || 1;
    b.x = b.fans.reduce((a, f) => a + f.at[0], 0) / n; b.z = b.fans.reduce((a, f) => a + f.at[2], 0) / n;
    block.add(seatMesh(b.seats));
    const sorts = new Map();
    for (const f of b.fans) { const key = `${f.who} ${f.level} ${f.stand}`; if (!sorts.has(key)) sorts.set(key, []); sorts.get(key).push(f); }
    const parts = [];
    for (const [key, fans] of sorts) {
      const [who, level, stand] = key.split(' ');
      fans.sort((x, y) => x.keen - y.keen);
      const meshes = {};
      for (const [pose, order] of [[stand, fans], ['sit', [...fans].reverse()]]) for (const part of ['top', 'rest']) {
        const m = new GFX.InstancedMesh(people.get(`${who} ${pose} ${level} ${part}`), crowdMat[part], fans.length);
        for (const f of order) {
          color.set(f.tint);
          const k = f.bright, skin = k * f.tone;
          m.add(...f.at, f.size, part === 'top' ? [color.r * k, color.g * k, color.b * k] : [skin * 1.18, skin, skin * 0.94]);
        }
        m.update();
        // (The first fan up is the first drawn standing, and the last drawn sitting.)
        block.add(m);
        (meshes[pose === 'sit' ? 'sit' : 'up'] ??= []).push(m);
      }
      parts.push({ fans, ...meshes, beat: rand(0, 7), pace: rand(7.5, 10), response: rand(3.5, 10), energy: 0.2 });
    }
    groups.push({ ...b, block, parts });
  }

  // ———— the ribbon of lights round the upper deck
  const ribbonCanvas = canvasOf(2048, 64), rg = ribbonCanvas.getContext('2d'), ribbonMap = texture(GFX, ribbonCanvas, { repeat: true });
  const ribbonPath = round(UPPER.out - 0.1, 0.8), turns = Math.round(ribbonPath.at(-1).s / 26);
  const ribbon = put(new GFX.Mesh(strip(GFX, ribbonPath, [0, UPPER.high - 0.95], [0, UPPER.high - 0.15], { per: -ribbonPath.at(-1).s / turns }), new GFX.MeshBasicMaterial({ name: 'ribbon', map: ribbonMap, color: new GFX.Color('#c8c8c8') })));
  put(new GFX.Mesh(strip(GFX, ribbonPath, [0, UPPER.high - 0.15], [0, UPPER.high + 0.75]), std('#14161c', { name: 'rail wall' })));
  put(new GFX.Mesh(strip(GFX, ribbonPath, [-1.4, UPPER.high - 1.0], [0, UPPER.high - 0.95]), wallMat));

  // ———— overhead: the roof, the trusses, the lights, the banners
  const roofY = 21;
  const roof = put(new GFX.Mesh(new GFX.PlaneGeometry(120, 90), std('#0b0c10', { name: 'roof' })));
  roof.rotation.x = Math.PI / 2; roof.position.y = roofY;
  const steel = std('#3b404a', { name: 'truss', roughness: 0.6, metalness: 0.4 }), lamp = new GFX.MeshBasicMaterial({ name: 'lamps', color: new GFX.Color('#fffaf0'), toneMapped: false });
  const lamps = new GFX.InstancedMesh(new GFX.BoxGeometry(1.5, 0.12, 0.5), lamp, 64), bars = new GFX.InstancedMesh(new GFX.BoxGeometry(1, 0.1, 0.1), steel, 64), webs = new GFX.InstancedMesh(new GFX.CylinderGeometry(0.03, 0.03, 1.3, 6), steel, 400);
  for (let k = -3; k <= 3; k++) {
    const x = k * 10.4;
    for (const y of [17.6, 18.7]) bars.add(x, y, 0, Math.PI / 2, 1);
    for (let z = -5; z <= 5; z++) webs.add(x, 18.15, z * 4.2, 0, 1);
    for (const z of [-15.5, -11.5, -4, 4, 11.5, 15.5]) lamps.add(x, 17.35, z, 0, 1);
  }
  const beamGeo = new GFX.BoxGeometry(0.14, 0.14, 46);
  for (let k = -3; k <= 3; k++) for (const y of [17.6, 18.7]) { const m = put(new GFX.Mesh(beamGeo, steel)); m.position.set(k * 10.4, y, 0); }
  webs.update(); lamps.update(); put(webs); put(lamps);
  // The lamps in the ice: long soft streaks where each would be seen in it.
  const BANNERS = [['NATIONAL', 'CHAMPIONS', '1988'], ['BROKEN LACES', 'EXCUSED', '1994'], ['MOST SEQUINS', 'SWEPT UP', '1991'], ['PERFECT', 'SIX POINT OH', '1968'], ['SYNCHRONIZED', 'GRUDGES', '1996'], ['BEST', 'LAWYERS', '2002'], ['RETIRED', 'HER LEFT KNEE', '6'], ['RETIRED', '“TOE PICK”', '8']];
  BANNERS.forEach(([a, b, c], k) => {
    const cv = canvasOf(384, 640), g = cv.getContext('2d'), main = k > 5 ? '#f6f2fb' : ['#5a2fa8', '#c23a78', '#2a5fb0'][k % 3], ink = k > 5 ? '#5a2fa8' : '#ffffff';
    g.fillStyle = main; g.beginPath(); g.moveTo(0, 0); g.lineTo(384, 0); g.lineTo(384, 560); g.lineTo(192, 640); g.lineTo(0, 560); g.fill();
    g.strokeStyle = ink; g.lineWidth = 8; g.beginPath(); g.moveTo(18, 14); g.lineTo(366, 14); g.lineTo(366, 548); g.lineTo(192, 618); g.lineTo(18, 548); g.closePath(); g.stroke();
    words(g, a, 192, 84, 316, 66, { fill: ink }); words(g, b, 192, 158, 316, 60, { fill: ink });
    if (k > 5) words(g, c, 192, 370, 300, 260, { fill: ink }); else { g.drawImage(emblem(256, ['Star', 'Bolt', 'Flame', 'Star', 'Claws', 'Peak'][k], { fill: ink, edge: main }), 82, 196, 220, 220); words(g, c, 192, 478, 300, 118, { fill: ink }); }
    const m = put(new GFX.Mesh(new GFX.PlaneGeometry(2.7, 4.5), new GFX.MeshStandardMaterial({ name: 'banner', map: texture(GFX, cv), roughness: 0.9, side: GFX.DoubleSide, alphaTest: 0.5, transparent: false })));
    m.position.set((k % 4 - 1.5) * 4.6 + (k < 4 ? -14 : 14), 14.4, 0);
    m.rotation.y = 0; m.castShadow = false;
  });

  // ———— the clock over center ice
  const face = canvasOf(1024, 640), fg = face.getContext('2d'), faceMap = texture(GFX, face), under = canvasOf(512), ug = under.getContext('2d');
  const screen = new GFX.MeshBasicMaterial({ name: 'scoreboard', map: faceMap, toneMapped: false }), shell = std('#15171d', { name: 'scoreboard shell', roughness: 0.5, metalness: 0.4 });
  const clock = new GFX.Group();
  clock.position.set(0, 9.6, 0);
  put(clock);
  const box = (w, h, d, y, m) => { const o = new GFX.Mesh(new GFX.BoxGeometry(w, h, d), m); o.position.y = y; clock.add(o); return o; };
  box(5.3, 3.6, 5.3, 1.8, shell); box(5.7, 0.2, 5.7, -0.05, std('#7a4fd0', { roughness: 0.4 })); box(5.7, 0.2, 5.7, 3.65, std('#7a4fd0', { roughness: 0.4 }));
  for (let k = 0; k < 4; k++) { const m = new GFX.Mesh(new GFX.PlaneGeometry(5.1, 3.19), screen), a = k * Math.PI / 2; m.position.set(Math.sin(a) * 2.67, 1.8, Math.cos(a) * 2.67); m.rotation.y = a; clock.add(m); }
  for (const [x, z] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) { const m = new GFX.Mesh(new GFX.CylinderGeometry(0.03, 0.03, 8, 6), steel); m.position.set(x, 7.7, z); clock.add(m); }
  {
    ug.fillStyle = '#101218'; ug.fillRect(0, 0, 512, 512);
    ug.drawImage(emblem(512, 'Star', { fill: '#ffffff', edge: '#7a4fd0' }), 56, 56, 400, 400);
    const m = new GFX.Mesh(new GFX.PlaneGeometry(5, 5), new GFX.MeshBasicMaterial({ map: texture(GFX, under), color: new GFX.Color('#bbbbbb') }));
    m.rotation.x = Math.PI / 2; m.position.y = -0.17; clock.add(m);
  }

  // ———— the judges, five of them, up where they can see and be seen
  const cloth = std('#3b2272', { name: 'table cloth', roughness: 0.9 }), trim = std('#e9c25a', { name: 'gold trim', roughness: 0.35, metalness: 0.6 }), plinth = std('#1d1a2a', { name: 'platform', roughness: 0.9 });
  const slab = (x0, y0, z0, x1, y1, z1, m) => { const s = put(new GFX.Mesh(new GFX.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m)); s.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); s.receiveShadow = true; return s; };
  const UP = 0.92, [T0, T1] = RINK.table, seatOf = (k) => T0 + (T1 - T0) * (k + 0.5) / JUDGES.length;
  slab(T0 - 0.5, 0, -HZ - 1.95, T1 + 0.5, UP, -HZ - 0.18, plinth);
  slab(T0, UP, -HZ - 0.78, T1, UP + 0.74, -HZ - 0.3, cloth); slab(T0 - 0.03, UP + 0.74, -HZ - 0.82, T1 + 0.03, UP + 0.77, -HZ - 0.26, trim);
  {
    const cv = canvasOf(2048, 128), g = cv.getContext('2d');
    g.fillStyle = '#3b2272'; g.fillRect(0, 0, 2048, 128);
    JUDGES.forEach((j, k) => words(g, j.name.toUpperCase(), 2048 * (k + 0.5) / JUDGES.length, 68, 330, 62, { fill: '#f3e6c0' }));
    const sign = put(new GFX.Mesh(new GFX.PlaneGeometry(T1 - T0, 0.3), std('#ffffff', { name: 'judges', map: texture(GFX, cv) })));
    sign.position.set(0, UP + 0.5, -HZ - 0.29);
  }
  const panel = [];
  const people2 = (who, pose, at, tint) => { const meshes = ['top', 'rest'].map((part) => { const m = new GFX.InstancedMesh(people.get(`${who} ${pose} near ${part}`), crowdMat[part], 1); color.set(tint); m.add(...at, 1, part === 'top' ? [color.r, color.g, color.b] : [1.25, 1.15, 1.1]); m.update(); m.castShadow = false; return put(m); }); return meshes; };
  JUDGES.forEach((j, k) => { panel.push({ meshes: people2(k % 2 ? 'judge' : 'dame', 'sit', [seatOf(k), UP + 0.02, -HZ - 1.15, 0], ['#8a7a9a', '#2a2c36', '#a03a5a', '#3a4a6a', '#d8d0c0'][k]), beat: k * 1.7 }); slab(seatOf(k) - 0.24, UP + 0.4, -HZ - 1.4, seatOf(k) + 0.24, UP + 0.46, -HZ - 0.94, plinth); });
  // Their cards: what each of them thought, for as long as they are held up.
  const cards = JUDGES.map((_, k) => {
    const cv = canvasOf(256, 192), g = cv.getContext('2d'), map = texture(GFX, cv), m = put(new GFX.Mesh(new GFX.PlaneGeometry(0.62, 0.465), new GFX.MeshStandardMaterial({ name: 'card', map, roughness: 0.7, emissive: new GFX.Color('#ffffff'), emissiveMap: map, emissiveIntensity: 0.35 })));
    m.position.set(seatOf(k) + 0.34, UP + 1.1, -HZ - 0.6); m.rotation.x = -0.08; m.visible = false;
    return { m, g, map, up: 0 };
  });
  let holding = false;

  // ———— the kiss and cry: a sofa, a great many flowers, and two people who will say it was a wonderful skate
  {
    const [a, b] = RINK.sofa, plush = std('#e25a94', { name: 'sofa', roughness: 0.75 }), flower = std('#f7c6da', { name: 'flowers' }), green = std('#3f7a4a', { name: 'ferns' });
    slab(a - 1, 0, HZ + 0.18, b + 1, 0.3, HZ + 2, plinth);
    slab(a, 0.3, HZ + 0.8, b, 0.72, HZ + 1.55, plush); slab(a, 0.72, HZ + 1.4, b, 1.3, HZ + 1.62, plush);
    for (const x of [a, b]) slab(x - 0.12, 0.3, HZ + 0.78, x + 0.12, 0.98, HZ + 1.6, plush);
    const petals = new GFX.InstancedMesh(new GFX.IcosahedronGeometry(0.09, 1), flower, 90), ferns = new GFX.InstancedMesh(new GFX.IcosahedronGeometry(0.16, 1), green, 60);
    for (const m of [-1, 1]) for (let k = 0; k < 45; k++) { const x = m * (b + 0.65) + rand(-0.32, 0.32), z = HZ + 1.1 + rand(-0.5, 0.5), y = 0.45 + rand(0, 0.7); petals.add(x, y + 0.08, z, 0, rand(0.6, 1.2), k % 3 ? [1, 0.75, 0.85] : [1, 1, 1]); if (k < 30) ferns.add(x, y - 0.05, z, 0, rand(0.7, 1.2)); }
    for (const m of [petals, ferns]) { m.update(); put(m); }
    people2('dame', 'sit', [a + 1, 0.32, HZ + 1.05, Math.PI], '#e8d8c0'); people2('judge', 'sit', [b - 1.2, 0.32, HZ + 1.05, Math.PI], '#4a5a7a');
    const cv = canvasOf(1024, 256), g = cv.getContext('2d'); g.fillStyle = '#f7dbe8'; g.fillRect(0, 0, 1024, 256); words(g, 'KISS & CRY', 512, 138, 900, 170, { fill: '#c23a78' });
    const back = put(new GFX.Mesh(new GFX.PlaneGeometry(b - a + 2, 1.7), std('#ffffff', { name: 'backdrop', map: texture(GFX, cv), side: GFX.DoubleSide }))); back.position.set(0, 1.95, HZ + 1.75); back.rotation.y = Math.PI;
  }

  // ———— flashes in the dark
  const flashes = new GFX.InstancedMesh(new GFX.IcosahedronGeometry(0.11, 1), new GFX.MeshBasicMaterial({ name: 'flash', color: new GFX.Color('#ffffff'), toneMapped: false }), 14);
  for (let k = 0; k < 14; k++) flashes.add(0, -5, 0, 0, 0.001);
  flashes.update(); flashes.frustumCulled = false; put(flashes);
  const flashing = Array.from({ length: 14 }, () => ({ left: 0 }));
  const allFans = groups.flatMap((g) => g.fans);

  let noise = 0.2, want = 0.2, ribbonText = '', time = 0, shown = '';
  function paintRibbon(text) {
    rg.fillStyle = '#120a26'; rg.fillRect(0, 0, 2048, 64);
    rg.fillStyle = '#e0407a'; rg.fillRect(0, 0, 2048, 5); rg.fillRect(0, 59, 2048, 5);
    const n = Math.max(1, Math.round(9 / Math.max(3, text.length / 3)));
    for (let k = 0; k < n; k++) words(rg, text, 2048 * (k + 0.5) / n, 35, 2048 / n - 120, 50, { fill: k % 2 ? '#ffc2dc' : '#ffffff' });
    ribbonMap.needsUpdate = true;
  }
  const barn = {
    root, clock,
    /** How worked up they are, 0 to 1: how many are on their feet. */
    excite(v) { want = v; },
    /** At once, on a big hit: more of them up, for a while. */
    pop(v) { noise = Math.min(1, noise + v); },
    get noise() { return noise; },
    ribbon(text) { if (text !== ribbonText) { ribbonText = text; paintRibbon(text); } },
    /** The clock: `home` and `away` ({ name, wins, color, health 0..1 }), `time` as text, `period` as text. */
    board({ home, away, time: t, period }) {
      const key = JSON.stringify([home, away, t, period]);
      if (key === shown) return;
      shown = key;
      const g = fg;
      g.fillStyle = '#07080b'; g.fillRect(0, 0, 1024, 640);
      for (const [x, who] of [[0, home], [512, away]]) {
        g.fillStyle = who.color; g.fillRect(x + 18, 22, 476, 92);
        words(g, who.name.toUpperCase(), x + 256, 70, 440, 76, { fill: who.ink ?? '#fff' });
        words(g, String(who.wins), x + 256, 262, 400, 230, { fill: '#ffd23a' });
        g.fillStyle = '#24262e'; g.fillRect(x + 40, 402, 432, 34); g.fillStyle = who.health > 0.3 ? '#8fd0ff' : '#ff4a7a'; g.fillRect(x + 40, 402, 432 * Math.max(0, who.health), 34);
      }
      g.fillStyle = '#0f1116'; g.fillRect(292, 462, 440, 152);
      words(g, t, 512, 545, 420, 150, { fill: '#ff5a3a', face: '"Courier New", monospace', weight: 'bold' });
      words(g, period, 150, 540, 250, 60, { fill: '#cfd6de' }); words(g, 'FIGURE H8', 874, 540, 250, 60, { fill: '#cfd6de' });
      faceMap.needsUpdate = true;
    },
    /** The judges put up their cards, one after another: `list` of { technical, artistic }, and `tint`, whose they are. Null puts them down. */
    cards(list, tint = '#5a2fa8') {
      holding = Boolean(list);
      if (list) cards.forEach((c, k) => { const { g } = c; g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 192); g.fillStyle = tint; g.fillRect(0, 0, 256, 22); g.fillStyle = '#d9d2e6'; g.fillRect(24, 104, 208, 4); words(g, list[k].technical.toFixed(1), 128, 66, 200, 80, { fill: '#17131f' }); words(g, list[k].artistic.toFixed(1), 128, 152, 200, 80, { fill: '#17131f' }); c.map.needsUpdate = true; c.up = -0.35 - k * 0.22; });
    },
    /** Once a frame. `eye` is where the camera is: a block it is in the middle of is not drawn. */
    update(dt, eye, camera) {
      view.aim(camera);
      time += dt;
      noise += (want - noise) * (1 - Math.exp(-dt * (noise > want ? 0.5 : 2)));
      const outside = Math.abs(eye.x) > HX - 0.5 || Math.abs(eye.z) > HZ - 0.5;
      for (const g of groups) {
        const d = Math.hypot(g.x - eye.x, g.z - eye.z);
        g.block.visible = !(outside && d < 24 && (g.name === 'lower' || eye.y > 5));
        if (!g.block.visible) continue;
        for (const p of g.parts) {
          // A big hit raises the sound immediately. Let sections get to their feet at different speeds.
          p.energy += (noise - p.energy) * (1 - Math.exp(-dt * p.response));
          const edge = p.energy * p.energy * 1.05;
          let lo = 0, hi = p.fans.length;
          while (lo < hi) { const m = (lo + hi) >> 1; if (p.fans[m].keen < edge) lo = m + 1; else hi = m; }
          const up = view.count(p.fans, lo, true), seated = view.count(p.fans, lo, false);
          for (const m of p.up) { m.count = up; m.visible = up > 0; m.position.y = Math.max(0, Math.sin(time * p.pace + p.beat)) * 0.075 * p.energy; }
          for (const m of p.sit) { m.count = seated; m.visible = m.count > 0; m.position.y = 0.012 * Math.sin(time * 2.1 + p.beat); }
        }
      }
      for (const j of panel) for (const m of j.meshes) m.position.y = 0.006 * Math.sin(time * 1.6 + j.beat);
      for (const c of cards) { c.up = holding ? Math.min(1, c.up + dt * 3.4) : Math.min(c.up, 1) - dt * 4; const k = Math.max(0, c.up); c.m.visible = k > 0.02; c.m.position.y = UP + 0.62 + 0.5 * k * (2 - k); c.up = Math.max(holding ? -9 : 0, c.up); }
      ribbonMap.offset.x = (time * 0.03) % 1;
      let changed = false;
      flashing.forEach((f, k) => {
        if (f.left > 0) { f.left -= dt; if (f.left <= 0) { flashes.setInstance(k, 0, -5, 0, 0, 0.001); changed = true; } }
        else if (Math.random() < dt * noise * 0.9) { const a = allFans[Math.floor(Math.random() * allFans.length)].at; flashes.setInstance(k, a[0], a[1] + 1.35, a[2], 0, 1); f.left = 0.07; changed = true; }
      });
      if (changed) flashes.instancePlace.needsUpdate = flashes.instanceLook.needsUpdate = true;
    },
  };
  barn.ribbon('FIGURE H8');
  barn.board({ home: { name: 'HOME', wins: 0, color: '#5a2fa8', health: 1 }, away: { name: 'AWAY', wins: 0, color: '#c23a78', health: 1 }, time: '5:00', period: '1ST' });
  return barn;
}
export { DISPLAY };
