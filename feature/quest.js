const {
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  AttachmentBuilder
} = require("discord.js");

const cheerio = require("cheerio");
const { createCanvas, loadImage } = require("canvas");

const DAILY_URL = "https://www.tradetopia.net/daily-quest";
const EVENT_URL = "https://growtopiawiki.com/";

const WL_EMOJI = "<:worldlock192x1922:1580433190646976562>";
const GT_EMOJI = "<:growtoken:1580433340891398246>";

const GT_TIMEZONE = "America/New_York";
const CACHE_DURATION = 5 * 60 * 1000;
const REQUEST_TIMEOUT = 15000;

const cache = new Map();
const pending = new Map();
const iconCache = new Map();

function cleanText(value) {
  return String(value || "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getGTDate(offset = 0, timezone = GT_TIMEZONE) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).formatToParts(new Date())
      .map(part => [part.type, part.value])
  );

  return new Date(
    Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day) + offset
    )
  ).toISOString().slice(0, 10);
}

function getGTDisplayDate(
  offset = 0,
  timezone = GT_TIMEZONE
) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(
    new Date(
      `${getGTDate(offset, timezone)}T12:00:00Z`
    )
  );
}

function getOrdinal(number) {
  if (number % 100 >= 11 && number % 100 <= 13) {
    return `${number}th`;
  }

  return `${number}${
    {
      1: "st",
      2: "nd",
      3: "rd"
    }[number % 10] || "th"
  }`;
}

function getCalendarDate(
  offset = 0,
  timezone = GT_TIMEZONE
) {
  return getGTDisplayDate(offset, timezone)
    .replace(
      /^\d+/,
      value => getOrdinal(Number(value))
    )
    .toUpperCase();
}

function parseCalendarTime(value, timezone) {
  const match = String(value).match(
    /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?$/
  );

  if (!match) {
    throw new Error(`Invalid calendar date: ${value}`);
  }

  const target = Date.UTC(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
    Number(match[4] || 0),
    Number(match[5] || 0),
    Number(match[6] || 0)
  );

  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23"
  });

  let result = target;

  for (let i = 0; i < 5; i++) {
    const parts = Object.fromEntries(
      formatter.formatToParts(new Date(result))
        .map(part => [part.type, part.value])
    );

    const local = Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day),
      Number(parts.hour),
      Number(parts.minute),
      Number(parts.second)
    );

    const difference = target - local;

    result += difference;

    if (!difference) {
      return result;
    }
  }

  throw new Error(`Unable to resolve date: ${value}`);
}

function getNextReset() {
  return Math.floor(
    parseCalendarTime(
      getGTDate(1),
      GT_TIMEZONE
    ) / 1000
  );
}

function parseDuration(value = "1d") {
  const units = {
    d: 86400000,
    h: 3600000,
    m: 60000,
    s: 1000
  };

  const input = String(value)
    .trim()
    .toLowerCase();

  if (!/^(?:\d+(?:\.\d+)?\s*[dhms]\s*)+$/.test(input)) {
    return 0;
  }

  let total = 0;

  for (const match of input.matchAll(
    /(\d+(?:\.\d+)?)\s*([dhms])/g
  )) {
    total += Number(match[1]) * units[match[2]];
  }

  return total;
}

function formatEventDuration(milliseconds) {
  let minutes = Math.max(
    0,
    Math.floor(milliseconds / 60000)
  );

  const days = Math.floor(minutes / 1440);

  minutes %= 1440;

  const hours = Math.floor(minutes / 60);

  minutes %= 60;

  const parts = [];

  if (days) {
    parts.push(
      `${days} day${days !== 1 ? "s" : ""}`
    );
  }

  if (hours) {
    parts.push(
      `${hours} hour${hours !== 1 ? "s" : ""}`
    );
  }

  if (minutes) {
    parts.push(
      `${minutes} min${minutes !== 1 ? "s" : ""}`
    );
  }

  return parts.slice(0, 2).join(" ") ||
    "less than a minute";
}

function getEventStatus(start, end) {
  const now = Date.now();

  if (now < start) {
    return `Starts in ${formatEventDuration(start - now)}`;
  }

  if (now < end) {
    return `Live • ends in ${formatEventDuration(end - now)}`;
  }

  return `Ended ${formatEventDuration(now - end)} ago`;
}

