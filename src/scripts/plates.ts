// Draws what is printed on each layer of the phone.
// Every layer uses the same positions, so the button, the code behind it and the logic line up.
import * as THREE from 'three';

export const W = 1024, H = 2092;
const BONE = '#d8f1ff', CYAN = '#6fd0ff', CORAL = '#ff8b6b';
type Ctx = CanvasRenderingContext2D;
type Rect = [number, number, number, number];

// Where things sit on the store screen: x, y, width, height
const UI: Record<string, Rect> = {
  header: [64, 150, 896, 110],
  image: [64, 300, 896, 760],
  title: [64, 1105, 620, 80],
  price: [724, 1105, 236, 80],
  colours: [64, 1235, 420, 100],
  qty: [560, 1235, 400, 100],
  buy: [64, 1400, 896, 140],
  related: [64, 1610, 896, 330],
};
const mono = (px: number, w = 500) => `${w} ${px}px "JetBrains Mono Variable", monospace`;
const sans = (px: number, w = 600) => `${w} ${px}px "Mona Sans Variable", sans-serif`;

function sheet(draw: (c: Ctx) => void) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d')!; c.lineJoin = c.lineCap = 'round'; c.textBaseline = 'middle';
  draw(c);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function rr(c: Ctx, [x, y, w, h]: Rect, r: number) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function glow(c: Ctx, colour: string, width: number, blur = 18) { c.strokeStyle = c.fillStyle = c.shadowColor = colour; c.lineWidth = width; c.shadowBlur = blur; }
function outline(c: Ctx, r: Rect, colour = CYAN, radius = 22, fill = 0.07) {
  rr(c, r, radius); glow(c, colour, 5); c.save(); c.globalAlpha = fill; c.shadowBlur = 0; c.fill(); c.restore(); c.stroke();
}
function text(c: Ctx, s: string, x: number, y: number, font: string, colour = BONE, align: CanvasTextAlign = 'left') {
  c.font = font; c.textAlign = align; c.fillStyle = c.shadowColor = colour; c.shadowBlur = 12; c.fillText(s, x, y);
}
function wire(c: Ctx, pts: [number, number][], colour = CYAN, w = 5) {
  c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); glow(c, colour, w); c.stroke();
  for (const [x, y] of [pts[0], pts[pts.length - 1]]) { c.beginPath(); c.arc(x, y, w * 2, 0, 7); c.fill(); }
}
function mug(c: Ctx, x: number, y: number, s: number, body: string, dark: string, light: string) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = 'rgba(60,10,0,.22)'; c.beginPath(); c.ellipse(10, 178, 190, 30, 0, 0, 7); c.fill();
  c.lineWidth = 34; c.strokeStyle = dark; c.beginPath(); c.arc(140, 10, 72, -1.35, 1.35); c.stroke();
  const g = c.createLinearGradient(-150, 0, 150, 0); g.addColorStop(0, body); g.addColorStop(0.35, light); g.addColorStop(1, dark);
  c.fillStyle = g; c.beginPath(); c.moveTo(-145, -130); c.lineTo(-128, 130); c.quadraticCurveTo(-122, 175, -70, 178); c.lineTo(70, 178); c.quadraticCurveTo(122, 175, 128, 130); c.lineTo(145, -130); c.fill();
  c.fillStyle = dark; c.beginPath(); c.ellipse(0, -130, 145, 34, 0, 0, 7); c.fill();
  c.fillStyle = '#4a2415'; c.beginPath(); c.ellipse(0, -124, 126, 25, 0, 0, 7); c.fill();
  c.restore();
}

