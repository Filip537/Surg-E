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
const CACHE_LIMIT = 12;

const BLOCKED_ITEMS = new Set([
  "eivor's boots",
  "missile toad pet"
]);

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
  if (/\bpet\b/.test(name)) return false;
  if (name.startsWith("unused")) return false;
  if (name.startsWith("blank")) return false;

  if (BLOCKED_ITEMS.has(name)) {
    return false;
  }

  if (![0, 4].includes(effect)) {
    return false;
  }

  if (!SLOTS.some(
    slot =>
      slot.type === Number(item.clothingType)
  )) {
    return false;
  }

  if (
    !path.basename(item.texture)
      .startsWith("player_")
  ) {
    return false;
  }

  if (item.texture.includes("_icon")) {
    return false;
  }

  return fs.existsSync(
    path.join(
      TEXTURE_PATH,
      path.basename(item.texture)
    )
  );
}

function randomItem(items) {
  if (!items.length) return null;

  return items[
    crypto.randomInt(items.length)
  ];
}

function generateSet() {
  const items = loadItems();

  if (!clothingCache) {
    clothingCache = {};

    for (const slot of SLOTS) {
      clothingCache[slot.key] =
        items.filter(item =>
          Number(item.clothingType) ===
            slot.type &&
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
      attempt < 20 && available.length;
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
    return getFrame(
      item.texture,
      Number(item.textureX),
      Number(item.textureY)
    );

  } catch (error) {
    console.error(
      "[SETS ITEM]",
      item.name,
      error.message
    );

    return null;
  }
}

function tintSkin(sprite, arm = false) {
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

    if (
      Math.abs(r - g) > 5 ||
      Math.abs(g - b) > 5
    ) {
      continue;
    }

    if (!arm && r >= 235) {
      continue;
    }

    data[i] = Math.min(
      255,
      Math.round(r * 1.23)
    );

    data[i + 1] = Math.min(
      255,
      Math.round(g * 0.91)
    );

    data[i + 2] = Math.min(
      255,
      Math.round(b * 0.65)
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

function drawAnchored(
  ctx,
  sprite,
  x,
  y,
  anchorX = 0.5,
  anchorY = 0.5,
  flip = false
) {
  if (!sprite) return;

  const bounds = getBounds(sprite);

  if (!bounds) return;

  const cropped = cropSprite(
    sprite,
    bounds.x,
    bounds.y,
    bounds.width,
    bounds.height
  );

  if (!cropped) return;

  drawAt(
    ctx,
    cropped,
    x - cropped.width * anchorX,
    y - cropped.height * anchorY,
    flip
  );
}

async function renderSet(set) {
  const canvas = createCanvas(128, 128);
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

  const arm = tintSkin(
    trimSprite(
      decodeRTTEX("player_arm.rttex")
    ),
    true
  );

  const sprites = {};

  for (const slot of SLOTS) {
    sprites[slot.key] =
      getItemSprite(set[slot.key]);
  }

  const centerX = X + 16;
  const headTop = Y + 1;
  const headCenter = Y + 9;
  const shoulderY = Y + 17;
  const waistY = Y + 23;
  const feetY = Y + 29;

  const back = sprites.back;

  if (back) {
    const name =
      set.back.name.toLowerCase();

    const effect =
      Number(set.back.visualEffect || 0);

    const isWing =
      name.includes("wing") ||
      effect === 4;

    if (isWing) {
      drawAnchored(
        ctx,
        back,
        centerX - 5,
        shoulderY + 3,
        1,
        0.5
      );
    } else {
      drawAnchored(
        ctx,
        back,
        centerX - 5,
        shoulderY,
        0.65,
        0.2
      );
    }
  }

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

  if (sprites.pants) {
    drawAnchored(
      ctx,
      sprites.pants,
      centerX,
      waistY,
      0.5,
      0
    );
  }

  if (sprites.feet) {
    drawAnchored(
      ctx,
      sprites.feet,
      centerX,
      feetY,
      0.5,
      1
    );
  }

  if (sprites.shirt) {
    drawAnchored(
      ctx,
      sprites.shirt,
      centerX,
      shoulderY,
      0.5,
      0
    );
  }

  if (eyes) {
    drawAt(
      ctx,
      eyes,
      X,
      Y
    );
  }

  if (sprites.hair) {
    const name =
      set.hair.name.toLowerCase();

    const helmet =
      name.includes("helmet") ||
      name.includes("mask");

    drawAnchored(
      ctx,
      sprites.hair,
      centerX,
      helmet
        ? headCenter
        : headTop + 3,
      0.5,
      helmet ? 0.5 : 0.3
    );
  }

  if (sprites.face) {
    drawAnchored(
      ctx,
      sprites.face,
      centerX + 1,
      headCenter + 3,
      0.5,
      0.5
    );
  }

  if (sprites.hat) {
    const name =
      set.hat.name.toLowerCase();

    const fullHelmet =
      name.includes("helm") ||
      name.includes("mask") ||
      name.includes("hood");

    drawAnchored(
      ctx,
      sprites.hat,
      centerX,
      fullHelmet
        ? headCenter
        : headTop + 3,
      0.5,
      fullHelmet ? 0.5 : 0.8
    );
  }

  if (sprites.chest) {
    drawAnchored(
      ctx,
      sprites.chest,
      centerX + 1,
      shoulderY + 3,
      0.5,
      0.5
    );
  }

  if (arm) {
    drawAt(
      ctx,
      arm,
      X + 20,
      Y + 17,
      true
    );
  }

  if (sprites.hand) {
    drawAnchored(
      ctx,
      sprites.hand,
      X + 26,
      Y + 23,
      0.35,
      0.6
    );
  }

  const bounds = getBounds(canvas);

  if (!bounds) {
    throw new Error(
      "Empty character render."
    );
  }

  const output = createCanvas(512, 512);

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

  const width = bounds.width * scale;
  const height = bounds.height * scale;

  outputCtx.drawImage(
    canvas,
    bounds.x,
    bounds.y,
    bounds.width,
    bounds.height,
    Math.floor(
      (512 - width) / 2
    ),
    Math.floor(
      (512 - height) / 2
    ),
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
