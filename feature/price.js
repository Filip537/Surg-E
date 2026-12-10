const {
  EmbedBuilder,
  AttachmentBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder
} = require("discord.js");

const { createCanvas } = require("canvas");
const cheerio = require("cheerio");
const fs = require("fs");
const path = require("path");
const itemsync = require("./itemsync.js");

const COLOR = "#57F287";

const WL_EMOJI =
  "<:worldlock192x1922:1580433190646976562>";

const BASE_URL = "https://www.tradetopia.net";

const DATA_DIR = path.join(__dirname, "../data");
const HISTORY_FILE = path.join(DATA_DIR, "pricehistory.json");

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
let requestQueue = Promise.resolve();
let nextRequestAt = 0;
let blockedUntil = 0;

fs.mkdirSync(DATA_DIR, { recursive: true });

function normalize(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function slugify(value) {
  return String(value || "")
    .normalize("NFKD")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function cleanText(value) {
  return String(value || "")
    .replace(/\s+/g, " ")
    .trim();
}

function formatNumber(value) {
  return Number(value).toLocaleString("en-US", {
    maximumFractionDigits: 2
  });
}

function validNumber(value) {
  return value !== null &&
    value !== undefined &&
    Number.isFinite(Number(value));
}

function formatWL(value) {
  if (!validNumber(value)) return "N/A";

  return `${formatNumber(value)} WL`;
}

function formatCurrency(value) {
  if (!validNumber(value)) return "N/A";

  const price = Number(value);
  const negative = price < 0;
  let remaining = Math.abs(price);

  const bgl = Math.floor(remaining / 10000);
  remaining -= bgl * 10000;

  const dl = Math.floor(remaining / 100);
  remaining -= dl * 100;

  const wl = Math.round(remaining * 100) / 100;

  const parts = [];

  if (bgl > 0) parts.push(`${formatNumber(bgl)} BGL`);
  if (dl > 0) parts.push(`${formatNumber(dl)} DL`);
  if (wl > 0) parts.push(`${formatNumber(wl)} WL`);

  if (!parts.length) parts.push("0 WL");

  return `${negative ? "-" : ""}${parts.join(" + ")}`;
}

function signedNumber(value) {
  if (!validNumber(value)) return "N/A";

  return `${value > 0 ? "+" : ""}${formatNumber(value)}`;
}

function loadItems() {
  const items = itemsync.getItems();

  return Array.isArray(items)
    ? items
    : Object.values(items || {});
}

function findItem(query) {
  return itemsync.getItemByName(query) ||
    loadItems().find(item =>
      normalize(item.name) === normalize(query)
    ) ||
    null;
}

function searchItems(query) {
  const target = normalize(query);

  const results = loadItems()
    .filter(item => {
      if (!item?.name) return false;

      return normalize(item.name).includes(target);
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

function recordPrice(data) {
  if (
    !Number.isFinite(data.price) ||
    data.price <= 0
  ) {
    return;
  }

  const history = readHistory();
  const key = normalize(data.name);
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
      name: data.name,
      prices: []
    };
  }

  const entry = history[key];

  const cutoff =
    now - MAX_HISTORY_DAYS * 86400000;

  entry.prices = Array.isArray(entry.prices)
    ? entry.prices.filter(point =>
        point.time >= cutoff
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
    price: data.price,
    buy: data.buy,
    sell: data.sell,
    listings: data.listings,
    accounts: data.accounts,
    source: "Tradetopia"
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
      point.source === "Tradetopia" &&
      Number.isFinite(point.price) &&
      point.price > 0
    )
    .sort((a, b) => a.time - b.time);
}

function parseCurrency(value) {
  const input = cleanText(value)
    .replace(/,/g, "");

  if (!input) return null;

  const pattern =
    /(\d+(?:\.\d+)?)\s*(BGL|DL|WL)\b/gi;

  const matches = [...input.matchAll(pattern)];

  if (!matches.length) return null;

  const remainder = input
    .replace(pattern, "")
    .replace(/[\s+]/g, "");

  if (remainder.length) return null;

  let total = 0;
  const seen = new Set();

  for (const match of matches) {
    const amount = Number(match[1]);
    const unit = match[2].toUpperCase();

    if (seen.has(unit)) return null;
    seen.add(unit);

    if (unit === "BGL") {
      total += amount * 10000;
    } else if (unit === "DL") {
      total += amount * 100;
    } else {
      total += amount;
    }
  }

  return Number.isFinite(total) && total > 0
    ? total
    : null;
}

function extractWLPerItem(value) {
  const text = cleanText(value);

  const match = text.match(
    /([\d,]+(?:\.\d+)?)\s*WL\s*\/\s*item/i
  );

  if (!match) return null;

  const price = Number(
    match[1].replace(/,/g, "")
  );

  return Number.isFinite(price) && price > 0
    ? price
    : null;
}

function extractPrice($, selector) {
  const element = $(selector).first();

  if (!element.length) return null;

  const exact = extractWLPerItem(
    element.text()
  );

  if (exact !== null) {
    return exact;
  }

  const primary = cleanText(
    element
      .find(".price-primary")
      .first()
      .text()
  );

  if (primary) {
    const price = parseCurrency(primary);

    if (price !== null) {
      return price;
    }
  }

  const amount = cleanText(
    element
      .find(".price-amount")
      .first()
      .text()
  );

  if (amount) {
    return parseCurrency(amount);
  }

  return null;
}

function extractCount($, selector) {
  const element = $(selector).first();

  if (!element.length) return null;

  const text = cleanText(
    element.find(".stat-value").first().text() ||
    element.text()
  );

  const match = text.match(/[\d,]+/);

  if (!match) return null;

  const count = Number(
    match[0].replace(/,/g, "")
  );

  return Number.isFinite(count)
    ? count
    : null;
}

function delay(milliseconds) {
  return new Promise(resolve =>
    setTimeout(resolve, milliseconds)
  );
}

async function fetchHTML(url) {
  const request = requestQueue.then(async () => {
    if (Date.now() < blockedUntil) {
      throw new Error("Price source temporarily unavailable.");
    }

    const wait = nextRequestAt - Date.now();

    if (wait > 0) {
      await delay(wait);
    }

    if (Date.now() < blockedUntil) {
      throw new Error("Price source temporarily unavailable.");
    }

    const controller = new AbortController();

    const timeout = setTimeout(
      () => controller.abort(),
      12000
    );

    try {
      const response = await fetch(url, {
        signal: controller.signal,
        redirect: "follow",
        headers: {
          Accept: "text/html",
          "User-Agent": "GrowBuddy/1.0"
        }
      });

      if (!response.ok) {
        if (
          response.status === 403 ||
          response.status === 429
        ) {
          blockedUntil = Date.now() + 3600000;

          const retryAfter =
            response.headers.get("retry-after");

          if (retryAfter) {
            const seconds = Number(retryAfter);

            const retryTime = Number.isFinite(seconds)
              ? Date.now() + seconds * 1000
              : Date.parse(retryAfter);

            if (Number.isFinite(retryTime)) {
              blockedUntil = Math.max(
                blockedUntil,
                retryTime
              );
            }
          }
        }

        throw new Error(
          `Tradetopia returned HTTP ${response.status}`
        );
      }

      const finalURL = new URL(response.url);

      if (
        finalURL.hostname !== "www.tradetopia.net" &&
        finalURL.hostname !== "tradetopia.net"
      ) {
        throw new Error("Unexpected price source redirect.");
      }

      const contentType =
        response.headers.get("content-type") || "";

      if (!contentType.includes("text/html")) {
        throw new Error("Unexpected response format.");
      }

      return await response.text();

    } finally {
      clearTimeout(timeout);
      nextRequestAt = Date.now() + 3000;
    }
  });

  requestQueue = request.catch(() => {});

  return request;
}

async function fetchMarketPrice(itemName) {
  const slug = slugify(itemName);

  if (!slug) {
    throw new Error("Invalid item name.");
  }

  const url = `${BASE_URL}/items/${slug}`;

  const html = await fetchHTML(url);
  const $ = cheerio.load(html);

  const title = cleanText(
    $("title").first().text()
  );

  const titleName = title
    .replace(
      /\s+Price in Growtopia\s*\|\s*Tradetopia.*$/i,
      ""
    )
    .trim();

  if (
    !title ||
    normalize(titleName) !== normalize(itemName)
  ) {
    throw new Error(
      "Matching Tradetopia item page not found."
    );
  }

  const description = cleanText(
    $('meta[property="og:description"]').attr("content") ||
    $('meta[name="description"]').attr("content")
  );

  const hero = cleanText(
    $("#item-hero").text()
  );

  const buy = extractPrice(
    $,
    '[data-stat="buy"]'
  );

  const sell = extractPrice(
    $,
    '[data-stat="sell"]'
  );

  const high = extractPrice(
    $,
    '[data-stat="high"]'
  );

  const low = extractPrice(
    $,
    '[data-stat="low"]'
  );

  const listings = extractCount(
    $,
    '[data-stat="count"]'
  );

  const accounts = extractCount(
    $,
    '[data-stat="accounts"]'
  );

  let price = sell;

  if (price === null) {
    const match = description.match(
      /advertised for about\s+(.+?)\s+in Growtopia/i
    );

    if (
      match &&
      /median of sell ads/i.test(description)
    ) {
      price = parseCurrency(match[1]);
    }
  }

  if (
    price === null ||
    !Number.isFinite(price) ||
    price <= 0
  ) {
    throw new Error(
      "No valid advertised selling price found."
    );
  }

  const lastOfferMatch = hero.match(
    /Last offer\s*(.+?)(?=Median price|Based on|$)/i
  );

  const sampleMatch = description.match(
    /over the last\s+(\d+)\s+days?/i
  );

  const sampleDays = sampleMatch
    ? Number(sampleMatch[1])
    : null;

  const lastOffer = lastOfferMatch
    ? cleanText(lastOfferMatch[1]).slice(0, 80)
    : null;

  const spread =
    buy !== null && sell !== null
      ? sell - buy
      : null;

  const spreadPercent =
    spread !== null && buy > 0
      ? spread / buy * 100
      : null;

  return {
    name: itemName,
    price,
    buy,
    sell: sell ?? price,
    high,
    low,
    listings,
    accounts,
    spread,
    spreadPercent,
    sampleDays,
    lastOffer,
    source: "Tradetopia",
    url,
    fetchedAt: Date.now()
  };
}

async function getPrice(itemName) {
  const key = normalize(itemName);

  const cached = priceCache.get(key);

  if (
    cached &&
    Date.now() - cached.fetchedAt < CACHE_TIME
  ) {
    return cached;
  }

  if (pendingRequests.has(key)) {
    return pendingRequests.get(key);
  }

  if (pendingRequests.size >= 8) {
    throw new Error("Price tracker is busy.");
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
      recordPrice(result);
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
      trend: "Collecting data"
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

  let trend = "Collecting data";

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

    average: prices.reduce(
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

function panel(ctx, x, y, width, height) {
  roundedRect(
    ctx,
    x,
    y,
    width,
    height,
    18
  );

  ctx.fillStyle = "#142620";
  ctx.fill();

  ctx.strokeStyle = "#29463B";
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function fitText(ctx, text, width) {
  let value = String(text);

  if (ctx.measureText(value).width <= width) {
    return value;
  }

  while (
    value.length > 1 &&
    ctx.measureText(`${value}…`).width > width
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
  panel(ctx, x, y, width, 105);

  ctx.textAlign = "left";

  ctx.font = "20px sans-serif";
  ctx.fillStyle = "#8FA99D";

  ctx.fillText(
    fitText(ctx, label, width - 40),
    x + 20,
    y + 32
  );

  ctx.font = "bold 28px sans-serif";
  ctx.fillStyle = color;

  ctx.fillText(
    fitText(ctx, value, width - 40),
    x + 20,
    y + 76
  );
}

function drawGraph(
  ctx,
  history,
  period,
  stats
) {
  const left = 150;
  const right = 1120;
  const top = 650;
  const bottom = 930;

  const width = right - left;
  const height = bottom - top;

  ctx.textAlign = "left";
  ctx.fillStyle = "#E1F1E8";
  ctx.font = "bold 25px sans-serif";

  ctx.fillText(
    "RECORDED PRICE HISTORY",
    55,
    595
  );

  ctx.font = "18px sans-serif";
  ctx.fillStyle = "#91AAA0";

  ctx.fillText(
    "Hourly observations of advertised selling prices",
    55,
    623
  );

  ctx.textAlign = "right";
  ctx.font = "bold 20px sans-serif";

  ctx.fillText(
    period.toUpperCase(),
    1140,
    595
  );

  if (history.length < 2) {
    ctx.textAlign = "center";

    ctx.font = "bold 28px sans-serif";
    ctx.fillStyle = "#D0E2D8";

    ctx.fillText(
      "Collecting market history",
      600,
      765
    );

    ctx.font = "21px sans-serif";
    ctx.fillStyle = "#91AAA0";

    ctx.fillText(
      "More observations are required to display the graph.",
      600,
      805
    );

    ctx.fillText(
      `${history.length} observation(s) recorded`,
      600,
      845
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
    (price - min) /
    range *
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
      left - 15,
      y + 6
    );
  }

  const points = history.map(point => ({
    x: xPosition(point.time),
    y: yPosition(point.price)
  }));

  const falling =
    stats.percent !== null &&
    stats.percent < -0.5;

  const lineColor = falling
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
    falling
      ? "rgba(248,113,113,0.25)"
      : "rgba(87,242,135,0.25)"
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
    ctx.lineTo(point.x, point.y);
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
    ctx.lineTo(point.x, point.y);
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
        4,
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
      ? date.toLocaleTimeString("en-GB", {
          timeZone: "America/New_York",
          hour: "2-digit",
          minute: "2-digit"
        })
      : date.toLocaleDateString("en-GB", {
          timeZone: "America/New_York",
          day: "numeric",
          month: "short"
        });

    ctx.textAlign =
      i === 0 ? "left" :
      i === 4 ? "right" :
      "center";

    ctx.fillText(
      label,
      x,
      bottom + 30
    );
  }
}

async function renderDashboard(
  data,
  history,
  period
) {
  const canvas = createCanvas(1200, 1320);
  const ctx = canvas.getContext("2d");

  const stats = calculateStats(history);

  const gradient = ctx.createLinearGradient(
    0,
    0,
    1200,
    1320
  );

  gradient.addColorStop(0, "#0B1B16");
  gradient.addColorStop(1, "#101815");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1200, 1320);

  ctx.fillStyle = "#57F287";
  ctx.fillRect(0, 0, 1200, 6);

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
    fitText(ctx, data.name, 1100),
    40,
    108
  );

  panel(ctx, 35, 135, 1130, 135);

  ctx.font = "21px sans-serif";
  ctx.fillStyle = "#91AAA0";

  ctx.fillText(
    "MEDIAN ADVERTISED SELL PRICE",
    60,
    172
  );

  ctx.font = "bold 43px sans-serif";
  ctx.fillStyle = "#F0FFF7";

  ctx.fillText(
    fitText(
      ctx,
      formatCurrency(data.price),
      700
    ),
    60,
    230
  );

  ctx.textAlign = "right";
  ctx.font = "bold 27px sans-serif";
  ctx.fillStyle = "#B7D9C8";

  ctx.fillText(
    formatWL(data.price),
    1135,
    180
  );

  ctx.font = "19px sans-serif";
  ctx.fillStyle = "#91AAA0";

  ctx.fillText(
    data.sampleDays
      ? `${data.sampleDays}-day market sample`
      : "Market sample period unavailable",
    1135,
    230
  );

  drawStat(
    ctx,
    35,
    290,
    365,
    "Median buy",
    formatCurrency(data.buy),
    "#60A5FA"
  );

  drawStat(
    ctx,
    417,
    290,
    365,
    "Median sell",
    formatCurrency(data.sell),
    "#57F287"
  );

  drawStat(
    ctx,
    799,
    290,
    366,
    "Buy / sell spread",
    formatCurrency(data.spread),
    "#FBBF24"
  );

  drawStat(
    ctx,
    35,
    410,
    365,
    "Lowest included",
    formatCurrency(data.low)
  );

  drawStat(
    ctx,
    417,
    410,
    365,
    "Highest included",
    formatCurrency(data.high)
  );

  drawStat(
    ctx,
    799,
    410,
    366,
    "Market listings",
    validNumber(data.listings)
      ? formatNumber(data.listings)
      : "N/A"
  );

  panel(ctx, 35, 540, 1130, 445);

  drawGraph(
    ctx,
    history,
    period,
    stats
  );

  const trendColor =
    stats.percent === null
      ? "#91AAA0"
      : stats.percent < -0.5
        ? "#F87171"
        : stats.percent > 0.5
          ? "#57F287"
          : "#B7D9C8";

  drawStat(
    ctx,
    35,
    1000,
    365,
    "Recorded market trend",
    stats.trend,
    trendColor
  );

  drawStat(
    ctx,
    417,
    1000,
    365,
    "Recorded price change",
    stats.percent === null
      ? "N/A"
      : `${signedNumber(stats.percent)}%`,
    trendColor
  );

  drawStat(
    ctx,
    799,
    1000,
    366,
    "Posting accounts",
    validNumber(data.accounts)
      ? formatNumber(data.accounts)
      : "N/A"
  );

  drawStat(
    ctx,
    35,
    1120,
    365,
    "Recorded average",
    formatCurrency(stats.average)
  );

  drawStat(
    ctx,
    417,
    1120,
    365,
    "Price observations",
    formatNumber(history.length)
  );

  drawStat(
    ctx,
    799,
    1120,
    366,
    "Last advertised offer",
    data.lastOffer || "Unavailable"
  );

  ctx.textAlign = "left";
  ctx.font = "17px sans-serif";
  ctx.fillStyle = "#789287";

  ctx.fillText(
    "Source: Tradetopia | History: GrowBuddy observations",
    40,
    1265
  );

  ctx.fillText(
    "Advertised market prices are not confirmed completed trades.",
    40,
    1295
  );

  return canvas.toBuffer("image/png");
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
      description: "Recorded prices from the last 24 hours",
      value: "24h"
    },
    {
      label: "7 Days",
      description: "Recorded weekly price history",
      value: "7d"
    },
    {
      label: "14 Days",
      description: "Recorded two-week price history",
      value: "14d"
    },
    {
      label: "30 Days",
      description: "Recorded monthly price history",
      value: "30d"
    },
    {
      label: "90 Days",
      description: "Recorded long-term price history",
      value: "90d"
    }
  ];

  return new ActionRowBuilder()
    .addComponents(
      new StringSelectMenuBuilder()
        .setCustomId(customId)
        .setPlaceholder("Select price history period")
        .addOptions(
          options.map(option => ({
            ...option,
            default: option.value === selected
          }))
        )
    );
}

async function buildPricePage(
  interaction,
  item,
  period = "30d"
) {
  const data = await getPrice(item.name);

  let history = [];

  try {
    history = getHistory(
      data.name,
      period
    );
  } catch (error) {
    console.error(
      "[PRICE HISTORY]",
      error.message
    );
  }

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
    .setURL(data.url)
    .setThumbnail(
      interaction.client.user.displayAvatarURL({
        size: 256
      })
    )
    .setDescription([
      `${WL_EMOJI} **${formatCurrency(data.price)}**`,
      "",
      `**Median Buy:** ${formatCurrency(data.buy)}`,
      `**Median Sell:** ${formatCurrency(data.sell)}`,
      `**Market Listings:** ${validNumber(data.listings) ? formatNumber(data.listings) : "N/A"}`,
      `**Posting Accounts:** ${validNumber(data.accounts) ? formatNumber(data.accounts) : "N/A"}`,
      "",
      `[View on Tradetopia](${data.url})`
    ].join("\n"))
    .setImage(
      "attachment://price-dashboard.png"
    )
    .setFooter({
      text:
        `GrowBuddy • Tradetopia • ${period.toUpperCase()} recorded history`
    })
    .setTimestamp(data.fetchedAt);

  embed.addFields(
    {
      name: "Item ID",
      value: `\`${item.id}\``,
      inline: true
    },
    {
      name: "Market Sample",
      value: data.sampleDays
        ? `${data.sampleDays} days`
        : "Not provided",
      inline: true
    },
    {
      name: "Last Offer",
      value: data.lastOffer || "Unavailable",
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
    .setTitle("GrowBuddy | Market Tracker")
    .setThumbnail(
      interaction.client.user.displayAvatarURL({
        size: 256
      })
    )
    .setDescription(
      `Unable to retrieve a market price for **${String(itemName).slice(0, 150)}**.\n\n${reason}`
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
  const input = interaction.options.getString(
    "item",
    true
  );

  await interaction.deferReply();

  try {
    const item = findItem(input);

    if (!item) {
      return await interaction.editReply(
        errorPayload(
          interaction,
          input,
          "This item was not found in the Growtopia item database. Please select an item from autocomplete."
        )
      );
    }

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
      input,
      error.message
    );

    let reason =
      "No advertised selling price could be retrieved from Tradetopia.";

    if (
      /HTTP (403|429)|temporarily unavailable/i.test(
        error.message
      )
    ) {
      reason =
        "The price source is temporarily restricting requests. Please try again later.";
    } else if (
      /HTTP 404|item page not found/i.test(
        error.message
      )
    ) {
      reason =
        "A matching Tradetopia item page could not be found.";
    } else if (
      /busy/i.test(error.message)
    ) {
      reason =
        "The market tracker is currently busy. Please try again shortly.";
    }

    return await interaction.editReply(
      errorPayload(
        interaction,
        input,
        reason
      )
    );
  }
}

async function autocomplete(interaction) {
  try {
    const focused =
      interaction.options.getFocused();

    const results = searchItems(focused);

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

  await interaction.deferUpdate();

  try {
    const item = itemsync.getItemById(
      Number(itemId)
    );

    if (!item) {
      await interaction.followUp({
        content:
          "This item is no longer available in the item database.",
        ephemeral: true
      });

      return true;
    }

    const payload = await buildPricePage(
      interaction,
      item,
      period
    );

    await interaction.editReply(payload);

  } catch (error) {
    console.error(
      "[PRICE SELECT]",
      error.message
    );

    await interaction.followUp({
      content:
        "Unable to update the price dashboard. Please try again later.",
      ephemeral: true
    }).catch(() => {});
  }

  return true;
}

async function updateTrackedPrices() {
  if (tracking) return;

  if (Date.now() < blockedUntil) return;

  tracking = true;

  try {
    const history = readHistory();

    const items = Object.values(history)
      .filter(item => item?.name)
      .slice(0, MAX_TRACKED_ITEMS);

    if (!items.length) return;

    console.log(
      `[PRICE] Updating ${items.length} tracked items`
    );

    let successful = 0;
    let failed = 0;

    for (const item of items) {
      if (Date.now() < blockedUntil) {
        break;
      }

      try {
        await getPrice(item.name);
        successful++;

      } catch (error) {
        failed++;

        console.warn(
          "[PRICE TRACKER]",
          item.name,
          error.message
        );

        if (
          /HTTP (401|403|429)|temporarily unavailable/i.test(
            error.message
          )
        ) {
          console.warn(
            "[PRICE] Tracking paused."
          );

          break;
        }
      }

      await delay(5000);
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

  console.log(
    `[PRICE] Using ItemSync database: ${loadItems().length} items`
  );

  console.log(
    "[PRICE] Market source: Tradetopia"
  );

  if (
    process.env.GT_PRICE_TRACKING !== "true"
  ) {
    console.log(
      "[PRICE] Automatic tracking disabled. On-demand price lookup enabled."
    );

    return;
  }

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
