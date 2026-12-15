const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  AttachmentBuilder
} = require('discord.js');

const DUOLINGO_COLOR = 0x90EE90;

const DUOLINGO_THUMBNAIL =
  'https://cdn.discordapp.com/emojis/1582228889684545576.png?size=128';

function embed(interaction, title, description) {
  const result = new EmbedBuilder()
    .setColor(DUOLINGO_COLOR)
    .setTitle(title)
    .setThumbnail(DUOLINGO_THUMBNAIL);

  if (description) {
    result.setDescription(description);
  }

  return result;
}
function button(id, label, style = ButtonStyle.Secondary) {
  return new ButtonBuilder().setCustomId(id).setLabel(label).setStyle(style);
}
function row(...buttons) { return new ActionRowBuilder().addComponents(buttons); }
function bar(done, total) {
  const count = Math.round(10 * Math.min(1, done / total));
  return '🟩'.repeat(count) + '⬛'.repeat(10 - count);
}
const { createCanvas } = require('canvas');

const THEME = {
  background: '#F2FBE9',
  white: '#FFFFFF',
  green: '#78C800',
  darkGreen: '#438F12',
  lightGreen: '#DDF4C7',
  text: '#263A20',
  muted: '#75866D',
  border: '#D9E8D0',
  red: '#E54848',
  lightRed: '#FFE4E4',
  locked: '#DCE5D5'
};

