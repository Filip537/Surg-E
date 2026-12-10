const {
  EmbedBuilder,
  AttachmentBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder
} = require("discord.js");

const { createCanvas } = require("canvas");
const fs = require("fs");
const path = require("path");
const itemsync = require("./itemsync.js");

const COLOR = "#57F287";

const WL_EMOJI =
  "<:worldlock192x1922:1580433190646976562>";

const PRICE_API =
  process.env.GT_PRICE_API ||
  "https://api.growstocks.xyz/v1/items";

const DATA_DIR = path.join(__dirname, "../data");

const HISTORY_FILE = path.join(
  DATA_DIR,
  "pricehistory.json"
);

const CACHE_TIME = 5 * 60 * 1000;
const TRACK_INTERVAL = 60 * 60 * 1000;
const MAX_HISTORY_DAYS = 90;
const MAX_TRACKED_ITEMS = 100;

const PERIODS = {
  "24h": 1,
  "7d": 7,
  "14d": 14,
  "30d": 30,
  "90d": 90
};

const priceCache = new Map();
const pendingRequests = new Map();

let tracker = null;
let tracking = false;

fs.mkdirSync(DATA_DIR, {
  recursive: true
});

function normalize(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function formatNumber(value) {
  return Number(value).toLocaleString("en-US", {
    maximumFractionDigits: 2
  });
}

function formatWL(value) {
  if (
    value === null ||
    value === undefined ||
    !Number.isFinite(Number(value))
  ) {
    return "N/A";
  }

  return `${formatNumber(value)} WL`;
}

function formatCurrency(value) {
  if (
    value === null ||
    value === undefined ||
    !Number.isFinite(Number(value))
  ) {
    return "Unavailable";
  }

  const price = Number(value);

  if (price >= 10000) {
    return `${formatNumber(price / 10000)} BGL`;
  }

  if (price >= 100) {
    return `${formatNumber(price / 100)} DL`;
  }

  return `${formatNumber(price)} WL`;
}

function signedNumber(value) {
  if (
    value === null ||
    value === undefined
  ) {
    return "N/A";
  }

  return `${value > 0 ? "+" : ""}${formatNumber(value)}`;
}

function loadItems() {
  return itemsync.getItems();
}

function findItem(query) {
  return itemsync.getItemByName(query) ||
    loadItems().find(item =>
      normalize(item.name) === normalize(query)
    ) || null;
}

function searchItems(query) {
  const target = normalize(query);

  const results = loadItems()
    .filter(item => {
      if (!item?.name) return false;

      const name = normalize(item.name);

      return name.includes(target);
    })
    .sort((a, b) => {
      const aName = normalize(a.name);
      const bName = normalize(b.name);

      const aPriority =
        aName === target ? 0 :
        aName.startsWith(target) ? 1 : 2;

      const bPriority =
        bName === target ? 0 :
        bName.startsWith(target) ? 1 : 2;

      return aPriority - bPriority ||
        a.name.length - b.name.length;
    });

  const seen = new Set();

  return results.filter(item => {
    const key = normalize(item.name);

    if (seen.has(key)) return false;

    seen.add(key);

    return true;
  }).slice(0, 25);
}

function readHistory() {
  if (!fs.existsSync(HISTORY_FILE)) {
    return Object.create(null);
  }

  const data = JSON.parse(
    fs.readFileSync(HISTORY_FILE, "utf8")
  );

  if (
    !data ||
    typeof data !== "object" ||
    Array.isArray(data)
  ) {
    throw new Error("Invalid price history file.");
  }

  return Object.assign(
    Object.create(null),
    data
  );
}

function saveHistory(data) {
  const temporary = `${HISTORY_FILE}.tmp`;

  fs.writeFileSync(
    temporary,
    JSON.stringify(data)
  );

  fs.renameSync(
    temporary,
    HISTORY_FILE
  );
}

function recordPrice(itemName, price, sourceTime) {
  if (
    !Number.isFinite(price) ||
    price <= 0
  ) {
    return;
  }

  const history = readHistory();
  const key = normalize(itemName);
  const now = Date.now();

  if (!key) return;

  if (!history[key]) {
    if (
      Object.keys(history).length >=
      MAX_TRACKED_ITEMS
    ) {
      return;
    }

    history[key] = {
      name: itemName,
      prices: []
    };
  }

  const cutoff =
    now - MAX_HISTORY_DAYS * 86400000;

  const entry = history[key];

  entry.prices = Array.isArray(entry.prices)
    ? entry.prices.filter(
        point => point.time >= cutoff
      )
    : [];

  const last = entry.prices.at(-1);

  if (
    last &&
    now - last.time < TRACK_INTERVAL
  ) {
    return;
  }

  entry.prices.push({
    time: now,
    price,
    sourceTime: sourceTime || null
  });

  saveHistory(history);
}

function getHistory(itemName, period) {
  const history = readHistory();

  const entry = history[
    normalize(itemName)
  ];

  if (
    !entry ||
    !Array.isArray(entry.prices)
  ) {
    return [];
  }

  const days = PERIODS[period] || 30;

  const cutoff =
    Date.now() - days * 86400000;

  return entry.prices
    .filter(point =>
      point.time >= cutoff &&
      point.time <= Date.now() &&
      Number.isFinite(point.price) &&
      point.price > 0
    )
    .sort((a, b) => a.time - b.time);
}

function parsePrice(value, unit = "WL") {
  if (
    value === null ||
    value === undefined
  ) {
    return null;
  }

  const input = String(value)
    .trim()
    .replace(/,/g, "");

  const match = input.match(
    /^(\d+(?:\.\d+)?)\s*(WL|DL|BGL)?$/i
  );

  if (!match) return null;

  let price = Number(match[1]);

  const currency = String(
    match[2] || unit
  ).toUpperCase();

  if (currency === "DL") {
    price *= 100;
  } else if (currency === "BGL") {
    price *= 10000;
  } else if (currency !== "WL") {
    return null;
  }

  return Number.isFinite(price) && price > 0
    ? price
    : null;
}

function parseTimestamp(value) {
  if (!value) return null;

  let timestamp;

  if (
    typeof value === "number" ||
    /^\d+$/.test(String(value))
  ) {
    const number = Number(value);

    timestamp = number < 1000000000000
      ? number * 1000
      : number;
  } else {
    timestamp = Date.parse(value);
  }

  if (
    !Number.isFinite(timestamp) ||
    timestamp <= 0 ||
    timestamp > Date.now() + 300000
  ) {
    return null;
  }

  return timestamp;
}

async function fetchJSON(url) {
  const controller = new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    12000
  );

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        "User-Agent": "GrowBuddy/1.0"
      }
    });

    if (!response.ok) {
      throw new Error(
        `Price API returned HTTP ${response.status}`
      );
    }

    return await response.json();

  } finally {
    clearTimeout(timeout);
  }
}