// The normal store screen, in full colour
export const storeScreen = () => sheet((c) => {
  c.fillStyle = '#fffdfb'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#1b2430'; c.font = sans(40, 650); c.textAlign = 'left'; c.fillText('9:41', 84, 82);
  c.beginPath(); c.roundRect(852, 62, 78, 38, 11); c.lineWidth = 4; c.strokeStyle = '#1b2430'; c.stroke(); c.fillRect(860, 70, 50, 22);
  c.font = sans(62, 800); c.fillText('Mug Street', 64, 206);
  c.lineWidth = 8; c.beginPath(); c.moveTo(850, 178); c.lineTo(872, 178); c.lineTo(892, 226); c.lineTo(944, 226); c.lineTo(958, 192); c.lineTo(879, 192); c.stroke();
  for (const x of [900, 938]) { c.beginPath(); c.arc(x, 248, 8, 0, 7); c.fill(); }
  const g = c.createLinearGradient(0, 300, 900, 1060); g.addColorStop(0, '#ff9a6e'); g.addColorStop(1, '#f2553a');
  rr(c, UI.image, 44); c.fillStyle = g; c.fill();
  mug(c, 500, 690, 1.55, '#fff3e6', '#e3c6ab', '#ffffff');
  c.fillStyle = '#1b2430'; c.font = sans(66, 750); c.fillText('Morning mug', 64, 1146);
  c.textAlign = 'right'; c.fillText('₹349', 960, 1146); c.textAlign = 'left';
  ['#f2553a', '#2f7fd1', '#2f9b6d'].forEach((k, i) => { c.fillStyle = k; c.beginPath(); c.arc(112 + i * 116, 1285, 38, 0, 7); c.fill(); if (!i) { c.lineWidth = 7; c.strokeStyle = '#1b2430'; c.beginPath(); c.arc(112, 1285, 52, 0, 7); c.stroke(); } });
  rr(c, UI.qty, 50); c.lineWidth = 4; c.strokeStyle = '#c4ccd4'; c.stroke();
  c.fillStyle = '#1b2430'; c.font = sans(56, 600); c.textAlign = 'center'; c.fillText('−', 630, 1286); c.fillText('2', 760, 1288); c.fillText('+', 890, 1286);
  rr(c, UI.buy, 40); c.fillStyle = '#1b2430'; c.fill(); c.fillStyle = '#fff'; c.font = sans(58, 700); c.fillText('Buy now', 512, 1473);
  [['#cfe3f7', '#2f7fd1', '#1f5d9e', '#6fb0ee'], ['#d2efdf', '#2f9b6d', '#1f6f4d', '#6cc79f'], ['#ffe6b8', '#e8a21f', '#b87a0c', '#ffcf6b']].forEach((k, i) => { rr(c, [64 + i * 306, 1610, 284, 330], 32); c.fillStyle = k[0]; c.fill(); mug(c, 196 + i * 306, 1780, 0.58, k[1], k[2], k[3]); });
});

// Layer 1: the design, as an X-ray of the same screen
export const designPlate = () => sheet((c) => {
  outline(c, UI.header, CYAN, 20, 0.05); text(c, 'Mug Street', 96, 206, sans(58, 800));
  outline(c, UI.image, BONE, 44, 0.1);
  c.save(); c.translate(500, 690); c.scale(1.55, 1.55); glow(c, BONE, 4, 16);
  c.beginPath(); c.moveTo(-145, -130); c.lineTo(-128, 130); c.quadraticCurveTo(-122, 175, -70, 178); c.lineTo(70, 178); c.quadraticCurveTo(122, 175, 128, 130); c.lineTo(145, -130); c.stroke();
  for (const k of [145, 126]) { c.beginPath(); c.ellipse(0, -130, k, k * 0.22, 0, 0, 7); c.stroke(); }
  for (const k of [58, 90]) { c.beginPath(); c.arc(140, 10, k, -1.3, 1.3); c.stroke(); }
  for (let i = -100; i <= 100; i += 25) { c.globalAlpha = 0.25; c.beginPath(); c.moveTo(i, -100); c.lineTo(i * 0.88, 165); c.stroke(); }
  c.restore();
  text(c, 'Morning mug', 64, 1146, sans(66, 750)); text(c, '₹349', 960, 1146, sans(66, 750), BONE, 'right');
  for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(112 + i * 116, 1285, 40, 0, 7); glow(c, i ? CYAN : CORAL, 6); c.stroke(); }
  outline(c, UI.qty, CYAN, 50); text(c, '−     2     +', 760, 1286, sans(50, 600), BONE, 'center');
  outline(c, UI.buy, CORAL, 40, 0.22); text(c, 'Buy now', 512, 1472, sans(58, 700), '#ffe1d8', 'center');
  for (let i = 0; i < 3; i++) outline(c, [64 + i * 306, 1610, 284, 330], CYAN, 32);
});

