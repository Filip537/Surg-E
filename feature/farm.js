
const { EmbedBuilder } = require("discord.js");
const fs = require("fs");
const path = require("path");

const DATABASE_PATH = path.join(__dirname, "items.json");
const EMBED_COLOR = 0x3498db;
const MAX_AMOUNT = 1000000;

let items = [];
let itemMap = new Map();
let idMap = new Map();
let databaseModified = 0;

function normalize(value) {
  return String(value || "")
    .normalize("NFKC")
    .trim()
    .toLowerCase();
}

function loadItems() {
  if (!fs.existsSync(DATABASE_PATH)) {
    throw new Error("items.json was not found.");
  }

  const modified = fs.statSync(DATABASE_PATH).mtimeMs;

  if (modified === databaseModified && items.length) {
    return items;
  }

  const raw = JSON.parse(
    fs.readFileSync(DATABASE_PATH, "utf8")
  );

  const source = Array.isArray(raw) ? raw : raw.items;

  if (!Array.isArray(source)) {
    throw new Error("Invalid item database.");
  }

  const loaded = source.filter(
    item => item && typeof item.name === "string"
  );

  const map = new Map();

  for (const item of loaded) {
    map.set(normalize(item.name), item);

    if (Array.isArray(item.aliases)) {
      for (const alias of item.aliases) {
        map.set(normalize(alias), item);
      }
    }
  }

  items = loaded;
  itemMap = map;
    idMap = new Map(loaded.map(item => [item.id, item]));
  databaseModified = modified;

  return items;
}

function start() {
  try {
    loadItems();

    console.log(
      `[FARM] Loaded ${items.length.toLocaleString()} items.`
    );
  } catch (error) {
    console.error("[FARM]", error.message);
  }
}

function findItem(name) {
  loadItems();

  return itemMap.get(normalize(name)) || null;
}

function format(value) {
  return Math.floor(value).toLocaleString("en-US");
}

function validNumber(value) {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0
  );
}

function calculate(amount, rate) {
  if (!validNumber(rate)) return null;

  return Math.floor(amount * rate);
}

function calculateBonus(base, rate) {
  if (!validNumber(base) || !validNumber(rate)) {
    return null;
  }

  return Math.floor(base * rate);
}

function formatResult(value) {
  return value === null
    ? "`Unavailable`"
    : `\`${format(value)}\``;
}

function getSeed(item) {
  const seed = idMap.get(item.id + 1);

  return seed &&
    seed.actionType === 19 &&
    seed.growTime > 0 &&
    normalize(seed.name) === normalize(item.name + " Seed")
      ? seed
      : null;
}

function getRates(item, mode) {
  const rates = item[mode];

  if (
    rates &&
    typeof rates === "object" &&
    ["blocks", "seeds", "gems", "essence", "xp"]
      .some(key => validNumber(rates[key]))
  ) {
    return rates;
  }

  if (
    !getSeed(item) ||
    !Number.isInteger(item.rarity) ||
    item.rarity < 1 ||
    item.rarity > 100
  ) {
    return null;
  }

  const r = item.rarity;
  const xp = 1 + Math.floor(r / 5);

  if (mode === "break") {
    return {
      blocks: 1 / 12,
      seeds: 0.25,
      gems: r / (r > 30 ? 9 : 13.5),
      essence: null,
      xp
    };
  }

  const maxFruit = {
    "pepper tree": 8,
    "laser grid": 8,
    "chandelier": 8,
    "sugar cane": 8,
    "fish tank": 8,
    "pinball bumper": 8
  }[normalize(item.name)];

  return {
    blocks: maxFruit ? (1 + maxFruit) / 2 : null,
    seeds: 4 / (r + 12),
    gems: null,
    xp,
    harvesterBonus: r < 100 ? 0.1 : null,
    dreamcatcherBonus: r < 100 ? 0.02 : null
  };
}

function calculateBreak(item, amount) {
  const rates = getRates(item, "break");

  if (!rates) return null;

  return {
    blocks: calculate(amount, rates.blocks),
    seeds: calculate(amount, rates.seeds),
    gems: calculate(amount, rates.gems),
    essence: calculate(amount, rates.essence),
    xp: calculate(amount, rates.xp)
  };
}