function rounded(ctx, x, y, w, h, r, color) {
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

function text(ctx, value, x, y, size = 24, color = THEME.text, bold = false) {
  ctx.font = `${bold ? 'bold ' : ''}${size}px sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(String(value ?? ''), x, y);
}

function wrapLines(ctx, value, maxWidth) {
  const lines = [];

  for (const paragraph of String(value ?? '').split('\n')) {
    let line = '';

    for (const word of paragraph.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;

      if (ctx.measureText(next).width <= maxWidth) {
        line = next;
      } else {
        if (line) lines.push(line);
        line = '';

        for (const char of Array.from(word)) {
          if (line && ctx.measureText(line + char).width > maxWidth) {
            lines.push(line);
            line = '';
          }

          line += char;
        }
      }
    }

    lines.push(line);
  }

  return lines;
}

function wrappedText(ctx, value, x, y, width, size = 24, color = THEME.text, bold = false) {
  ctx.font = `${bold ? 'bold ' : ''}${size}px sans-serif`;

  const lines = wrapLines(ctx, value, width);
  const lineHeight = Math.ceil(size * 1.4);

  for (const line of lines) {
    text(ctx, line, x, y, size, color, bold);
    y += lineHeight;
  }

  return y;
}

function progressBar(ctx, x, y, width, height, done, total) {
  const ratio = total > 0
    ? Math.max(0, Math.min(1, done / total))
    : 0;

  rounded(ctx, x, y, width, height, height / 2, THEME.border);

  if (ratio > 0) {
    rounded(
      ctx,
      x,
      y,
      width * ratio,
      height,
      height / 2,
      THEME.green
    );
  }
}

function renderCanvas(data) {
  const width = 900;

  const measuringCanvas = createCanvas(width, 100);
  const measure = measuringCanvas.getContext('2d');

  measure.font = '24px sans-serif';

  const blockHeight = block => {
    measure.font = `${block.bold ? 'bold ' : ''}${block.size || 24}px sans-serif`;

    return 44 + wrapLines(
      measure,
      block.value,
      760
    ).length * Math.ceil((block.size || 24) * 1.4);
  };

  const blocks = data.blocks || [];
  const mapRows = data.map || [];

  const height =
    170 +
    (data.progress ? 90 : 0) +
    blocks.reduce((sum, block) => sum + blockHeight(block) + 16, 0) +
    mapRows.length * 114 +
    30;

  const canvas = createCanvas(width, Math.max(350, height));
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = THEME.background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  rounded(ctx, 24, 24, 852, 112, 24, THEME.green);

  ctx.font = 'bold 34px sans-serif';

  const heading = String(data.title || 'Duolingo');

  let headingSize = 34;

  while (ctx.measureText(heading).width > 790 && headingSize > 18) {
    headingSize--;
    ctx.font = `bold ${headingSize}px sans-serif`;
  }

  text(ctx, heading, 52, 76, headingSize, '#FFFFFF', true);
  text(ctx, data.subtitle || 'Learn at your own pace', 52, 111, 22, '#FFFFFF');

  let y = 166;

  if (data.progress) {
    const { done, total, label } = data.progress;

    text(ctx, label || 'Progress', 44, y + 20, 22, THEME.darkGreen, true);

    progressBar(ctx, 44, y + 38, 812, 20, done, total);

    y += 90;
  }

  for (const block of blocks) {
    const h = blockHeight(block);

    const background =
      block.type === 'success' ? THEME.lightGreen :
      block.type === 'error' ? THEME.lightRed :
      THEME.white;

    const color =
      block.type === 'success' ? THEME.darkGreen :
      block.type === 'error' ? THEME.red :
      THEME.text;

    rounded(ctx, 24, y, 852, h, 20, background);

    wrappedText(
      ctx,
      block.value,
      50,
      y + 34,
      760,
      block.size || 24,
      color,
      block.bold || false
    );

    y += h + 16;
  }

  for (let n = 0; n < mapRows.length; n++) {
    const item = mapRows[n];

    rounded(ctx, 24, y, 852, 98, 20, THEME.white);

    const nodeColor =
      item.state === 'complete' ? THEME.green :
      item.state === 'current' ? THEME.darkGreen :
      THEME.locked;

    rounded(ctx, 46, y + 19, 60, 60, 30, nodeColor);

    ctx.font = 'bold 25px sans-serif';
    ctx.fillStyle = item.state === 'locked' ? THEME.muted : '#FFFFFF';
    ctx.textAlign = 'center';

    ctx.fillText(
      item.state === 'complete' ? '✓' : String(item.number),
      76,
      y + 58
    );

    text(ctx, item.title, 130, y + 36, 24, THEME.text, true);

    for (let k = 0; k < 5; k++) {
      const completed = k < item.done;
      const current = k === item.done && item.state === 'current';

      rounded(
        ctx,
        130 + k * 54,
        y + 52,
        44,
        24,
        12,
        completed
          ? THEME.green
          : current
            ? THEME.darkGreen
            : THEME.locked
      );
    }

    text(
      ctx,
      item.state === 'complete'
        ? 'Completed'
        : item.state === 'current'
          ? 'In progress'
          : 'Locked',
      450,
      y + 69,
      21,
      THEME.muted
    );

    y += 114;
  }

  return canvas.toBuffer('image/png');
}

function canvasView(i, title, data, components = []) {
  const message = embed(i, title);

  try {
    const attachment = new AttachmentBuilder(
      renderCanvas(data),
      { name: 'duolingo.png' }
    );

    message.setImage('attachment://duolingo.png');

    return {
      embeds: [message],
      components,
      attachments: [],
      files: [attachment],
      allowedMentions: { parse: [] }
    };
  } catch (error) {
    console.error('[DUOLINGO CANVAS]', error);

    const fallback = [
      data.subtitle,
      data.progress?.label,
      ...(data.blocks || []).map(block => block.value),
      ...(data.map || []).map(item =>
        `${item.title} — ${item.done}/5 (${item.state})`
      )
    ].filter(Boolean).join('\n\n');

    message.setDescription(
      fallback.slice(0, 4096) || 'Duolingo'
    );

    return {
      embeds: [message],
      components,
      attachments: [],
      allowedMentions: { parse: [] }
    };
  }
}
module.exports = {
  embed,
  button,
  row,
  bar,
  canvasView,
  ButtonStyle
};
