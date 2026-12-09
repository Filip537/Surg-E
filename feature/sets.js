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

const BLOCKED_ITEMS = new Set([
  "eivor's boots",
  "missile toad pet"
]);

const textureCache = new Map();
const CACHE_LIMIT = 12;

const SKIN_COLOR = {
  r: 255,
  g: 205,
  b: 158
};

const OFFSETS = {
  hat: { x: 0, y: -3 },
  hair: { x: 0, y: -4 },
  face: { x: 0, y: -2 },
  shirt: { x: 0, y: 0 },
  pants: { x: 0, y: 1 },
  feet: { x: 0, y: 2 },
  chest: { x: 0, y: -1 },
  back: { x: 3, y: -2 },
  hand: { x: 0, y: 0 }
};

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

  if (!Number.isInteger(x) || x < 0) {
    return false;
  }

  if (!Number.isInteger(y) || y < 0) {
    return false;
  }

  if (name.endsWith(" seed")) return false;
  if (name.includes("placeholder")) return false;
  if (name.startsWith("unused")) return false;
  if (name.startsWith("blank")) return false;
  if (/\bpet\b/.test(name)) return false;
  if (/\bmount\b/.test(name)) return false;

  if (BLOCKED_ITEMS.has(name)) {
    return false;
  }

  if (![0, 4].includes(effect)) {
    return false;
  }

  if (!texture.startsWith("player_")) {
    return false;
  }

  if (texture.includes("_icon")) {
    return false;
  }

  if (texture.includes("player_pet")) {
    return false;
  }

  if (texture.includes("horsepants")) {
    return false;
  }

  if (!SLOTS.some(slot =>
    slot.type === Number(item.clothingType)
  )) {
    return false;
  }

  return fs.existsSync(
    path.join(TEXTURE_PATH, texture)
  );
}

