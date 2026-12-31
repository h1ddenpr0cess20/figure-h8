/**
 * Figure H8: the arena, the screens, and the bout.
 *
 *     npm install && npm run dev
 *
 * `?renderer=webgl` forces WebGL 2; `?lowres` draws one pixel to a CSS pixel.
 */
import '@fontsource/limelight/latin-400.css';
import '@fontsource/barlow-condensed/latin-500.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-800.css';
import '@fontsource/barlow-condensed/latin-800-italic.css';

import * as GFX from 'madness-engine/gfx';
import { createStage } from 'madness-engine/stage';

import { createPace } from './pace.js';
import { createBarn } from './barn.js';
import { createBody } from './body.js';
import { FIGHT_VIEW, createCamera } from './camera.js';
import { CAST, castById, isUnlocked, words } from './cast.js';
import { connectedPads, createKeysPlayer, createPadPlayer, createPlayerOne, livePads } from './controls.js';
import { createBrain } from './ai.js';
import { NONE, createFighter } from './fighter.js';
import { createFx } from './fx.js';
import { PERIODS, createHud } from './hud.js';
import { dress, setPicture } from './light.js';
import { createMatch } from './match.js';
import { FINISHERS, MOVES, TRICKS, finisherById } from './moves.js';
import { createRink } from './rink.js';
import { createRoster } from './roster.js';
import { DIFFICULTIES, GRAPHICS, PAY, loadSave, writeSave } from './save.js';
import { createSound } from './sound.js';
import { esc } from './ui.js';
import { link, pairOf, unlink } from './skater.js';
import * as S from './screens.js';

const params = new URLSearchParams(location.search), el = (id) => document.getElementById(id);
const host = el('game'), loading = el('loading'), menuRoot = el('menu'), lacing = el('lacing');
const touch = matchMedia?.('(pointer: coarse)').matches ?? false;
const save = loadSave(), graphics = () => GRAPHICS[save.settings.graphics];

// (The boards and the ice are painted with them.)
await Promise.all(['40px Limelight', ...[500, 600, 700, 800].map((w) => `${w} 40px "Barlow Condensed"`), 'italic 800 40px "Barlow Condensed"'].map((f) => document.fonts.load(f))).catch(() => {});

let stage;
try {
  stage = await createStage(host, { view: FIGHT_VIEW.createView(), label: 'figure h8', pixelRatio: params.has('lowres') ? 1 : graphics().pixelRatio, ...dress.stage });
} catch (err) {
  loading.classList.add('error');
  loading.querySelector('p').textContent = `This browser can’t draw the game. It needs WebGPU or WebGL 2. (${err.message})`;
  throw err;
}
dress(GFX, stage);
const cam = createCamera(stage), sound = createSound(save.settings), hud = createHud();
const rink = createRink(GFX, stage.scene), fx = createFx(GFX, stage.scene, { mirror: rink.mirror });
// (The skaters hang upside down under the ice by themselves.)
const roster = createRoster(GFX, stage.scene);
const barn = await createBarn(GFX, stage.scene, { full: graphics().crowd });
const v3 = new GFX.Vector3();

for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => sound.wake());
addEventListener('keydown', (e) => { if (e.code === 'Tab') e.preventDefault(); });

// ———————————————————————————————————————————————— who is playing

function toScreen(x, y, z) { v3.set(x, y, z).project(stage.camera); return { x: (v3.x * 0.5 + 0.5) * host.clientWidth, y: (0.5 - v3.y * 0.5) * host.clientHeight, behind: v3.z > 1 }; }
const p1 = createPlayerOne(host, { anchor: () => (touch && fight && fight.sides[0].control === 'p1' ? toScreen(fight.fighters[0].x, 1, fight.fighters[0].z) : null) });
/** Versus: every keyboard and pad steers the picking, and the one that picks a skater is that player's. Both on one keyboard get half each. */
let vs = null;
function versusStart() { versusEnd(); vs = { devices: new Map([['keys', createKeysPlayer('whole')]]), one: null, two: null, oneFrom: null, from: null, split: false }; }
function versusUnpick() { if (!vs) return; if (vs.split) { vs.one.dispose(); vs.two.dispose(); } vs.one = vs.two = null; vs.split = false; }
function versusEnd() { if (!vs) return; versusUnpick(); for (const d of vs.devices.values()) d.dispose?.(); vs = null; }
function versusPoll(dt, yaw) {
  if (!vs) return;
  const pads = connectedPads();
  for (const i of pads) if (!vs.devices.has(i)) vs.devices.set(i, createPadPlayer(i));
  for (const [k, d] of vs.devices) if (k !== 'keys' && !pads.includes(k) && d !== vs.one && d !== vs.two) vs.devices.delete(k);
  for (const d of new Set([...vs.devices.values(), vs.one, vs.two])) d?.poll(dt, yaw);
}
/** What picked player two is theirs; if one of them picked for both, player two gets whatever else there is. */
function versusClaim() {
  const live = livePads(), one = vs.oneFrom, pads = [...vs.devices.values()].filter((d) => live.includes(d.index));
  let two = vs.from ?? vs.devices.get('keys');
  if (two === one) two = pads.find((d) => d !== one) ?? (one.keys ? null : vs.devices.get('keys'));
  if (two) Object.assign(vs, { one, two, split: false }); else Object.assign(vs, { one: createKeysPlayer('left'), two: createKeysPlayer('right'), split: true });
}
for (const b of document.querySelectorAll('#touch [data-press]')) b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); sound.wake(); p1.press(b.dataset.press); });
document.querySelector('#back').addEventListener('click', () => p1.press('back'));
for (const b of document.querySelectorAll('#touch [data-hold]')) {
  const on = (held) => (e) => { e.preventDefault(); e.stopPropagation(); p1.hold(b.dataset.hold, held); b.classList.toggle('held', held); };
  b.addEventListener('pointerdown', on(true));
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, on(false));
}

