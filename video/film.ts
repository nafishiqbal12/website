import { drawBlocks, keyIcon } from '../src/modules/home/drawBlocks';

type Cue = { id: string; text: string; s: number; e: number };
const W = 1920, H = 1080, INK = '#0d2a20', LIME = '#b8f04a', RED = '#f05244', SOFT = '#bcd1c5', PAPER = '#f5f8f4', LINE = '#c4d1c7', GREY = '#465f54';
const canvas = document.querySelector('canvas')!;
const g = canvas.getContext('2d', { alpha: false })!;
let cues: Cue[] = [];
const at = (id: string) => cues.find((cue) => cue.id === id)!;
const cl = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (v: number) => { const k = cl(v); return 1 - (1 - k) ** 3; };
const io = (v: number) => { const k = cl(v); return k * k * (3 - 2 * k); };
const back = (v: number) => { const k = cl(v) - 1; return 1 + 2.4 * k ** 3 + 1.4 * k ** 2; };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** 1 between two moments, with soft ends. */
const during = (t: number, a: number, b: number, soft = 0.45) => Math.min(io((t - a) / soft), 1 - io((t - b + soft) / soft));

function font(size: number, weight = 600, wide = false) {
  g.font = `${weight} ${size}px Archivo`;
  (g as unknown as { fontStretch: string }).fontStretch = wide ? 'semi-expanded' : 'normal';
  (g as unknown as { letterSpacing: string }).letterSpacing = `${wide ? -size * 0.03 : -size * 0.008}px`;
}
function text(value: string, x: number, y: number, size: number, color = '#fff', { weight = 600, wide = false, align = 'center' as CanvasTextAlign, alpha = 1 } = {}) {
  if (alpha <= 0) return;
  g.save(); g.globalAlpha *= alpha; font(size, weight, wide); g.textAlign = align; g.fillStyle = color; g.fillText(value, x, y); g.restore();
}
function box(x: number, y: number, w: number, h: number, r: number, fill?: string, stroke?: string, line = 3) {
  g.beginPath(); g.roundRect(x, y, w, h, r);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = line; g.stroke(); }
}
function layer(alpha: number, draw: () => void, x = 0, y = 0, scale = 1, cx = W / 2, cy = H / 2) {
  if (alpha <= 0.003) return;
  g.save(); g.globalAlpha *= alpha; g.translate(cx + x, cy + y); g.scale(scale, scale); g.translate(-cx, -cy); draw(); g.restore();
}
function tick(x: number, y: number, s: number, color: string, k = 1) {
  g.save(); g.strokeStyle = color; g.lineWidth = s * 0.2; g.lineCap = g.lineJoin = 'round';
  g.setLineDash([s * 1.7 * k, 99999]); g.beginPath(); g.moveTo(x - s * 0.5, y); g.lineTo(x - s * 0.12, y + s * 0.38); g.lineTo(x + s * 0.55, y - s * 0.42); g.stroke(); g.restore();
}
function logo(x: number, y: number, s: number, back = '#12583b') {
  box(x, y, s, s, s * 0.22, back);
  g.save(); g.translate(x, y); g.scale(s / 32, s / 32); g.strokeStyle = g.fillStyle = LIME; g.lineWidth = 3.2; g.lineCap = 'round'; g.stroke(new Path2D('M22.9 9.6a9.4 9.4 0 1 0 0 12.8')); g.fill(new Path2D('M14.8 16.75a3 3 0 1 1 2.4 0l1.2 4.65h-4.8z')); g.restore();
}
function iso(x: number, y: number, w: number, h: number, colors: [string, string, string]) {
  const f = (p: number[], c: string) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fillStyle = c; g.fill(); };
  const d = w / 2;
  f([x - w, y, x, y + d, x, y + d + h, x - w, y + h], colors[1]); f([x + w, y, x, y + d, x, y + d + h, x + w, y + h], colors[2]); f([x, y - d, x + w, y, x, y + d, x - w, y], colors[0]);
}
const WHITE_BLOCK: [string, string, string] = ['#fff', '#d6e2d9', '#a8bdaf'], LIME_BLOCK: [string, string, string] = ['#b8f04a', '#8fc42f', '#6d9a1f'], RED_BLOCK: [string, string, string] = ['#f05244', '#c23a2e', '#96271d'];

function thief(x: number, y: number, s: number) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = 'round';
  g.beginPath(); g.moveTo(-105, 210); g.quadraticCurveTo(-108, 78, -52, 52); g.quadraticCurveTo(-88, -92, 0, -106); g.quadraticCurveTo(88, -92, 52, 52); g.quadraticCurveTo(108, 78, 105, 210); g.closePath();
  g.fillStyle = '#04100b'; g.fill(); g.strokeStyle = RED; g.lineWidth = 6; g.stroke();
  g.beginPath(); g.ellipse(0, -14, 44, 50, 0, 0, 7); g.fillStyle = '#163b2c'; g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-17, -16, 9, 6, 0.25, 0, 7); g.ellipse(17, -16, 9, 6, -0.25, 0, 7); g.fill(); g.restore();
}
function keyBadge(x: number, y: number, r: number, fill: string, ink: string) {
  g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = fill; g.fill(); keyIcon(g, x - r * 0.08, y, r, ink);
}
function chip(value: string, x: number, y: number, k: number, fill = '#fff', ink = INK, size = 34) {
  if (k <= 0) return;
  font(size, 650); const w = g.measureText(value).width + size * 1.5;
  layer(cl(k * 2), () => { box(x - w / 2, y - size * 0.95, w, size * 1.9, size * 0.3, fill); text(value, x, y + size * 0.35, size, ink, { weight: 650 }); }, 0, 0, 0.8 + 0.2 * back(k), x, y);
}

