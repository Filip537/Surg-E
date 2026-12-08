const {
  EmbedBuilder,
  AttachmentBuilder
} = require("discord.js");

const { createCanvas } = require("canvas");
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const crypto = require("crypto");

const COLOR = 0x3498db;

const TEXTURE_PATH =
  "/home/growtopia/.wine-growtopia/drive_c/users/growtopia/AppData/Local/Growtopia/game";

const DATABASE_PATH = path.join(
  __dirname,
  "items.json"
);

const SLOTS = [
  { key: "hat", label: "Hat", type: 0 },
  { key: "shirt", label: "Shirt", type: 1 },
  { key: "pants", label: "Pants", type: 2 },
  { key: "feet", label: "Feet", type: 3 },
  { key: "face", label: "Face", type: 4 },
  { key: "hand", label: "Hand", type: 5 },
  { key: "back", label: "Back", type: 6 },
  { key: "hair", label: "Hair", type: 7 },
  { key: "chest", label: "Chest", type: 8 }
];

const textureCache = new Map();

const CACHE_LIMIT = 24;

let itemCache = [];
let databaseTime = 0;

function loadItems() {
  const stat = fs.statSync(DATABASE_PATH);

  if (
    itemCache.length &&
    databaseTime === stat.mtimeMs
  ) {
    return itemCache;
  }

  const raw = JSON.parse(
    fs.readFileSync(DATABASE_PATH, "utf8")
  );

  itemCache = Array.isArray(raw)
    ? raw
    : raw.items || [];

  databaseTime = stat.mtimeMs;

  return itemCache;
}

function isValidClothing(item) {
  if (!item || !item.name) return false;

  if (Number(item.actionType) !== 20) {
    return false;
  }

  if (!item.texture) return false;

  if (!Number.isInteger(item.textureX)) {
    return false;
  }

  if (!Number.isInteger(item.textureY)) {
    return false;
  }

  if (!Number.isInteger(item.clothingType)) {
    return false;
  }

  const name = item.name.toLowerCase();

  if (name.endsWith(" seed")) return false;
  if (name.includes("placeholder")) return false;
  if (name.startsWith("unused")) return false;
  if (name.startsWith("blank")) return false;

  const filename = path.basename(item.texture);

  return fs.existsSync(
    path.join(TEXTURE_PATH, filename)
  );
}

function randomItem(items) {
  if (!items.length) return null;

  return items[
    crypto.randomInt(items.length)
  ];
}

function generateSet() {
  const items = loadItems()
    .filter(isValidClothing);

  const set = {};

  for (const slot of SLOTS) {
    const available = items.filter(
      item => item.clothingType === slot.type
    );

    set[slot.key] = randomItem(available);
  }

  return set;
}

function decodeRTTEX(filename) {
  filename = path.basename(filename);

  const fullPath = path.join(
    TEXTURE_PATH,
    filename
  );

  const stat = fs.statSync(fullPath);

  const cached = textureCache.get(filename);

  if (
    cached &&
    cached.modified === stat.mtimeMs
  ) {
    textureCache.delete(filename);
    textureCache.set(filename, cached);

    return cached.canvas;
  }

  let data = fs.readFileSync(fullPath);

  if (
    data.subarray(0, 6).toString() ===
    "RTPACK"
  ) {
    data = zlib.inflateSync(
      data.subarray(32)
    );
  }

  if (
    data.subarray(0, 6).toString() !==
    "RTTXTR"
  ) {
    throw new Error(
      `Invalid RTTEX: ${filename}`
    );
  }

  const height = data.readUInt32LE(8);
  const width = data.readUInt32LE(12);

  const format = data.readUInt32LE(16);

  if (
    width < 1 ||
    height < 1 ||
    width > 4096 ||
    height > 4096
  ) {
    throw new Error(
      `Invalid texture dimensions: ${filename}`
    );
  }

  if (format !== 0x1401) {
    throw new Error(
      `Unsupported texture format: ${filename}`
    );
  }

  const pixelLength = width * height * 4;

  if (data.length !== pixelLength + 124) {
    throw new Error(
      `Unsupported RTTEX layout: ${filename}`
    );
  }

  const pixels = data.subarray(
    124,
    124 + pixelLength
  );

  const canvas = createCanvas(width, height);

  const ctx = canvas.getContext("2d");

  const imageData = ctx.createImageData(
    width,
    height
  );

  const rowLength = width * 4;

  for (let y = 0; y < height; y++) {
    const sourceY = height - 1 - y;

    const sourceStart = sourceY * rowLength;

    imageData.data.set(
      pixels.subarray(
        sourceStart,
        sourceStart + rowLength
      ),
      y * rowLength
    );
  }

  ctx.putImageData(imageData, 0, 0);

  textureCache.set(filename, {
    canvas,
    modified: stat.mtimeMs
  });

  while (
    textureCache.size > CACHE_LIMIT
  ) {
    textureCache.delete(
      textureCache.keys().next().value
    );
  }

  return canvas;
}

