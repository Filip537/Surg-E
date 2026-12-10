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

const CACHE_DURATION = 5 * 60 * 1000;
const REQUEST_TIMEOUT = 15000;

const cache = new Map();
const pending = new Map();

function cleanText(value) {
  return String(value || "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getGTDate(offset = 0) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());

  const year = Number(
    parts.find(p => p.type === "year").value
  );

  const month = Number(
    parts.find(p => p.type === "month").value
  );

  const day = Number(
    parts.find(p => p.type === "day").value
  );

  const date = new Date(
    Date.UTC(year, month - 1, day + offset)
  );

  return date.toISOString().slice(0, 10);
}

function getGTDisplayDate(offset = 0) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(
    new Date(`${getGTDate(offset)}T12:00:00Z`)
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

function getCalendarDate(offset = 0) {
  const date = getGTDisplayDate(offset);

  return date.replace(
    /^\d+/,
    value => getOrdinal(Number(value))
  ).toUpperCase();
}

function getNextReset() {
  const currentDate = getGTDate();

  let low = Date.now();
  let high = low + 27 * 60 * 60 * 1000;

  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  });

  function formatDate(timestamp) {
    const parts = formatter.formatToParts(
      new Date(timestamp)
    );

    return ["year", "month", "day"]
      .map(type =>
        parts.find(p => p.type === type).value
      )
      .join("-");
  }

  while (high - low > 1000) {
    const middle = Math.floor((low + high) / 2);

    if (formatDate(middle) === currentDate) {
      low = middle;
    } else {
      high = middle;
    }
  }

  return Math.ceil(high / 1000);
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
  const date = getGTDate();
  const cacheKey = `${key}:${date}`;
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

    if (date !== getGTDate()) {
      throw new Error("Growtopia date changed.");
    }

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

      const name = cleanText(cells.eq(0).text());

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

function normalizeCalendarText(text) {
  return cleanText(text)
    .toLowerCase()
    .replace(
      /(\d+)(st|nd|rd|th)\b/g,
      "$1"
    );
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

function extractEventStatus(text) {
  const value = cleanText(text);

  const patterns = [
    /Live\s*[•·–—-]?\s*ends in\s*[^|]+/i,
    /Ended\s+[^|]+?\s+ago/i,
    /Starts in\s*[^|]+/i,
    /Upcoming/i,
    /All day/i,
    /Tomorrow/i
  ];

  for (const pattern of patterns) {
    const match = value.match(pattern);

    if (match) {
      return cleanText(match[0]).slice(0, 100);
    }
  }

  return "";
}

function parseEventRow($, element) {
  const row = $(element);
  const text = cleanText(row.text());

  if (!text || text.length > 500) {
    return null;
  }

  const link = row.find("a").filter((_, item) => {
    return cleanText($(item).text()).length > 0;
  }).first();

  const image = row.find("img").first();

  let name = cleanText(link.text());

  if (!name) {
    name = cleanText(image.attr("alt"));
  }

  const status = extractEventStatus(text);

  if (!name && status) {
    name = cleanText(
      text.replace(status, "")
    );
  }

  if (
    !name ||
    name.length > 100 ||
    /^(today|tomorrow|yesterday)$/i.test(name)
  ) {
    return null;
  }

  if (
    !status &&
    !image.length &&
    !link.length
  ) {
    return null;
  }

  return {
    name,
    status,
    image: resolveImageURL(
      image.attr("data-src") ||
      image.attr("src")
    )
  };
}

function findCalendarSection($, offset) {
  const expected = normalizeCalendarText(
    getGTDisplayDate(offset)
  );

  const candidates = $("*").filter((_, element) => {
    const node = $(element);
    const text = normalizeCalendarText(node.text());

    return (
      text.length < 100 &&
      text.includes(expected) &&
      !node.children().toArray().some(child =>
        normalizeCalendarText(
          $(child).text()
        ).includes(expected)
      )
    );
  }).toArray();

  for (const candidate of candidates) {
    let section = $(candidate);

    for (let depth = 0; depth < 7; depth++) {
      if (!section.length) break;

      const text = normalizeCalendarText(
        section.text()
      );

      const dateMatches = text.match(
        /\b\d{1,2}\s+[a-z]+\s+\d{4}\b/g
      ) || [];

      const dates = [...new Set(dateMatches)];

      if (
        dates.some(date => date !== expected)
      ) {
        break;
      }

      const rows = section.find("li");

      if (rows.length) {
        const events = [];
        const seen = new Set();

        rows.each((_, row) => {
          const event = parseEventRow($, row);

          if (!event) return;

          const key = event.name.toLowerCase();

          if (seen.has(key)) return;

          seen.add(key);
          events.push(event);
        });

        if (events.length) {
          return events;
        }
      }

      section = section.parent();
    }
  }

  return null;
}

async function fetchCalendar() {
  const html = await fetchHTML(EVENT_URL);
  const $ = cheerio.load(html);

  $("script, style, noscript").remove();

  const today = findCalendarSection($, 0);
  const tomorrow = findCalendarSection($, 1);

  if (!today && !tomorrow) {
    throw new Error(
      "Unable to locate dated calendar sections."
    );
  }

  return {
    today,
    tomorrow,
    updatedAt: Date.now()
  };
}

function roundedRect(ctx, x, y, width, height, radius) {
  const r = Math.min(
    radius,
    width / 2,
    height / 2
  );

  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function fitText(ctx, text, maxWidth) {
  let value = String(text || "");

  if (ctx.measureText(value).width <= maxWidth) {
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
  if (!url) return null;

  const controller = new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    5000
  );

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      redirect: "error"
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

    return await loadImage(
      Buffer.concat(chunks)
    );

  } catch {
    return null;

  } finally {
    clearTimeout(timeout);
  }
}

async function renderCalendar(events, offset) {
  const visibleEvents = events.slice(0, 12);

  const width = 1100;
  const rowHeight = 78;

  const height =
    105 +
    visibleEvents.length * rowHeight +
    30;

  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");

  ctx.imageSmoothingEnabled = false;

  roundedRect(
    ctx,
    0,
    0,
    width,
    height,
    22
  );

  ctx.fillStyle = "#10363D";
  ctx.fill();

  ctx.save();
  ctx.clip();

  ctx.fillStyle = "rgba(255,255,255,0.025)";

  for (let y = 18; y < height; y += 32) {
    for (let x = 18; x < width; x += 32) {
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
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
    22
  );

  ctx.stroke();

  ctx.font = "bold 29px sans-serif";
  ctx.fillStyle = "#DCE8F2";
  ctx.textBaseline = "middle";

  ctx.fillText(
    getCalendarDate(offset),
    30,
    45
  );

  const dayLabel = offset === 0
    ? "Today"
    : "Tomorrow";

  ctx.font = "bold 23px sans-serif";

  const badgeWidth =
    ctx.measureText(dayLabel).width + 36;

  roundedRect(
    ctx,
    width - badgeWidth - 24,
    20,
    badgeWidth,
    48,
    24
  );

  ctx.fillStyle = "#12628D";
  ctx.fill();

  ctx.fillStyle = "#FFFFFF";

  ctx.fillText(
    dayLabel,
    width - badgeWidth - 6,
    44
  );

  const icons = await Promise.all(
    visibleEvents.map(event =>
      loadEventIcon(event.image)
    )
  );

  visibleEvents.forEach((event, index) => {
    const y = 100 + index * rowHeight;
    const icon = icons[index];

    ctx.fillStyle = "#EAF4F8";

    ctx.beginPath();
    ctx.arc(32, y + 32, 5, 0, Math.PI * 2);
    ctx.fill();

    let nameX = 55;

    if (icon) {
      const scale = Math.min(
        58 / icon.width,
        58 / icon.height
      );

      const iconWidth = icon.width * scale;
      const iconHeight = icon.height * scale;

      ctx.drawImage(
        icon,
        55 + (58 - iconWidth) / 2,
        y + (64 - iconHeight) / 2,
        iconWidth,
        iconHeight
      );

      nameX = 130;
    }

    const status = event.status || (
      offset === 1
        ? "Scheduled"
        : "Listed"
    );

    ctx.font = "bold 21px sans-serif";

    const statusText = fitText(
      ctx,
      status,
      420
    );

    const statusWidth =
      ctx.measureText(statusText).width + 30;

    const statusX =
      width - statusWidth - 28;

    ctx.font = "bold 27px sans-serif";
    ctx.fillStyle = "#8CD4E0";

    ctx.fillText(
      fitText(
        ctx,
        event.name,
        statusX - nameX - 20
      ),
      nameX,
      y + 32
    );

    let background = "#D8E9F4";
    let foreground = "#24536D";

    if (/^live/i.test(status)) {
      background = "#FFF0C6";
      foreground = "#8C421B";

    } else if (/^ended/i.test(status)) {
      background = "#FFDCE2";
      foreground = "#9A2530";
    }

    roundedRect(
      ctx,
      statusX,
      y + 10,
      statusWidth,
      44,
      22
    );

    ctx.fillStyle = background;
    ctx.fill();

    ctx.font = "bold 21px sans-serif";
    ctx.fillStyle = foreground;

    ctx.fillText(
      statusText,
      statusX + 15,
      y + 32
    );
  });

  return canvas.toBuffer("image/png");
}

function buildMenu(selected) {
  return new ActionRowBuilder()
    .addComponents(
      new StringSelectMenuBuilder()
        .setCustomId("quest:select")
        .setPlaceholder("Select a quest or event category")
        .addOptions(
          {
            label: "Daily Quest",
            description: "Today's required items and rewards",
            value: "daily",
            default: selected === "daily"
          },
          {
            label: "Today's Events",
            description: "Current Growtopia event calendar",
            value: "today",
            default: selected === "today"
          },
          {
            label: "Tomorrow's Events",
            description: "Upcoming events for the next day",
            value: "tomorrow",
            default: selected === "tomorrow"
          }
        )
    );
}

function baseEmbed(interaction, title, offset = 0) {
  return new EmbedBuilder()
    .setColor("#57F287")
    .setTitle(`GrowBuddy | ${title}`)
    .setThumbnail(
      interaction.client.user.displayAvatarURL({
        size: 256
      })
    )
    .setDescription(
      `**${getGTDisplayDate(offset)}** • Growtopia Time`
    )
    .setFooter({
      text: "GrowBuddy • Quest & Event Tracker"
    });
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
      value: "Today's quest data is currently unavailable."
    });
  }

  return {
    embeds: [embed],
    components: [buildMenu("daily")],
    attachments: [],
    files: []
  };
}

