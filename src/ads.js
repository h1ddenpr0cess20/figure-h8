/** What is sold on the boards, painted. Each ad is five meters of board, as wide as six and a half times its height. */
const DISPLAY = '"Barlow Condensed", "Impact", "Haettenschweiler", "Arial Narrow Bold", "Franklin Gothic Bold", sans-serif';
export const AD = Object.freeze({ w: 1300, h: 200, meters: 5 });

/** Words fitted to a box, in the condensed face: `squeeze` narrows them if they are too long for it. */
function words(g, text, x, y, w, h, { fill = '#fff', edge = null, width = 0, face = DISPLAY, weight = '700', align = 'center', italic = false } = {}) {
  g.save();
  g.font = `${italic ? 'italic ' : ''}${weight} ${h}px ${face}`;
  g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const k = Math.min(1, w / g.measureText(text).width);
  g.translate(x, y); g.scale(k, 1);
  if (edge) { g.strokeStyle = edge; g.lineWidth = width; g.strokeText(text, 0, 0); }
  g.fillStyle = fill; g.fillText(text, 0, 0);
  g.restore();
}
const SERIF = 'Georgia, "Times New Roman", serif';
const fill = (g, c) => { g.fillStyle = c; g.fillRect(0, 0, AD.w, AD.h); };