// ———————————————————————————————————————————————— screens

let screen = null;
function open(s) {
  screen = s;
  menuRoot.innerHTML = '';
  if (s) menuRoot.append(s.el);
  menuRoot.className = s ? `on${s.dim ? ' dim' : ''}${s.bare ? ' bare' : ''}` : '';
}
const game = {
  save, sound, touch, lastMain: 0, open, pads: livePads,
  persist: () => writeSave(save),
  label(action, player = 'p1') { if (vs?.two) return (player === 'p2' ? vs.two : vs.one).label(action); return (touch && !livePads().length && document.querySelector(`#touch [data-press="${action}"], #touch [data-hold="${action}"]`)?.textContent) || p1.label(action); },
  applySettings() {
    const s = save.settings, g = graphics();
    setPicture(stage.renderer, s.graphics);
    sound.setVolume('music', s.music); sound.setVolume('sfx', s.sfx); sound.announcer.setVolume(s.announcer);
    fx.shine(s.sequins); rink.reflect(g.mirror);
    const ratio = params.has('lowres') ? 1 : Math.min(globalThis.devicePixelRatio || 1, g.pixelRatio);
    if (stage.renderer.getPixelRatio() !== ratio) stage.renderer.setPixelRatio(ratio);
  },
  title() { home(); open(S.titleScreen(game)); },
  mainMenu() { home(); open(S.mainMenu(game)); },
  options() { open(S.optionsScreen(game, () => game.mainMenu())); },
  howTo() { open(S.howTo(game, () => game.mainMenu())); },
  choreographer(back = () => game.mainMenu()) { open(S.choreographer(game, back)); },
  select,
};
function home() { versusEnd(); leaveFight(); run = null; sound.music('menu'); sound.heat(0); barn.ribbon('FIGURE H8'); barn.cards(null); front.show(castById(save.fighter)); }

/** Whoever you play stands at center ice behind the menus. */
const front = (() => {
  let entry = null, want = null, clock = 0, cut = true, was = null, since = 0;
  const api = {
    async show(def) {
      if (want === def) return;
      api.hide();
      want = def;
      const e = await roster.get(def).catch(() => null);
      if (!e) return;
      if (want !== def) { roster.release(e); return; }
      entry = e; cut = true; clock = 0; roster.show(e);
    },
    hide() { want = null; if (entry) roster.release(entry); entry = null; },
    update(dt) {
      clock += dt;
      if (entry) { const t = clock % 17, bow = want.kit.spin[0], long = TRICKS[bow].seconds, up = t > 6 && t < 6 + long, wave = t > 13.4;
        const clip = up ? 'trick' : wave ? 'win' : 'ready';
        if (clip !== was) { was = clip; since = 0; }
        since += dt;
        const now = up ? { clip: TRICKS[bow].play, t: Math.min(1, (t - 6) / long) } : wave ? { clip: 'win', time: t - 13.4 } : { clip: 'ready', time: clock };
        entry.skater.pose(since < 0.3 ? { ...now, from: 'frozen', mix: since / 0.3 } : now, [0, 0, 0.35], { cut: cut || since === dt, armed: Boolean(want.goon) && !up }); cut = false; }
      const title = screen?.bare, yaw = title ? 0.5 + clock * 0.07 : 0.16 + 0.14 * Math.sin(clock * 0.17), aside = title ? 0 : 1.15;
      cam.yaw = 0;
      cam.shot(-Math.cos(yaw) * aside, title ? 1.45 : 1.12, Math.sin(yaw) * aside, yaw, title ? 0.1 : 0.07, title ? 6.4 : 4.3, dt, clock <= dt);
    },
  };
  return api;
})();

/** Who fights whom: as many picks as the mode takes, and then the fight. */
function select(mode) {
  p1.usePad(null);
  if (mode === 'versus') versusStart(); else versusEnd();
  const two = mode === 'versus', show = (s) => { s.vs = two; open(s); }, titles = { prix: 'Grand Prix', exhibition: 'You', versus: 'Player One', warmup: 'Warm-Up Group' };
  const you = () => {
    versusUnpick();
    show(S.selectScreen(game, { title: titles[mode], startId: save.fighter, onBack: () => game.mainMenu(), note: two ? 'Player one, on the keyboard or a controller:' : '', onPick(def) {
      if (vs) vs.oneFrom = vs.from ?? vs.devices.get('keys');
      save.fighter = def.id; game.persist();
      if (mode === 'prix') startPrix(def); else if (mode === 'warmup') startWarmup(def); else foe(def);
    } }));
  };
  const foe = (def) => show(S.selectScreen(game, { title: two ? 'Player Two' : 'Your Rival', startId: game.lastFoe ?? CAST[1].id, two, player: two ? 'p2' : 'p1', onBack: you, note: two ? 'Player two, on yours:' : '', onPick(other) {
    game.lastFoe = other.id;
    if (vs) versusClaim();
    startFight({ mode, sides: [{ def, control: 'p1' }, { def: other, control: two ? 'p2' : 'cpu' }] });
  } }));
  you();
}

