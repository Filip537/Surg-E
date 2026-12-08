const {
  EmbedBuilder,
  AttachmentBuilder
} = require("discord.js");

const { createCanvas } = require("canvas");
const fs = require("fs");
const path = require("path");

const API_URL =
  "https://www.growtopiagame.com/detail";

const HISTORY_FILE = path.join(
  __dirname,
  "status-history.json"
);

const TIMEZONE = "America/New_York";

const INTERVAL = 60 * 1000;
const HISTORY_DURATION = 24 * 60 * 60 * 1000;

let history = [];
let timer = null;
let current = null;
let pending = null;
let lastAttempt = 0;

function formatNumber(value) {
  return Number(value).toLocaleString("en-US");
}

function growtopiaTime(
  timestamp = Date.now(),
  seconds = true
) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    ...(seconds ? { second: "2-digit" } : {}),
    hourCycle: "h23"
  }).format(new Date(timestamp));
}

function pruneHistory() {
  const cutoff = Date.now() - HISTORY_DURATION;

  history = history
    .filter(point =>
      point &&
      Number.isFinite(point.time) &&
      point.time >= cutoff &&
      point.time <= Date.now() &&
      Number.isSafeInteger(point.players) &&
      point.players >= 0
    )
    .sort((a, b) => a.time - b.time)
    .slice(-1500);
}

function loadHistory() {
  try {
    if (!fs.existsSync(HISTORY_FILE)) return;

    const data = JSON.parse(
      fs.readFileSync(HISTORY_FILE, "utf8")
    );

    history = Array.isArray(data)
      ? data
      : [];

    pruneHistory();

  } catch (error) {
    history = [];

    console.error(
      "[STATUS HISTORY]",
      error.message
    );
  }
}

function saveHistory() {
  try {
    const temporary = HISTORY_FILE + ".tmp";

    fs.writeFileSync(
      temporary,
      JSON.stringify(history),
      "utf8"
    );

    fs.renameSync(
      temporary,
      HISTORY_FILE
    );

  } catch (error) {
    console.error(
      "[STATUS SAVE]",
      error.message
    );
  }
}

function extractWorld(data) {
  const image =
    data.world_day_images?.full_size;

  if (!image) return null;

  try {
    const url = new URL(image);

    const filename = decodeURIComponent(
      url.pathname.split("/").pop()
    );

    const world = filename.replace(
      /\.png$/i,
      ""
    );

    if (!/^[a-zA-Z0-9]{1,24}$/.test(world)) {
      return null;
    }

    return world.toUpperCase();

  } catch {
    return null;
  }
}

async function fetchStatus() {
  try {
    const response = await fetch(
      "https://www.growtopiagame.com/detail",
      {
        signal: AbortSignal.timeout(10000),
        headers: {
          "Accept": "application/json",
          "User-Agent": "Mozilla/5.0"
        }
      }
    );

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    const raw = String(data.online_user ?? "")
      .trim()
      .replace(/,/g, "");

    if (!/^\d+$/.test(raw)) {
      throw new Error("Invalid player count");
    }

    const players = Number(raw);

    return {
      players,
      world: extractWorld(data),
      status: players > 0 ? "UP" : "UNKNOWN",
      timestamp: Date.now(),
      available: true
    };

  } catch (error) {
    console.error("[STATUS API]", error.message);
  }

  try {
    const response = await fetch(
      "https://www.growtopiagame.com/",
      {
        signal: AbortSignal.timeout(10000),
        headers: {
          "User-Agent": "Mozilla/5.0",
          "Accept": "text/html"
        }
      }
    );

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const html = await response.text();

    const text = html
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;|&#160;/gi, " ")
      .replace(/\s+/g, " ");

    const match = text.match(
      /Server\s+is\s+(up|down)\s*\|\s*([\d,]+)\s*Players\s+online/i
    );

    if (!match) {
      throw new Error("Website status not found");
    }

    const players = Number(match[2].replace(/,/g, ""));

    return {
      players,
      world: null,
      status: match[1].toUpperCase(),
      timestamp: Date.now(),
      available: true
    };

  } catch (error) {
    console.error("[STATUS WEBSITE]", error.message);

    return {
      players: null,
      world: null,
      status: "UNKNOWN",
      timestamp: Date.now(),
      available: false
    };
  }
}
async function collectStatus() {
  if (pending) return pending;

  if (
    current &&
    Date.now() - lastAttempt < INTERVAL
  ) {
    return current;
  }

  lastAttempt = Date.now();

  pending = (async () => {
    current = await fetchStatus();

    if (current.available) {
      history.push({
        time: current.timestamp,
        players: current.players
      });

      pruneHistory();
      saveHistory();
    }

    return current;
  })();

  try {
    return await pending;

  } finally {
    pending = null;
  }
}

function roundedRect(
  ctx,
  x,
  y,
  width,
  height,
  radius
) {
  ctx.beginPath();

  ctx.moveTo(x + radius, y);

  ctx.arcTo(
    x + width, y,
    x + width, y + height,
    radius
  );

  ctx.arcTo(
    x + width, y + height,
    x, y + height,
    radius
  );

  ctx.arcTo(
    x, y + height,
    x, y,
    radius
  );

  ctx.arcTo(
    x, y,
    x + width, y,
    radius
  );

  ctx.closePath();
}

