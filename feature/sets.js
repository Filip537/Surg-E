const {
  EmbedBuilder,
  AttachmentBuilder
} = require("discord.js");

const {
  createCanvas,
  loadImage
} = require("canvas");

const crypto = require("crypto");
const itemsync = require("./itemsync.js");

const COLOR = 0x3498db;

const SLOTS = [
  { key: "hat", label: "Hat" },
  { key: "hair", label: "Hair" },
  { key: "face", label: "Face" },
  { key: "chest", label: "Chest" },
  { key: "back", label: "Back" },
  { key: "hand", label: "Hand" },
  { key: "shirt", label: "Shirt" },
  { key: "pants", label: "Pants" },
  { key: "feet", label: "Feet" }
];

const SPRITE_URL =
  "https://cdn.growtopiawiki.com/sprites/";

const imageCache = new Map();
const CACHE_LIMIT = 100;
const CACHE_TTL = 30 * 60 * 1000;

function randomItem(items) {
  if (!items.length) return null;

  return items[
    crypto.randomInt(items.length)
  ];
}

function isValidClothing(item) {
  if (!item) return false;
  if (!item.name) return false;

  const name = item.name.toLowerCase();

  if (name.endsWith(" seed")) return false;
  if (name.includes("placeholder")) return false;
  if (name.startsWith("unused")) return false;
  if (name.startsWith("blank")) return false;

  return Number(item.actionType) === 20;
}

function generateSet() {
  const clothing = itemsync
    .getClothingItems()
    .filter(isValidClothing);

  const result = {};

  for (const slot of SLOTS) {
    const available = clothing.filter(
      item => item.clothingCategory === slot.key
    );

    result[slot.key] = randomItem(available);
  }

  return result;
}

async function getSprite(item) {
  if (!item) return null;

  const id = Number(item.id);

  if (!Number.isInteger(id)) return null;

  const cached = imageCache.get(id);

  if (
    cached &&
    Date.now() - cached.time < CACHE_TTL
  ) {
    return cached.image;
  }

  try {
    const response = await fetch(
      `${SPRITE_URL}${id}.png`,
      {
        signal: AbortSignal.timeout(5000)
      }
    );

    if (!response.ok) return null;

    const buffer = Buffer.from(
      await response.arrayBuffer()
    );

    const image = await loadImage(buffer);

    if (imageCache.size >= CACHE_LIMIT) {
      const oldest = imageCache.keys().next().value;
      imageCache.delete(oldest);
    }

    imageCache.set(id, {
      image,
      time: Date.now()
    });

    return image;
  } catch {
    return null;
  }
}

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSprite(ctx, image, x, y, size) {
  if (!image) return;

  const scale = Math.min(
    size / image.width,
    size / image.height
  );

  const width = image.width * scale;
  const height = image.height * scale;

  ctx.imageSmoothingEnabled = false;

  ctx.drawImage(
    image,
    Math.round(x + (size - width) / 2),
    Math.round(y + (size - height) / 2),
    Math.round(width),
    Math.round(height)
  );
}

async function renderSet(set) {
  const canvas = createCanvas(360, 360);
  const ctx = canvas.getContext("2d");

  ctx.clearRect(0, 0, 360, 360);

  const sprites = await Promise.all(
    SLOTS.map(slot => getSprite(set[slot.key]))
  );

  for (let i = 0; i < SLOTS.length; i++) {
    const slot = SLOTS[i];

    const column = i % 3;
    const row = Math.floor(i / 3);

    const x = 12 + column * 116;
    const y = 12 + row * 116;

    ctx.fillStyle = "#20242d";

    roundedRect(ctx, x, y, 104, 104, 10);
    ctx.fill();

    ctx.strokeStyle = "#414958";
    ctx.lineWidth = 1;
    ctx.stroke();

    if (sprites[i]) {
      drawSprite(
        ctx,
        sprites[i],
        x + 16,
        y + 6,
        72
      );
    } else {
      ctx.fillStyle = "#747b88";
      ctx.font = "bold 24px sans-serif";
      ctx.textAlign = "center";

      ctx.fillText(
        "?",
        x + 52,
        y + 48
      );
    }

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 12px sans-serif";
    ctx.textAlign = "center";

    ctx.fillText(
      slot.label,
      x + 52,
      y + 93
    );
  }

  return canvas.toBuffer("image/png");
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
        content: "No clothing items were found."
      });
    }

    const embed = new EmbedBuilder()
      .setColor(COLOR)
      .setTitle("Random Set")
      .setDescription(createDescription(set))
      .setFooter({
        text: interaction.user.username,
        iconURL: interaction.user.displayAvatarURL()
      })
      .setTimestamp();

    try {
      const buffer = await renderSet(set);

      const attachment = new AttachmentBuilder(
        buffer,
        {
          name: "randomset.png"
        }
      );

      embed.setImage(
        "attachment://randomset.png"
      );

      return await interaction.editReply({
        embeds: [embed],
        files: [attachment]
      });
    } catch (error) {
      console.error(
        "[SETS RENDER]",
        error.message
      );

      return await interaction.editReply({
        embeds: [embed]
      });
    }
  } catch (error) {
    console.error(
      "[SETS ERROR]",
      error
    );

    const payload = {
      content: "Unable to generate a random set."
    };

    if (
      interaction.deferred ||
      interaction.replied
    ) {
      return interaction.editReply(payload)
        .catch(() => {});
    }

    return interaction.reply(payload)
      .catch(() => {});
  }
}

module.exports = {
  execute,
  generateSet,
  renderSet,
  createDescription
};