// ———————————————————————————————————————————————— a Grand Prix, and a warm-up

let run = null;
const shuffle = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function startPrix(def) {
  // Six of them as they come, somebody's bodyguard, and then whoever has been marking you.
  const others = shuffle(CAST.filter((c) => c !== def && !c.boss && !c.goon && isUnlocked(c, save.titles)));
  run = { mode: 'prix', def, foes: [...others.slice(0, 6), def.goon ? others[6] : castById('pipkin'), def.boss ? others[7] ?? others[0] : castById('frost')], at: 0 };
  nextBout();
}
function nextBout() {
  const last = run.at === run.foes.length - 1, foe = run.foes[run.at];
  startFight({ mode: 'prix', sides: [{ def: run.def, control: 'p1' }, { def: foe, control: 'cpu' }], next: run.foes[run.at + 1], stage: last ? 'The final' : `Bout ${run.at + 1} of ${run.foes.length}`, hard: run.at / 14 });
}
function startWarmup(def) {
  const pool = () => shuffle(CAST.filter((c) => c !== def && isUnlocked(c, save.titles)));
  run = { mode: 'warmup', def, queue: [...pool(), ...pool()], pool, down: 0, health: 1, roses: 0 };
  nextUp();
}
function nextUp() {
  if (run.queue.length < 3) run.queue.push(...run.pool());
  startFight({ mode: 'warmup', sides: [{ def: run.def, control: 'p1' }, { def: run.queue[0], control: 'cpu' }], next: run.queue[1], rounds: 1, time: 0, finale: false, stage: `${run.down} down`, hard: Math.min(0.9, run.down * 0.06), health: run.health, keepIce: run.down > 0 });
}

// ———————————————————————————————————————————————— the bout

let fight = null, paused = false, order = 0;
/** `keep`: the ice stays as they left it. */
function leaveFight(keep = false) {
  sound.announcer.stop();
  order++;
  if (fight) { unlink(...fight.bodies.map((b) => b.skater)); for (const b of fight.bodies) { b.done(); roster.release(b.entry); } barn.cards(null); }
  fight = null; paused = false; stage.shake = 0;
  hud.show(false); hud.prompt(null); hud.film(false); lacing.classList.remove('on');
  fx.clear(!keep);
}

const CROWNED = /^(Tiara|Headband)$/;
async function startFight(cfg) {
  open(null);
  front.hide();
  leaveFight(cfg.keepIce);
  const mine = order, [A, B] = cfg.sides.map((s) => s.def), rounds = cfg.rounds ?? save.settings.rounds;
  hud.stage = cfg.stage && cfg.mode === 'warmup' ? cfg.stage : null;
  hud.setup([A, B], rounds, cfg.mode === 'versus' ? ['Player one', 'Player two'] : []);
  hud.show(true); hud.film(true); hud.tale(true);
  lacing.classList.add('on');
  barn.cards(null);
  barn.ribbon(`${A.short.toUpperCase()} VS ${B.short.toUpperCase()}`);
  waiting = { t: 0 };
  let entries;
  try {
    entries = await Promise.all([roster.get(A), roster.get(B, A === B)]);
  } catch (err) { console.error('figure h8:', err); if (mine === order) { lacing.classList.remove('on'); game.mainMenu(); } return; }
  if (mine !== order) { for (const e of entries) roster.release(e); return; }
  waiting = null;
  lacing.classList.remove('on');
  const fighters = [createFighter(A), createFighter(B)], base = DIFFICULTIES[save.settings.difficulty], hard = cfg.hard ?? 0;
  const level = { ...base, react: base.react * (1 - 0.35 * hard), aggression: base.aggression * (1 + 0.3 * hard), guard: base.guard * (1 + 0.3 * hard), toll: base.toll * (1 + 0.25 * hard) };
  const sides = cfg.sides.map((s, i) => ({ ...s, brain: s.control === 'cpu' ? createBrain(fighters[i], level) : null }));
  fighters.forEach((f, i) => { f.crowned = CROWNED.test(f.def.design.gear.Headpiece ?? 'None'); if (sides[i].brain) f.toll = level.toll; });
  const bodies = fighters.map((fighter, i) => createBody(GFX, { fighter, entry: entries[i], fx, sound }));
  link(...entries.map((e) => e.skater));
  for (const e of entries) roster.show(e);
  // Her finisher is the one she bought; the rest of them, any that suits.
  const finishers = sides.map((s) => (s.control === 'cpu' ? shuffle(FINISHERS.filter((f) => !f.mercy))[0].id : save.finisher));
  fight = { cfg, sides, fighters, bodies, hitstop: 0, close: 0, over: false, tally: { tricks: 0, spirals: 0, crowns: 0 }, giftIn: 6, due: [] };
  fight.match = createMatch(fighters, { rounds, time: cfg.time ?? save.settings.time, finishers, cpu: sides.map((s) => s.control === 'cpu'), finale: cfg.finale ?? true, emit: onEvent });
  fight.match.start();
  if (cfg.health) fighters[0].health = fighters[0].maxHealth * cfg.health;
  cam.reset();
  cam.frame(fighters[0], fighters[1], 0, { jump: true });
  sound.music(['lake', 'habanera', 'mountain'][(cfg.mode === 'prix' ? run.at : Math.floor(Math.random() * 3)) % 3]);
  // The next one starts getting dressed.
  if (cfg.next) roster.get(cfg.next, cfg.next === A).then((e) => roster.release(e), () => {});
}
/** While they lace up: the empty ice, from above. */
let waiting = null;

