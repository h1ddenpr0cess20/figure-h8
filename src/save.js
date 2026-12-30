/**
 * What is kept: roses (the money), the finishers bought with them, how many Grand Prix have been won and by whom, and the
 * settings. One browser save slot (the engine's storage.js), checked on the way in, so an old or broken one never stops the game.
 */
import { saveSlot } from 'madness-engine/storage';
import { FINISHERS } from './moves.js';
import { CAST } from './cast.js';

const slot = saveSlot('figure-h8.v1');

/** Roses for each result, thrown on the ice and swept up by children. */
export const PAY = Object.freeze({ period: 5, lost: 2, win: 20, clean: 10, finisher: 10, trick: 2, spiral: 3, crown: 5, season: 120, wave: 10, versus: 5 });
export const GRAPHICS = Object.freeze({
  low: { name: 'Low', pixelRatio: 1, crowd: 0.45, mirror: false },
  medium: { name: 'Medium', pixelRatio: 1.25, crowd: 0.8, mirror: true },
  high: { name: 'High', pixelRatio: 2, crowd: 1, mirror: true },
});
export const DIFFICULTIES = Object.freeze({
  novice: { name: 'Novice', react: 0.24, aggression: 0.55, guard: 0.35, toll: 0.75, pay: 0.75 },
  senior: { name: 'Senior', react: 0.15, aggression: 0.85, guard: 0.7, toll: 1, pay: 1 },
  vicious: { name: 'Vicious', react: 0.09, aggression: 1.15, guard: 1.05, toll: 1.15, pay: 1.5 },
});
export const TIMES = Object.freeze([30, 60, 90, 0]);

export function freshSave() {
  return {
    roses: 0, finishers: FINISHERS.filter((f) => !f.cost).map((f) => f.id), finisher: 'toepick', fighter: 'kowalczyk',
    titles: 0, champions: [], best: 0, record: { wins: 0, losses: 0, finishers: 0, tricks: 0 },
    settings: { difficulty: 'senior', rounds: 2, time: 60, music: 0.55, sfx: 0.9, announcer: 0.8, sequins: true, shake: true, graphics: 'medium' },
  };
}

/** `raw`, whatever was in the slot, made safe: what is missing or makes no sense is a fresh save's. */
export function checkSave(raw) {
  const base = freshSave();
  if (!raw || typeof raw !== 'object') return base;
  const count = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0), ids = FINISHERS.map((f) => f.id), cast = CAST.map((c) => c.id);
  const out = {
    ...base,
    roses: count(raw.roses), titles: count(raw.titles), best: count(raw.best),
    finishers: [...new Set([...base.finishers, ...(Array.isArray(raw.finishers) ? raw.finishers.filter((f) => ids.includes(f)) : [])])],
    fighter: cast.includes(raw.fighter) ? raw.fighter : base.fighter,
    champions: Array.isArray(raw.champions) ? [...new Set(raw.champions.filter((c) => cast.includes(c)))] : [],
    record: Object.fromEntries(Object.keys(base.record).map((k) => [k, count(raw.record?.[k])])),
    settings: { ...base.settings, ...Object.fromEntries(Object.entries(raw.settings ?? {}).filter(([k, v]) => k in base.settings && typeof v === typeof base.settings[k])) },
  };
  out.finisher = out.finishers.includes(raw.finisher) ? raw.finisher : 'toepick';
  const s = out.settings;
  if (!Object.hasOwn(DIFFICULTIES, s.difficulty)) s.difficulty = base.settings.difficulty;
  if (!Object.hasOwn(GRAPHICS, s.graphics)) s.graphics = base.settings.graphics;
  if (!TIMES.includes(s.time)) s.time = base.settings.time;
  s.rounds = Math.min(3, Math.max(1, Math.round(s.rounds) || 2));
  for (const k of ['music', 'sfx', 'announcer']) s[k] = Number.isFinite(s[k]) ? Math.min(1, Math.max(0, s[k])) : base.settings[k];
  return out;
}
export const loadSave = () => checkSave(slot.read());
export const writeSave = (save) => slot.write(save);

/** Buys a finisher, if it can be paid for. */
export function buy(save, finisher) {
  if (save.finishers.includes(finisher.id)) return true;
  if (save.roses < finisher.cost) return false;
  save.roses -= finisher.cost;
  save.finishers.push(finisher.id);
  return true;
}