async function fetchHTML(url) {
  const controller = new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    REQUEST_TIMEOUT
  );

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "GrowBuddy/1.0 Quest Tracker",
        "Accept": "text/html,application/xhtml+xml"
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    return await response.text();

  } finally {
    clearTimeout(timeout);
  }
}

async function getCached(key, loader) {
  const cacheKey = `${key}:${getGTDate()}`;
  const existing = cache.get(cacheKey);

  if (
    existing &&
    Date.now() - existing.timestamp < CACHE_DURATION
  ) {
    return existing.data;
  }

  if (pending.has(cacheKey)) {
    return pending.get(cacheKey);
  }

  const request = (async () => {
    const data = await loader();

    cache.set(cacheKey, {
      data,
      timestamp: Date.now()
    });

    for (const [key, value] of cache) {
      if (
        Date.now() - value.timestamp >
        CACHE_DURATION * 2
      ) {
        cache.delete(key);
      }
    }

    return data;
  })();

  pending.set(cacheKey, request);

  try {
    return await request;
  } finally {
    pending.delete(cacheKey);
  }
}

async function fetchDailyQuest() {
  const html = await fetchHTML(DAILY_URL);
  const $ = cheerio.load(html);

  $("script, style, noscript").remove();

  const pageText = cleanText($("body").text());

  const dateMatch = pageText.match(
    /quest for\s+(\d{1,2}\s+[A-Za-z]+\s+\d{4})/i
  );

  if (!dateMatch) {
    throw new Error("Daily quest date not found.");
  }

  const questDate = cleanText(dateMatch[1]);

  if (
    questDate.toLowerCase() !==
    getGTDisplayDate().toLowerCase()
  ) {
    throw new Error(`Outdated quest: ${questDate}`);
  }

  const items = [];

  $("table").each((_, table) => {
    if (items.length >= 2) return;

    const header = cleanText(
      $(table).find("tr").first().text()
    );

    if (
      !/item/i.test(header) ||
      !/amount/i.test(header)
    ) {
      return;
    }

    $(table).find("tr").each((_, row) => {
      const cells = $(row).find("td");

      if (cells.length < 2) return;

      const name = cleanText(
        cells.eq(0).text()
      );

      const amount = Number(
        cleanText(cells.eq(1).text())
          .replace(/,/g, "")
      );

      if (
        name &&
        Number.isInteger(amount) &&
        amount > 0 &&
        items.length < 2
      ) {
        items.push({
          name,
          amount
        });
      }
    });
  });

  if (items.length !== 2) {
    throw new Error(
      "Unable to retrieve daily quest items."
    );
  }

  const totalMatch = pageText.match(
    /Cost of the two items:\s*([\d,.]+)\s*WL/i
  );

  return {
    date: questDate,
    items,
    totalCost: totalMatch ? totalMatch[1] : null,
    reset: getNextReset(),
    updatedAt: Date.now()
  };
}

function resolveImageURL(value) {
  if (!value) return null;

  try {
    const url = new URL(value, EVENT_URL);

    if (url.protocol !== "https:") {
      return null;
    }

    const hostname = url.hostname.toLowerCase();

    if (
      hostname !== "growtopiawiki.com" &&
      !hostname.endsWith(".growtopiawiki.com") &&
      hostname !== "static.wikia.nocookie.net"
    ) {
      return null;
    }

    return url.href;

  } catch {
    return null;
  }
}

function normalizeSpriteName(value) {
  return String(value || "")
    .replace(/^File:/i, "")
    .replace(/ /g, "_")
    .toLowerCase();
}