const human = (i) => fight.sides[i].control !== 'cpu', sideOf = (f) => fight.fighters.indexOf(f), bodyOf = (f) => fight.bodies[sideOf(f)];
function pop(f, text, color) { const at = toScreen(f.x, 2.15, f.z); if (!at.behind) hud.pop(text, at.x, at.y, color); }
function shake(k) { if (save.settings.shake) stage.shake = Math.max(stage.shake, k); }
function rumble(f, strong, weak, duration) { const c = fight.sides[sideOf(f)].control; if (c === 'p1') (vs?.one ?? p1).rumble({ strong, weak, duration }); else if (c === 'p2') vs?.two?.rumble({ strong, weak, duration }); }
/** `f` after `s` seconds of this fight; a pause holds it, and leaving forgets it. */
function later(s, f) { fight?.due.push({ s, f }); }
const way = (a, b) => { const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; };

/** Sequins, off whoever was hit, from where she was hit. */
function sparkle(b, move, much) { const body = bodyOf(b); if (!body.skater.stood) return; body.shine(move?.high || !move?.heavy ? body.head(v3) : body.chest(v3), much); sound.shimmer(much); }
/** What each blow is called, when it lands like that. */
const CALLS = { slap: ['Slap!'], backhand: ['And the other cheek!'], pick: ['Toe pick!'] };
const pick = (list) => list[Math.floor(Math.random() * list.length)];

