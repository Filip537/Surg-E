const T = require('./theme');

function learningPath(course, v, total, units, page, pageSize) {
  const start = page * pageSize;
  const entries = units.slice(start, start + pageSize);
  const fallback = entries.map(([name], n) => {
    const index = start + n;
    return `Unit ${index + 1}: ${name} — ${Math.max(0, Math.min(5, v.level - index * 5))}/5`;
  });
  return {
    title: `${course.name} Learning Path`,
    subtitle: `Page ${page + 1} of ${Math.max(1, Math.ceil(units.length / pageSize))}`,
    progress: { done: v.level, total, label: `${v.level}/${total} lessons completed` },
    fallback,
    customHeight: entries.length * 150,
    draw(ctx, y) {
      const { rect, text, fitted } = require("./utilities");
      entries.forEach(([name], n) => {
        const index = start + n;
        const base = index * 5;
        const top = y + n * 150;
        rect(ctx, 24, top, 852, 138, 18, T.white);
        fitted(ctx, `Unit ${index + 1} — ${name}`, 48, top + 25, 800, 24, T.text, true);
        for (let k = 0; k < 5; k++) {
          const level = base + k;
          const x = 120 + k * 165;
          const cy = top + 87 + (k % 2 ? 12 : -8);
          if (k < 4) {
            ctx.beginPath(); ctx.moveTo(x, cy); ctx.lineTo(x + 165, top + 87 + ((k + 1) % 2 ? 12 : -8));
            ctx.strokeStyle = T.border; ctx.lineWidth = 7; ctx.stroke();
          }
        }
        for (let k = 0; k < 5; k++) {
          const level = base + k;
          const x = 120 + k * 165;
          const cy = top + 87 + (k % 2 ? 12 : -8);
          const done = level < v.level;
          const current = level === v.level && level < total;
          rect(ctx, x - 29, cy - 29, 58, 58, 29, done ? T.green : current ? T.dark : T.locked);
          text(ctx, done ? '✓' : level + 1, x, cy, 23, done || current ? T.white : T.muted, true, 'center');
        }
      });
    }
  };
}
module.exports = learningPath;