async function resolveCalendarSprites(items) {
  const names = [...new Set(
    items.map(item => item.sprite).filter(Boolean)
  )];

  const sprites = new Map();

  if (!names.length) {
    return sprites;
  }

  const endpoints = [
    "/api.php",
    "/w/api.php"
  ];

  for (const endpoint of endpoints) {
    try {
      const url = new URL(
        endpoint,
        EVENT_URL
      );

      url.searchParams.set("action", "query");
      url.searchParams.set("format", "json");
      url.searchParams.set("prop", "imageinfo");
      url.searchParams.set("iiprop", "url");

      url.searchParams.set(
        "titles",
        names.map(name => `File:${name}`).join("|")
      );

      const response = await fetch(url, {
        signal: AbortSignal.timeout(8000),
        headers: {
          "User-Agent": "GrowBuddy/1.0 Quest Tracker",
          "Accept": "application/json"
        }
      });

      if (!response.ok) continue;

      const data = await response.json();

      for (const page of Object.values(
        data.query?.pages || {}
      )) {
        const name = normalizeSpriteName(
          page.title
        );

        const image = resolveImageURL(
          page.imageinfo?.[0]?.url
        );

        if (name && image) {
          sprites.set(name, image);
        }
      }

      if (sprites.size) break;

    } catch (error) {
      console.warn(
        "[QUEST SPRITE API]",
        endpoint,
        error.message
      );
    }
  }

  console.log(
    `[QUEST] Resolved ${sprites.size}/${names.length} sprites`
  );

  return sprites;
}

function collectCalendarEvents(
  items,
  offset,
  timezone,
  sprites
) {
  const dayStart = parseCalendarTime(
    getGTDate(offset, timezone),
    timezone
  );

  const dayEnd = parseCalendarTime(
    getGTDate(offset + 1, timezone),
    timezone
  );

  const events = [];
  const seen = new Set();

  for (const item of items) {
    if (!item.date || !item.title) {
      continue;
    }

    try {
      const firstStart = parseCalendarTime(
        item.date,
        timezone
      );

      const duration = parseDuration(
        item.duration || "1d"
      );

      const recurrence = item.every
        ? parseDuration(item.every)
        : 0;

      if (!duration) {
        console.warn(
          "[QUEST INVALID DURATION]",
          item.title
        );

        continue;
      }

      if (item.every && !recurrence) {
        console.warn(
          "[QUEST INVALID RECURRENCE]",
          item.title
        );

        continue;
      }

      function addEvent(start) {
        const end = start + duration;

        const visible =
          item.placement === "start-day"
            ? start >= dayStart && start < dayEnd
            : start < dayEnd && end > dayStart;

        if (!visible) return;

        const id = `${item.id || item.title}:${start}`;

        if (seen.has(id)) return;

        seen.add(id);

        const spriteName = normalizeSpriteName(
          item.sprite
        );

        events.push({
          id,
          name: item.title,
          sprite: item.sprite || null,
          image: sprites.get(spriteName) || null,
          start,
          end
        });
      }

      if (recurrence > 0) {
        const firstIndex = Math.max(
          0,
          Math.floor(
            (dayStart - duration - firstStart) /
            recurrence
          )
        );

        for (
          let index = firstIndex;
          index < firstIndex + 1000;
          index++
        ) {
          const start =
            firstStart + index * recurrence;

          if (start >= dayEnd) break;

          addEvent(start);
        }

      } else {
        addEvent(firstStart);
      }

    } catch (error) {
      console.error(
        "[QUEST EVENT]",
        item.title,
        error.message
      );
    }
  }

  return events;
}

function sortEvents(events) {
  const now = Date.now();

  function priority(event) {
    if (
      now >= event.start &&
      now < event.end
    ) {
      return 0;
    }

    if (now < event.start) {
      return 1;
    }

    return 2;
  }

  return [...events].sort(
    (a, b) =>
      priority(a) - priority(b) ||
      a.start - b.start
  );
}

