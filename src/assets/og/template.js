const WIDTH = 1200;
const HEIGHT = 630;

function escapeXml(value) {
  return String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

function toLines(text, maxChars, maxLines) {
  const lines = [];
  for (const word of String(text || '').trim().split(/\s+/)) {
    const last = lines.length - 1;
    if (last >= 0 && `${lines[last]} ${word}`.length <= maxChars) lines[last] += ` ${word}`;
    else lines.push(word);
  }
  if (lines.length <= maxLines) return lines;
  return [...lines.slice(0, maxLines - 1), `${lines[maxLines - 1].replace(/[\s,.:]+$/, '')}…`];
}

function textBlock({ y, lines, size, gap, font, fill, spacing }) {
  const spans = lines.map((line, index) => `<tspan x="72" y="${y + index * gap}">${escapeXml(line)}</tspan>`).join('');
  return `<text font-family="${font}, Archivo, Arial, sans-serif" font-size="${size}" letter-spacing="${spacing}" fill="${fill}">${spans}</text>`;
}

/** One card for every page: the title, one sentence and the logo. */
function renderSvg({ title, subtitle = '' }) {
  const long = title.length > 44;
  const size = long ? 72 : 88;
  const gap = Math.round(size * 1.05);
  const titleLines = toLines(title, long ? 27 : 21, 3);
  const bodyY = 118 + titleLines.length * gap + 34;
  return `<svg width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}" xmlns="http://www.w3.org/2000/svg">
  <rect width="1200" height="630" fill="#0d2a20"/>
  <rect y="510" width="1200" height="120" fill="#b8f04a"/>
  ${textBlock({ y: 72 + size * 0.86, lines: titleLines, size, gap, font: 'OGHeading', fill: '#ffffff', spacing: -2 })}
  ${subtitle ? textBlock({ y: bodyY, lines: toLines(subtitle, 68, 2), size: 30, gap: 42, font: 'OGText', fill: '#bcd1c5', spacing: 0 }) : ''}
  <g transform="translate(72 543) scale(1.7)"><rect width="32" height="32" rx="7" fill="#0d2a20"/><path d="M22.9 9.6a9.4 9.4 0 1 0 0 12.8" fill="none" stroke="#b8f04a" stroke-width="3.2" stroke-linecap="round"/><path d="M14.8 16.75a3 3 0 1 1 2.4 0l1.2 4.65h-4.8z" fill="#b8f04a"/></g>
  <text x="146" y="582" font-family="OGHeading, Archivo, Arial, sans-serif" font-size="34" letter-spacing="-0.5" fill="#0d2a20">ControlKept</text>
</svg>`;
}

export { escapeXml, toLines, renderSvg };