// Layer 2: the Liquid template that prints each part
export const liquidPlate = () => sheet((c) => {
  const tag = (r: Rect, lines: string[], colour = CYAN, px = 38) => { outline(c, r, colour, 16, 0.06); lines.forEach((l, i) => text(c, l, r[0] + 28, r[1] + r[3] / 2 + (i - (lines.length - 1) / 2) * px * 1.65, mono(px), colour === CORAL ? '#ffd9cf' : BONE)); };
  tag(UI.header, ["{% section 'header' %}"]);
  tag(UI.image, ['{% for image in product.images %}', '', '  <img src="{{ image.src }}"', '       alt="{{ image.alt }}">', '', '{% endfor %}'], CYAN, 40);
  tag(UI.title, ['{{ product.title }}']); tag(UI.price, ['{{ price }}'], CYAN, 28);
  tag([64, 1225, 896, 120], ['{% for variant in variants %}'], CORAL);
  tag(UI.buy, ["{% render 'buy-now' %}"], CORAL, 42);
  tag(UI.related, ['{% for item in related %}', "  {% render 'card' %}", '{% endfor %}'], CYAN, 40);
});

// Layer 3: the JavaScript that reacts to the shopper
export const scriptPlate = () => sheet((c) => {
  const node = (x: number, y: number, w: number, s: string, hot = false) => { outline(c, [x, y, w, 92], hot ? CORAL : CYAN, 46, 0.12); text(c, s, x + w / 2, y + 48, mono(36), hot ? '#ffd9cf' : BONE, 'center'); };
  wire(c, [[274, 1330], [274, 1560], [500, 1560]]); wire(c, [[760, 1330], [760, 1560], [530, 1560]]);
  wire(c, [[512, 1560], [512, 1640]], CORAL, 7); wire(c, [[512, 1732], [512, 1800]], CORAL, 7);
  wire(c, [[512, 1405], [512, 1250], [512, 260]], CYAN, 3);
  node(560, 160, 400, 'updateCart()');
  outline(c, [120, 420, 784, 560], CYAN, 28, 0.05);
  ['const qty = clampQty(', "  input.value, 1, 999);", '', 'const link = productUrl', "  + '#ap_buynow=1'", "  + '&qty=' + qty;", '', 'location.href = link;'].forEach((l, i) => text(c, l, 165, 482 + i * 62, mono(40), i > 2 && i < 6 ? '#ffd9cf' : BONE));
  node(64, 1240, 420, 'setVariant()'); node(560, 1240, 400, 'clampQty()');
  outline(c, UI.buy, CORAL, 40, 0.2); text(c, "onclick → buyNow()", 512, 1472, mono(44, 600), '#ffd9cf', 'center');
  node(222, 1640, 580, '#ap_buynow=1&qty=2', true); node(262, 1800, 500, 'Main store checkout');
});