// Draws the wave on its own sheet first, so that blocks behind other blocks do not shine through.
const sheet = document.createElement('canvas'); sheet.width = W; sheet.height = H;
const sg = sheet.getContext('2d')!;
function ghost(alpha: number, options: Parameters<typeof drawBlocks>[1]) {
  sg.clearRect(0, 0, W, H); drawBlocks(sg, options);
  g.save(); g.globalAlpha *= alpha; g.drawImage(sheet, 0, 0); g.restore();
}

function background(glow = 1) {
  const l = g.createLinearGradient(0, 0, 0, H); l.addColorStop(0, '#071c14'); l.addColorStop(0.6, '#0d2a20'); l.addColorStop(1, '#0b251b'); g.fillStyle = l; g.fillRect(0, 0, W, H);
  const r = g.createRadialGradient(W / 2, 560, 0, W / 2, 560, 980); r.addColorStop(0, `rgba(22,94,65,${0.75 * glow})`); r.addColorStop(1, 'rgba(22,94,65,0)'); g.fillStyle = r; g.fillRect(0, 0, W, H);
}
const CX = 960, CY = 560, S = 52;

function sceneRisk(t: number) {
  const a2 = at('a2').s, steal = at('b1').s + 0.5, open = at('b2').s + 0.35;
  const keys = io((t - a2 - 1.1) / 0.6), taken = io((t - steal) / 1.1), alarm = io((t - open) / 0.7);
  const push = 1 + 0.05 * io(t / 7) + 0.03 * alarm;
  layer(1, () => {
    drawBlocks(g, { x: CX, y: CY, size: S, reach: 9, time: t, shared: 0, keys: 0, alarm, calm: alarm === 0 });
    if (alarm > 0) { const glow = g.createRadialGradient(CX, CY - 90, 0, CX, CY - 90, 420); glow.addColorStop(0, `rgba(240,82,68,${0.35 * alarm})`); glow.addColorStop(1, 'rgba(240,82,68,0)'); g.fillStyle = glow; g.fillRect(0, 0, W, H); }
    const top = CY - S * 1.75;
    // The contract is a safe: a keyhole on its front.
    const hole = io((t - a2 - 0.3) / 0.5);
    if (hole > 0) { g.save(); g.globalAlpha = hole; g.fillStyle = INK; g.transform(1, 0.5, 0, 1, CX - S * 0.47, top + S * 0.95); g.beginPath(); g.arc(0, 0, 8, 0, 7); g.fill(); g.fillRect(-3.5, 0, 7, 22); g.restore(); }
    for (let i = 0; i < 9; i += 1) {
      const k = (t - 1.1 - i * 0.36) / 0.85;
      if (k > 0 && k < 1) { const y = lerp(top - 330, top - 4, k * k); g.save(); g.globalAlpha = cl(k * 5) * cl((1 - k) * 8); g.beginPath(); g.ellipse(CX + Math.sin(i * 2.1) * 16, y, 24, 24, 0, 0, 7); g.fillStyle = LIME; g.fill(); text('$', CX + Math.sin(i * 2.1) * 16, y + 11, 31, INK, { weight: 750 }); g.restore(); }
    }
    const holder = { x: CX, y: CY - S * 5.2 + Math.sin(t * 1.5) * 5 }, hand = { x: 1420, y: 440 };
    const kx = lerp(holder.x, hand.x, taken), ky = lerp(holder.y, hand.y, taken) - Math.sin(taken * Math.PI) * 90;
    const come = ease((t - at('b1').s + 0.1) / 0.9);
    if (come > 0) layer(come, () => thief(1555, 480, 1.05), (1 - come) * 260);
    if (keys > 0) {
      g.save(); g.globalAlpha = keys;
      if (taken < 0.02 || alarm > 0.02) { g.strokeStyle = alarm > 0.02 ? RED : '#fff'; g.globalAlpha = keys * (alarm > 0.02 ? alarm : 1); g.lineWidth = 4; g.setLineDash([12, 12]); g.lineDashOffset = -t * 45; g.beginPath(); g.moveTo(kx, ky + 36); g.quadraticCurveTo(lerp(kx, CX, 0.6), top - 60, CX, top); g.stroke(); }
      g.restore();
      layer(keys, () => keyBadge(kx, ky, 44, taken > 0.5 ? RED : '#fff', taken > 0.5 ? '#fff' : INK), 0, 0, back(keys), kx, ky);
    }
    for (let i = 0; i < 12; i += 1) {
      const k = (t - open - 0.25 - i * 0.12) / 0.95;
      if (k > 0 && k < 1) { const x = lerp(CX, 1540, k), y = lerp(top, 640, k) - Math.sin(k * Math.PI) * 210; g.save(); g.globalAlpha = cl(k * 6) * cl((1 - k) * 6); g.beginPath(); g.arc(x, y, 22, 0, 7); g.fillStyle = LIME; g.fill(); text('$', x, y + 10, 28, INK, { weight: 750 }); g.restore(); }
    }
  }, 0, 0, push, CX, CY);
  chip('Your smart contract', 560, 660, ease((t - 2.4) / 0.5) * (1 - io((t - at('b1').s) / 0.4)));
  if (t > 2.4) layer(ease((t - 2.4) / 0.5) * (1 - io((t - at('b1').s) / 0.4)), () => { g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(745, 660); g.lineTo(890, 590); g.stroke(); });
  chip('The key holder', 1230, 296, ease((t - a2 - 1.7) / 0.5) * (1 - io((t - at('b1').s) / 0.4)));
  chip('The thief controls it', 560, 420, ease((t - open - 0.3) / 0.5), RED, '#fff', 38);
}