async function fetchCalendar() {
  const html = await fetchHTML(EVENT_URL);
  const $ = cheerio.load(html);

  const raw = $(".gtw-cal__data")
    .first()
    .text()
    .trim();

  if (!raw) {
    throw new Error(
      "Calendar JSON was not found."
    );
  }

  const data = JSON.parse(raw);

  if (
    !Array.isArray(data.items) ||
    !data.items.length
  ) {
    throw new Error(
      "Invalid calendar JSON structure."
    );
  }

  const timezone = data.timezone ||
    GT_TIMEZONE;

  new Intl.DateTimeFormat("en-US", {
    timeZone: timezone
  });

  console.log(
    `[QUEST] Loaded ${data.items.length} calendar definitions`
  );

  console.log(
    `[QUEST] Calendar timezone: ${timezone}`
  );

  const sprites = await resolveCalendarSprites(
    data.items
  );

  return {
    items: data.items,
    timezone,
    sprites,
    updatedAt: Date.now()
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

function fitText(ctx, text, maxWidth) {
  let value = String(text || "");

  if (
    ctx.measureText(value).width <= maxWidth
  ) {
    return value;
  }

  while (
    value.length > 1 &&
    ctx.measureText(`${value}…`).width > maxWidth
  ) {
    value = value.slice(0, -1);
  }

  return `${value}…`;
}

async function loadEventIcon(url) {
  const safeURL = resolveImageURL(url);

  if (!safeURL) return null;

  const existing = iconCache.get(safeURL);

  if (
    existing &&
    Date.now() - existing.timestamp < 3600000
  ) {
    return existing.image;
  }

  const controller = new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    5000
  );

  try {
    const response = await fetch(safeURL, {
      signal: controller.signal,
      redirect: "error",
      headers: {
        "User-Agent": "GrowBuddy/1.0 Quest Tracker"
      }
    });

    if (!response.ok) return null;

    const contentType =
      response.headers.get("content-type") || "";

    if (
      !/^image\/(png|jpeg|webp|gif)/i.test(contentType)
    ) {
      return null;
    }

    const reader = response.body.getReader();

    const chunks = [];
    let size = 0;

    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      size += value.length;

      if (size > 2 * 1024 * 1024) {
        await reader.cancel();
        return null;
      }

      chunks.push(Buffer.from(value));
    }

    const image = await loadImage(
      Buffer.concat(chunks)
    );

    if (
      image.width > 1024 ||
      image.height > 1024
    ) {
      return null;
    }

    if (iconCache.size >= 50) {
      iconCache.delete(
        iconCache.keys().next().value
      );
    }

    iconCache.set(safeURL, {
      image,
      timestamp: Date.now()
    });

    return image;

  } catch (error) {
    console.warn(
      "[QUEST ICON]",
      error.message
    );

    return null;

  } finally {
    clearTimeout(timeout);
  }
}