function extractPriceItem(data, itemName) {
  const target = normalize(itemName);

  const candidates = [
    data,
    data?.data,
    data?.item,
    data?.items,
    data?.result,
    data?.results,
    data?.data?.items,
    data?.data?.item,
    data?.data?.results
  ];

  for (const candidate of candidates) {
    if (!candidate) continue;

    const list = Array.isArray(candidate)
      ? candidate
      : [candidate];

    const item = list.find(entry => {
      const name =
        entry?.name ||
        entry?.item_name ||
        entry?.itemName;

      return name &&
        normalize(name) === target;
    });

    if (item) return item;
  }

  return null;
}

async function fetchMarketPrice(itemName) {
  const url = new URL(PRICE_API);

  url.searchParams.set(
    "name",
    itemName
  );

  const data = await fetchJSON(url);

  const item = extractPriceItem(
    data,
    itemName
  );

  if (!item) {
    throw new Error(
      "Item not found in price source."
    );
  }

  const rawPrice =
    item.price?.value ??
    item.price?.amount ??
    item.current_price ??
    item.currentPrice ??
    item.price;

  const unit =
    item.price?.currency ||
    item.currency ||
    "WL";

  const price = parsePrice(
    rawPrice,
    unit
  );

  if (!price) {
    throw new Error(
      "No valid market price available."
    );
  }

  const updatedAt = parseTimestamp(
    item.updated_at ||
    item.updatedAt ||
    item.last_updated ||
    item.price?.updated_at
  );

  return {
    name:
      item.name ||
      item.item_name ||
      itemName,

    price,

    source: new URL(PRICE_API).hostname,

    updatedAt,

    fetchedAt: Date.now()
  };
}