function sceneQuestion(t: number) {
  const k = io((t - at('b3').s + 0.35) / 0.6);
  if (k <= 0) return;
  g.save(); g.beginPath(); g.arc(CX, CY - 60, k * 1300, 0, 7); g.clip(); g.fillStyle = LIME; g.fillRect(0, 0, W, H);
  const z = 1 + 0.03 * (t - at('b3').s);
  layer(ease((t - at('b3').s) / 0.5), () => { text('Do you know', CX, 480, 170, INK, { weight: 700, wide: true }); text('who holds yours?', CX, 660, 170, INK, { weight: 700, wide: true }); }, 0, (1 - ease((t - at('b3').s) / 0.6)) * 50, z);
  g.restore();
}

const ADDRESS = '0x7c3A91f0B2e84D6a5C19d3E7F6b02A48c5D1e9F0';
function sceneScan(t: number) {
  const c1 = at('c1').s, c2 = at('c2').s, c3 = at('c3').s, c4 = at('c4').s;
  const inn = ease((t - c1 + 0.2) / 0.9), typed = Math.floor(cl((t - c2 - 0.2) / 1.9) * ADDRESS.length), click = c2 + 2.75, done = t > c3 + 0.35;
  const zoom = io((t - c4 - 0.2) / 1.2), scale = 1 + 0.16 * zoom, x = 310, w = 1300, y = 96, h = 800;
  layer(inn, () => {
    g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 80; g.shadowOffsetY = 36; box(x, y, w, h, 22, PAPER); g.restore();
    g.save(); g.beginPath(); g.roundRect(x, y, w, h, 22); g.clip();
    logo(x + 44, y + 32, 48, INK); text('ControlKept', x + 108, y + 67, 32, INK, { weight: 700, align: 'left' }); text('Free scan', x + w - 44, y + 66, 27, GREY, { align: 'right' });
    g.fillStyle = LINE; g.fillRect(x, y + 108, w, 2);
    text('Contract address', x + 44, y + 165, 27, INK, { align: 'left' });
    box(x + 44, y + 186, 900, 78, 9, '#fff', INK, 3);
    if (typed) text(ADDRESS.slice(0, typed), x + 68, y + 235, 30, INK, { weight: 500, align: 'left' }); else text('0x…', x + 68, y + 235, 30, '#8ba095', { weight: 500, align: 'left' });
    const press = during(t, click - 0.05, click + 0.3, 0.12);
    box(x + 962, y + 186 + press * 4, 294, 78, 9, press > 0.4 ? INK : '#12583b'); text(t > click && !done ? 'Scanning…' : 'Scan contract', x + 1109, y + 236 + press * 4, 30, '#fff');
    if (done) {
      const cols: [string, string, number, boolean][] = [['Who is in control', 'One single wallet', c3 + 0.5, true], ['Can the code change?', 'Yes', c3 + 2.1, true], ['Is it paused?', 'No', c3 + 2.7, false]];
      cols.forEach(([label, value, when, hot], i) => { const k = ease((t - when) / 0.45); layer(k, () => { const bx = x + 44 + i * 412; box(bx, y + 304, 388, 142, 12, hot ? '#fbe3df' : '#e4ece4'); text(label, bx + 24, y + 352, 26, GREY, { weight: 550, align: 'left' }); text(value, bx + 24, y + 412, 40, hot ? '#b42318' : INK, { weight: 700, align: 'left' }); }, 0, (1 - k) * 26); });
      const rows: [string, string, string, string, string, number][] = [['High', '#b42318', '#fff', 'One wallet holds the power', 'If its key is stolen, the thief gets everything it can do.', c4 + 0.1], ['Medium', '#fbe38a', INK, 'The code can be changed', 'One update can replace all the rules.', c4 + 0.75]];
      rows.forEach(([level, bg, ink, title, sub, when], i) => { const k = ease((t - when) / 0.45); layer(k, () => { const ry = y + 490 + i * 130; g.fillStyle = LINE; g.fillRect(x + 44, ry - 16, w - 88, 2); box(x + 44, ry + 12, 140, 52, 8, bg); text(level, x + 114, ry + 48, 27, ink, { weight: 700 }); text(title, x + 220, ry + 44, 36, INK, { weight: 700, align: 'left' }); text(sub, x + 220, ry + 88, 28, GREY, { weight: 500, align: 'left' }); }, 0, (1 - k) * 26); });
    }
    text('Example', x + w - 44, y + h - 28, 23, GREY, { weight: 500, align: 'right' });
    g.restore();
    const move = io((t - c2 - 2.0) / 0.65), cx = lerp(x + 1180, x + 1130, move), cy = lerp(y + 620, y + 236, move) , gone = 1 - io((t - click - 0.5) / 0.3);
    if (t > c2 + 1.7) layer(gone * io((t - c2 - 1.7) / 0.3), () => { g.save(); g.translate(cx, cy); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 46); g.lineTo(12, 36); g.lineTo(20, 54); g.lineTo(29, 50); g.lineTo(21, 33); g.lineTo(36, 32); g.closePath(); g.fillStyle = '#000'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); g.restore(); });
  }, 0, (1 - inn) * 900 - zoom * 74, scale, CX, 470);
}