function onEvent(name, d) {
  if (!fight) return;
  sound.announcer.event(name, d);
  const { match: m, fighters, bodies, cfg } = fight;
  if (d?.a && d?.b) bodyOf(d.b).blow = way(d.a, d.b);
  switch (name) {
    case 'intro': hud.film(true); hud.tale(true); sound.chime(); if (cfg.stage && cfg.mode === 'prix') hud.banner(cfg.stage, { time: 1.6 }); barn.pop(0.2); break;
    case 'entrance': sound.leap(); later(0.9, () => { sound.land(d); sound.applause(0.7); }); if (d === fighters[0]) barn.pop(0.4); break;
    case 'ready':
      hud.film(false); hud.tale(false); hud.marks(null); barn.cards(null);
      hud.banner(cfg.mode === 'warmup' ? (run.down ? 'Next!' : 'Warm-up') : d.last ? 'Last period' : `${PERIODS[d.round - 1] ?? 'Skate-off'}${d.round < 4 ? ' period' : ''}`, { time: 1.2 });
      if (d.round > 1) { cam.frame(fighters[0], fighters[1], 0, { jump: true }); for (const b of bodies) b.skater.show(true); }
      sound.riff('period');
      break;
    case 'fight': hud.banner('Fight!', { tone: 'red', time: 0.8 }); sound.chime(); break;
    case 'swing': { const def = d.move?.def; sound.swing(def?.heavy, d); if (def && ['camelstorm', 'twizzle', 'sweep', 'illusion', 'guillotine'].includes(def.play)) sound.spin(def.seconds * 0.8); if (def?.air) sound.leap(); break; }
    case 'reach': sound.swing(false, d); break;
    case 'charge': sound.stop(0.7); fx.spray(d.x, d.z, -d.vx * 0.4, -d.vz * 0.4, 0.6); break;
    case 'dodge': case 'burst': case 'run': sound.stop(0.45); fx.spray(d.x, d.z, -d.vx * 0.3, -d.vz * 0.3, 0.45); break;
    case 'stop': sound.stop(1); fx.spray(d.x + d.vx * 0.05, d.z + d.vz * 0.05, d.vx * 0.55, d.vz * 0.55, Math.min(1.2, Math.hypot(d.vx, d.vz) / 6)); break;
    case 'perform': if (d.trick.jump) sound.leap(); else sound.spin(d.trick.seconds * 0.8); break;
    case 'trick': if (d.trick.jump) { sound.land(d.f); fx.spray(d.f.x, d.f.z, d.f.vx * 0.4, d.f.vz * 0.4, 0.5); } sound.applause(0.3 + 0.7 * Math.min(1, d.worth / 12)); pop(d.f, d.worth < 5 ? `${d.trick.name}, again` : d.trick.name, '#ffd76a'); barn.pop(0.25); if (d.f === fighters[0]) fight.tally.tricks++; break;
    case 'hit': {
      const def = d.move, slap = !def?.heavy && ['slap', 'backhand'].includes(def?.play);
      if (slap) sound.slap(d.b); else sound.punch(d.heavy || d.amount > 9, d.b);
      if (def?.heavy && def.play !== 'whack') sound.blade(0.8);
      sparkle(d.b, def, d.heavy ? 0.8 : 0.12);
      fight.hitstop = d.heavy ? 0.11 : 0.04;
      shake(d.heavy ? 0.1 : 0.03);
      if (d.counter) pop(d.b, 'Beat her to it'.replace('her', words(d.b.def).them), '#ffd76a');
      else if (d.heavy) pop(d.b, `${def.name}!`, '#ffffff');
      else if (d.showing) pop(d.b, 'Mid-pose!', '#ffd76a');
      else if (d.final && CALLS[def?.play]) pop(d.b, pick(CALLS[def.play]), '#ffffff');
      if (d.heavy) { barn.pop(0.35); if (Math.random() < 0.5) sound.gasp(); else sound.ooh(0.7); } else barn.pop(0.05);
      rumble(d.b, d.heavy ? 0.9 : 0.35, 0.5, d.heavy ? 240 : 90); rumble(d.a, 0.1, 0.35, 70);
      break;
    }
    case 'crown': bodyOf(d.b).skater.crown(); if (d.a === fighters[0]) fight.tally.crowns++; pop(d.b, 'Uncrowned!', '#ffd76a'); sound.tiara(); sound.gasp(); barn.pop(0.4); break;
    case 'block': sound.block(d.b); if (d.heavy) sound.blade(0.5); fight.hitstop = 0.025; break;
    case 'open': pop(d.b, 'Out of breath', '#9fd8ff'); break;
    case 'slip': sound.slip(); fight.hitstop = 0.06; pop(d.b, 'Not today', '#9fd8ff'); barn.pop(0.12); rumble(d.b, 0.1, 0.6, 100); break;
    case 'miss': if (d.b.state === 'dodge') pop(d.b, 'Whiff', '#c3b8dc'); break;
    case 'jumped': pop(d.b, 'Over it!', '#9fd8ff'); barn.pop(0.2); break;
    case 'ducked': pop(d.b, 'Under it!', '#9fd8ff'); barn.pop(0.2); break;
    case 'clash': { const [x, z] = [(d.a.x + d.b.x) / 2, (d.a.z + d.b.z) / 2]; sound.clash({ x, z }); fx.clash(x, 1.05, z); pop(d.a, 'Clash!', '#ffe9a8'); fight.hitstop = 0.14; shake(0.1); barn.pop(0.3); break; }
    case 'snow': sound.stop(1.2); fx.spray(d.a.x, d.a.z, d.a.vx * 0.7 + way(d.a, d.b)[0] * 5, d.a.vz * 0.7 + way(d.a, d.b)[1] * 5, 1.4); pop(d.b, 'Snowed in', '#cfe6ff'); break;
    case 'wrist': sound.grab(); break;
    case 'broke': sound.grab(); fx.spray(d.b.x, d.b.z, d.b.vx * 0.4, d.b.vz * 0.4, 0.4); pop(d.b, 'Let go of me', '#9fd8ff'); break;
    case 'thrown': sound.spin(0.4); pop(d.b, 'Death spiral', '#ffffff'); sparkle(d.b, null, 0.7); if (d.a === fighters[0]) fight.tally.spirals++; barn.pop(0.4); break;
    case 'boards': sound.boards(1, d.b); fight.hitstop = 0.09; shake(0.16); fx.spray(d.b.x, d.b.z, d.b.vx * 0.5, d.b.vz * 0.5, 0.8); barn.ribbon('INTO THE BOARDS!'); pop(d.b, 'Into the boards', '#ffd76a'); barn.pop(0.5); sound.ooh(1); rumble(d.b, 1, 0.8, 300); break;
    case 'bump': sound.boards(0.35, d.b); break;
    case 'down': later(0.4 / Math.max(0.3, m.scale), () => { sound.fall(); fx.spray(d.b.x, d.b.z, d.b.vx * 0.3, d.b.vz * 0.3, 0.7); }); if (!d.sweep && !d.lies) pop(d.b, 'Mandatory deduction', '#ffffff'); barn.pop(0.5); sound.roar(); shake(0.08); break;
    case 'ready100': sound.ready(); if (human(sideOf(d))) pop(d, 'On their feet', '#ffd76a'); break;
    case 'number': hud.banner(esc(d.def.kit.called), { tone: 'gold', time: 1.3 }); barn.pop(0.8); barn.ribbon(`${d.def.kit.called.toUpperCase()}!`); sound.roar(); sound.riff('rally'); break;
    case 'taunt': sound.taunt(); barn.pop(0.35); break;
    case 'lace': sound.gasp(); pop(d, 'My lace!', '#ffc2dc'); break;
    case 'laced': pop(d, 'Reskate allowed', '#8fd0ff'); sound.applause(0.5); break;
    case 'ko':
      sound.audio.duck({ to: 0.42, hold: 0.25, back: 0.75 });
      sound.punch(true, d.b); sound.blade(1); sound.horn(); sound.roar(); fight.hitstop = 0.16; shake(0.18); barn.pop(1); barn.ribbon('ZERO POINT ZERO!');
      sparkle(d.b, null, 1.6); rumble(d.b, 1, 1, 500);
      later(1.1, () => { if (d.b.downed) sound.fall(); });
      break;
    case 'roundKo': hud.banner('Down and out', { tone: 'red', sub: d.perfect ? 'Not a sequin out of place' : '', time: 2 }); break;
    case 'time':
      sound.horn(1.4); hud.banner('The judges’ marks', { sub: d.winner === null ? 'A tie. Nobody gets it.' : `${esc(fighters[d.winner].def.short)} takes the period`, time: 2.4 });
      hud.marks(d.marks, fighters.map((f) => f.def), d.winner); barn.cards(d.marks[d.winner ?? 0].cards, fighters[d.winner ?? 0].def.hue);
      for (let i = 0; i < 5; i++) sound.card(i);
      later(1.2, () => (d.winner === null ? sound.boo() : sound.applause(1)));
      break;
    case 'finish':
      hud.banner(m.finisher ? '' : 'Finish the program', { tone: 'red', time: 1.5 });
      if (human(d.winner)) { const who = fight.sides[d.winner].control; hud.prompt(`<kbd>${esc(game.label('heavy', who))}</kbd> ${esc(d.finisher.name)}<em><kbd>${esc(game.label('kick', who))}</kbd> Leave ${words(fighters[d.loser].def).them} the silver</em>`); }
      break;
    case 'finisher': hud.prompt(null); hud.film(true); hud.banner(esc(d.finisher.name), { tone: 'gold', time: 1.7 }); sound.heat(1); barn.pop(0.6); break;
    case 'mercy': sound.boo(); later(0.8, () => sound.sob()); break;
    case 'finisherHit': {
      if (['slap', 'backhand'].includes(d.move)) sound.slap(d.b); else { sound.punch(true, d.b); sound.blade(1); }
      fight.hitstop = d.last ? 0.2 : 0.06; shake(d.last ? 0.2 : 0.08);
      sparkle(d.b, MOVES[d.move], d.last ? 2.2 : 0.7);
      if (d.last) { m.slow = 1.3; sound.horn(3); sound.roar(); barn.pop(1); fx.spray(d.b.x, d.b.z, d.b.vx * 0.5, d.b.vz * 0.5, 1); later(1.7, () => sound.fall()); }
      break;
    }
    case 'done': {
      hud.film(false); hud.prompt(null);
      if (cfg.mode === 'warmup') { hud.banner(d.winner === 0 ? 'Next!' : 'Clear the ice', { tone: d.winner === 0 ? 'gold' : 'red', time: 1.6 }); if (d.winner === 0) flowers(fighters[0], 3); break; }
      if (cfg.mode === 'versus' || d.winner === 0) sound.riff('win', 0.3); else sound.riff('lose', 0.3);
      flowers(fighters[d.winner], 20); sound.applause(1.6); later(1.4, () => sound.sob());
      barn.ribbon(`${fighters[d.winner].def.short.toUpperCase()} WINS THE GOLD!`);
      break;
    }
    case 'over': fight.over = true; results(d.winner); break;
    default: break;
  }
}
/** Down out of the seats, all round the winner: roses mostly, and a bear or two from whoever brought one. */
function flowers(f, n) {
  const kinds = ['rose', 'rose', 'bear0', 'bouquet', 'rose', 'bear1', 'rose', 'bouquet', 'bear2'];
  for (let i = 0; i < n; i++) later(0.35 + i * 0.17 + Math.random() * 0.15, () => {
    const kind = kinds[i % kinds.length], gift = fx.gift(kind), side = i % 3 ? (Math.cos(stage.view.yaw) > 0 ? -1 : 1) : (Math.cos(stage.view.yaw) > 0 ? 1 : -1), T = 1.35 + Math.random() * 0.3, a = Math.random() * 7, r = 0.9 + Math.random() * 1.7;
    const from = [f.x + (Math.random() - 0.5) * 12, 5.2, side * 16], to = [f.x + r * Math.cos(a), f.z + r * Math.sin(a)];
    gift.group.position.set(...from);
    fx.toss(gift, [(to[0] - from[0]) / T, (4.9 * T * T - from[1]) / T, (to[1] - from[2]) / T], [Math.random() * 9, Math.random() * 6, Math.random() * 8], { bounce: 0.14, grip: 0.4, kind });
    if (kind.startsWith('bear')) later(T, () => sound.plush());
  });
}
/** What it was worth, and what is next. */
function results(winner) {
  const { cfg, match, fighters, tally } = fight, { mode } = cfg, won = winner === 0, lines = [], news = [], options = [], pay = DIFFICULTIES[save.settings.difficulty].pay;
  const add = (what, n) => { if (n) lines.push([what, Math.max(1, Math.round(n * pay))]); };
  const count = (w) => match.results.filter((r) => r.winner === w).length, times = (n, what) => (n > 1 ? `${what} (${n})` : what), home = { label: 'Main menu', pick: () => game.mainMenu() };
  if (mode === 'warmup') {
    add('One fewer', won ? PAY.wave : 0);
    const earned = lines.reduce((s, [, n]) => s + n, 0) + tally.tricks * PAY.trick + tally.crowns * PAY.crown;
    run.roses += earned;
    if (won) {
      run.down++; run.queue.shift();
      run.health = Math.min(1, fighters[0].health / fighters[0].maxHealth + 0.38);
      nextUp();
      return;
    }
    save.roses += run.roses;
    const best = run.down > save.best;
    save.best = Math.max(save.best, run.down);
    game.persist();
    if (best) news.push('That’s your best yet.');
    const can = S.affordable(save); if (can) news.push(can);
    const { def, roses, down } = run;
    show({ title: `${down} down`, tone: best ? 'gold' : '', lines: [[`Left on the ice (${down})`, roses]], total: roses, options: [{ label: 'Again', pick: () => startWarmup(def) }, home] });
    return;
  }
  if (mode === 'versus') lines.push(['Bad blood, both of you', PAY.versus]);
  else {
    add(times(count(0), 'Periods won'), count(0) * PAY.period); add(times(count(1), 'Good sportsmanship'), count(1) * PAY.lost);
    add(times(tally.tricks, 'Jumps and spins'), tally.tricks * PAY.trick); add(times(tally.spirals, 'Pairs skating'), tally.spirals * PAY.spiral); add(times(tally.crowns, 'Tiaras, dislodged'), tally.crowns * PAY.crown);
    if (won) {
      add('The gold', PAY.win);
      add('A clean program', match.results.some((r) => r.winner === 0 && r.perfect) ? PAY.clean : 0);
      if (match.finisher && !match.finisher.mercy) { add(match.finisher.name, PAY.finisher); save.record.finishers++; }
    }
    save.record[won ? 'wins' : 'losses']++; save.record.tricks += tally.tricks;
  }
  let title = mode === 'versus' ? `${fighters[winner].def.short} wins` : won ? 'Gold' : 'Silver', tone = won || mode === 'versus' ? 'gold' : 'bad';
  if (mode === 'prix') {
    if (won && ++run.at >= run.foes.length) {
      add('The whole Grand Prix', PAY.season);
      const before = save.titles++;
      if (!save.champions.includes(run.def.id)) save.champions.push(run.def.id);
      title = 'Champions!';
      for (const c of CAST) if ((c.unlock ?? 0) > before && c.unlock <= save.titles) news.push(`${c.name} has entered.`);
      options.push(home);
    } else options.push(won ? { label: `Next: ${run.foes[run.at].short}`, pick: nextBout } : { label: 'Skate it again', pick: nextBout }, { label: 'The Choreographer', pick: () => game.choreographer(() => open(shown)) }, { label: 'Withdraw', pick: () => game.mainMenu() });
  } else options.push({ label: 'Rematch', pick: () => startFight(cfg) }, { label: 'Change skaters', pick: () => { leaveFight(); select(mode); } }, home);
  const total = lines.reduce((s, [, n]) => s + n, 0);
  save.roses += total;
  game.persist();
  const can = S.affordable(save); if (can) news.push(can);
  const shown = show({ title, tone, lines, total, news, options });
}
function show(o) { hud.show(false); const s = S.resultsScreen(game, o); open(s); return s; }

