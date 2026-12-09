const { EmbedBuilder, AttachmentBuilder } = require("discord.js");
const { createCanvas } = require("canvas");
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const crypto = require("crypto");

const COLOR = 0x3498db;

const TEXTURE_PATH =
  "/home/growtopia/.wine-growtopia/drive_c/users/growtopia/AppData/Local/Growtopia/game";

const DATABASE_PATH = path.join(__dirname, "items.json");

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
const CACHE_LIMIT = 12;

let itemCache = [];
let databaseTime = 0;
let clothingCache = null;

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
  clothingCache = null;

  return itemCache;
}

function isValidClothing(item) {
  if (!item || !item.name || !item.texture) {
    return false;
  }

  if (Number(item.actionType) !== 20) {
    return false;
  }

  const name = item.name.toLowerCase();
  const texture = path.basename(item.texture);
  const effect = Number(item.visualEffect || 0);
  const x = Number(item.textureX);
  const y = Number(item.textureY);

  if (!Number.isInteger(x) || x < 0) return false;
  if (!Number.isInteger(y) || y < 0) return false;

  if (name.endsWith(" seed")) return false;
  if (name.includes("placeholder")) return false;
  if (name.startsWith("unused")) return false;
  if (name.startsWith("blank")) return false;

  if (
    /\b(pet|mount|transformation|octopus)\b/i.test(name)
  ) {
    return false;
  }

  if (name === "eivor's boots") return false;

  if (![0, 4].includes(effect)) return false;

  if (!texture.startsWith("player_")) return false;
  if (texture.includes("_icon")) return false;

  if (
    !SLOTS.some(
      slot => slot.type === Number(item.clothingType)
    )
  ) {
    return false;
  }

  return fs.existsSync(
    path.join(TEXTURE_PATH, texture)
  );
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
    data.subarray(0, 6).toString() === "RTPACK"
  ) {
    data = zlib.inflateSync(
      data.subarray(32)
    );
  }

  if (
    data.subarray(0, 6).toString() !== "RTTXTR"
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
      `Invalid dimensions: ${filename}`
    );
  }

  if (format !== 0x1401) {
    throw new Error(
      `Unsupported texture: ${filename}`
    );
  }

  const pixelLength = width * height * 4;

  if (data.length < 124 + pixelLength) {
    throw new Error(
      `Invalid pixel data: ${filename}`
    );
  }

  const pixels = data.subarray(
    124,
    124 + pixelLength
  );

  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");

  const image = ctx.createImageData(
    width,
    height
  );

  const rowLength = width * 4;

  for (let y = 0; y < height; y++) {
    const source = (height - 1 - y) * rowLength;

    image.data.set(
      pixels.subarray(
        source,
        source + rowLength
      ),
      y * rowLength
    );
  }

  ctx.putImageData(image, 0, 0);

  textureCache.set(filename, {
    canvas,
    modified: stat.mtimeMs
  });

  while (textureCache.size > CACHE_LIMIT) {
    textureCache.delete(
      textureCache.keys().next().value
    );
  }

  return canvas;
}

function cropSprite(texture, x, y, width, height) {
  if (!texture) return null;

  if (
    x < 0 ||
    y < 0 ||
    width < 1 ||
    height < 1 ||
    x + width > texture.width ||
    y + height > texture.height
  ) {
    return null;
  }

  const canvas = createCanvas(width, height);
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

function getBounds(sprite) {
  if (!sprite) return null;

  const ctx = sprite.getContext("2d");

  const pixels = ctx.getImageData(
    0,
    0,
    sprite.width,
    sprite.height
  ).data;

  let left = sprite.width;
  let top = sprite.height;
  let right = -1;
  let bottom = -1;

  for (let y = 0; y < sprite.height; y++) {
    for (let x = 0; x < sprite.width; x++) {
      const i = (y * sprite.width + x) * 4;

      if (pixels[i + 3] < 16) continue;

      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x);
      bottom = Math.max(bottom, y);
    }
  }

  if (right < left || bottom < top) {
    return null;
  }

  return {
    x: left,
    y: top,
    width: right - left + 1,
    height: bottom - top + 1
  };
}

function trimSprite(sprite) {
  const bounds = getBounds(sprite);

  if (!bounds) return null;

  return cropSprite(
    sprite,
    bounds.x,
    bounds.y,
    bounds.width,
    bounds.height
  );
}

function getFrame(filename, x = 0, y = 0) {
  return cropSprite(
    decodeRTTEX(filename),
    x * 32,
    y * 32,
    32,
    32
  );
}