function sceneFix(t: number) {
  const d1 = at('d1').s, d2 = at('d2').s, d3 = d2 + 1.8, d4 = at('d4').s;
  const shared = cl((t - d2 - 0.5) / 1.1), k = ease((t - d1 + 0.2) / 0.8);
  layer(k, () => drawBlocks(g, { x: CX, y: CY + 20, size: S, reach: 9, time: t, shared, keys: 1, taken: io((t - d4 + 0.35) / 0.4) }), 0, (1 - k) * 60, 1.05, CX, CY);
  const agree = ease((t - d3 - 0.2) / 0.5);
  if (agree > 0 && t < d4) for (const [side, wait] of [[-1, 0], [0, 0.35]] as const) { const q = back((t - d3 - 0.3 - wait) / 0.45); if (t > d3 + 0.3 + wait) { const x = CX + side * S * 2.35 * 1.05, y = CY + 20 - S * (side ? 4.55 : 5.15) * 1.05 - 58; layer(1, () => { g.beginPath(); g.arc(x, y, 26, 0, 7); g.fillStyle = '#fff'; g.fill(); tick(x, y, 24, '#12583b'); }, 0, 0, q, x, y); } }
  chip('What to fix first', 960, 178, ease((t - d1 - 0.2) / 0.5) * (1 - io((t - d2 + 0.05) / 0.35)), LIME);
  chip('Three people, one key each', 960, 178, ease((t - d2 - 0.9) / 0.5) * (1 - io((t - d3) / 0.3)), LIME);
  chip('Two must agree', 960, 146, ease((t - d3 - 0.3) / 0.5) * (1 - io((t - d4) / 0.3)), LIME);
  const come = ease((t - d4 + 0.35) / 0.8);
  if (come > 0) {
    layer(come, () => { thief(1570, 520, 1); keyBadge(1440, 470, 42, RED, '#fff'); }, (1 - come) * 260);
    const beam = io((t - d4 - 0.35) / 0.4);
    if (beam > 0) { g.save(); g.strokeStyle = RED; g.lineWidth = 5; g.setLineDash([14, 12]); g.lineDashOffset = -t * 60; g.beginPath(); g.moveTo(1395, 480); g.lineTo(lerp(1395, 1160, beam), lerp(480, 500, beam)); g.stroke(); g.restore(); }
    const hit = back((t - d4 - 0.7) / 0.5);
    if (t > d4 + 0.7) { g.save(); g.strokeStyle = LIME; g.lineWidth = 9; g.lineCap = 'round'; g.globalAlpha = cl((t - d4 - 0.7) * 5); g.beginPath(); g.ellipse(CX, 500, 200 * hit, 240 * hit, 0, -1.15, 1.15); g.stroke(); g.restore(); chip('Blocked', 1300, 660, ease((t - d4 - 0.8) / 0.4), LIME, INK, 42); }
  }
}

function device(x: number, y: number, state: 'good' | 'bad', k: number) {
  box(x - 135, y - 235, 270, 470, 38, '#04100b', '#466558', 4); box(x - 117, y - 217, 234, 434, 24, state === 'good' ? PAPER : '#fbe3df');
  const c = state === 'good' ? '#12583b' : '#d92d20'; g.beginPath(); g.arc(x, y - 40, 66 * (0.85 + 0.15 * back(k)), 0, 7); g.fillStyle = c; g.fill();
  if (state === 'good') tick(x, y - 40, 60, '#fff', cl(k * 1.4)); else { g.strokeStyle = '#fff'; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 24, y - 64); g.lineTo(x + 24, y - 16); g.moveTo(x + 24, y - 64); g.lineTo(x - 24, y - 16); g.stroke(); }
  text(state === 'good' ? 'It works' : 'Error', x, y + 92, 38, state === 'good' ? INK : '#b42318', { weight: 700 });
}
function sceneRelease(t: number) {
  const e1 = at('e1').s, e2 = at('e2').s, e3 = at('e3').s, k = ease((t - e1 + 0.2) / 0.7), y = 540;
  layer(k, () => {
    box(230, y + 72, 1180, 16, 8, '#1d5a42');
    g.save(); g.fillStyle = '#3c7a5f'; for (let i = 0; i < 30; i += 1) { const x = 240 + ((i * 40 + t * 70) % 1160); g.fillRect(x, y + 78, 16, 4); } g.restore();
    const broken = e3 + 0.75, backAgain = e3 + 1.75;
    const first = cl((t - e2 - 0.1) / 3.0), px = (q: number) => lerp(300, 1500, q);
    const block = (q: number, colors: [string, string, string], name: string) => { const x = px(q), a = cl(q * 12) * cl((1 - q) * 9); layer(a, () => { iso(x, y - 32, 56, 60, colors); text(name, x, y + 142, 30, '#fff', { alpha: 1 }); }); };
    const firstQ = first < 0.42 ? first : first < 0.62 ? 0.42 : lerp(0.42, 1, (first - 0.62) / 0.38);
    block(firstQ, first > 0.55 ? LIME_BLOCK : WHITE_BLOCK, 'New version');
    // The test gate.
    const gx = px(0.42); box(gx - 110, y - 215, 220, 78, 14, first > 0.55 && t < e3 ? LIME : PAPER); text('Test', gx, y - 163, 40, INK, { weight: 700 });
    g.strokeStyle = first > 0.55 && t < e3 ? LIME : PAPER; g.lineWidth = 9; g.beginPath(); g.moveTo(gx - 98, y - 137); g.lineTo(gx - 98, y + 72); g.moveTo(gx + 98, y - 137); g.lineTo(gx + 98, y + 72); g.stroke();
    if (first > 0.55 && t < e3) { g.beginPath(); g.arc(gx + 104, y - 212, 27, 0, 7); g.fillStyle = '#fff'; g.fill(); tick(gx + 104, y - 212, 25, '#12583b', cl((first - 0.55) * 8)); }
    if (t > e3 - 0.1 && t < backAgain + 0.3) block(lerp(0.55, 1, cl((t - e3 + 0.1) / 0.85)), RED_BLOCK, 'Problem');
    const bad = t > broken && t < backAgain;
    if (t > broken - 0.1) { const q = cl((t - backAgain + 0.75) / 0.75); if (q > 0 && q < 1) layer(1, () => { iso(lerp(1500, 1690, q), y - 340 + Math.sin(q * Math.PI) * -60 + q * 120, 46, 50, LIME_BLOCK); }); }
    device(1690, y + 10, bad ? 'bad' : 'good', bad ? (t - broken) / 0.3 : t < broken ? 1 : (t - backAgain) / 0.4);
    text('Your customers', 1690, y + 305, 32, '#fff');
    chip('Last good version is back', 1225, 300, ease((t - backAgain - 0.1) / 0.5), LIME, INK, 38);
  }, (1 - k) * 120);
}