async function renderCalendar(
  events,
  offset,
  timezone
) {
  const visibleEvents = sortEvents(events);

  const width = 1200;
  const rowHeight = 86;

  const height =
    110 +
    Math.max(visibleEvents.length, 1) *
      rowHeight +
    24;

  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");

  ctx.imageSmoothingEnabled = false;
  ctx.textBaseline = "middle";

  roundedRect(
    ctx,
    0,
    0,
    width,
    height,
    24
  );

  ctx.fillStyle = "#10363D";
  ctx.fill();

  ctx.save();
  ctx.clip();

  const gradient = ctx.createLinearGradient(
    0,
    0,
    width,
    height
  );

  gradient.addColorStop(0, "#123E46");
  gradient.addColorStop(1, "#0C3037");

  ctx.fillStyle = gradient;

  ctx.fillRect(
    0,
    0,
    width,
    height
  );

  ctx.fillStyle = "rgba(255,255,255,0.035)";

  for (
    let y = 18;
    y < height;
    y += 32
  ) {
    for (
      let x = 18;
      x < width;
      x += 32
    ) {
      ctx.beginPath();

      ctx.arc(
        x,
        y,
        3,
        0,
        Math.PI * 2
      );

      ctx.fill();
    }
  }

  ctx.restore();

  ctx.strokeStyle = "#287BA0";
  ctx.lineWidth = 3;

  roundedRect(
    ctx,
    2,
    2,
    width - 4,
    height - 4,
    24
  );

  ctx.stroke();

  ctx.font = "bold 30px sans-serif";
  ctx.fillStyle = "#DCE8F2";

  ctx.fillText(
    getCalendarDate(offset, timezone),
    28,
    43
  );

  const dayLabel = offset === 0
    ? "Today"
    : "Tomorrow";

  ctx.font = "bold 24px sans-serif";

  const badgeWidth =
    ctx.measureText(dayLabel).width + 38;

  roundedRect(
    ctx,
    width - badgeWidth - 22,
    19,
    badgeWidth,
    48,
    24
  );

  ctx.fillStyle = "#12628D";
  ctx.fill();

  ctx.fillStyle = "#FFFFFF";

  ctx.fillText(
    dayLabel,
    width - badgeWidth - 3,
    43
  );

  if (!visibleEvents.length) {
    ctx.font = "bold 28px sans-serif";
    ctx.fillStyle = "#C4DCE4";

    ctx.fillText(
      "No events listed for this date.",
      30,
      140
    );

    return canvas.toBuffer("image/png");
  }

  const icons = [];

  for (
    let i = 0;
    i < visibleEvents.length;
    i += 4
  ) {
    const batch = await Promise.all(
      visibleEvents
        .slice(i, i + 4)
        .map(event => loadEventIcon(event.image))
    );

    icons.push(...batch);
  }

  visibleEvents.forEach((event, index) => {
    const y = 94 + index * rowHeight;
    const centerY = y + 39;

    const icon = icons[index];

    ctx.fillStyle = "#EAF4F8";

    ctx.beginPath();

    ctx.arc(
      30,
      centerY,
      5,
      0,
      Math.PI * 2
    );

    ctx.fill();

    let nameX = 56;

    if (icon) {
      const scale = Math.min(
        64 / icon.width,
        64 / icon.height
      );

      const iconWidth = icon.width * scale;
      const iconHeight = icon.height * scale;

      ctx.drawImage(
        icon,
        53 + (64 - iconWidth) / 2,
        centerY - iconHeight / 2,
        iconWidth,
        iconHeight
      );

      nameX = 136;
    }

    const status = getEventStatus(
      event.start,
      event.end
    );

    ctx.font = "bold 27px sans-serif";

    const name = fitText(
      ctx,
      event.name,
      490
    );

    const nameWidth =
      ctx.measureText(name).width;

    ctx.fillStyle = "#8CD4E0";

    ctx.fillText(
      name,
      nameX,
      centerY
    );

    ctx.font = "bold 22px sans-serif";

    const statusText = fitText(
      ctx,
      status,
      460
    );

    const statusWidth =
      ctx.measureText(statusText).width + 34;

    const statusX = Math.min(
      nameX + nameWidth + 22,
      width - statusWidth - 26
    );

    let background = "#D8E9F4";
    let foreground = "#24536D";

    if (/^live/i.test(status)) {
      background = "#FFF0C6";
      foreground = "#8C421B";

    } else if (/^ended/i.test(status)) {
      background = "#FFDCE2";
      foreground = "#9A2530";

    } else if (/^starts/i.test(status)) {
      background = "#D8E9F4";
      foreground = "#24536D";
    }

    roundedRect(
      ctx,
      statusX,
      centerY - 24,
      statusWidth,
      48,
      24
    );

    ctx.fillStyle = background;
    ctx.fill();

    ctx.fillStyle = foreground;
    ctx.font = "bold 22px sans-serif";

    ctx.fillText(
      statusText,
      statusX + 17,
      centerY
    );
  });

  return canvas.toBuffer("image/png");
}

function buildMenu(selected) {
  return new ActionRowBuilder()
    .addComponents(
      new StringSelectMenuBuilder()
        .setCustomId("quest:select")
        .setPlaceholder("Select a category")
        .addOptions(
          {
            label: "Daily Quest",
            description: "Required items and rewards",
            value: "daily",
            default: selected === "daily"
          },
          {
            label: "Today's Events",
            description: "Current Growtopia events",
            value: "today",
            default: selected === "today"
          },
          {
            label: "Tomorrow's Events",
            description: "Upcoming Growtopia events",
            value: "tomorrow",
            default: selected === "tomorrow"
          }
        )
    );
}

function baseEmbed(
  interaction,
  title,
  offset = 0,
  timezone = GT_TIMEZONE
) {
  return new EmbedBuilder()
    .setColor("#57F287")
    .setTitle(`GrowBuddy | ${title}`)
    .setThumbnail(
      interaction.client.user.displayAvatarURL({
        size: 256
      })
    )
    .setDescription(
      `**${getGTDisplayDate(offset, timezone)}** • Growtopia Time`
    )
    .setFooter({
      text: "GrowBuddy • Quest & Event Tracker"
    });
}

function createPayload(
  embed,
  page,
  files = []
) {
  return {
    content: null,
    embeds: [embed],
    components: [buildMenu(page)],
    attachments: [],
    files
  };
}