function calculateHarvest(item, amount) {
  const rates = getRates(item, "harvest");

  if (!rates) return null;

  const blocks = calculate(amount, rates.blocks);

  return {
    blocks,
    seeds: item.seedless === true
      ? 0
      : calculate(amount, rates.seeds),
    gems: calculate(amount, rates.gems),
    xp: calculate(amount, rates.xp),
    harvester: calculateBonus(
      blocks,
      rates.harvesterBonus
    ),
    dreamcatcher: calculateBonus(
      blocks,
      rates.dreamcatcherBonus
    )
  };
}

function getWarnings(item, mode) {
  const warnings = [];

  if (item.farmable === false) {
    warnings.push("🚫 This item is not farmable!");
  }

  if (
    mode === "harvest" &&
    item.seedless === true
  ) {
    warnings.push("🚫 This tree does not drop seeds!");
  }

  return warnings;
}

function getThumbnail(item) {
  if (
    typeof item.image === "string" &&
    /^https?:\/\//i.test(item.image)
  ) {
    return item.image;
  }

  if (Number.isInteger(item.id) && item.id > 0) {
    return `https://cdn.growtopiawiki.com/sprites/${item.id}.png`;
  }

  return null;
}

function createBaseEmbed(
  interaction,
  item,
  amount,
  mode
) {
const treeName = /\btree$/i.test(item.name)
  ? `${item.name}s`
  : `${item.name} Trees`;

const title = mode === "harvest"
  ? `Harvesting ${format(amount)} ${treeName}`
  : `Breaking ${format(amount)} ${item.name} Blocks`;

  const embed = new EmbedBuilder()
    .setColor(EMBED_COLOR)
    .setTitle(title)
    .setFooter({
      text: interaction.user.username,
      iconURL: interaction.user.displayAvatarURL()
    })
    .setTimestamp();

  const thumbnail = getThumbnail(item);

  if (thumbnail) {
    embed.setThumbnail(thumbnail);
  }

  return embed;
}

function createBreakEmbed(
  interaction,
  item,
  amount,
  result
) {
  const embed = createBaseEmbed(
    interaction,
    item,
    amount,
    "break"
  );

  const lines = getWarnings(item, "break");

  if (lines.length) lines.push("");

  lines.push("**__Results:__**");

  lines.push(
    `🔹 **Average Block Drop:** ${formatResult(result.blocks)}`
  );

  lines.push(
    `🔹 **Average Seed Drop:** ${formatResult(result.seeds)}`
  );

  lines.push(
    `🔹 **Average Gem Drop:** ${formatResult(result.gems)}`
  );

  if (result.essence !== null && result.essence > 0) {
    lines.push(
      `🔹 **Average Essence Drop:** ${formatResult(result.essence)}`
    );
  }

  lines.push(
    `🔹 **Total XP Earned:** ${formatResult(result.xp)}`
  );

  lines.push(
    "",
    "-# Average drops are estimates, not guaranteed rewards."
  );

  embed.setDescription(lines.join("\n"));

  return embed;
}

function createHarvestEmbed(
  interaction,
  item,
  amount,
  result
) {
  const embed = createBaseEmbed(
    interaction,
    item,
    amount,
    "harvest"
  );

  const lines = getWarnings(item, "harvest");

  if (lines.length) lines.push("");

  lines.push("**__Results:__**");

  lines.push(
    `🔹 **Average Block Drop:** ${formatResult(result.blocks)}`
  );

  if (result.harvester !== null) {
    lines.push(
      `　↳ Harvester: \`+${format(result.harvester)}\``
    );
  }

  if (result.dreamcatcher !== null) {
    lines.push(
      `　↳ Dreamcatcher Staff: \`+${format(result.dreamcatcher)}\``
    );
  }

  if (item.seedless !== true) {
    lines.push(
      `🔹 **Average Seed Drop:** ${formatResult(result.seeds)}`
    );
  }

  lines.push(
    `🔹 **Average Gem Drop:** ${formatResult(result.gems)}`
  );

  lines.push(
    `🔹 **Total XP Earned:** ${formatResult(result.xp)}`
  );

  lines.push(
    "",
    "-# Average drops are estimates, not guaranteed rewards."
  );

  embed.setDescription(lines.join("\n"));

  return embed;
}

function createErrorEmbed(message) {
  return new EmbedBuilder()
    .setColor(0xe74c3c)
    .setTitle("Farming Calculator")
    .setDescription(message);
}