const NAMES = ['Build', 'Automate', 'Operate', 'Grow'];
/** The four services stay on top, so that the viewer knows where the film is. */
function strip(t: number) {
  const starts = ['e1', 'm1', 'o1', 'w1'].map((id) => at(id).s), end = at('p1').s, k = ease((t - starts[0] + 0.1) / 0.5) * (1 - io((t - end + 0.4) / 0.35));
  if (k <= 0) return;
  layer(k, () => NAMES.forEach((name, i) => {
    const on = io((t - starts[i] + 0.15) / 0.35) * (i < 3 ? 1 - io((t - starts[i + 1] + 0.15) / 0.35) : 1), x = 440 + i * 347;
    box(x - 160, 52, 320, 78, 12, '#16432f'); layer(on, () => box(x - 160, 52, 320, 78, 12, LIME));
    text(`${i + 1}. ${name}`, x, 104, 36, on > 0.5 ? INK : SOFT, { weight: 700 });
  }), 0, (1 - k) * -60);
}
/** What the client gets from a service. */
const benefit = (value: string, t: number, when: number) => chip(value, CX, 852, ease((t - when) / 0.5), LIME, INK, 40);

function person(x: number, y: number, s: number, color = PAPER) {
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = color; g.beginPath(); g.arc(0, -46, 42, 0, 7); g.fill();
  g.beginPath(); g.moveTo(-82, 106); g.quadraticCurveTo(-82, 14, 0, 14); g.quadraticCurveTo(82, 14, 82, 106); g.closePath(); g.fill(); g.restore();
}
function paper(x: number, y: number, title: string, k: number, done: number, fill = PAPER) {
  layer(k, () => { box(x - 150, y - 48, 300, 96, 14, fill); text(title, x - 24, y + 11, 31, INK, { weight: 650 }); if (done > 0) { g.beginPath(); g.arc(x + 114, y, 21, 0, 7); g.fillStyle = '#12583b'; g.fill(); tick(x + 114, y, 19, LIME, done); } });
}

function sceneFour(t: number) {
  const k1 = at('k1').s, short = ['Safe updates', 'Less routine work', 'Calm releases', 'Users who trust you'];
  NAMES.forEach((name, i) => {
    const k = ease((t - k1 - 0.15 - i * 0.28) / 0.55), x = 318 + i * 428;
    layer(k, () => { box(x - 204, 270, 408, 400, 22, PAPER); box(x - 175, 312, 84, 84, 16, INK); text(String(i + 1), x - 133, 372, 50, LIME, { weight: 750 }); text(name, x - 175, 505, 62, INK, { weight: 700, wide: true, align: 'left' }); text(short[i], x - 175, 580, 36, GREY, { weight: 550, align: 'left' }); }, 0, (1 - k) * 90);
  });
}

function sceneAutomate(t: number) {
  const m1 = at('m1').s, m2 = at('m2').s, m3 = at('m3').s, k = ease((t - m1 + 0.2) / 0.7), y = 510;
  layer(k, () => {
    box(150, y + 66, 1620, 12, 6, '#1d5a42');
    const run = (start: number, title: string) => { const q = cl((t - start) / 3.1); if (q <= 0 || q >= 1) return; const x = lerp(190, 1730, q); paper(x, y, title, cl(q * 9) * cl((1 - q) * 9), q > 0.5 ? cl((q - 0.5) * 10) : 0); };
    ['Weekly report', 'Same question', 'New alert', 'Weekly report', 'Same question'].forEach((title, i) => run(m1 + 0.9 + i * 0.95, title));
    if (t > m3 - 0.4) ['Weekly report', 'New alert', 'Same question'].forEach((title, i) => run(m3 - 0.4 + i * 0.95, title));
    // A payment stops and waits for a person.
    const ask = m2 + 0.15, up = io((t - ask - 1.0) / 0.6), ok = cl((t - ask - 1.75) / 0.3), away = io((t - ask - 2.35) / 0.6);
    if (t > ask && t < m3 + 0.3) { const inn = ease((t - ask) / 0.9); paper(lerp(lerp(190, 690, inn), 1275, up) + away * 480, lerp(y, 270, up) + away * 240, '$ Payment', cl((t - ask) * 4) * (1 - away), ok, '#fbe38a'); }
    const p = ease((t - m2 - 0.3) / 0.6) * (1 - io((t - m3 + 0.1) / 0.4)); layer(p, () => { person(1545, 262, 0.95); text('Your team decides', 1545, 408, 32, '#fff'); }, 0, (1 - p) * 40);
    // The machine.
    box(CX - 135, y - 150, 270, 300, 30, INK, LIME, 7);
    const spin = t * 2.2; g.save(); g.strokeStyle = LIME; g.fillStyle = LIME; g.lineWidth = 15; g.lineCap = 'round'; for (const o of [0, Math.PI]) { g.beginPath(); g.arc(CX, y, 66, spin + o, spin + o + 2.2); g.stroke(); const q = spin + o + 2.3; g.save(); g.translate(CX + Math.cos(q) * 66, y + Math.sin(q) * 66); g.rotate(q + Math.PI / 2); g.beginPath(); g.moveTo(-8, -26); g.lineTo(26, 0); g.lineTo(-8, 26); g.fill(); g.restore(); } g.restore();
  }, (1 - k) * 120);
  benefit('You get: hours back every week', t, m3 - 0.05);
}