async function buildDailyPage(interaction) {
  const embed = baseEmbed(
    interaction,
    "Daily Quest"
  );

  try {
    const data = await getCached(
      "daily",
      fetchDailyQuest
    );

    if (
      data.date.toLowerCase() !==
      getGTDisplayDate().toLowerCase()
    ) {
      throw new Error("Cached quest is outdated.");
    }

    const items = data.items.map(item =>
      `**${item.amount.toLocaleString("en-US")}×** ${item.name}`
    ).join("\n");

    embed.addFields(
      {
        name: "Required Items",
        value: items,
        inline: false
      },
      {
        name: "Reward",
        value: `${GT_EMOJI} **1 Growtoken**`,
        inline: true
      },
      {
        name: "Estimated Cost",
        value: data.totalCost
          ? `${WL_EMOJI} **${data.totalCost} WL**`
          : "Unavailable",
        inline: true
      },
      {
        name: "Next Reset",
        value: `<t:${data.reset}:R>`,
        inline: false
      }
    );

    embed.setFooter({
      text: "GrowBuddy • Source: Tradetopia"
    });

    embed.setTimestamp(data.updatedAt);

  } catch (error) {
    console.error(
      "[QUEST DAILY]",
      error.message
    );

    embed.addFields({
      name: "Daily Quest",
      value:
        "Today's quest data is currently unavailable.\n" +
        `[View Daily Quest](${DAILY_URL})`
    });
  }

  return createPayload(
    embed,
    "daily"
  );
}

async function buildEventPage(
  interaction,
  page
) {
  const offset = page === "tomorrow" ? 1 : 0;

  const title = offset === 1
    ? "Tomorrow's Events"
    : "Today's Events";

  let embed = baseEmbed(
    interaction,
    title,
    offset
  );

  try {
    const calendar = await getCached(
      "calendar",
      fetchCalendar
    );

    embed = baseEmbed(
      interaction,
      title,
      offset,
      calendar.timezone
    );

    const events = collectCalendarEvents(
      calendar.items,
      offset,
      calendar.timezone,
      calendar.sprites
    );

    console.log(
      `[QUEST] ${page}: ${events.length} events`
    );

    const buffer = await renderCalendar(
      events,
      offset,
      calendar.timezone
    );

    const filename = offset === 1
      ? "tomorrow-events.png"
      : "today-events.png";

    const attachment = new AttachmentBuilder(
      buffer,
      {
        name: filename
      }
    );

    embed.setImage(
      `attachment://${filename}`
    );

    embed.setFooter({
      text: "GrowBuddy • Source: Growtopia Wiki"
    });

    embed.setTimestamp();

    return createPayload(
      embed,
      page,
      [attachment]
    );

  } catch (error) {
    console.error(
      "[QUEST CALENDAR]",
      error.stack || error.message
    );

    embed.addFields({
      name: "Event Calendar",
      value:
        "Unable to retrieve the event calendar.\n" +
        `[View Growtopia Calendar](${EVENT_URL})`
    });

    return createPayload(
      embed,
      page
    );
  }
}

async function buildPage(
  interaction,
  page
) {
  if (
    page === "today" ||
    page === "tomorrow"
  ) {
    return await buildEventPage(
      interaction,
      page
    );
  }

  return await buildDailyPage(
    interaction
  );
}

async function execute(interaction) {
  await interaction.deferReply();

  try {
    const payload = await buildPage(
      interaction,
      "daily"
    );

    return await interaction.editReply(
      payload
    );

  } catch (error) {
    console.error(
      "[QUEST ERROR]",
      error
    );

    return await interaction.editReply({
      content: "Unable to load the quest tracker.",
      embeds: [],
      components: [],
      attachments: []
    });
  }
}

async function handleButton(interaction) {
  if (
    !interaction.isStringSelectMenu() ||
    interaction.customId !== "quest:select"
  ) {
    return;
  }

  const page = interaction.values[0];

  if (
    !["daily", "today", "tomorrow"].includes(page)
  ) {
    return;
  }

  await interaction.deferUpdate();

  try {
    const payload = await buildPage(
      interaction,
      page
    );

    return await interaction.editReply(
      payload
    );

  } catch (error) {
    console.error(
      "[QUEST SELECT]",
      error
    );

    return await interaction.followUp({
      content: "Unable to load this category.",
      ephemeral: true
    });
  }
}

module.exports = {
  execute,
  handleButton
};