function cropSprite(
  texture,
  x,
  y,
  width,
  height
) {
  if (
    x < 0 ||
    y < 0 ||
    x + width > texture.width ||
    y + height > texture.height
  ) {
    return null;
  }

  const canvas = createCanvas(
    width,
    height
  );

  const ctx = canvas.getContext("2d");

  ctx.imageSmoothingEnabled = false;

  ctx.drawImage(
    texture,
    x,
    y,
    width,
    height,
    0,
    0,
    width,
    height
  );

  return canvas;
}

function trimSprite(sprite) {
  if (!sprite) return null;

  const ctx = sprite.getContext("2d");

  const width = sprite.width;
  const height = sprite.height;

  const pixels = ctx.getImageData(
    0,
    0,
    width,
    height
  ).data;

  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = (y * width + x) * 4;

      if (pixels[index + 3] < 10) {
        continue;
      }

      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }

  if (maxX < 0 || maxY < 0) {
    return null;
  }

  return cropSprite(
    sprite,
    minX,
    minY,
    maxX - minX + 1,
    maxY - minY + 1
  );
}

function getItemSprite(item) {
  if (!item) return null;

  try {
    const texture = decodeRTTEX(
      item.texture
    );

    const tileSize = 32;

    const sprite = cropSprite(
      texture,
      item.textureX * tileSize,
      item.textureY * tileSize,
      tileSize,
      tileSize
    );

    return trimSprite(sprite);
  } catch (error) {
    console.error(
      "[SETS TEXTURE]",
      item.name,
      error.message
    );

    return null;
  }
}

function getBaseSprite(
  filename,
  x,
  y,
  width,
  height
) {
  try {
    const texture = decodeRTTEX(
      filename
    );

    return trimSprite(
      cropSprite(
        texture,
        x,
        y,
        width,
        height
      )
    );
  } catch (error) {
    console.error(
      "[SETS BASE]",
      filename,
      error.message
    );

    return null;
  }
}

function drawFitted(
  ctx,
  sprite,
  centerX,
  centerY,
  maxWidth,
  maxHeight
) {
  if (!sprite) return false;

  const scale = Math.min(
    maxWidth / sprite.width,
    maxHeight / sprite.height
  );

  const width = Math.max(
    1,
    Math.round(sprite.width * scale)
  );

  const height = Math.max(
    1,
    Math.round(sprite.height * scale)
  );

  ctx.imageSmoothingEnabled = false;

  ctx.drawImage(
    sprite,
    Math.round(centerX - width / 2),
    Math.round(centerY - height / 2),
    width,
    height
  );

  return true;
}

function drawItem(
  ctx,
  item,
  x,
  y,
  width,
  height
) {
  return drawFitted(
    ctx,
    getItemSprite(item),
    x,
    y,
    width,
    height
  );
}