function sceneOperate(t: number) {
  const o1 = at('o1').s, o2 = at('o2').s, k = ease((t - o1 + 0.2) / 0.7), turn = io((t - o2 + 0.15) / 0.55);
  layer(k * (1 - turn), () => {
    const items: [string, string, number][] = [['Plan', 'What will change', o1 + 1.9], ['Approval', 'A named person says yes', o1 + 3.1], ['Release', 'With a way back', o1 + 4.2]];
    items.forEach(([name, note, when], i) => {
      const x = 400 + i * 560, on = io((t - when) / 0.35);
      if (i < 2) { box(x + 200, 497, 160, 10, 5, '#1d5a42'); const fill = io((t - items[i + 1][2] + 0.5) / 0.5); if (fill > 0) box(x + 200, 497, 160 * fill, 10, 5, LIME); }
      box(x - 205, 350, 410, 300, 22, PAPER); g.beginPath(); g.arc(x, 445, 50, 0, 7); g.fillStyle = on > 0.5 ? '#12583b' : LINE; g.fill();
      if (on > 0) tick(x, 445, 44, LIME, cl((t - when) / 0.35)); text(name, x, 562, 52, INK, { weight: 700 }); text(note, x, 612, 31, GREY, { weight: 550 });
    });
    layer(ease((t - o1 - 2.7) / 0.5), () => person(960, 262, 0.72, LIME));
  }, -turn * 160 + (1 - k) * 120);
  layer(turn, () => {
    const q = ease((t - o2 - 0.2) / 0.5); layer(q, () => { person(330, 610, 1.15); box(190, 300, 430, 150, 22, LIME); g.beginPath(); g.moveTo(300, 446); g.lineTo(330, 500); g.lineTo(370, 446); g.fillStyle = LIME; g.fill(); text('What changed?', 405, 393, 48, INK, { weight: 700 }); }, 0, (1 - q) * 40);
    box(760, 215, 960, 540, 22, PAPER); text('Release record', 810, 292, 44, INK, { weight: 700, align: 'left' }); text('Example', 1670, 290, 26, GREY, { weight: 500, align: 'right' });
    const rows = [['Change', 'New staking page'], ['Approved by', 'Product lead'], ['Checked', 'Tests and wallet connection'], ['Way back', 'Last version, 2 minutes']];
    rows.forEach(([a, b], i) => { const w = ease((t - o2 - 0.7 - i * 0.28) / 0.4), y = 390 + i * 98; const hot = i === 0 ? io((t - o2 - 2.0) / 0.4) : 0; if (hot > 0) layer(hot, () => box(785, y - 56, 910, 84, 10, LIME)); g.fillStyle = LINE; g.fillRect(810, y + 32, 860, 2); layer(w, () => { text(a, 810, y, 34, hot > 0.5 ? INK : GREY, { weight: 550, align: 'left' }); text(b, 1090, y, 36, INK, { weight: 700, align: 'left' }); }); });
  }, (1 - turn) * 160);
  benefit('You get: clear answers, no guessing', t, o2 + 1.7);
}

function sceneGrow(t: number) {
  const w1 = at('w1').s, w2 = at('w2').s, k = ease((t - w1 + 0.2) / 0.7), turn = io((t - w2 + 0.15) / 0.55);
  layer(k * (1 - turn), () => {
    box(300, 215, 560, 560, 22, PAPER); text('How to use', 350, 310, 54, INK, { weight: 700, align: 'left' }); text('the staking page', 350, 372, 54, INK, { weight: 700, align: 'left' });
    [430, 390, 450, 330, 410].forEach((w, i) => { const q = cl((t - w1 - 1.5 - i * 0.22) / 0.35); if (q > 0) box(350, 425 + i * 58, w * q, 20, 10, i === 0 ? '#12583b' : LINE); });
    [['How do I start?', 0], ['Is there a fee?', 1], ['Who can help me?', 2]].forEach(([question, i]) => { const n = Number(i), q = ease((t - w1 - 1.1 - n * 0.55) / 0.4), y = 290 + n * 178, a = ease((t - w1 - 1.7 - n * 0.55) / 0.4); layer(q, () => { person(1060, y + 10, 0.62, SOFT); box(1150, y - 48, 440, 92, 20, '#16432f'); text(String(question), 1180, y + 11, 36, '#fff', { align: 'left' }); }, (1 - q) * 40); if (a > 0) layer(a, () => { g.beginPath(); g.arc(1650, y - 2, 36, 0, 7); g.fillStyle = LIME; g.fill(); tick(1650, y - 2, 32, INK, a); }); });
  }, -turn * 160 + (1 - k) * 120);
  layer(turn, () => {
    const cut = io((t - w2 - 0.45) / 0.45), fact = ease((t - w2 - 0.9) / 0.5);
    box(430, 235, 1060, 170, 22, '#16432f'); text('"Fully audited"', CX, 342, 60, SOFT, { weight: 650 }); if (cut > 0) { g.strokeStyle = RED; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(730, 322); g.lineTo(lerp(730, 1190, cut), 322); g.stroke(); }
    layer(fact, () => { box(430, 450, 1060, 300, 22, PAPER); text('Version 1.2 was audited in May.', CX, 556, 56, INK, { weight: 700 }); text('Here is the report, and what changed since.', CX, 622, 38, GREY, { weight: 550 }); g.beginPath(); g.arc(CX, 692, 30, 0, 7); g.fillStyle = '#12583b'; g.fill(); tick(CX, 692, 27, LIME, cl((t - w2 - 1.4) / 0.35)); text('Example', 1455, 725, 24, GREY, { weight: 500, align: 'right' }); }, 0, (1 - fact) * 50);
  }, (1 - turn) * 160);
  benefit('You get: users who can trust what you say', t, w2 + 1.5);
}

