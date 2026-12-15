const { createCanvas } = require('canvas');
const T = require('./theme');

function rect(ctx, x, y, w, h, r, color) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function font(ctx, size, bold = false) {
  ctx.font = `${bold ? 'bold ' : ''}${size}px sans-serif`;
}

function text(ctx, value, x, y, size = 24, color = T.text, bold = false, align = 'left') {
  font(ctx, size, bold);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(String(value ?? ''), x, y);
}

function lines(ctx, value, width, size, bold = false) {
  font(ctx, size, bold);
  const result = [];
  for (const paragraph of String(value ?? '').split('\n')) {
    let line = '';
    for (const word of paragraph.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width <= width) { line = next; continue; }
      if (line) result.push(line);
      line = '';
      for (const char of Array.from(word)) {
        if (line && ctx.measureText(line + char).width > width) {
          result.push(line);
          line = '';
        }
        line += char;
      }
    }
    result.push(line);
  }
  return result;
}

function fitted(ctx, value, x, y, width, size, color, bold = false) {
  font(ctx, size, bold);
  while (size > 14 && ctx.measureText(String(value)).width > width) font(ctx, --size, bold);
  let label = String(value);
  if (ctx.measureText(label).width > width) {
    const chars = Array.from(label);
    while (chars.length && ctx.measureText(chars.join('') + '…').width > width) chars.pop();
    label = chars.join('') + '…';
  }
  text(ctx, label, x, y, size, color, bold);
}

function progress(ctx, x, y, width, done, total) {
  const ratio = total > 0 ? Math.max(0, Math.min(1, done / total)) : 0;
  rect(ctx, x, y, width, 16, 8, T.border);
  if (ratio) rect(ctx, x, y, width * ratio, 16, 8, T.green);
}

function screen(data) {
  const width = 900;
  const blocks = data.blocks || [];
  const measure = createCanvas(1, 1).getContext('2d');
  const prepared = blocks.map(b => {
    const size = b.size || 24;
    const wrapped = lines(measure, b.value, 796, size, b.bold);
    return { ...b, size, wrapped, height: 36 + wrapped.length * Math.ceil(size * 1.4) };
  });
  const start = data.progress ? 230 : 150;
  const height = Math.max(300, start + prepared.reduce((n, b) => n + b.height + 12, 0) + (data.customHeight || 0) + 24);
  if (height > 6000) throw new Error('Canvas exceeds screen limit');
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = T.background;
  ctx.fillRect(0, 0, width, height);
  rect(ctx, 24, 24, 852, 104, 22, T.dark);
  fitted(ctx, data.title, 48, 61, 804, 34, T.white, true);
  fitted(ctx, data.subtitle || '', 48, 99, 804, 22, T.white);
  if (data.progress) {
    fitted(ctx, data.progress.label, 40, 164, 820, 23, T.dark, true);
    progress(ctx, 40, 188, 820, data.progress.done, data.progress.total);
  }
  let y = start;
  for (const b of prepared) {
    const bg = b.type === 'success' ? T.success : b.type === 'error' ? T.error : T.white;
    const fg = b.type === 'success' ? T.dark : b.type === 'error' ? T.red : T.text;
    rect(ctx, 24, y, 852, b.height, 18, bg);
    b.wrapped.forEach((line, n) => text(ctx, line, 52, y + 18 + Math.ceil(b.size * 1.4) * (n + 0.5), b.size, fg, b.bold));
    y += b.height + 12;
  }
  if (data.draw) data.draw(ctx, y);
  return canvas.toBuffer('image/png');
}

module.exports = { rect, text, fitted, progress, screen };
