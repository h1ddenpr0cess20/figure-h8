/**
 * The judges: five of them, out of six, twice over. Technical merit is what a skater did to the other one; artistic
 * impression is how it looked. A period that runs out of clock goes to the higher total. Nothing here draws.
 */
export const JUDGES = Object.freeze([
  { name: 'Pembrook', leans: 0.1, says: 'Lovely posture throughout the assault.' },
  { name: 'Dell’Acqua', leans: 0.05, says: 'I wept. Then I ducked.' },
  { name: 'Voss', leans: -0.25, says: 'I have seen better violence at a wedding.' },
  { name: 'Okonedo', leans: 0, says: 'The rotation was full. So was the hospital.' },
  { name: 'Lindqvist', leans: -0.05, says: 'Zzz.' },
].map(Object.freeze));

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const tenth = (v) => Math.round(v * 10) / 10;

/** What a skater's marks are made of: `dealt`, the share of the other's health she has taken; `style`, what she has shown them. */
export function merit(f, foe) {
  const dealt = clamp(1 - foe.health / foe.maxHealth, 0, 1);
  return { technical: 3.7 + 2.3 * dealt ** 0.75, artistic: 4 + 2 * (1 - Math.exp(-f.style / 55)) };
}
/** Five pairs of marks for `f`, and what they come to. `random` is how the judges slept. */
export function mark(f, foe, random = Math.random) {
  const m = merit(f, foe), cards = JUDGES.map((j) => { const of = (v, more) => tenth(clamp(v + j.leans + more + (random() - 0.5) * 0.2, 0, 6)); return { technical: of(m.technical, 0), artistic: of(m.artistic, f.def.marks ?? 0) }; });
  return { cards, technical: tenth(cards.reduce((s, c) => s + c.technical, 0)), artistic: tenth(cards.reduce((s, c) => s + c.artistic, 0)), total: tenth(cards.reduce((s, c) => s + c.technical + c.artistic, 0)) };
}