function generateSet() {
  const items = loadItems();

  if (!clothingCache) {
    clothingCache = {};

    for (const slot of SLOTS) {
      clothingCache[slot.key] = items.filter(item =>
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

      const item = available.splice(
        index,
        1
      )[0];

      const sprite = getItemSprite(item);

      if (sprite && getBounds(sprite)) {
        set[slot.key] = item;
        break;
      }
    }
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

  if (data.length < pixelLength + 124) {
    throw new Error(
      `Invalid texture data: ${filename}`
    );
  }

  const pixels = data.subarray(
    124,
    124 + pixelLength
  );

  const canvas = createCanvas(
    width,
    height
  );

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

function cropSprite(
  texture,
  x,
  y,
  width,
  height
) {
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
        pixels[
          (y * sprite.width + x) * 4 + 3
        ];

      if (alpha < 16) continue;

      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x);
      bottom = Math.max(bottom, y);
    }
  }

  if (
    right < left ||
    bottom < top
  ) {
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

function getFrame(
  filename,
  textureX = 0,
  textureY = 0
) {
  const texture = decodeRTTEX(filename);

  return cropSprite(
    texture,
    textureX * 32,
    textureY * 32,
    32,
    32
  );
}

function getItemSprite(item) {
  if (!item) return null;

  try {
    const texture = decodeRTTEX(
      item.texture
    );

    const x = Number(item.textureX);
    const y = Number(item.textureY);

    const sprite = cropSprite(
      texture,
      x * 32,
      y * 32,
      32,
      32
    );

    if (!sprite || !getBounds(sprite)) {
      return null;
    }

    return sprite;

  } catch (error) {
    console.error(
      "[SETS ITEM]",
      item.name,
      error.message
    );

    return null;
  }
}

function tintSkin(sprite, force = false) {
  if (!sprite) return null;

  const output = createCanvas(
    sprite.width,
    sprite.height
  );

  const ctx = output.getContext("2d");

  ctx.drawImage(sprite, 0, 0);

  const image = ctx.getImageData(
    0,
    0,
    output.width,
    output.height
  );

  const data = image.data;

  for (
    let i = 0;
    i < data.length;
    i += 4
  ) {
    if (!data[i + 3]) continue;

    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    const grayscale =
      Math.abs(r - g) <= 5 &&
      Math.abs(g - b) <= 5;

    if (!grayscale) continue;

    if (!force && r >= 235) {
      continue;
    }

    const brightness =
      (r + g + b) / 3;

    const shade = Math.min(
      1.12,
      brightness / 200
    );

    data[i] = Math.min(
      255,
      Math.round(SKIN_COLOR.r * shade)
    );

    data[i + 1] = Math.min(
      255,
      Math.round(SKIN_COLOR.g * shade)
    );

    data[i + 2] = Math.min(
      255,
      Math.round(SKIN_COLOR.b * shade)
    );
  }

  ctx.putImageData(image, 0, 0);

  return output;
}

function drawAt(
  ctx,
  sprite,
  x,
  y,
  flip = false
) {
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

function drawClothing(
  ctx,
  sprite,
  slot,
  x,
  y
) {
  if (!sprite) return;

  const offset = OFFSETS[slot] || {
    x: 0,
    y: 0
  };

  drawAt(
    ctx,
    sprite,
    x + offset.x,
    y + offset.y
  );
}

function getSafeTexture(filename) {
  try {
    return decodeRTTEX(filename);
  } catch {
    return null;
  }
}

function drawBack(
  ctx,
  sprite,
  item,
  x,
  y
) {
  if (!sprite || !item) return;

  const bounds = getBounds(sprite);

  if (!bounds) return;

  const effect = Number(
    item.visualEffect || 0
  );

  if (effect === 4) {
    const wing = trimSprite(sprite);

    if (!wing) return;

    drawAt(
      ctx,
      wing,
      x + 10 - wing.width,
      y + 13
    );

    return;
  }

  drawClothing(
    ctx,
    sprite,
    "back",
    x,
    y
  );
}

function drawHair(
  ctx,
  sprite,
  item,
  x,
  y
) {
  if (!sprite || !item) return;

  const name = item.name.toLowerCase();

  const fullHead =
    name.includes("helmet") ||
    name.includes("mask") ||
    name.includes("hood");

  if (fullHead) {
    drawAt(
      ctx,
      sprite,
      x,
      y - 1
    );

    return;
  }

  drawClothing(
    ctx,
    sprite,
    "hair",
    x,
    y
  );
}

function drawHat(
  ctx,
  sprite,
  item,
  x,
  y
) {
  if (!sprite || !item) return;

  const name = item.name.toLowerCase();

  const fullHead =
    name.includes("helmet") ||
    name.includes("mask") ||
    name.includes("hood");

  if (fullHead) {
    drawAt(
      ctx,
      sprite,
      x,
      y - 1
    );

    return;
  }

  drawClothing(
    ctx,
    sprite,
    "hat",
    x,
    y
  );
}

function drawFace(
  ctx,
  sprite,
  item,
  x,
  y
) {
  if (!sprite || !item) return;

  const name = item.name.toLowerCase();

  if (
    name.includes("earring") ||
    name.includes("ear stud")
  ) {
    drawAt(
      ctx,
      sprite,
      x,
      y - 3
    );

    return;
  }

  drawClothing(
    ctx,
    sprite,
    "face",
    x,
    y
  );
}

function drawHand(
  ctx,
  sprite,
  item,
  x,
  y
) {
  if (!sprite || !item) return;

  drawClothing(
    ctx,
    sprite,
    "hand",
    x,
    y
  );
}

async function renderSet(set = {}) {
  const canvas = createCanvas(
    128,
    128
  );

  const ctx = canvas.getContext("2d");

  ctx.imageSmoothingEnabled = false;

  const X = 48;
  const Y = 48;

  const base = tintSkin(
    getFrame(
      "player_head.rttex",
      3,
      0
    )
  );

  if (!base) {
    throw new Error(
      "Unable to load Growtopian body."
    );
  }

  const eyes = getFrame(
    "player_eyes.rttex",
    0,
    0
  );

  const armTexture = getSafeTexture(
    "player_arm.rttex"
  );

  const arm = tintSkin(
    trimSprite(armTexture),
    true
  );

  const extraLegTexture = getSafeTexture(
    "player_extraleg.rttex"
  );

  const extraLeg = tintSkin(
    trimSprite(extraLegTexture),
    true
  );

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
    X,
    Y
  );

  if (arm) {
    drawAt(
      ctx,
      arm,
      X + 5,
      Y + 17
    );
  }

  drawAt(
    ctx,
    base,
    X,
    Y
  );

  if (
    extraLeg &&
    !sprites.feet &&
    !sprites.pants
  ) {
    drawAt(
      ctx,
      extraLeg,
      X + 16 -
        Math.floor(extraLeg.width / 2),
      Y + 28
    );
  }

  drawClothing(
    ctx,
    sprites.pants,
    "pants",
    X,
    Y
  );

  drawClothing(
    ctx,
    sprites.feet,
    "feet",
    X,
    Y
  );

  if (arm) {
    drawAt(
      ctx,
      arm,
      X + 20,
      Y + 17,
      true
    );
  }

  drawClothing(
    ctx,
    sprites.shirt,
    "shirt",
    X,
    Y
  );

  drawClothing(
    ctx,
    sprites.chest,
    "chest",
    X,
    Y
  );

  drawHair(
    ctx,
    sprites.hair,
    set.hair,
    X,
    Y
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
    X,
    Y
  );

  drawHat(
    ctx,
    sprites.hat,
    set.hat,
    X,
    Y
  );

  drawHand(
    ctx,
    sprites.hand,
    set.hand,
    X,
    Y
  );

  const bounds = getBounds(canvas);

  if (!bounds) {
    throw new Error(
      "Empty character render."
    );
  }

  const output = createCanvas(
    512,
    512
  );

  const outputCtx =
    output.getContext("2d");

  outputCtx.imageSmoothingEnabled = false;

  const scale = Math.max(
    1,
    Math.min(
      10,
      Math.floor(
        Math.min(
          420 / bounds.width,
          420 / bounds.height
        )
      )
    )
  );

  const width =
    bounds.width * scale;

  const height =
    bounds.height * scale;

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

  return output.toBuffer(
    "image/png"
  );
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

    if (
      !Object.values(set).some(Boolean)
    ) {
      return interaction.editReply({
        content:
          "No compatible clothing items were found."
      });
    }

    const buffer = await renderSet(set);

    const attachment =
      new AttachmentBuilder(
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