async function respond(interaction, payload) {
  if (interaction.deferred) {
    return interaction.editReply(payload);
  }

  if (interaction.replied) {
    return interaction.followUp(payload);
  }

  return interaction.reply(payload);
}

async function execute(interaction) {
  const mode = interaction.commandName;

  if (mode !== "break" && mode !== "harvest") {
    return;
  }

  try {
    if (!interaction.deferred && !interaction.replied) {
      await interaction.deferReply();
    }

    console.log(`[FARM EXECUTE] ${mode}`);

    const amount = interaction.options.getInteger(
      "amount",
      true
    );

    const itemName = interaction.options.getString(
      "itemname",
      true
    );

    if (
      !Number.isSafeInteger(amount) ||
      amount < 1 ||
      amount > MAX_AMOUNT
    ) {
      return respond(interaction, {
        embeds: [
          createErrorEmbed(
            `Please enter an amount between 1 and ${format(MAX_AMOUNT)}.`
          )
        ]
      });
    }

    const item = findItem(itemName);

    if (!item) {
      return respond(interaction, {
        embeds: [
          createErrorEmbed(
            "Item not found. Please select a valid Growtopia item."
          )
        ]
      });
    }

    if (
      mode === "break" &&
      item.breakable === false
    ) {
      return respond(interaction, {
        embeds: [
          createErrorEmbed(
            `**${item.name}** cannot be broken for farming rewards.`
          )
        ]
      });
    }

    if (
      mode === "harvest" &&
      item.harvestable === false
    ) {
      return respond(interaction, {
        embeds: [
          createErrorEmbed(
            `**${item.name}** does not have a harvestable tree.`
          )
        ]
      });
    }

    const result = mode === "break"
      ? calculateBreak(item, amount)
      : calculateHarvest(item, amount);

    if (!result) {
      return respond(interaction, {
        embeds: [
          createErrorEmbed(
            `Reliable ${mode === "break" ? "breaking" : "harvesting"} data is not available for **${item.name}** yet.`
          )
        ]
      });
    }

    const embed = mode === "break"
      ? createBreakEmbed(
          interaction,
          item,
          amount,
          result
        )
      : createHarvestEmbed(
          interaction,
          item,
          amount,
          result
        );

    return respond(interaction, {
      embeds: [embed]
    });
  } catch (error) {
    console.error("[FARM]", error);

    return respond(interaction, {
      embeds: [
        createErrorEmbed(
          "The farming calculator is currently unavailable. Please try again later."
        )
      ]
    }).catch(() => {});
  }
}

async function autocomplete(interaction) {
  try {
    loadItems();

    const focused = normalize(
      interaction.options.getFocused()
    );

    const mode = interaction.commandName;
    const results = [];
    const seen = new Set();

    for (const item of items) {
      if (!item.name?.trim()) continue;
      if (item.name.length > 100) continue;
      if (item.id === 0) continue;
      if (item.actionType === 19) continue;
      if (/\bseed$/i.test(item.name)) continue;

      if (mode === "break" && (item.breakable === false || !getRates(item, mode))) {
        continue;
      }

      if (mode === "harvest" && (item.harvestable === false || !getRates(item, mode))) {
        continue;
      }

      const name = normalize(item.name);

      if (seen.has(name)) continue;

      let score = 0;

      if (!focused) {
        score = 1;
      } else if (name === focused) {
        score = 100;
      } else if (name.startsWith(focused)) {
        score = 80;
      } else if (name.includes(focused)) {
        score = 60;
      } else {
        continue;
      }

      seen.add(name);

      results.push({
        name: item.name,
        value: item.name,
        score
      });
    }

    const choices = results
      .sort((a, b) =>
        b.score - a.score ||
        a.name.localeCompare(b.name)
      )
      .slice(0, 25)
      .map(({ name, value }) => ({
        name,
        value
      }));

    await interaction.respond(choices);

    console.log(
      `[FARM AUTOCOMPLETE OK] ${mode} | ${choices.length} results`
    );

  } catch (error) {
    console.error("[FARM AUTOCOMPLETE ERROR]", error);

    if (!interaction.responded) {
      await interaction.respond([]).catch(() => {});
    }
  }
}

module.exports = {
  start,
  execute,
  autocomplete,
  findItem,
  calculateBreak,
  calculateHarvest
};