function getItemSprite(item) {
  if (!item) return null;

  try {
    const sprite = getFrame(
      item.texture,
      Number(item.textureX),
      Number(item.textureY)
    );

    return sprite && getBounds(sprite)
      ? sprite
      : null;

  } catch {
    return null;
  }
}

function generateSet() {
  const items = loadItems();

  if (!clothingCache) {
    clothingCache = {};

    for (const slot of SLOTS) {
      clothingCache[slot.key] = items.filter(
        item =>
          Number(item.clothingType) === slot.type &&
          isValidClothing(item)
      );
    }
  }

  const set = {};

  for (const slot of SLOTS) {
    const available = [
      ...clothingCache[slot.key]
    ];

    set[slot.key] = null;

    for (
      let attempt = 0;
      attempt < 30 && available.length;
      attempt++
    ) {
      const index = crypto.randomInt(
        available.length
      );

      const item = available.splice(index, 1)[0];

      const sprite = getItemSprite(item);

      if (!sprite) continue;

      const bounds = getBounds(sprite);

      if (!bounds) continue;

      if (
        slot.key === "feet" &&
        bounds.height > 12
      ) {
        continue;
      }

      if (
        slot.key === "pants" &&
        bounds.height > 18
      ) {
        continue;
      }

      if (
        slot.key === "shirt" &&
        bounds.height > 24
      ) {
        continue;
      }

      set[slot.key] = item;
      break;
    }
  }

  return set;
}

function tintSkin(sprite, preserveWhite = true) {
  if (!sprite) return null;

  const canvas = createCanvas(
    sprite.width,
    sprite.height
  );

  const ctx = canvas.getContext("2d");

  ctx.drawImage(sprite, 0, 0);

  const image = ctx.getImageData(
    0,
    0,
    canvas.width,
    canvas.height
  );

  const pixels = image.data;

  for (let i = 0; i < pixels.length; i += 4) {
    if (!pixels[i + 3]) continue;

    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];

    if (
      Math.abs(r - g) > 6 ||
      Math.abs(g - b) > 6
    ) {
      continue;
    }

    if (preserveWhite && r >= 235) {
      continue;
    }

    pixels[i] = Math.min(
      255,
      Math.round(r * 1.02)
    );

    pixels[i + 1] = Math.min(
      255,
      Math.round(g * 0.93)
    );

    pixels[i + 2] = Math.min(
      255,
      Math.round(b * 0.82)
    );
  }

  ctx.putImageData(image, 0, 0);

  return canvas;
}

function drawAt(ctx, sprite, x, y, flip = false) {
  if (!sprite) return;

  ctx.save();

  ctx.imageSmoothingEnabled = false;

  ctx.translate(
    Math.round(x),
    Math.round(y)
  );

  if (flip) {
    ctx.translate(sprite.width, 0);
    ctx.scale(-1, 1);
  }

  ctx.drawImage(sprite, 0, 0);

  ctx.restore();
}

function drawAnchored(
  ctx,
  sprite,
  x,
  y,
  anchorX = 0.5,
  anchorY = 0.5,
  flip = false
) {
  const trimmed = trimSprite(sprite);

  if (!trimmed) return;

  drawAt(
    ctx,
    trimmed,
    x - trimmed.width * anchorX,
    y - trimmed.height * anchorY,
    flip
  );
}

function drawBack(ctx, sprite, item, body) {
  if (!sprite || !item) return;

  const name = item.name.toLowerCase();

  const isWing =
    name.includes("wing") ||
    Number(item.visualEffect) === 4;

  if (isWing) {
    drawAnchored(
      ctx,
      sprite,
      body.centerX - 3,
      body.shoulderY + 3,
      0.5,
      0.5
    );

    return;
  }

  drawAnchored(
    ctx,
    sprite,
    body.centerX - 5,
    body.shoulderY,
    0.65,
    0.15
  );
}

function drawHair(ctx, sprite, body) {
  if (!sprite) return;

  drawAnchored(
    ctx,
    sprite,
    body.centerX,
    body.headTop + 2,
    0.5,
    0.35
  );
}

function drawHat(ctx, sprite, item, body) {
  if (!sprite || !item) return;

  const name = item.name.toLowerCase();

  const fullHead =
    name.includes("helmet") ||
    name.includes("hood") ||
    name.includes("mask");

  if (fullHead) {
    drawAnchored(
      ctx,
      sprite,
      body.centerX,
      body.headTop + 7,
      0.5,
      0.5
    );

    return;
  }

  drawAnchored(
    ctx,
    sprite,
    body.centerX,
    body.headTop + 3,
    0.5,
    0.85
  );
}

