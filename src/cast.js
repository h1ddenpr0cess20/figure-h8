/**
 * The skaters: who they are, how they fight, and what they wear (the engine's figure skater's choices, people/figure-skater).
 * All of them, their clubs, and their judges are made up. `speed`, `power`, `chin`, `lungs` and `weight` are about 1; `style`
 * leans the computer's choices when it plays them (ai.js); `marks` is what the judges think of them before they have skated.
 * `kit` is what only they do: `ender`, the third in a row; `stand`, the big one with nothing pressed; `fast`, the one at
 * speed; `number`, the big number, and what they call it; `jump` and `spin`, what the judges are shown.
 */
const build = (Muscle, Mass, Height, more = {}) => ({ Muscle, Mass, Height, ...more });
const hex = (n) => Math.round(n).toString(16).padStart(2, '0');
/** The color of nude cloth on `skin`: the skin's own is laid over a picture of skin, and cloth has none. */
export const nude = (skin) => { const n = parseInt(skin.slice(1), 16); return `#${hex((n >> 16) * 0.8)}${hex(((n >> 8) & 255) * 0.61)}${hex((n & 255) * 0.49)}`; };
const colors = (Skin, Hair, Costume, Skirt, Lining, Trim, more = {}) => ({ Skin, Hair, Costume, Skirt, Lining, Trim, Crystals: '#f6fbff', Mesh: nude(Skin), Tights: nude(Skin), Gloves: Costume, Skates: '#f7f5f0', Soles: '#8a5a34', Laces: '#fbfaf7', ...more });
const kit = (ender, stand, fast, number, called, jump, spin) => ({ ender, stand, fast, number, called, jump, spin });
const SHE = 'she', HE = 'he';

