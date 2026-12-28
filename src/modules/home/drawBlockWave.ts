// The picture of the home page and the film: a wave of blocks, one contract, and the keys that control it.

type Rgb = [number, number, number];
const DEEP: Rgb = [24, 72, 53];
const LEFT: Rgb = [15, 50, 37];
const RIGHT: Rgb = [9, 34, 25];
const LIME: Rgb = [184, 240, 74];
const RED: Rgb = [240, 82, 68];
const WHITE: Rgb = [255, 255, 255];

const mix = (a: Rgb, b: Rgb, k: number): Rgb => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const css = ([r, g, b]: Rgb, alpha = 1) => `rgba(${r | 0},${g | 0},${b | 0},${alpha})`;
const clamp = (value: number) => Math.min(1, Math.max(0, value));
const smooth = (value: number) => { const k = clamp(value); return k * k * (3 - 2 * k); };

export type WaveOptions = {
  /** Centre of the wave and the width of one block, in pixels. */
  x: number;
  y: number;
  size: number;
  /** Blocks from the centre to the edge. */
  reach: number;
  /** Seconds since the start. */
  time: number;
  /** 0: one wallet holds the key. 1: two of three people must agree. */
  shared: number;
  /** Pointer position in pixels, or null. */
  pointer?: { x: number; y: number } | null;
  /** 0 hides the keys and 1 shows them. Without it, they appear after a second. */
  keys?: number;
  /** Removes the red light around the contract. */
  calm?: boolean;
  /** 1 removes the third key. */
  taken?: number;
  /** 1 turns the wave red. */
  alarm?: number;
  /** Hides the contract and the keys. */
  plain?: boolean;
  /** Text under the keys. */
  labels?: boolean;
  font?: string;
};

function block(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, top: Rgb, left: Rgb, right: Rgb) {
  const half = width / 2;
  const face = (points: number[], color: Rgb) => {
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.closePath();
    ctx.fillStyle = css(color);
    ctx.fill();
  };
  face([x - width, y, x, y + half, x, y + half + height, x - width, y + height], left);
  face([x + width, y, x, y + half, x, y + half + height, x + width, y + height], right);
  face([x, y - half, x + width, y, x, y + half, x - width, y], top);
}

export function keyIcon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.lineWidth = r * 0.17;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.arc(-r * 0.27, 0, r * 0.24, 0, 7);
  ctx.moveTo(-r * 0.03, 0);
  ctx.lineTo(r * 0.52, 0);
  ctx.moveTo(r * 0.3, 0);
  ctx.lineTo(r * 0.3, r * 0.2);
  ctx.moveTo(r * 0.5, 0);
  ctx.lineTo(r * 0.5, r * 0.2);
  ctx.stroke();
  ctx.restore();
}

/** Draws one frame. The same options always give the same picture. */
export function drawBlockWave(ctx: CanvasRenderingContext2D, options: WaveOptions) {
  const { x: cx, y: cy, size, reach, time, pointer, plain } = options;
  const shared = smooth(options.shared);
  const crestColor = mix(LIME, RED, options.alarm ?? 0);
  const rise = (distance: number) => smooth((time - 0.05 - distance * 0.055) / 0.9);

  for (let sum = -2 * reach; sum <= 2 * reach; sum += 1) {
    for (let i = -reach; i <= reach; i += 1) {
      const j = sum - i;
      if (Math.abs(j) > reach) continue;
      const distance = Math.hypot(i, j);
      if (distance > reach + 0.3) continue;
      const edge = smooth((reach + 0.8 - distance) / 3.2) * rise(distance);
      if (edge < 0.02) continue;
      const x = cx + (i - j) * size;
      const flat = cy + (i + j) * size * 0.5;
      const wave = Math.sin(distance * 0.95 - time * 1.7) * 0.5 + Math.sin(i * 0.55 + j * 0.2 + time * 0.8) * 0.35;
      const near = pointer ? Math.exp(-(((pointer.x - x) / (size * 2.6)) ** 2 + ((pointer.y - flat) / (size * 1.6)) ** 2)) : 0;
      const isContract = !plain && i === 0 && j === 0;
      const crest = clamp((wave - 0.28) / 0.57);
      const level = isContract ? 1.75 : wave * 0.62 + near * 1.1;
      const width = size * (isContract ? 0.94 : 0.84) * edge;
      const height = size * (isContract ? 1.5 : 0.95) * edge;
      const y = flat - level * size * edge;
      const tint = isContract ? 0 : clamp(crest * 0.55 + near * 0.8);
      if (isContract) {
        const glow = ctx.createRadialGradient(x, y, 0, x, y, size * 5);
        const color = options.calm ? LIME : mix(RED, LIME, shared);
        glow.addColorStop(0, css(color, 0.34 * edge));
        glow.addColorStop(1, css(color, 0));
        ctx.fillStyle = glow;
        ctx.fillRect(x - size * 5, y - size * 5, size * 10, size * 10);
        block(ctx, x, y, width, height, WHITE, [214, 226, 217], [168, 189, 175]);
      } else {
        block(ctx, x, y, width, height, mix(DEEP, crestColor, tint), mix(LEFT, crestColor, tint * 0.35), mix(RIGHT, crestColor, tint * 0.18));
      }
    }
  }
  if (plain) return;

  const shown = options.keys ?? smooth((time - 1.1) / 0.7);
  if (shown <= 0) return;
  const top = { x: cx, y: cy - size * 1.75 - size * 0.1 };
  const color = mix(RED, LIME, shared);
  const bob = Math.sin(time * 1.4) * size * 0.08;
  const r = Math.max(13, size * 0.62);
  for (const side of [-1, 1, 0]) {
    const visible = side === 0 ? shown : shown * smooth((shared - 0.25) / 0.6) * (side === 1 ? 1 - (options.taken ?? 0) : 1);
    if (visible <= 0.01) continue;
    const x = cx + side * size * 2.35 * smooth(shared);
    const y = cy - size * (side === 0 ? 5.15 : 4.55) + bob * (side || 1.2);
    ctx.globalAlpha = visible;
    ctx.strokeStyle = css(color, 0.9);
    ctx.lineWidth = Math.max(1.5, size * 0.055);
    ctx.setLineDash([size * 0.16, size * 0.16]);
    ctx.lineDashOffset = -time * size * 0.6;
    ctx.beginPath();
    ctx.moveTo(x, y + r);
    ctx.quadraticCurveTo(x, top.y - size * 0.7, top.x, top.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.fillStyle = css(color);
    ctx.fill();
    keyIcon(ctx, x - r * 0.08, y, r, shared > 0.5 ? '#0d2a20' : '#fff');
    ctx.globalAlpha = 1;
  }
  if (options.labels) {
    ctx.font = `600 ${Math.max(15, size * 0.5)}px ${options.font ?? "'Archivo Variable', Arial, sans-serif"}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    const lines: [string, number][] = [['One wallet has control', 1 - shared * 2], ['Two of three people must agree', shared * 2 - 1]];
    for (const [text, alpha] of lines) {
      if (alpha <= 0) continue;
      ctx.globalAlpha = clamp(alpha) * shown;
      ctx.fillStyle = '#fff';
      ctx.fillText(text, cx, cy - size * 5.15 - r - 14);
    }
    ctx.globalAlpha = 1;
  }
}