function scenePrice(t: number) {
  const p1 = at('p1').s, p2 = at('p2').s, p3 = at('p3').s, a = ease((t - p1 + 0.15) / 0.6), b = io((t - p2 + 0.15) / 0.5), c = io((t - p3 + 0.15) / 0.5);
  layer(a * (1 - b), () => {
    ['Who controls it?', 'What can run itself?', 'What went wrong?', 'Is it all true?'].forEach((question, i) => { const q = ease((t - p1 - i * 0.22) / 0.5), x = 318 + i * 428; layer(q, () => { box(x - 204, 180, 408, 300, 22, PAPER); text(NAMES[i], x, 275, 56, INK, { weight: 700, wide: true }); text(question, x, 336, 34, GREY, { weight: 550 }); text('Check', x, 432, 40, '#12583b', { weight: 700 }); }, 0, (1 - q) * 70); });
    const q = back((t - p1 - 2.1) / 0.5); if (t > p1 + 2.1) layer(cl((t - p1 - 2.1) * 5), () => { text('$150', CX, 740, 210, LIME, { weight: 750, wide: true }); text('for each check', CX, 815, 42, '#fff'); }, 0, 0, 0.8 + 0.2 * q, CX, 690);
  });
  layer(b * (1 - c), () => ([['Starter', '$150', '3 hours'], ['Pro', '$500', '10 hours'], ['Scale', '$1,100', '25 hours']] as const).forEach(([name, price, hours], i) => {
    const q = ease((t - p2 - 0.05 - i * 0.15) / 0.45), x = 420 + i * 540, dark = i === 1; layer(q, () => { box(x - 245, 210, 490, 520, 24, dark ? LIME : PAPER); text(name, x, 325, 58, INK, { weight: 700 }); text(price, x, 485, 104, INK, { weight: 750, wide: true }); text('a month', x, 545, 38, INK, { weight: 550 }); text(`${hours} of work`, x, 655, 42, INK, { weight: 700 }); }, 0, (1 - q) * 80);
  }));
  layer(c, () => {
    for (let i = 0; i < 7; i += 1) { const x = 432 + i * 176, on = back((t - p3 - 0.3 - i * 0.19) / 0.3); layer(1, () => { const lit = t > p3 + 0.3 + i * 0.19; box(x - 74, 215, 148, 168, 18, lit ? PAPER : '#16432f'); g.fillStyle = lit ? '#12583b' : '#1d5a42'; g.beginPath(); g.roundRect(x - 74, 215, 148, 44, [18, 18, 0, 0]); g.fill(); text(String(i + 1), x, 348, 74, lit ? INK : SOFT, { weight: 750 }); }, 0, 0, t > p3 + 0.3 + i * 0.19 ? 0.85 + 0.15 * on : 1, x, 300); }
    const q = back((t - p3 - 2.35) / 0.5); if (t > p3 + 2.35) layer(cl((t - p3 - 2.35) * 5), () => { text('7 days to try us', CX, 570, 118, '#fff', { weight: 750, wide: true }); text('or your money back', CX, 705, 118, LIME, { weight: 750, wide: true }); }, 0, 0, 0.88 + 0.12 * q, CX, 620);
    text('Monthly plans, first month. Full refund up to 1, 3 or 6 hours of work; after that, the hours that are left.', CX, 812, 31, SOFT, { weight: 500, alpha: io((t - p3 - 2.7) / 0.4) });
  });
}

function sceneSteps(t: number) {
  const steps: [string, string, string][] = [['g2', 'You tell us', 'the problem'], ['g3', 'You see', 'the price'], ['g4', 'We do the work', 'and write it down'], ['g5', 'Your team', 'takes over']];
  const g6 = at('g6').s, dim = io((t - g6 + 0.1) / 0.5);
  layer(1 - dim, () => steps.forEach(([id, a, b], i) => {
    const when = at(id).s - 0.1, base = ease((t - at('g1').s + 0.1 - i * 0.12) / 0.7), k = back((t - when) / 0.6), on = t > when, x = 360 + i * 400, y = 640 - i * 62;
    const lift = on ? k * 150 : 0;
    layer(base, () => {
      iso(x, y - lift, 112, 60 + lift, on ? (i === 3 ? LIME_BLOCK : WHITE_BLOCK) : ['#1b5c44', '#123f2f', '#0c2e22']);
      if (on) { g.save(); g.transform(1, -0.5, 1, 0.5, x, y - lift); g.restore(); text(String(i + 1), x, y - lift + 24, 66, INK, { weight: 750, wide: true, alpha: cl((t - when) * 4) }); }
      layer(on ? ease((t - when - 0.1) / 0.45) : 0, () => { text(a, x, y + 178, 38, '#fff', { weight: 650 }); text(b, x, y + 224, 38, '#fff', { weight: 650 }); });
    }, 0, (1 - base) * 80);
  }));
  const k = ease((t - g6) / 0.6);
  layer(k, () => { keyBadge(CX, 330, 104, LIME, INK); text('We never ask for', CX, 580, 118, '#fff', { weight: 700, wide: true }); text('your private key', CX, 706, 118, '#fff', { weight: 700, wide: true }); }, 0, (1 - k) * 40, 1 + 0.015 * (t - g6));
}