function renderGraph(status) {
  pruneHistory();

  const width = 1100;
  const height = 420;

  const canvas = createCanvas(
    width,
    height
  );

  const ctx = canvas.getContext("2d");

  roundedRect(
    ctx,
    0,
    0,
    width,
    height,
    30
  );

  ctx.fillStyle = "#3E486F";
  ctx.fill();

  ctx.fillStyle = "#F5F5ED";
  ctx.font = "bold 28px Arial";
  ctx.textAlign = "center";

  const title = status.available
    ? `There are ${formatNumber(status.players)} online players.`
    : "Current player count unavailable.";

  ctx.fillText(
    title,
    width / 2,
    40
  );

  const left = 105;
  const right = width - 35;
  const top = 75;
  const bottom = height - 65;

  const graphWidth = right - left;
  const graphHeight = bottom - top;

  const endTime = Date.now();

  const startTime =
    endTime - HISTORY_DURATION;

  const maximum = Math.max(
    10000,
    status.players ?? 0,
    ...history.map(point => point.players)
  );

  const roughStep = maximum / 5;

  const magnitude = Math.pow(
    10,
    Math.floor(Math.log10(roughStep))
  );

  const step = Math.max(
    1,
    Math.ceil(
      roughStep / magnitude
    ) * magnitude
  );

  const maxY =
    Math.ceil(maximum / step) * step;

  function getX(time) {
    return left +
      ((time - startTime) /
      HISTORY_DURATION) * graphWidth;
  }

  function getY(players) {
    return bottom -
      (players / maxY) * graphHeight;
  }

  ctx.lineWidth = 1.5;
  ctx.font = "bold 17px Arial";

  for (
    let value = 0;
    value <= maxY;
    value += step
  ) {
    const y = getY(value);

    ctx.strokeStyle = "#7887BA";

    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(right, y);
    ctx.stroke();

    ctx.fillStyle = "#F5F5ED";
    ctx.textAlign = "right";

    ctx.fillText(
      formatNumber(value),
      left - 15,
      y + 6
    );
  }

  for (let i = 0; i <= 8; i++) {
    const time =
      startTime +
      (HISTORY_DURATION / 8) * i;

    const x = getX(time);

    ctx.strokeStyle = "#7887BA";

    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, bottom);
    ctx.stroke();

    ctx.fillStyle = "#F5F5ED";
    ctx.textAlign = "center";

    ctx.fillText(
      growtopiaTime(time, false),
      x,
      bottom + 28
    );
  }

  ctx.save();

  ctx.beginPath();

  ctx.rect(
    left,
    top,
    graphWidth,
    graphHeight
  );

  ctx.clip();

  ctx.strokeStyle = "#FFB52E";
  ctx.lineWidth = 2.8;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  ctx.beginPath();

  let previous = null;

  for (const point of history) {
    const x = getX(point.time);
    const y = getY(point.players);

    if (
      !previous ||
      point.time - previous.time >
        INTERVAL * 2.5
    ) {
      ctx.moveTo(x, y);

    } else {
      ctx.lineTo(x, y);
    }

    previous = point;
  }

  ctx.stroke();

  if (history.length === 1) {
    const point = history[0];

    ctx.fillStyle = "#FFB52E";

    ctx.beginPath();

    ctx.arc(
      getX(point.time),
      getY(point.players),
      5,
      0,
      Math.PI * 2
    );

    ctx.fill();
  }

  ctx.restore();

  if (history.length < 2) {
    ctx.fillStyle = "#F5F5ED";
    ctx.font = "22px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
      "Collecting player activity...",
      width / 2,
      height / 2
    );
  }

  ctx.font = "15px Arial";
  ctx.fillStyle = "#C4CBE1";
  ctx.textAlign = "center";

  ctx.fillText(
    "Last 24 hours • Growtopia Time",
    width / 2,
    height - 12
  );

  return canvas.toBuffer("image/png");
}

async function execute(interaction) {
  await interaction.deferReply();

  try {
    const status = await collectStatus();

    let serverStatus;

    if (status.status === "UP") {
      serverStatus = "🆙";

    } else if (status.status === "DOWN") {
      serverStatus =
        "❌ (0 players reported)";

    } else {
      serverStatus =
        "⚠️ (Unable to verify)";
    }

    const online = status.available
      ? formatNumber(status.players)
      : "Unavailable";

    const world =
      status.world || "Unavailable";

    const embed = new EmbedBuilder()
      .setColor(0x3498DB)
      .setDescription(
        `🖥️ **Server Status:** ${serverStatus}\n` +
        `👥 **Online Players:** ${online}\n` +
        `🏆 **World of the Day:** ${world}\n` +
        `🕒 **Growtopia Time:** ${growtopiaTime()}`
      )
      .setFooter({
        text: interaction.user.username,
        iconURL:
          interaction.user.displayAvatarURL()
      })
      .setTimestamp();

    if (!status.available) {
      embed.addFields({
        name: "Connection Information",
        value:
          "Growtopia's data source is currently unavailable. " +
          "This does not necessarily mean the game servers are down."
      });
    }

    if (history.length < 2) {
      embed.addFields({
        name: "Player Activity",
        value:
          "GrowBuddy is collecting player statistics. " +
          "The graph will fill automatically."
      });
    }

    const image = renderGraph(status);

    const attachment =
      new AttachmentBuilder(image, {
        name: "growtopia-status.png"
      });

    embed.setImage(
      "attachment://growtopia-status.png"
    );

    return interaction.editReply({
      embeds: [embed],
      files: [attachment]
    });

  } catch (error) {
    console.error(
      "[STATUS COMMAND]",
      error
    );

    return interaction.editReply({
      content:
        "Unable to display Growtopia server statistics."
    });
  }
}

function start() {
  if (timer) return;

  loadHistory();

  collectStatus().catch(console.error);

  timer = setInterval(() => {
    collectStatus().catch(console.error);
  }, INTERVAL);

  timer.unref();

  console.log(
    "[GROWBUDDY] Growtopia status tracker started."
  );
}

function stop() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}

module.exports = {
  start,
  stop,
  execute
};