/** Each paints itself on a canvas AD.w by AD.h. */
export const ADS = Object.freeze([
  { id: 'sequins', paint(g) { fill(g, '#2a1150'); for (let i = 0; i < 420; i++) { g.fillStyle = ['#ff7ab8', '#ffd76a', '#8fd0ff', '#ffffff'][i % 4]; g.globalAlpha = 0.25 + (i * 7 % 10) / 14; g.beginPath(); g.arc((i * 397) % 1300, (i * 151) % 200, 3 + i % 5, 0, 7); g.fill(); } g.globalAlpha = 1; words(g, 'SEQUIN DEPOT', 650, 82, 1100, 118, { fill: '#fff', edge: '#2a1150', width: 18 }); words(g, 'SOLD BY THE POUND', 650, 164, 700, 50, { fill: '#ffd76a', edge: '#2a1150', width: 10 }); } },
  { id: 'madness', paint(g) { fill(g, '#2a0f52'); for (let i = 0; i < 9; i++) { g.strokeStyle = `rgba(255,120,220,${0.15 + i * 0.07})`; g.lineWidth = 7; g.beginPath(); g.arc(150, 100, 12 + i * 15, i * 0.8, i * 0.8 + 4.4); g.stroke(); } words(g, 'MADNESS ENGINE', 760, 104, 960, 142, { fill: '#ffe45c', edge: '#120326', width: 14 }); } },
  { id: 'laces', paint(g) { fill(g, '#ffffff'); g.strokeStyle = '#d23a6e'; g.lineWidth = 9; g.lineCap = 'round'; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(50 + k * 44, 40); g.lineTo(94 + k * 44, 160); g.moveTo(94 + k * 44, 40); g.lineTo(50 + k * 44, 160); g.stroke(); } words(g, 'UNBREAKABLE LACES', 780, 82, 900, 112, { fill: '#17131f' }); words(g, '*NOT A GUARANTEE. SEE OUR LAWYERS.', 780, 160, 820, 44, { fill: '#d23a6e' }); } },
  { id: 'hockey', paint(g) { fill(g, '#12254a'); g.fillStyle = '#d3202f'; g.fillRect(0, 172, 1300, 28); words(g, 'HEY, HEY,', 330, 90, 520, 128, { fill: '#fff', italic: true }); words(g, 'HOCKEY FIGHT!', 890, 90, 720, 128, { fill: '#ff4a55', italic: true }); words(g, 'SAME ICE. TUESDAYS.', 650, 186, 600, 26, { fill: '#fff' }); } },
  { id: 'lawyer', paint(g) { fill(g, '#f7c51e'); g.fillStyle = '#17131f'; g.fillRect(0, 0, 240, 200); g.fillStyle = '#f7c51e'; g.fillRect(112, 36, 16, 120); g.fillRect(48, 44, 144, 12); g.beginPath(); g.arc(56, 92, 36, 0, Math.PI); g.fill(); g.beginPath(); g.arc(184, 92, 36, 0, Math.PI); g.fill(); g.fillRect(74, 152, 92, 14); words(g, 'HURT ON ICE?', 760, 74, 940, 112, { fill: '#17131f' }); words(g, 'IT WAS PROBABLY ONE OF OUR OTHER CLIENTS', 760, 158, 960, 50, { fill: '#8a1430' }); } },
  { id: 'knee', paint(g) { fill(g, '#e8f6f2'); g.fillStyle = '#1f8a78'; g.fillRect(0, 0, 230, 200); g.fillStyle = '#fff'; g.fillRect(92, 40, 46, 120); g.fillRect(55, 77, 120, 46); words(g, 'KNEES & MORE', 760, 78, 940, 118, { fill: '#1f8a78' }); words(g, 'WALK IN. WE UNDERSTAND IF YOU CAN’T.', 760, 160, 920, 46, { fill: '#444' }); } },
  { id: 'swords', paint(g) { fill(g, '#0d0d12'); g.fillStyle = '#c9d2dc'; g.beginPath(); g.moveTo(40, 160); g.lineTo(330, 34); g.lineTo(352, 40); g.lineTo(336, 58); g.lineTo(52, 178); g.fill(); g.fillStyle = '#d8a83a'; g.save(); g.translate(108, 142); g.rotate(-0.42); g.fillRect(-7, -38, 14, 76); g.restore(); words(g, 'SWORDS,', 660, 104, 520, 150, { fill: '#f3ede0' }); words(g, 'MAN.', 1080, 104, 320, 150, { fill: '#f2c14e' }); } },
  { id: 'hairspray', paint(g) { fill(g, '#ff9ac6'); g.fillStyle = '#fff'; for (let i = 0; i < 60; i++) { g.globalAlpha = 0.5 - i * 0.007; g.beginPath(); g.arc(210 + i * 5, 62 + Math.sin(i * 2.3) * i * 0.9, 5 + i * 0.3, 0, 7); g.fill(); } g.globalAlpha = 1; g.fillStyle = '#7a1f5a'; g.fillRect(110, 66, 66, 134); g.fillStyle = '#ffd76a'; g.fillRect(122, 44, 42, 24); words(g, 'BULLETPROOF', 780, 82, 900, 126, { fill: '#7a1f5a' }); words(g, 'HAIR SPRAY. ACTUALLY TESTED.', 780, 162, 760, 48, { fill: '#fff', edge: '#7a1f5a', width: 8 }); } },
  { id: 'dentist', paint(g) { fill(g, '#ffffff'); g.fillStyle = '#2d8f96'; g.fillRect(0, 0, 250, 200); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(70, 60); g.quadraticCurveTo(125, 18, 180, 60); g.quadraticCurveTo(196, 110, 166, 170); g.quadraticCurveTo(150, 174, 142, 120); g.lineTo(108, 120); g.quadraticCurveTo(100, 174, 84, 170); g.quadraticCurveTo(54, 110, 70, 60); g.fill(); words(g, 'DR. GUMS', 560, 70, 520, 108, { fill: '#2d8f96' }); words(g, 'NOW SEEING FIGURE SKATERS', 560, 156, 560, 50, { fill: '#444' }); words(g, '2 FOR 1', 1080, 106, 360, 150, { fill: '#e0463a' }); } },
  { id: 'batons', paint(g) { fill(g, '#1a1c22'); g.save(); g.translate(210, 100); g.rotate(-0.28); g.fillStyle = '#0a0a0c'; g.fillRect(-150, -15, 110, 30); g.fillStyle = '#c4ccd6'; g.fillRect(-40, -10, 90, 20); g.fillRect(50, -7, 80, 14); g.fillRect(130, -10, 14, 20); g.restore(); words(g, 'BATONS', 580, 84, 340, 124, { fill: '#fff' }); words(g, '& TWIRLING', 990, 84, 460, 124, { fill: '#ff9ac6' }); words(g, 'STRICTLY FOR PARADES', 800, 162, 760, 46, { fill: '#8d96a3' }); } },
  { id: 'cocoa', paint(g) { fill(g, '#4a2616'); g.fillStyle = '#fff4e4'; g.fillRect(80, 70, 110, 100); g.lineWidth = 16; g.strokeStyle = '#fff4e4'; g.beginPath(); g.arc(194, 118, 30, -1.4, 1.4); g.stroke(); g.lineWidth = 7; for (const x of [105, 135, 165]) { g.beginPath(); g.moveTo(x, 56); g.quadraticCurveTo(x - 14, 40, x, 26); g.quadraticCurveTo(x + 14, 14, x, 2); g.stroke(); } words(g, 'Bitter Rival', 560, 96, 560, 128, { fill: '#fff4e4', face: SERIF, weight: 'bold', italic: true }); words(g, 'COCOA', 1040, 78, 360, 110, { fill: '#ffb8d2' }); words(g, 'SERVED COLD', 1040, 158, 340, 48, { fill: '#fff4e4' }); } },
  { id: 'resurfacing', paint(g) { fill(g, '#dfe9f1'); g.fillStyle = '#2458a8'; g.fillRect(60, 86, 200, 66); g.fillRect(170, 40, 74, 50); g.fillStyle = '#1b1e24'; for (const x of [104, 214]) { g.beginPath(); g.arc(x, 154, 26, 0, 7); g.fill(); } g.fillStyle = '#d8343a'; g.fillRect(60, 104, 200, 12); words(g, 'BIG STEVE’S', 540, 104, 430, 132, { fill: '#2458a8' }); words(g, 'ICE RESURFACING', 1010, 76, 480, 84, { fill: '#1b1e24' }); words(g, 'NOW VACUUMS GLITTER', 1010, 152, 480, 50, { fill: '#d8343a' }); } },
]);