function drawFace(ctx, sprite, item, body) {
  if (!sprite || !item) return;

  const name = item.name.toLowerCase();

  if (
    name.includes("beard") ||
    name.includes("mustache") ||
    name.includes("moustache")
  ) {
    drawAnchored(
      ctx,
      sprite,
      body.centerX + 1,
      body.headTop + 12,
      0.5,
      0.35
    );

    return;
  }

  if (name.includes("earring")) {
    drawAnchored(
      ctx,
      sprite,
      body.centerX,
      body.headTop + 10,
      0.5,
      0.5
    );

    return;
  }

  drawAnchored(
    ctx,
    sprite,
    body.centerX + 1,
    body.headTop + 6,
    0.5,
    0.5
  );
}

function drawHand(ctx, sprite, body) {
  if (!sprite) return;

  drawAnchored(
    ctx,
    sprite,
    body.centerX + 9,
    body.shoulderY + 7,
    0.25,
    0.65
  );
}

async function renderSet(set) {
  const canvas = createCanvas(128, 128);
  const ctx = canvas.getContext("2d");

  ctx.imageSmoothingEnabled = false;

  const X = 48;
  const Y = 48;

  const base = tintSkin(
    getFrame("player_head.rttex", 3, 0)
  );

  if (!base) {
    throw new Error(
      "Unable to load Growtopian base."
    );
  }

  const baseBounds = getBounds(base);

  if (!baseBounds) {
    throw new Error(
      "Invalid Growtopian base."
    );
  }

  const eyes = getFrame(
    "player_eyes.rttex",
    0,
    0
  );

  const arm = tintSkin(
    trimSprite(
      decodeRTTEX("player_arm.rttex")
    ),
    false
  );

  const body = {
    centerX:
      X + baseBounds.x + baseBounds.width / 2,

    headTop:
      Y + baseBounds.y,

    shoulderY:
      Y + baseBounds.y + 16,

    waistY:
      Y + baseBounds.y + 23,

    feetY:
      Y + baseBounds.y + 29
  };

  const sprites = {};

  for (const slot of SLOTS) {
    sprites[slot.key] = getItemSprite(
      set[slot.key]
    );
  }

  drawBack(
    ctx,
    sprites.back,
    set.back,
    body
  );

  drawAt(
    ctx,
    arm,
    X + 5,
    Y + 17
  );

  drawAt(
    ctx,
    base,
    X,
    Y
  );

  drawAnchored(
    ctx,
    sprites.pants,
    body.centerX,
    body.waistY,
    0.5,
    0
  );

  drawAnchored(
    ctx,
    sprites.feet,
    body.centerX,
    body.feetY,
    0.5,
    1
  );

  drawAnchored(
    ctx,
    sprites.shirt,
    body.centerX,
    body.shoulderY,
    0.5,
    0
  );

  drawHair(
    ctx,
    sprites.hair,
    body
  );

  drawAt(
    ctx,
    eyes,
    X,
    Y
  );

  drawFace(
    ctx,
    sprites.face,
    set.face,
    body
  );

  drawHat(
    ctx,
    sprites.hat,
    set.hat,
    body
  );

  drawAnchored(
    ctx,
    sprites.chest,
    body.centerX,
    body.shoulderY + 1,
    0.5,
    0.15
  );

  drawAt(
    ctx,
    arm,
    X + 20,
    Y + 17,
    true
  );

  drawHand(
    ctx,
    sprites.hand,
    body
  );

  const bounds = getBounds(canvas);

  if (!bounds) {
    throw new Error(
      "Empty character render."
    );
  }

  const output = createCanvas(512, 512);
  const outputCtx = output.getContext("2d");

  outputCtx.imageSmoothingEnabled = false;

  const scale = Math.max(
    1,
    Math.min(
      10,
      Math.floor(
        Math.min(
          440 / bounds.width,
          440 / bounds.height
        )
      )
    )
  );

  const width = bounds.width * scale;
  const height = bounds.height * scale;

  outputCtx.drawImage(
    canvas,
    bounds.x,
    bounds.y,
    bounds.width,
    bounds.height,
    Math.floor((512 - width) / 2),
    Math.floor((512 - height) / 2),
    width,
    height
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

    if (!Object.values(set).some(Boolean)) {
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
      .setDescription(createDescription(set))
      .setImage("attachment://randomset.png")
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