function pause() {
  if (!fight || fight.over || paused) return;
  paused = true;
  sound.announcer.stop();
  sound.heat(0.1);
  const resume = () => { paused = false; open(null); };
  open(S.pauseScreen(game, { onResume: resume, onRestart: run ? null : () => startFight(fight.cfg), onQuit: () => game.mainMenu() }));
}
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

// ———————————————————————————————————————————————— the loop

const perf = { ms: 0 };
/** What can be read on a color. */
const INK = (hex) => { const c = new GFX.Color(hex); return 0.3 * c.r + 0.6 * c.g + 0.1 * c.b > 0.35 ? '#17102c' : '#ffffff'; };
let boardIn = 0;
function step(dt) {
  const yaw = stage.view.yaw;
  p1.poll(dt, yaw); livePads(); versusPoll(dt, yaw);
  if (p1.has('mute')) sound.toggleMute();
  let took = false;
  if (screen) {
    took = true;
    // (A press that opens another screen is spent on it.)
    const shown = screen, still = () => screen === shown;
    if (vs && screen.vs) {
      for (const d of vs.devices.values()) {
        vs.from = d;
        for (const n of d.nav) if (still()) screen.nav(n);
        for (const p of d.presses) if (!still() || screen.press(p)) break;
        if (!still()) break;
      }
      if (vs) vs.from = null;
      if (still() && p1.has('back')) screen.press('back');
    } else { for (const n of p1.nav) if (still()) screen.nav(n); for (const p of p1.presses) if (!still() || screen.press(p)) break; }
  }
  const p0 = performance.now();
  if (fight) stepFight(dt, took);
  else if (waiting) { waiting.t += dt; cam.shot(0, 1.4, 0, -0.5 + waiting.t * 0.12, 0.3, 15, dt, waiting.t <= dt); fx.update(dt); sound.crowd(0.35); barn.excite(0.35); if (p1.has('back')) game.mainMenu(); }
  else { front.update(dt); fx.update(dt); sound.crowd(0.16); barn.excite(0.18); }
  rink.look(stage.view.pitch);
  stage.look();
  sound.audio.listen(stage.camera, dt);
  barn.update(dt, stage.camera.position, stage.camera);
  stage.shake *= Math.exp(-dt * 13);
  perf.ms += (performance.now() - p0 - perf.ms) * 0.05;
}