export const CAST = Object.freeze([
  { id: 'kowalczyk', name: 'Dixie Kowalczyk', short: 'Dixie', title: 'The Blue-Collar Axel', from: 'Rust Belt SC', hue: '#ff6a2a', they: SHE, taunt: 'lace', marks: -0.15,
    blurb: 'Drives a forklift nights. Sewed her own costume and sharpened her own blades, one of them further than the rules intended.',
    health: 110, speed: 1.03, power: 1.17, chin: 1.1, lungs: 0.96, weight: 1.1, style: { heavy: 1.5, fast: 1.3, trick: 0.7 }, kit: kit('headbutt', 'bladekick', 'axelkick', 'guillotine', 'Third Shift', ['axel', 'splitjump'], ['scratch', 'camel']),
    design: { figure: 'female', hairStyle: 'ponytail', eyes: 'lightblue', features: build(0.1, 0.06, 1.62, { Jaw: 0.3, Chin: 0.2, 'Brow slope': 0.25, 'Half smile': 0.6, 'Nose width': 0.2, Cheekbones: 0.15 }), gear: { Costume: 'Dress', Skirt: 'Short', Neckline: 'V-neck', Sleeves: 'Long', Crystals: 'Swirl' }, colors: colors('#ffdcc8', '#d9a35a', '#c8451a', '#e8691f', '#ffc23a', '#ffd76a', { Crystals: '#fff0c2' }) } },
  { id: 'vanalstyne', name: 'Blair Van Alstyne', short: 'Blair', title: 'The Ice Princess', from: 'Greenwich FSC', hue: '#8fc7ff', they: SHE, taunt: 'blowkiss', marks: 0.2,
    blurb: 'Has never lost a competition. Has been robbed of four. The tiara is insured, and so are you, if you signed the form.',
    health: 97, speed: 1.05, power: 0.96, chin: 0.96, lungs: 1.1, weight: 0.92, style: { cover: 1.4, trick: 1.5 }, kit: kit('highkick', 'bladekick', 'butterflykick', 'camelstorm', 'Swan Lake Effect', ['lutz', 'waltz'], ['biellmann', 'layback']),
    design: { figure: 'female', hairStyle: 'bob', eyes: 'lightblue', features: build(-0.26, -0.1, 1.68, { Jaw: -0.3, Chin: -0.1, Cheekbones: 0.5, 'Nose width': -0.3, 'Brow height': 0.4, 'Eye size': 0.25, Smile: 0.12 }), gear: { Costume: 'Dress', Skirt: 'Flared', Neckline: 'Sweetheart', Sleeves: 'Sheer', Crystals: 'Scattered', Headpiece: 'Tiara' }, colors: colors('#ffeadf', '#4a2f22', '#eef4fb', '#dcecfb', '#b7d6f3', '#ffffff') } },
  { id: 'belladonskaya', name: 'Zoya Belladonskaya', short: 'Zoya', title: 'The Black Swan', from: 'Nevsky Ice', hue: '#8a1f3c', they: SHE, taunt: 'bow', marks: 0.1,
    blurb: 'Eleven years of ballet, two of wrestling, and one that is sealed. In her Swan Lake, the lake wins.',
    health: 98, speed: 1.08, power: 1.05, chin: 0.96, lungs: 1.05, weight: 0.95, style: { heavy: 1.3, sweep: 1.4 }, kit: kit('pick', 'illusion', 'butterflykick', 'camelstorm', 'Swan Lake of Fire', ['butterfly', 'lutz'], ['camel', 'layback']),
    design: { figure: 'female', hairStyle: 'crop', eyes: 'bluegreen', features: build(-0.18, -0.12, 1.74, { Jaw: 0.1, Cheekbones: 0.55, 'Face shape': 0.25, 'Brow slope': 0.45, 'Brow height': -0.15, 'Lip volume': 0.2, 'Eye size': -0.1 }), gear: { Costume: 'Dress', Skirt: 'Petals', Neckline: 'One shoulder', Sleeves: 'Long', Crystals: 'Edged', Headpiece: 'Headband', Steel: 'Black' }, colors: colors('#fff0e8', '#17131a', '#141319', '#1c1a24', '#7a1430', '#c9ccd6', { Skates: '#1a191e', Soles: '#111114', Laces: '#d8d6d0' }) } },
  { id: 'valcour', name: 'Mimi Valcour', short: 'Mimi', title: 'The Avant-Garde', from: 'Club Zéro', hue: '#38d6c0', they: SHE, taunt: 'bow', marks: 0,
    blurb: 'This season’s free skate is about a toaster. Last season’s was the toaster. You are welcome to not understand it.',
    health: 90, speed: 1.16, power: 0.92, chin: 0.92, lungs: 1.25, weight: 0.86, style: { sweep: 1.8, fast: 1.2, trick: 1.2 }, kit: kit('highkick', 'illusion', 'butterflykick', 'twizzle', 'Toaster, Movement III', ['butterfly', 'splitjump'], ['sitspin', 'scratch']),
    design: { figure: 'female', hairStyle: 'quiff', eyes: 'bluegreen', features: build(-0.3, -0.14, 1.64, { Jaw: -0.35, 'Eye size': 0.45, 'Brow height': 0.5, 'Eye spacing': 0.25, 'Mouth width': 0.3, 'Half smile': 0.8 }), gear: { Costume: 'Catsuit', Neckline: 'High', Sleeves: 'Long', Crystals: 'Swirl', Gloves: 'Short' }, colors: colors('#ffe9da', '#2fc7b4', '#101318', '#101318', '#38d6c0', '#38d6c0', { Crystals: '#9ffff0', Mesh: '#1f7c72', Gloves: '#38d6c0', Skates: '#16181d', Soles: '#111114' }) } },
  { id: 'tsukino', name: 'Hana Tsukino', short: 'Hana', title: 'The Quad Squad', from: 'Moonlight Rink', hue: '#ff8ac0', they: SHE, taunt: 'blowkiss', marks: 0.1,
    blurb: 'Lands jumps nobody has named. Apologizes in the air. Twenty-one, five foot one, and hits like a dropped piano.',
    health: 90, speed: 1.2, power: 0.98, chin: 0.92, lungs: 1.35, weight: 0.8, style: { fast: 1.9, trick: 1.6, cover: 0.8 }, kit: kit('pick', 'bladekick', 'axelkick', 'guillotine', 'Quadruple Apology', ['axel', 'lutz'], ['biellmann', 'scratch']),
    design: { figure: 'female', hairStyle: 'ponytail', eyes: 'brown', features: build(-0.3, -0.14, 1.56, { Jaw: -0.35, Chin: -0.35, 'Eye size': 0.4, 'Nose bridge': -0.35, 'Nose width': 0.05, Smile: 0.3, 'Face shape': -0.1 }), gear: { Costume: 'Dress', Skirt: 'Flared', Neckline: 'V-neck', Sleeves: 'Cap', Crystals: 'Scattered', Sash: 'On' }, colors: colors('#ffe3cb', '#15100f', '#e0718f', '#f7a8c0', '#ffe0e8', '#fff2f5') } },
  { id: 'blackwood', name: 'Temi Blackwood', short: 'Temi', title: 'Thunderclap', from: 'Peckham Ice', hue: '#ffc83a', they: SHE, taunt: 'win', marks: -0.05,
    blurb: 'Jumps so high the camera has to look for her. Comes down so hard the ice has asked her to stop.',
    health: 104, speed: 1.04, power: 1.14, chin: 1.04, lungs: 1, weight: 1.05, style: { fast: 1.6, heavy: 1.2 }, kit: kit('highkick', 'bladekick', 'axelkick', 'guillotine', 'Standing Ovation', ['axel', 'butterfly'], ['camel', 'scratch']),
    design: { figure: 'female', hairStyle: 'crop', eyes: 'brown', features: build(0.12, 0, 1.72, { Jaw: 0.1, Cheekbones: 0.45, 'Nose width': 0.4, 'Lip volume': 0.5, 'Mouth width': 0.25, 'Brow height': 0.1 }), gear: { Costume: 'Dress', Skirt: 'Short', Neckline: 'One shoulder', Sleeves: 'None', Crystals: 'Edged', Steel: 'Gold' }, colors: colors('#8a5a3c', '#120d0b', '#d99a12', '#f2bd2e', '#5a1fa0', '#fff0b8', { Crystals: '#fff3cf' }) } },
  { id: 'eisenhauer', name: 'Hildy Eisenhauer', short: 'Hildy', title: 'The Resurfacer', from: 'Alpenglühen', hue: '#5fae5a', they: SHE, taunt: 'win', marks: -0.1,
    blurb: 'Six foot one. Drove the resurfacing machine for nine years, and one day simply got off it and kept going.',
    health: 122, speed: 0.95, power: 1.24, chin: 1.16, lungs: 0.92, weight: 1.35, style: { grab: 2, heavy: 1.3, trick: 0.5 }, kit: kit('headbutt', 'bladekick', 'snowplow', 'camelstorm', 'Edelweiss, Reprise', ['waltz', 'splitjump'], ['camel', 'sitspin']),
    design: { figure: 'female', hairStyle: 'bob', eyes: 'lightblue', features: build(0.3, 0.28, 1.86, { Jaw: 0.4, Chin: 0.2, 'Face shape': -0.2, 'Nose width': 0.2, Smile: 0.25, Cheekbones: 0.2 }), gear: { Costume: 'Dress', Skirt: 'Flared', Neckline: 'Sweetheart', Sleeves: 'Cap', Crystals: 'Edged' }, colors: colors('#ffe2d2', '#e0b860', '#1f6b3a', '#2f8a4c', '#f6f2e6', '#f2ead0') } },
  { id: 'santacruz', name: 'Lupe Santacruz', short: 'Lupe', title: 'La Cuchilla', from: 'Club Relámpago', hue: '#e3243b', they: SHE, taunt: 'blowkiss', marks: 0,
    blurb: 'Third-generation wrestler, first-generation skater. Her grandmother is in the front row and would like you hit again.',
    health: 100, speed: 1.06, power: 1.04, chin: 1.02, lungs: 1.08, weight: 1, style: { grab: 1.4, fast: 1.3, sweep: 1.1 }, kit: kit('pick', 'bladekick', 'butterflykick', 'guillotine', 'La Última Función', ['butterfly', 'waltz'], ['layback', 'camel']),
    design: { figure: 'female', hairStyle: 'ponytail', eyes: 'brown', features: build(-0.04, 0, 1.64, { Hips: 0.12, Cheekbones: 0.35, 'Lip volume': 0.4, 'Brow slope': 0.3, 'Half smile': 0.7, Jaw: -0.05 }), gear: { Costume: 'Dress', Skirt: 'Petals', Neckline: 'Sweetheart', Sleeves: 'None', Crystals: 'Swirl', Sash: 'On', Gloves: 'Short', Legs: 'Over the boots' }, colors: colors('#e2ac86', '#1a0f0c', '#c3161d', '#ef3a2c', '#ffb62b', '#ffcf4a', { Crystals: '#fff0c2', Gloves: '#7a0d12' }) } },
  { id: 'fontaine', name: 'Lance Fontaine', short: 'Lance', title: 'Showtime', from: 'Las Vegas On Ice', hue: '#b04cff', they: HE, taunt: 'win', marks: 0.15,
    blurb: 'Eleven shows a week, two of them for a cruise line. Nothing under that shirt but sequins and unresolved partner trouble.',
    health: 98, speed: 1.05, power: 1.03, chin: 0.98, lungs: 1.12, weight: 1.05, style: { trick: 1.8, cover: 1.1, grab: 1.2 }, kit: kit('highkick', 'bladekick', 'butterflykick', 'twizzle', 'Viva Las Twizzles', ['splitjump', 'axel'], ['scratch', 'sitspin']),
    design: { figure: 'male', hairStyle: 'quiff', eyes: 'bluegreen', features: build(-0.1, -0.04, 1.8, { Jaw: 0.25, Chin: 0.4, Cheekbones: 0.4, Smile: 0.35, 'Brow height': 0.2 }), gear: { Costume: 'Shirt', Neckline: 'V-neck', Sleeves: 'Sheer', Crystals: 'Swirl', Sash: 'On', Steel: 'Gold' }, colors: colors('#f2c9a8', '#2a1a12', '#6a1fa0', '#8b34c9', '#f0c23a', '#f0c23a', { Trousers: '#1d1029', Crystals: '#fff3cf', Skates: '#16141c', Soles: '#111114' }) } },
  { id: 'razdan', name: 'Priya Razdan', short: 'Priya', title: 'Subsection Nine', from: 'Inner Circle', hue: '#4f7dff', they: SHE, unlock: 2, taunt: 'lace', marks: 0.05,
    blurb: 'Third year of law school. Has read the rule book, both volumes, and nowhere does it say she cannot do this.',
    health: 90, speed: 1.02, power: 0.9, chin: 0.94, lungs: 1.1, weight: 0.94, style: { cover: 2.1, sweep: 1.3 }, kit: kit('pick', 'illusion', 'snowplow', 'twizzle', 'Closing Argument', ['lutz', 'splitjump'], ['layback', 'biellmann']),
    design: { figure: 'female', hairStyle: 'bob', eyes: 'brown', features: build(-0.2, -0.08, 1.67, { Jaw: -0.15, Chin: 0.15, 'Nose bridge': 0.35, 'Brow slope': 0.35, 'Eye size': 0.2, 'Lip volume': 0.15 }), gear: { Costume: 'Dress', Skirt: 'Short', Neckline: 'High', Sleeves: 'Long', Crystals: 'Edged' }, colors: colors('#c08a62', '#100c0c', '#1c2f86', '#2b49c4', '#a9c4f2', '#dfe7f5') } },
  { id: 'pipkin', name: 'Duane Pipkin', short: 'Duane', title: 'The Associate', from: 'Self-Employed', hue: '#9aa0a8', they: HE, unlock: 1, goon: true, taunt: 'win', marks: -0.3,
    blurb: 'Not a skater. Knows a guy who knows a skater. Would like it noted that he found the baton like that.',
    health: 116, speed: 0.98, power: 1.2, chin: 1.2, lungs: 0.96, weight: 1.3, style: { heavy: 1.9, grab: 1.3, trick: 0.2, sweep: 0.3 }, kit: kit('headbutt', 'whack', 'snowplow', 'twizzle', 'Plausible Deniability', ['waltz'], ['scratch']),
    design: { figure: 'male', hairStyle: 'crop', eyes: 'brown', features: build(0.16, 0.24, 1.84, { Jaw: 0.4, 'Face shape': -0.25, 'Nose width': 0.4, 'Brow slope': 0.3, 'Eye size': -0.35, 'Eye spacing': -0.2, Smile: -0.12 }), gear: { Costume: 'Catsuit', Neckline: 'High', Sleeves: 'Long', Crystals: 'None', Gloves: 'Short', Headpiece: 'Headband', Steel: 'Black' }, colors: colors('#f3cdb4', '#3a2a1e', '#1a1b1f', '#1a1b1f', '#33353b', '#33353b', { Mesh: '#1a1b1f', Trousers: '#101114', Skates: '#8a7a5c', Soles: '#3b2a1c', Laces: '#d8c8a0', Gloves: '#3a2a1e' }) } },
  { id: 'frost', name: 'Vivienne Frost', short: 'Madame Frost', title: 'The Head Judge', from: 'The Federation', hue: '#d8b25a', they: SHE, boss: true, unlock: 1, taunt: 'bow', marks: 0.3,
    blurb: 'Has not given a perfect six since 1968. The skater who got it was her. She has come down from the table to discuss your artistry.',
    health: 112, speed: 1.05, power: 1.13, chin: 1.1, lungs: 1.12, weight: 1.05, style: { cover: 1.5, heavy: 1.3, sweep: 1.3, trick: 0.9 }, kit: kit('highkick', 'illusion', 'axelkick', 'camelstorm', 'Mandatory Deduction', ['axel', 'lutz'], ['biellmann', 'camel']),
    design: { figure: 'female', hairStyle: 'crop', eyes: 'lightblue', features: build(-0.16, -0.08, 1.76, { Jaw: 0.25, Chin: 0.35, Cheekbones: 0.59, 'Brow slope': 0.5, 'Brow height': 0.2, 'Lip volume': -0.35, 'Eye size': -0.2, Smile: -0.14, 'Half smile': -0.4 }), gear: { Costume: 'Dress', Skirt: 'Petals', Neckline: 'High', Sleeves: 'Long', Crystals: 'Swirl', Headpiece: 'Tiara', Gloves: 'Short', Steel: 'Gold' }, colors: colors('#ffe6da', '#e6e6ea', '#1b1210', '#2a1c14', '#d8b25a', '#d8b25a', { Crystals: '#ffe9b0', Gloves: '#d8b25a', Skates: '#1a1512', Soles: '#d8b25a', Laces: '#d8b25a' }) } },
].map((c) => Object.freeze(c)));

export const castById = (id) => CAST.find((c) => c.id === id) ?? CAST[0];
export const isUnlocked = (c, titles) => (c.unlock ?? 0) <= titles;

/** What a sentence calls them: words(def).them, their, they. */
const WORDS = Object.freeze({ she: { they: 'she', them: 'her', their: 'her' }, he: { they: 'he', them: 'him', their: 'his' } });
export const words = (def) => WORDS[def.they];

/** A skater against herself comes out in the other costume: last season's, in lilac. */
export const LAST_SEASON = Object.freeze({ Costume: '#7d6ba8', Skirt: '#a794d6', Lining: '#e6dcff', Trim: '#ffffff', Trousers: '#2c2444', Gloves: '#7d6ba8' });
