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
const CACHE_LIMIT = 16;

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

  if (!Number.isInteger(Number(item.textureX))) {
    return false;
  }

  if (!Number.isInteger(Number(item.textureY))) {
    return false;
  }

  if (!SLOTS.some(
    slot => slot.type === Number(item.clothingType)
  )) {
    return false;
  }

  const name = item.name.toLowerCase();

  if (name.endsWith(" seed")) return false;
  if (name.includes("placeholder")) return false;
  if (name.startsWith("unused")) return false;
  if (name.startsWith("blank")) return false;

  return fs.existsSync(
    path.join(
      TEXTURE_PATH,
      path.basename(item.texture)
    )
  );
}

function randomItem(items) {
  if (!items.length) return null;

  return items[crypto.randomInt(items.length)];
}

function generateSet() {
  const items = loadItems().filter(isValidClothing);

  const set = {};

  for (const slot of SLOTS) {
    const available = items.filter(
      item => Number(item.clothingType) === slot.type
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
    data.subarray(0, 6).toString() === "RTPACK"
  ) {
    data = zlib.inflateSync(data.subarray(32));
  }

  if (
    data.subarray(0, 6).toString() !== "RTTXTR"
  ) {
    throw new Error(`Invalid RTTEX: ${filename}`);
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

  if (data.length < pixelLength + 124) {
    throw new Error(
      `Invalid texture data: ${filename}`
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
    const start = sourceY * rowLength;

    imageData.data.set(
      pixels.subarray(
        start,
        start + rowLength
      ),
      y * rowLength
    );
  }

  ctx.putImageData(imageData, 0, 0);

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
      const alpha =
        pixels[(y * sprite.width + x) * 4 + 3];

      if (alpha < 16) continue;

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

function getBaseSprite(filename, frameWidth, frameHeight) {
  try {
    const texture = decodeRTTEX(filename);

    const width = Math.min(
      frameWidth,
      texture.width
    );

    const height = Math.min(
      frameHeight,
      texture.height
    );

    for (
      let y = 0;
      y + height <= texture.height;
      y += height
    ) {
      for (
        let x = 0;
        x + width <= texture.width;
        x += width
      ) {
        const sprite = cropSprite(
          texture,
          x,
          y,
          width,
          height
        );

        const trimmed = trimSprite(sprite);

        if (trimmed) return trimmed;
      }
    }

    return null;
  } catch (error) {
    console.error(
      "[SETS BASE]",
      filename,
      error.message
    );

    return null;
  }
}

function getItemSprite(item) {
  if (!item) return null;

  try {
    const texture = decodeRTTEX(item.texture);

    const x = Number(item.textureX) * 32;
    const y = Number(item.textureY) * 32;

    const sprite = cropSprite(
      texture,
      x,
      y,
      32,
      32
    );

    return trimSprite(sprite);
  } catch (error) {
    console.error(
      "[SETS ITEM]",
      item.name,
      error.message
    );

    return null;
  }
}

function drawSprite(
  ctx,
  sprite,
  centerX,
  centerY,
  maxWidth,
  maxHeight,
  flip = false
) {
  if (!sprite) return false;

  const scale = Math.min(
    maxWidth / sprite.width,
    maxHeight / sprite.height,
    1
  );

  const width = Math.max(
    1,
    Math.round(sprite.width * scale)
  );

  const height = Math.max(
    1,
    Math.round(sprite.height * scale)
  );

  ctx.save();

  ctx.imageSmoothingEnabled = false;

  ctx.translate(
    Math.round(centerX),
    Math.round(centerY)
  );

  if (flip) ctx.scale(-1, 1);

  ctx.drawImage(
    sprite,
    -Math.floor(width / 2),
    -Math.floor(height / 2),
    width,
    height
  );

  ctx.restore();

  return true;
}

async function renderSet(set) {
  const canvas = createCanvas(96, 96);
  const ctx = canvas.getContext("2d");

  ctx.imageSmoothingEnabled = false;

  const head = getBaseSprite(
    "player_head.rttex",
    32,
    32
  );

  const body = getBaseSprite(
    "player_body_only.rttex",
    32,
    32
  );

  const arm = getBaseSprite(
    "player_arm.rttex",
    8,
    16
  );

  const leg = getBaseSprite(
    "player_extraleg.rttex",
    16,
    16
  );

  const eyes = getBaseSprite(
    "player_eyes.rttex",
    32,
    32
  );

  const face = getBaseSprite(
    "player_face.rttex",
    32,
    32
  );

  if (!head || !body || !arm || !leg) {
    throw new Error(
      "Required Growtopian textures are missing."
    );
  }

  const missing = [];

  function wear(
    slot,
    x,
    y,
    maxWidth,
    maxHeight
  ) {
    if (!set[slot]) return;

    const sprite = getItemSprite(set[slot]);

    if (!drawSprite(
      ctx,
      sprite,
      x,
      y,
      maxWidth,
      maxHeight
    )) {
      missing.push(set[slot].name);
    }
  }

  wear("back", 48, 48, 32, 32);

  drawSprite(
    ctx,
    leg,
    44,
    62,
    8,
    12
  );

  drawSprite(
    ctx,
    leg,
    52,
    62,
    8,
    12,
    true
  );

  drawSprite(
    ctx,
    arm,
    37,
    48,
    8,
    13
  );

  drawSprite(
    ctx,
    body,
    48,
    49,
    19,
    19
  );

  wear("pants", 48, 58, 23, 18);

  wear("feet", 48, 65, 25, 12);

  wear("shirt", 48, 48, 25, 22);

  drawSprite(
    ctx,
    head,
    48,
    31,
    26,
    26
  );

  drawSprite(
    ctx,
    face,
    48,
    33,
    20,
    20
  );

  drawSprite(
    ctx,
    eyes,
    48,
    29,
    19,
    12
  );

  wear("hair", 48, 25, 32, 28);

  wear("face", 48, 31, 30, 24);

  wear("hat", 48, 20, 32, 28);

  wear("chest", 48, 46, 30, 24);

  drawSprite(
    ctx,
    arm,
    59,
    48,
    8,
    13,
    true
  );

  wear("hand", 63, 47, 32, 32);

  if (missing.length) {
    console.warn(
      "[SETS MISSING SPRITES]",
      missing.join(", ")
    );
  }

  const bounds = getBounds(canvas);

  if (!bounds) {
    throw new Error("Empty character render.");
  }

  const padding = 8;

  const cropped = createCanvas(
    bounds.width + padding * 2,
    bounds.height + padding * 2
  );

  const croppedCtx = cropped.getContext("2d");

  croppedCtx.imageSmoothingEnabled = false;

  croppedCtx.drawImage(
    canvas,
    bounds.x,
    bounds.y,
    bounds.width,
    bounds.height,
    padding,
    padding,
    bounds.width,
    bounds.height
  );

  const output = createCanvas(512, 512);
  const outputCtx = output.getContext("2d");

  outputCtx.imageSmoothingEnabled = false;

  const scale = Math.max(
    1,
    Math.floor(
      Math.min(
        512 / cropped.width,
        512 / cropped.height
      )
    )
  );

  const width = cropped.width * scale;
  const height = cropped.height * scale;

  outputCtx.drawImage(
    cropped,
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
        content: "No compatible clothing items were found."
      });
    }

    const buffer = await renderSet(set);

    const attachment = new AttachmentBuilder(
      buffer,
      { name: "randomset.png" }
    );

    const embed = new EmbedBuilder()
      .setColor(COLOR)
      .setTitle("Random Set")
      .setDescription(createDescription(set))
      .setImage("attachment://randomset.png")
      .setFooter({
        text: interaction.user.username,
        iconURL: interaction.user.displayAvatarURL()
      })
      .setTimestamp();

    return await interaction.editReply({
      embeds: [embed],
      files: [attachment]
    });

  } catch (error) {
    console.error("[SETS ERROR]", error);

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