function stepFight(dt, took) {
  const { match: m, fighters, bodies, sides } = fight;
  if (!took && !paused && ['pause', 'moves'].some((k) => p1.has(k) || vs?.one?.has(k) || vs?.two?.has(k))) { pause(); return; }
  if (p1.has('home')) cam.reset();
  if (!paused) {
    // Only freeze the part of this frame that the impact actually covers.
    const stopped = Math.min(dt, fight.hitstop);
    fight.hitstop -= stopped;
    const elapsed = dt - stopped * 0.95;
    const told = sides.map((s, i) => (fight.over ? NONE : s.control === 'p1' ? (vs?.one ?? p1).intent() : s.control === 'p2' ? vs?.two?.intent() ?? NONE : s.brain(elapsed * m.scale, fighters[1 - i], m)));
    const g = m.update(elapsed, told);
    if (!fight) return;
    sound.announcer.update(m);
    for (const d of [...fight.due]) if ((d.s -= dt) <= 0) { fight.due.splice(fight.due.indexOf(d), 1); d.f(); }
    // Within reach of each other they are posed as one, so nothing of either is in the other. (In a death spiral, hand in
    // hand and no more; let go, each is on her own.)
    const pair = !m.spiral?.let && Math.hypot(fighters[0].x - fighters[1].x, fighters[0].z - fighters[1].z) < 2.6 ? pairOf() : null;
    bodies.forEach((b, i) => b.update(g, bodies[1 - i], { real: dt, pair, first: !i }));
    // The winner turns to where she is being watched from.
    if (m.phase === 'over') { const f = fighters[m.winner], e = stage.camera.position, want = Math.atan2(e.x - f.x, e.z - f.z) - f.yaw; f.yaw += Math.atan2(Math.sin(want), Math.cos(want)) * (1 - Math.exp(-g * 5)); }
    fx.update(g);
    if (fight.ribbonAt !== m.phase) { fight.ribbonAt = m.phase; if (m.phase === 'fight') barn.ribbon(m.clock > 0 && m.clock <= 15 ? 'LAST 15 SECONDS' : 'SKATE CLEAN. OR DON’T.'); }
    // The noise goes with the fight: how close it is to over, and how lately anybody was hit.
    const low = Math.min(...fighters.map((f) => f.health / f.maxHealth)), hot = Math.max(...fighters.map((f) => f.heat)) / 100, going = m.phase === 'fight';
    const v = going ? 0.36 + 0.26 * (1 - low) + 0.22 * hot : m.phase === 'intro' ? 0.5 : ['finish', 'end', 'over'].includes(m.phase) ? 0.95 : 0.6;
    barn.excite(v); sound.crowd(Math.max(v, barn.noise));
    sound.heat(['finish', 'end', 'over'].includes(m.phase) ? 1 : m.phase === 'intro' ? 0.1 : 0.34 + 0.4 * (1 - low) + 0.2 * hot);
    fight.giftIn -= dt;
    if (going && fight.giftIn < 0) { fight.giftIn = 9 + Math.random() * 10; const f = fighters[hot * 100 === fighters[1].heat ? 1 : 0]; if (f.heat > 45) flowers(f, 1); }
    hud.update(m, dt, sides.map((s) => (s.control === 'cpu' ? null : game.label('art', s.control))));
  }
  boardIn -= dt;
  if (boardIn < 0) {
    boardIn = 0.25;
    const t = Math.ceil(m.clock), line = (f, i) => ({ name: f.def.short, wins: m.wins[i], color: f.def.hue, ink: INK(f.def.hue), health: Math.round(f.health / f.maxHealth * 20) / 20 });
    barn.board({ home: line(fighters[0], 0), away: line(fighters[1], 1), time: m.timed ? `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` : '–:––', period: (PERIODS[m.round - 1] ?? 'SKATE-OFF').toUpperCase().slice(0, 9) });
  }
  const [a, b] = fighters;
  cam.steer(p1.view(dt));
  if (m.phase === 'intro' && !paused) {
    // Round the front of them as they come together, low.
    const t = Math.min(1, m.t / 3.7), e = t * t * (3 - 2 * t);
    cam.shot((a.x + b.x) / 2, 1.2 - 0.08 * e, 0, 0.95 * (1 - e), 0.1 + 0.05 * e, 8.6 - 4.1 * e, dt, m.t <= dt * 1.5);
  } else {
    const near = ['finish', 'end'].includes(m.phase) ? 1 : m.phase === 'over' ? 0 : m.phase === 'ko' ? 0.4 : m.spiral ? 0.35 : 0;
    fight.close += (near - fight.close) * (1 - Math.exp(-dt * 2.4));
    cam.frame(a, b, dt, { close: fight.close });
  }
}

// ———————————————————————————————————————————————— go

game.applySettings();
front.show(castById(save.fighter));
sound.music('menu');
open(S.titleScreen(game));
{
  const pace = createPace();
  document.addEventListener('visibilitychange', pace.reset);
  stage.renderer.setAnimationLoop((now) => {
    if (!pace.due(now)) return;
    const dt = pace.delta(now);
    if (globalThis.figureh8?.held) return;
    step(dt);
    stage.render();
  });
}
loading.classList.add('hidden');
setTimeout(() => loading.remove(), 700);

/** For tests and the curious. */
globalThis.figureh8 = { game, stage, perf, save, roster, front, rink, barn, fx, cam, startFight, castById, finisherById, step, held: false,
  /** Stops the clock and plays `seconds` by hand, with nothing drawn until the end of them. */
  async advance(seconds, until = () => false) {
    this.held = true;
    for (let t = 0; t < seconds && !until(this); t += 1 / 60) { step(1 / 60); await new Promise((r) => setTimeout(r, 4)); }
    await new Promise((r) => setTimeout(r, 120));
    step(1e-6); stage.render();
  },
   get fight() { return fight; }, get screen() { return screen; } };
