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

    return sprite;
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

    return cropSprite(
      texture,
      x,
      y,
      width,
      height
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

function drawNative(ctx, sprite, x, y) {
  if (!sprite) return false;

  ctx.drawImage(
    sprite,
    Math.round(x),
    Math.round(y)
  );

  return true;
}

async function renderSet(set) {
  const canvas = createCanvas(96, 96);

  const ctx = canvas.getContext("2d");

  ctx.imageSmoothingEnabled = false;

  const missing = [];

  function wear(slot, x, y) {
    if (!set[slot]) return;

    if (
      !drawNative(
        ctx,
        getItemSprite(set[slot]),
        x,
        y
      )
    ) {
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

  ctx.fillStyle = "rgba(0,0,0,0.18)";

  ctx.beginPath();

  ctx.ellipse(
    48,
    75,
    15,
    3,
    0,
    0,
    Math.PI * 2
  );

  ctx.fill();

  wear("back", 32, 35);

  ctx.fillStyle = "#d99b62";

  ctx.fillRect(
    40,
    57,
    7,
    14
  );

  ctx.fillRect(
    49,
    57,
    7,
    14
  );

  ctx.fillStyle = "#efbd86";

  ctx.fillRect(
    39,
    43,
    18,
    17
  );

  drawNative(
    ctx,
    arm,
    33,
    44
  );

  wear("pants", 32, 46);

  wear("feet", 32, 51);

  wear("shirt", 32, 34);

  drawNative(
    ctx,
    head,
    32,
    17
  );

  drawNative(
    ctx,
    eyes,
    32,
    17
  );

  wear("hair", 32, 17);

  wear("face", 32, 17);

  wear("hat", 32, 17);

  wear("chest", 32, 34);

  drawNative(
    ctx,
    arm,
    55,
    44
  );

  wear("hand", 47, 36);

  if (missing.length) {
    console.warn(
      "[SETS MISSING SPRITES]",
      missing.join(", ")
    );
  }

  const output = createCanvas(
    576,
    576
  );

  const outputCtx = output.getContext("2d");

  outputCtx.imageSmoothingEnabled = false;

  outputCtx.drawImage(
    canvas,
    0,
    0,
    576,
    576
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