// Layer 4: the Deluge sync. The pulses in xray.ts travel along these same points.
export const FLOW: [number, number][][] = [
  [[512, 330], [512, 470]], [[512, 620], [512, 760]], [[512, 910], [512, 1120], [190, 1120], [190, 1270]], [[512, 910], [512, 1270]], [[512, 910], [512, 1120], [834, 1120], [834, 1270]],
];
export const delugePlate = () => sheet((c) => {
  const step = (y: number, a: string, b: string, hot = false) => { outline(c, [152, y, 720, 150], hot ? CORAL : CYAN, 26, 0.12); text(c, a, 512, y + 54, sans(46, 700), BONE, 'center'); text(c, b, 512, y + 108, mono(30), hot ? '#ffd9cf' : CYAN, 'center'); };
  FLOW.forEach((p, i) => wire(c, p, i > 1 ? CORAL : CYAN, 6));
  step(180, 'Product saved', 'on create or edit'); step(470, 'Find it by SKU', 'same key in every store'); step(760, 'Create or update', 'never duplicate', true);
  ['Store A', 'Store B', 'Store C'].forEach((s, i) => { outline(c, [60 + i * 322, 1270, 260, 220], CYAN, 26, 0.1); text(c, s, 190 + i * 322, 1345, sans(44, 700), BONE, 'center'); c.beginPath(); glow(c, CORAL, 8); c.moveTo(165 + i * 322, 1425); c.lineTo(184 + i * 322, 1444); c.lineTo(222 + i * 322, 1402); c.stroke(); });
  outline(c, [152, 1640, 720, 220], CYAN, 26, 0.06); text(c, 'Bundles', 330, 1715, sans(46, 700)); text(c, 'checked every 15 minutes', 330, 1790, mono(32), CYAN);
  c.beginPath(); c.arc(242, 1750, 48, 0, 7); glow(c, BONE, 6); c.stroke(); c.beginPath(); c.moveTo(242, 1718); c.lineTo(242, 1750); c.lineTo(266, 1764); c.stroke();
});

// Layer 5: the circuit board, one chip for each Zoho app
export const boardPlate = () => sheet((c) => {
  const chips: [string, number, number, number, number][] = [['Commerce', 292, 860, 440, 300], ['Creator', 90, 330, 330, 200], ['Flow', 604, 330, 330, 200], ['Books', 90, 1420, 330, 200], ['Inventory', 604, 1420, 330, 200], ['SalesIQ', 90, 1720, 330, 170], ['Zia Agents', 604, 1720, 330, 170]];
  for (const k of [-60, -30, 0, 30, 60]) {
    wire(c, [[255 + k, 530], [255 + k, 690 - k], [420 + k, 780 - k * 0.4], [420 + k, 860]], CYAN, 3); wire(c, [[769 + k, 530], [769 + k, 690 + k], [604 + k, 780 + k * 0.4], [604 + k, 860]], CYAN, 3);
    wire(c, [[420 + k, 1160], [420 + k, 1230 + k * 0.4], [255 + k, 1330 + k], [255 + k, 1420]], CYAN, 3); wire(c, [[604 + k, 1160], [604 + k, 1230 - k * 0.4], [769 + k, 1330 - k], [769 + k, 1420]], CYAN, 3);
    wire(c, [[255 + k, 1620], [255 + k, 1720]], CYAN, 3); wire(c, [[769 + k, 1620], [769 + k, 1720]], CYAN, 3);
  }
  chips.forEach(([s, x, y, w, h], i) => {
    const hot = !i, k = hot ? CORAL : CYAN; glow(c, k, 7, 8);
    for (let p = x + 34; p < x + w - 20; p += 36) for (const q of [y - 22, y + h + 2]) { c.beginPath(); c.moveTo(p, q); c.lineTo(p, q + 20); c.stroke(); }
    c.globalCompositeOperation = 'destination-out'; rr(c, [x, y, w, h], 18); c.shadowBlur = 0; c.fill(); c.globalCompositeOperation = 'source-over';
    outline(c, [x, y, w, h], k, 18, hot ? 0.25 : 0.14); text(c, s, x + w / 2, y + h / 2 + 3, sans(hot ? 64 : 48, 750), hot ? '#ffe1d8' : BONE, 'center');
  });
});