async function buildEventPage(interaction, page) {
  const offset = page === "tomorrow" ? 1 : 0;

  const title = offset === 1
    ? "Tomorrow's Events"
    : "Today's Events";

  const embed = baseEmbed(
    interaction,
    title,
    offset
  );

  try {
    const calendar = await getCached(
      "calendar",
      fetchCalendar
    );

    const events = offset === 1
      ? calendar.tomorrow
      : calendar.today;

    if (!events || !events.length) {
      throw new Error(
        "No verified calendar entries for this date."
      );
    }

    const buffer = await renderCalendar(
      events,
      offset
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

    embed.setTimestamp(calendar.updatedAt);

    return {
      embeds: [embed],
      components: [buildMenu(page)],
      attachments: [],
      files: [attachment]
    };

  } catch (error) {
    console.error(
      "[QUEST CALENDAR]",
      error.message
    );

    embed.addFields({
      name: "Event Calendar",
      value:
        "Unable to verify events for this date.\n" +
        `[View Growtopia Calendar](${EVENT_URL})`
    });

    return {
      embeds: [embed],
      components: [buildMenu(page)],
      attachments: [],
      files: []
    };
  }
}

async function buildPage(interaction, page) {
  if (
    page === "today" ||
    page === "tomorrow"
  ) {
    return await buildEventPage(
      interaction,
      page
    );
  }

  return await buildDailyPage(interaction);
}

async function execute(interaction) {
  await interaction.deferReply();

  try {
    const payload = await buildPage(
      interaction,
      "daily"
    );

    return await interaction.editReply(payload);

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
    interaction.customId !== "quest:select" ||
    !interaction.isStringSelectMenu()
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

    return await interaction.editReply(payload);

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