async function getPrice(itemName) {
  const key = normalize(itemName);

  const cached = priceCache.get(key);

  if (
    cached &&
    Date.now() - cached.fetchedAt <
    CACHE_TIME
  ) {
    return cached;
  }

  if (pendingRequests.has(key)) {
    return pendingRequests.get(key);
  }

  const request = (async () => {
    const result = await fetchMarketPrice(
      itemName
    );

    if (priceCache.size >= 200) {
      priceCache.delete(
        priceCache.keys().next().value
      );
    }

    priceCache.set(key, result);

    try {
      recordPrice(
        result.name,
        result.price,
        result.updatedAt
      );
    } catch (error) {
      console.error(
        "[PRICE HISTORY]",
        error.message
      );
    }

    return result;
  })();

  pendingRequests.set(key, request);

  try {
    return await request;
  } finally {
    pendingRequests.delete(key);
  }
}

function calculateStats(history) {
  if (!history.length) {
    return {
      low: null,
      high: null,
      average: null,
      change: null,
      percent: null,
      trend: "Insufficient data"
    };
  }

  const prices = history.map(
    point => point.price
  );

  const first = prices[0];
  const last = prices.at(-1);

  const change = prices.length > 1
    ? last - first
    : null;

  const percent =
    change !== null && first > 0
      ? change / first * 100
      : null;

  let trend = "Insufficient data";

  if (percent !== null) {
    if (percent > 0.5) {
      trend = "Increasing";
    } else if (percent < -0.5) {
      trend = "Decreasing";
    } else {
      trend = "Stable";
    }
  }

  return {
    low: Math.min(...prices),

    high: Math.max(...prices),

    average:
      prices.reduce(
        (total, price) => total + price,
        0
      ) / prices.length,

    change,
    percent,
    trend
  };
}

function roundedRect(
  ctx,
  x,
  y,
  width,
  height,
  radius
) {
  const r = Math.min(
    radius,
    width / 2,
    height / 2
  );

  ctx.beginPath();

  ctx.moveTo(x + r, y);

  ctx.arcTo(
    x + width,
    y,
    x + width,
    y + height,
    r
  );

  ctx.arcTo(
    x + width,
    y + height,
    x,
    y + height,
    r
  );

  ctx.arcTo(
    x,
    y + height,
    x,
    y,
    r
  );

  ctx.arcTo(
    x,
    y,
    x + width,
    y,
    r
  );

  ctx.closePath();
}