async function renderSet(set) {
  const canvas = createCanvas(320, 320);

  const ctx = canvas.getContext("2d");

  ctx.imageSmoothingEnabled = false;

  ctx.clearRect(0, 0, 320, 320);

  const missing = [];

  function wear(
    slot,
    x,
    y,
    width,
    height
  ) {
    if (!set[slot]) return;

    const success = drawItem(
      ctx,
      set[slot],
      x,
      y,
      width,
      height
    );

    if (!success) {
      missing.push(set[slot].name);
    }
  }

  const head = getBaseSprite(
    "player_head.rttex",
    0,
    0,
    32,
    32
  );

  const arm = getBaseSprite(
    "player_arm.rttex",
    0,
    0,
    8,
    16
  );

  const eyes = getBaseSprite(
    "player_eyes.rttex",
    0,
    0,
    32,
    32
  );

  if (!head || !arm) {
    throw new Error(
      "Base character textures could not be decoded."
    );
  }

  wear(
    "back",
    160,
    156,
    240,
    200
  );

  ctx.fillStyle = "rgba(0,0,0,0.18)";

  ctx.beginPath();

  ctx.ellipse(
    160,
    280,
    55,
    10,
    0,
    0,
    Math.PI * 2
  );

  ctx.fill();

  ctx.fillStyle = "#d99b62";

  ctx.fillRect(
    132,
    184,
    24,
    58
  );

  ctx.fillRect(
    164,
    184,
    24,
    58
  );

  ctx.fillStyle = "#efbd86";

  ctx.fillRect(
    124,
    139,
    72,
    70
  );

  drawFitted(
    ctx,
    arm,
    116,
    171,
    28,
    60
  );

  wear(
    "pants",
    160,
    216,
    80,
    70
  );

  wear(
    "feet",
    160,
    259,
    100,
    44
  );

  wear(
    "shirt",
    160,
    168,
    88,
    76
  );

  drawFitted(
    ctx,
    head,
    160,
    101,
    112,
    112
  );

  drawFitted(
    ctx,
    eyes,
    166,
    104,
    60,
    35
  );

  wear(
    "hair",
    160,
    98,
    132,
    132
  );

  wear(
    "face",
    164,
    108,
    112,
    112
  );

  wear(
    "hat",
    160,
    65,
    148,
    112
  );

  wear(
    "chest",
    160,
    151,
    112,
    100
  );

  drawFitted(
    ctx,
    arm,
    201,
    177,
    28,
    60
  );

  wear(
    "hand",
    226,
    188,
    112,
    112
  );

  if (missing.length) {
    console.warn(
      "[SETS MISSING SPRITES]",
      missing.join(", ")
    );
  }

  const output = createCanvas(640, 640);

  const outputCtx = output.getContext("2d");

  outputCtx.imageSmoothingEnabled = false;

  outputCtx.drawImage(
    canvas,
    0,
    0,
    640,
    640
  );

  return output.toBuffer("image/png");
}

function createDescription(set) {
  return SLOTS.map(slot => {
    const item = set[slot.key];

    return `**${slot.label}:** ${
      item ? item.name : "None"
    }`;
  }).join("\n");
}

async function execute(interaction) {
  try {
    if (
      !interaction.deferred &&
      !interaction.replied
    ) {
      await interaction.deferReply();
    }

    const set = generateSet();

    const available = Object.values(set)
      .filter(Boolean);

    if (!available.length) {
      return interaction.editReply({
        content:
          "No compatible clothing items were found."
      });
    }

    const buffer = await renderSet(set);

    const attachment = new AttachmentBuilder(
      buffer,
      {
        name: "randomset.png"
      }
    );

    const embed = new EmbedBuilder()
      .setColor(COLOR)
      .setTitle("Random Set")
      .setDescription(
        createDescription(set)
      )
      .setImage(
        "attachment://randomset.png"
      )
      .setFooter({
        text: interaction.user.username,
        iconURL:
          interaction.user.displayAvatarURL()
      })
      .setTimestamp();

    return await interaction.editReply({
      embeds: [embed],
      files: [attachment]
    });
  } catch (error) {
    console.error(
      "[SETS ERROR]",
      error
    );

    const payload = {
      content:
        "Unable to render the Growtopian. Please try again."
    };

    if (
      interaction.deferred ||
      interaction.replied
    ) {
      return interaction
        .editReply(payload)
        .catch(() => {});
    }

    return interaction
      .reply(payload)
      .catch(() => {});
  }
}

function start() {
  try {
    const items = loadItems();

    console.log(
      `[SETS] Loaded ${items.length} items.`
    );
  } catch (error) {
    console.error(
      "[SETS START]",
      error.message
    );
  }
}

module.exports = {
  start,
  execute,
  generateSet,
  renderSet,
  createDescription,
  decodeRTTEX,
  getItemSprite
};