function sceneEnd(t: number) {
  const h1 = at('h1').s, h2 = at('h2').s, k = ease((t - h1 + 0.2) / 0.8), up = io((t - h2 + 0.15) / 0.8);
  ghost(k * (1 - 0.6 * up), { x: CX, y: CY + 40 + up * 470, size: S * (1.05 + 0.3 * up), reach: 9, time: t, shared: 1, keys: 1 - up });
  if (up > 0) layer(ease((t - h2 + 0.05) / 0.6), () => {
    font(56, 700); const left = CX - (92 + g.measureText('ControlKept').width) / 2;
    logo(left, 150, 72); text('ControlKept', left + 92, 205, 56, '#fff', { weight: 700, align: 'left' });
    text('Start with', CX, 390, 150, '#fff', { weight: 700, wide: true }); text('a free scan', CX, 540, 150, '#fff', { weight: 700, wide: true });
  }, 0, (1 - ease((t - h2 + 0.05) / 0.7)) * 50);
  const u = back((t - h2 - 0.75) / 0.5);
  if (t > h2 + 0.75) layer(cl((t - h2 - 0.75) * 4), () => { box(CX - 380, 620, 760, 108, 14, LIME); text('controlkept.com', CX, 691, 54, INK, { weight: 700 }); }, 0, 0, 0.85 + 0.15 * u, CX, 674);
  text('Then try any of the four services from $150', CX, 806, 38, '#fff', { weight: 600, alpha: io((t - h2 - 1.4) / 0.5) });
}

function captions(t: number) {
  const index = cues.findIndex((cue, i) => t >= cue.s - 0.08 && t < Math.min((cues[i + 1]?.s ?? 1e9) - 0.08, cue.e + 0.75));
  const cue = cues[index];
  if (!cue || ['b3', 'g6', 'h2'].includes(cue.id)) return;
  const k = ease((t - cue.s + 0.08) / 0.25);
  font(44, 600);
  let lines = [cue.text];
  if (g.measureText(cue.text).width > 1500) { const words = cue.text.split(' '); let cut = 1, best = 1e9; for (let i = 1; i < words.length; i += 1) { const d = Math.abs(words.slice(0, i).join(' ').length - words.slice(i).join(' ').length); if (d < best) { best = d; cut = i; } } lines = [words.slice(0, cut).join(' '), words.slice(cut).join(' ')]; }
  const wide = Math.max(...lines.map((line) => g.measureText(line).width)) + 72, h = lines.length * 58 + 34, y = 1030 - h;
  layer(k, () => { box(CX - wide / 2, y, wide, h, 14, 'rgba(4,16,11,.82)'); lines.forEach((line, i) => text(line, CX, y + 61 + i * 58, 44, '#fff')); });
}

function frame(t: number, words = true) {
  const start = (id: string) => at(id).s;
  const c1 = start('c1'), d1 = start('d1'), k1 = start('k1'), h1 = start('h1');
  background();
  const behind = during(t, c1 - 0.3, d1 - 0.05, 0.5) + during(t, k1 - 0.3, h1 - 0.05, 0.5);
  if (behind > 0) ghost(behind * 0.3, { x: CX, y: 760, size: 78, reach: 11, time: t, shared: 0, plain: true });
  if (t < c1 - 0.25) sceneRisk(t);
  if (t < c1) sceneQuestion(t);
  if (t >= c1 - 0.25 && t < c1 + 0.4) { const k = io((t - c1 + 0.25) / 0.55); g.save(); g.fillStyle = LIME; g.fillRect(0, 0, W, H * (1 - k)); g.restore(); }
  const scenes: [string, string, (t: number) => void][] = [['c1', 'd1', sceneScan], ['d1', 'k1', sceneFix], ['k1', 'e1', sceneFour], ['e1', 'm1', sceneRelease], ['m1', 'o1', sceneAutomate], ['o1', 'w1', sceneOperate], ['w1', 'p1', sceneGrow], ['p1', 'g1', scenePrice], ['g1', 'h1', sceneSteps]];
  for (const [from, to, scene] of scenes) if (t > start(from) - 0.25 && t < start(to)) layer(1 - io((t - start(to) + 0.45) / 0.4), () => scene(t));
  if (t > start('e1') && t < start('m1')) layer(1 - io((t - start('m1') + 0.45) / 0.4), () => benefit('You get: updates without the fear', t, start('e3') + 2.2));
  strip(t);
  if (t > h1 - 0.25) sceneEnd(t);
  if (words) captions(t);
  const end = (window as unknown as { filmLength: number }).filmLength;
  const dark = Math.max(1 - t / 0.5, (t - end + 0.6) / 0.6);
  if (dark > 0) { g.fillStyle = `rgba(4,16,11,${cl(dark)})`; g.fillRect(0, 0, W, H); }
}
type Timing = { cue: Cue[]; dur: number };
const marks = (data: Timing) => [0, ...data.cue.flatMap((cue) => [cue.s, cue.e]), data.dur];
/** The scenes follow timing.json. The voice can be slower or faster, so its clock is translated to theirs. */
let clock = (t: number) => t;
function setFilm(voice: Timing, scenes: Timing) {
  cues = scenes.cue;
  (window as unknown as { filmLength: number }).filmLength = scenes.dur;
  const from = marks(voice), to = marks(scenes);
  clock = (t) => { let i = 1; while (i < from.length - 1 && t > from[i]) i += 1; return to[i - 1] + (cl((t - from[i - 1]) / (from[i] - from[i - 1])) * (to[i] - to[i - 1])); };
}
Object.assign(window, { setFilm, frame: (t: number, words = true) => frame(clock(t), words), sceneFrame: frame });