function panel(
  ctx,
  x,
  y,
  width,
  height
) {
  roundedRect(
    ctx,
    x,
    y,
    width,
    height,
    20
  );

  ctx.fillStyle = "#152622";
  ctx.fill();

  ctx.strokeStyle = "#28423A";
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function fitText(ctx, text, width) {
  let value = String(text);

  if (
    ctx.measureText(value).width <= width
  ) {
    return value;
  }

  while (
    value.length > 1 &&
    ctx.measureText(`${value}…`).width >
    width
  ) {
    value = value.slice(0, -1);
  }

  return `${value}…`;
}

function drawStat(
  ctx,
  x,
  y,
  width,
  label,
  value,
  color = "#F0FFF7"
) {
  panel(
    ctx,
    x,
    y,
    width,
    110
  );

  ctx.textAlign = "left";

  ctx.font = "20px sans-serif";
  ctx.fillStyle = "#91AAA0";

  ctx.fillText(
    label,
    x + 22,
    y + 35
  );

  ctx.font = "bold 29px sans-serif";
  ctx.fillStyle = color;

  ctx.fillText(
    fitText(ctx, value, width - 44),
    x + 22,
    y + 78
  );
}

function drawGraph(
  ctx,
  history,
  period,
  stats
) {
  const left = 135;
  const right = 1115;
  const top = 365;
  const bottom = 660;

  const width = right - left;
  const height = bottom - top;

  ctx.textAlign = "left";

  ctx.fillStyle = "#D8E9E0";
  ctx.font = "bold 25px sans-serif";

  ctx.fillText(
    "PRICE HISTORY (WL)",
    55,
    320
  );

  ctx.textAlign = "right";
  ctx.font = "20px sans-serif";
  ctx.fillStyle = "#91AAA0";

  ctx.fillText(
    period.toUpperCase(),
    1145,
    320
  );

  if (history.length < 2) {
    ctx.textAlign = "center";

    ctx.fillStyle = "#91AAA0";
    ctx.font = "bold 27px sans-serif";

    ctx.fillText(
      "Collecting price history",
      600,
      480
    );

    ctx.font = "21px sans-serif";

    ctx.fillText(
      "The graph will appear after multiple observations.",
      600,
      520
    );

    ctx.fillText(
      `${history.length} observation(s) recorded`,
      600,
      560
    );

    return;
  }

  const prices = history.map(
    point => point.price
  );

  const minimum = Math.min(...prices);
  const maximum = Math.max(...prices);

  const padding = Math.max(
    (maximum - minimum) * 0.15,
    maximum * 0.01,
    0.001
  );

  const min = Math.max(
    0,
    minimum - padding
  );

  const max = maximum + padding;
  const range = max - min;

  const endTime = Date.now();

  const startTime =
    endTime -
    (PERIODS[period] || 30) * 86400000;

  const xPosition = time =>
    left +
    (time - startTime) /
    (endTime - startTime) *
    width;

  const yPosition = price =>
    bottom -
    (price - min) / range *
    height;

  for (let i = 0; i <= 5; i++) {
    const y = top + height / 5 * i;
    const value = max - range / 5 * i;

    ctx.strokeStyle = "#294139";
    ctx.lineWidth = 1;

    ctx.setLineDash([5, 6]);

    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(right, y);
    ctx.stroke();

    ctx.setLineDash([]);

    ctx.textAlign = "right";
    ctx.font = "17px sans-serif";
    ctx.fillStyle = "#91AAA0";

    ctx.fillText(
      formatNumber(value),
      left - 14,
      y + 6
    );
  }

  const points = history.map(point => ({
    x: xPosition(point.time),
    y: yPosition(point.price)
  }));

  const lineColor =
    stats.percent < -0.5
      ? "#F87171"
      : "#57F287";

  ctx.save();

  ctx.beginPath();
  ctx.rect(left, top, width, height);
  ctx.clip();

  const gradient = ctx.createLinearGradient(
    0,
    top,
    0,
    bottom
  );

  gradient.addColorStop(
    0,
    stats.percent < -0.5
      ? "rgba(248,113,113,0.28)"
      : "rgba(87,242,135,0.28)"
  );

  gradient.addColorStop(
    1,
    "rgba(0,0,0,0)"
  );

  ctx.beginPath();

  ctx.moveTo(
    points[0].x,
    bottom
  );

  for (const point of points) {
    ctx.lineTo(
      point.x,
      point.y
    );
  }

  ctx.lineTo(
    points.at(-1).x,
    bottom
  );

  ctx.closePath();

  ctx.fillStyle = gradient;
  ctx.fill();

  ctx.beginPath();

  ctx.moveTo(
    points[0].x,
    points[0].y
  );

  for (const point of points.slice(1)) {
    ctx.lineTo(
      point.x,
      point.y
    );
  }

  ctx.strokeStyle = lineColor;
  ctx.lineWidth = 4;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.stroke();

  if (points.length <= 60) {
    for (const point of points) {
      ctx.beginPath();

      ctx.arc(
        point.x,
        point.y,
        3.5,
        0,
        Math.PI * 2
      );

      ctx.fillStyle = lineColor;
      ctx.fill();
    }
  }

  ctx.restore();

  ctx.font = "17px sans-serif";
  ctx.fillStyle = "#91AAA0";

  for (let i = 0; i <= 4; i++) {
    const time =
      startTime +
      (endTime - startTime) / 4 * i;

    const x = left + width / 4 * i;

    const date = new Date(time);

    const label = period === "24h"
      ? date.toLocaleTimeString(
          "en-GB",
          {
            timeZone: "America/New_York",
            hour: "2-digit",
            minute: "2-digit"
          }
        )
      : date.toLocaleDateString(
          "en-GB",
          {
            timeZone: "America/New_York",
            day: "numeric",
            month: "short"
          }
        );

    ctx.textAlign =
      i === 0 ? "left" :
      i === 4 ? "right" :
      "center";

    ctx.fillText(
      label,
      x,
      bottom + 32
    );
  }
}

async function renderDashboard(
  data,
  history,
  period
) {
  const canvas = createCanvas(
    1200,
    1080
  );

  const ctx = canvas.getContext("2d");

  const stats = calculateStats(history);

  const gradient = ctx.createLinearGradient(
    0,
    0,
    1200,
    1080
  );

  gradient.addColorStop(
    0,
    "#0B1B16"
  );

  gradient.addColorStop(
    1,
    "#101815"
  );

  ctx.fillStyle = gradient;

  ctx.fillRect(
    0,
    0,
    1200,
    1080
  );

  ctx.fillStyle = "#57F287";

  ctx.fillRect(
    0,
    0,
    1200,
    6
  );

  ctx.textAlign = "left";

  ctx.font = "bold 20px sans-serif";
  ctx.fillStyle = "#57F287";

  ctx.fillText(
    "GROWBUDDY / MARKET TRACKER",
    40,
    50
  );

  ctx.font = "bold 43px sans-serif";
  ctx.fillStyle = "#F0FFF7";

  ctx.fillText(
    fitText(ctx, data.name, 1080),
    40,
    108
  );

  panel(
    ctx,
    35,
    135,
    1130,
    130
  );

  ctx.font = "21px sans-serif";
  ctx.fillStyle = "#91AAA0";

  ctx.fillText(
    "LATEST LISTED PRICE",
    60,
    172
  );

  ctx.font = "bold 47px sans-serif";
  ctx.fillStyle = "#F0FFF7";

  ctx.fillText(
    formatWL(data.price),
    60,
    232
  );

  ctx.textAlign = "right";

  ctx.font = "bold 30px sans-serif";
  ctx.fillStyle = "#B7D9C8";

  ctx.fillText(
    formatCurrency(data.price),
    1135,
    178
  );

  const trendColor =
    stats.percent === null
      ? "#91AAA0"
      : stats.percent < -0.5
        ? "#F87171"
        : stats.percent > 0.5
          ? "#57F287"
          : "#B7D9C8";

  ctx.fillStyle = trendColor;
  ctx.font = "bold 25px sans-serif";

  ctx.fillText(
    stats.percent === null
      ? "Collecting data"
      : `${signedNumber(stats.percent)}%`,
    1135,
    225
  );

  panel(
    ctx,
    35,
    285,
    1130,
    435
  );

  drawGraph(
    ctx,
    history,
    period,
    stats
  );

  drawStat(
    ctx,
    35,
    740,
    365,
    "Lowest recorded",
    formatWL(stats.low)
  );

  drawStat(
    ctx,
    417,
    740,
    365,
    "Highest recorded",
    formatWL(stats.high)
  );

  drawStat(
    ctx,
    799,
    740,
    366,
    "Average recorded",
    formatWL(stats.average)
  );

  drawStat(
    ctx,
    35,
    865,
    365,
    "Market trend",
    stats.trend,
    trendColor
  );

  drawStat(
    ctx,
    417,
    865,
    365,
    "Price change",
    stats.change === null
      ? "N/A"
      : `${signedNumber(stats.change)} WL`,
    trendColor
  );

  drawStat(
    ctx,
    799,
    865,
    366,
    "Observations",
    formatNumber(history.length)
  );

  ctx.textAlign = "left";

  ctx.font = "17px sans-serif";
  ctx.fillStyle = "#789287";

  ctx.fillText(
    `Source: ${data.source} | Graph: GrowBuddy observations`,
    40,
    1010
  );

  ctx.font = "16px sans-serif";

  ctx.fillText(
    "Market estimates may differ from actual in-game trades.",
    40,
    1040
  );

  return canvas.toBuffer(
    "image/png"
  );
}

function buildMenu(
  item,
  selected,
  ownerId
) {
  const customId =
    `price:period:${ownerId}:${item.id}`;

  const options = [
    {
      label: "24 Hours",
      description: "Price history over the last 24 hours",
      value: "24h"
    },
    {
      label: "7 Days",
      description: "Weekly price performance",
      value: "7d"
    },
    {
      label: "14 Days",
      description: "Two-week price performance",
      value: "14d"
    },
    {
      label: "30 Days",
      description: "Monthly price performance",
      value: "30d"
    },
    {
      label: "90 Days",
      description: "Long-term price performance",
      value: "90d"
    }
  ];

  return new ActionRowBuilder()
    .addComponents(
      new StringSelectMenuBuilder()
        .setCustomId(customId)
        .setPlaceholder(
          "Select price history period"
        )
        .addOptions(
          options.map(option => ({
            ...option,
            default:
              option.value === selected
          }))
        )
    );
}

async function buildPricePage(
  interaction,
  item,
  period = "30d"
) {
  const data = await getPrice(
    item.name
  );

  const history = getHistory(
    data.name,
    period
  );

  const image = await renderDashboard(
    data,
    history,
    period
  );

  const attachment = new AttachmentBuilder(
    image,
    {
      name: "price-dashboard.png"
    }
  );

  const embed = new EmbedBuilder()
    .setColor(COLOR)
    .setTitle(
      `GrowBuddy | ${data.name}`
    )
    .setThumbnail(
      interaction.client.user.displayAvatarURL({
        size: 256
      })
    )
    .setDescription(
      `${WL_EMOJI} **${formatWL(data.price)}**\n` +
      `Market price estimate • ${period.toUpperCase()} history`
    )
    .setImage(
      "attachment://price-dashboard.png"
    )
    .setFooter({
      text:
        `GrowBuddy • ${data.source} • Market Tracker`
    })
    .setTimestamp(
      data.fetchedAt
    );

  embed.addFields(
    {
      name: "Item ID",
      value: `\`${item.id}\``,
      inline: true
    },
    {
      name: "Source Last Updated",
      value: data.updatedAt
        ? `<t:${Math.floor(data.updatedAt / 1000)}:R>`
        : "Not provided",
      inline: true
    }
  );

  const menu = buildMenu(
    item,
    period,
    interaction.user.id
  );

  return {
    content: null,
    embeds: [embed],
    files: [attachment],
    attachments: [],
    components: [menu]
  };
}

function errorPayload(
  interaction,
  itemName,
  reason
) {
  const embed = new EmbedBuilder()
    .setColor("#ED4245")
    .setTitle(
      "GrowBuddy | Market Tracker"
    )
    .setThumbnail(
      interaction.client.user.displayAvatarURL({
        size: 256
      })
    )
    .setDescription(
      `Unable to retrieve a verified price for **${itemName}**.\n\n` +
      reason
    )
    .setFooter({
      text: "GrowBuddy • Market Tracker"
    });

  return {
    content: null,
    embeds: [embed],
    components: [],
    attachments: [],
    files: []
  };
}

async function execute(interaction) {
  const input =
    interaction.options.getString(
      "item",
      true
    );

  await interaction.deferReply();

  const item = findItem(input);

  if (!item) {
    return interaction.editReply(
      errorPayload(
        interaction,
        input,
        "This item could not be found in the Growtopia item database. Please select an item from autocomplete."
      )
    );
  }

  try {
    const payload = await buildPricePage(
      interaction,
      item,
      "30d"
    );

    return await interaction.editReply(
      payload
    );

  } catch (error) {
    console.error(
      "[PRICE COMMAND]",
      item.name,
      error.message
    );

    return await interaction.editReply(
      errorPayload(
        interaction,
        item.name,
        "The item may not be listed, or the market price source may be unavailable."
      )
    );
  }
}

async function autocomplete(interaction) {
  try {
    const focused =
      interaction.options.getFocused();

    const results = searchItems(
      focused
    );

    await interaction.respond(
      results
        .filter(item =>
          item.name.length <= 100
        )
        .map(item => ({
          name: item.name,
          value: item.name
        }))
    );

  } catch (error) {
    console.error(
      "[PRICE AUTOCOMPLETE]",
      error.message
    );

    if (!interaction.responded) {
      await interaction.respond([])
        .catch(() => {});
    }
  }
}

async function handleButton(interaction) {
  if (
    !interaction.isStringSelectMenu() ||
    !interaction.customId.startsWith(
      "price:period:"
    )
  ) {
    return false;
  }

  const [
    prefix,
    action,
    ownerId,
    itemId
  ] = interaction.customId.split(":");

  if (interaction.user.id !== ownerId) {
    await interaction.reply({
      content:
        "Only the user who opened this tracker can change its timeframe.",
      ephemeral: true
    });

    return true;
  }

  const period = interaction.values[0];

  if (
    !Object.prototype.hasOwnProperty.call(
      PERIODS,
      period
    )
  ) {
    await interaction.reply({
      content: "Invalid timeframe.",
      ephemeral: true
    });

    return true;
  }

  const item = itemsync.getItemById(
    Number(itemId)
  );

  if (!item) {
    await interaction.reply({
      content:
        "This item is no longer available in the item database.",
      ephemeral: true
    });

    return true;
  }

  await interaction.deferUpdate();

  try {
    const payload = await buildPricePage(
      interaction,
      item,
      period
    );

    await interaction.editReply(
      payload
    );

  } catch (error) {
    console.error(
      "[PRICE SELECT]",
      error.message
    );

    await interaction.followUp({
      content:
        "Unable to update the price dashboard.",
      ephemeral: true
    });
  }

  return true;
}

function delay(milliseconds) {
  return new Promise(
    resolve => setTimeout(
      resolve,
      milliseconds
    )
  );
}

async function updateTrackedPrices() {
  if (tracking) return;

  tracking = true;

  try {
    const history = readHistory();

    const items = Object.values(
      history
    ).slice(
      0,
      MAX_TRACKED_ITEMS
    );

    if (!items.length) {
      return;
    }

    console.log(
      `[PRICE] Updating ${items.length} tracked items`
    );

    let successful = 0;
    let failed = 0;

    for (const item of items) {
      if (!item?.name) continue;

      try {
        await getPrice(
          item.name
        );

        successful++;

      } catch (error) {
        failed++;

        console.warn(
          "[PRICE TRACKER]",
          item.name,
          error.message
        );

        if (
          /HTTP (401|403|429)/.test(
            error.message
          )
        ) {
          console.warn(
            "[PRICE] Tracking paused until next cycle."
          );

          break;
        }
      }

      await delay(2000);
    }

    console.log(
      `[PRICE] Updated: ${successful} | Failed: ${failed}`
    );

  } catch (error) {
    console.error(
      "[PRICE TRACKER]",
      error.message
    );

  } finally {
    tracking = false;
  }
}

function startTracking() {
  if (tracker) return;

  const items = loadItems();

  console.log(
    `[PRICE] Using ItemSync database: ${items.length} items`
  );

  tracker = setInterval(
    () => {
      updateTrackedPrices()
        .catch(console.error);
    },
    TRACK_INTERVAL
  );

  tracker.unref();

  console.log(
    "[PRICE] Hourly tracking enabled"
  );
}

function stopTracking() {
  if (!tracker) return;

  clearInterval(tracker);

  tracker = null;

  console.log(
    "[PRICE] Tracking stopped"
  );
}

module.exports = {
  execute,
  autocomplete,
  handleButton,
  startTracking,
  stopTracking,
  updateTrackedPrices
};