/** An ad, printed, and scuffed a little along the bottom by those who could not stop. */
export function paintAd(ad) {
  const c = document.createElement('canvas');
  c.width = AD.w; c.height = AD.h;
  const g = c.getContext('2d');
  ad.paint(g);
  g.lineCap = 'round';
  for (let i = 0; i < 14; i++) { const x = Math.random() * AD.w, y = AD.h - Math.random() ** 2 * 90; g.strokeStyle = `rgba(20,20,34,${0.05 + Math.random() * 0.12})`; g.lineWidth = 1 + Math.random() * 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 90, y + (Math.random() - 0.5) * 12); g.stroke(); }
  return c;
}

/** What is at center ice: an eight cut by two blades, and whose rink it is. `size` pixels square. */
export function paintCenterIce(size = 2048) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d'), R = size / 2, ink = '#3b2272', hot = '#d6286e';
  g.translate(R, R);
  const disc = (r, color) => { g.fillStyle = color; g.beginPath(); g.arc(0, 0, r * R, 0, 7); g.fill(); };
  disc(0.98, ink); disc(0.955, '#ffffff'); disc(0.93, '#e9defb'); disc(0.67, ink); disc(0.65, '#ffffff');
  g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
  const arc = (text, r, from, spread, flip, color) => {
    g.font = `800 ${R * 0.2}px ${DISPLAY}`; g.fillStyle = color;
    const widths = [...text].map((ch) => g.measureText(ch).width + R * 0.018), k = spread / widths.reduce((a, b) => a + b, 0);
    let a = -spread / 2;
    [...text].forEach((ch, i) => { const m = a + widths[i] * k / 2; a += widths[i] * k; g.save(); g.rotate(from + (flip ? -m : m)); g.translate(0, flip ? r * R : -r * R); g.fillText(ch, 0, 0); g.restore(); });
  };
  arc('FIGURE H8', 0.8, 0, 1.75, false, ink);
  arc('NO DEDUCTIONS', 0.8, 0, 2.1, true, hot);
  // The eight, on its side as it is skated, and the picks that did it.
  g.lineCap = 'round';
  for (const [w, color, off] of [[0.115, ink, 0], [0.06, hot, 0], [0.012, '#ffffff', 0.018], [0.012, '#ffffff', -0.018]]) { g.strokeStyle = color; g.lineWidth = w * R; g.beginPath(); for (let i = 0; i <= 120; i++) { const a = i / 120 * Math.PI * 2, x = Math.sin(a) * (0.5 + off), y = Math.sin(a) * Math.cos(a) * (0.52 + off); g[i ? 'lineTo' : 'moveTo'](x * R, y * R); } g.stroke(); }
  for (const m of [-1, 1]) { g.save(); g.rotate(m * 1.5); g.translate(0, -0.8 * R); g.fillStyle = hot; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = (i % 2 ? 0.034 : 0.08) * R; g[i ? 'lineTo' : 'moveTo'](r * Math.sin(a), -r * Math.cos(a)); } g.fill(); g.restore(); }
  return c;
}
export { DISPLAY, words };
