const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require("discord.js");

const cheerio = require("cheerio");

const DAILY_URL = "https://www.tradetopia.net/daily-quest";
const EVENT_URL = "https://growtopiawiki.com/";
const BIWEEKLY_URL = "https://growtopiawiki.com/w/Quests";

const CACHE_DURATION = 5 * 60 * 1000;
const REQUEST_TIMEOUT = 15000;

const cache = new Map();
const pending = new Map();

function cleanText(text) {
  return String(text || "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getGTDate() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(new Date());
}

function getGTDisplayDate() {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "America/New_York",
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(new Date());
}

function getNextReset() {
  const now = Date.now();
  const currentDate = getGTDate();

  let low = now;
  let high = now + 27 * 60 * 60 * 1000;

  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  });

  while (high - low > 1000) {
    const middle = Math.floor((low + high) / 2);
    const date = formatter.format(new Date(middle));

    if (date === currentDate) {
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

async function getCached(key, loader, force = false) {
  const existing = cache.get(key);

  if (
    existing &&
    Date.now() - existing.timestamp < CACHE_DURATION &&
    existing.date === getGTDate() &&
    (!force || Date.now() - existing.timestamp < 30000)
  ) {
    return existing.data;
  }

  if (pending.has(key)) {
    return pending.get(key);
  }

  const request = (async () => {
    const data = await loader();

    cache.set(key, {
      data,
      timestamp: Date.now(),
      date: getGTDate()
    });

    return data;
  })();

  pending.set(key, request);

  try {
    return await request;
  } finally {
    pending.delete(key);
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
  const expectedDate = getGTDisplayDate();

  if (
    questDate.toLowerCase() !==
    expectedDate.toLowerCase()
  ) {
    throw new Error(
      `Outdated quest: ${questDate}`
    );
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

      const price = cleanText(
        cells.eq(2).text()
      );

      const cost = cleanText(
        cells.eq(3).text()
      );

      if (
        name &&
        Number.isInteger(amount) &&
        amount > 0 &&
        items.length < 2
      ) {
        items.push({
          name,
          amount,
          price,
          cost
        });
      }
    });
  });

  if (items.length !== 2) {
    throw new Error(
      "Unable to retrieve both daily quest items."
    );
  }

  const totalMatch = pageText.match(
    /Cost of the two items:\s*([\d,.]+\s*WL)/i
  );

  return {
    date: questDate,
    items,
    totalCost: totalMatch ? totalMatch[1] : null,
    reward: "1 Growtoken",
    reset: getNextReset(),
    updatedAt: Date.now()
  };
}

async function fetchEvents() {
  const html = await fetchHTML(EVENT_URL);
  const $ = cheerio.load(html);

  $("script, style, noscript").remove();

  const active = [];
  const seen = new Set();

  $("*").each((_, element) => {
    const node = $(element);

    const directText = cleanText(
      node.contents()
        .filter((_, child) => child.type === "text")
        .text()
    );

    if (
      !/^Live\s*[•·-]?\s*ends in/i.test(directText)
    ) {
      return;
    }

    let parent = node.parent();
    let name = "";

    for (let depth = 0; depth < 4; depth++) {
      if (!parent.length) break;

      const image = parent.find("img").first();

      name = cleanText(image.attr("alt"));

      if (!name) {
        name = cleanText(
          parent.find("a").first().text()
        );
      }

      if (!name) {
        name = cleanText(
          parent.text().replace(directText, "")
        );
      }

      if (
        name &&
        name.length <= 80 &&
        !/Live|Ended|Tomorrow|Yesterday/i.test(name)
      ) {
        break;
      }

      name = "";
      parent = parent.parent();
    }

    if (!name) return;

    const key = name.toLowerCase();

    if (seen.has(key)) return;

    seen.add(key);

    active.push({
      name,
      remaining: directText
        .replace(/^Live\s*[•·-]?\s*/i, "")
    });
  });

  if (!active.length) {
    const headings = $("h6, h5, h4").toArray();

    const todayHeading = headings.find(element =>
      cleanText($(element).text())
        .toLowerCase()
        .includes(getGTDisplayDate().toLowerCase())
    );

    if (!todayHeading) {
      throw new Error(
        "Current event calendar could not be verified."
      );
    }

    throw new Error(
      "No active events could be verified."
    );
  }

  return {
    active,
    updatedAt: Date.now()
  };
}

function formatDailyQuest(result) {
  if (result.status !== "fulfilled") {
    return [
      "Current daily quest is temporarily unavailable.",
      "",
      `[Check Daily Quest](${DAILY_URL})`
    ].join("\n");
  }

  const data = result.value;

  const lines = data.items.map(item =>
    `**${item.amount.toLocaleString()} × ${item.name}**`
  );

  lines.push("");
  lines.push(`**Reward:** ${data.reward}`);

  if (data.totalCost) {
    lines.push(
      `**Estimated Cost:** ${data.totalCost}`
    );
  }

  lines.push(
    `**Resets:** <t:${data.reset}:R>`
  );

  lines.push(
    `[View Source](${DAILY_URL})`
  );

  return lines.join("\n");
}

function formatBiweeklyQuest() {
  return [
    "**Objective:** Complete 3 assigned tasks.",
    "**Reward:** 1 Soul Stone",
    "**Duration:** 2 weeks",
    "",
    "Objectives may differ between players.",
    "Call Crazy Jim using a Telephone (12345) to view your current tasks.",
    "",
    `[Quest Information](${BIWEEKLY_URL})`
  ].join("\n");
}

function formatEvents(result) {
  if (result.status !== "fulfilled") {
    return [
      "Unable to verify current active events.",
      "",
      `[View Event Calendar](${EVENT_URL})`
    ].join("\n");
  }

  const events = result.value.active;

  const lines = events.slice(0, 10).map(event =>
    `**${event.name}**\n${event.remaining}`
  );

  lines.push(
    `[View Event Calendar](${EVENT_URL})`
  );

  return lines.join("\n\n").slice(0, 1024);
}

async function buildQuest(interaction, force = false) {
  const [daily, events] = await Promise.allSettled([
    getCached(
      "daily",
      fetchDailyQuest,
      force
    ),
    getCached(
      "events",
      fetchEvents,
      force
    )
  ]);

  if (daily.status === "rejected") {
    console.error(
      "[QUEST DAILY]",
      daily.reason.message
    );
  }

  if (events.status === "rejected") {
    console.error(
      "[QUEST EVENTS]",
      events.reason.message
    );
  }

  const embed = new EmbedBuilder()
    .setColor("#57F287")
    .setAuthor({
      name: "GrowBuddy - Quests & Events",
      iconURL: interaction.client.user.displayAvatarURL()
    })
    .setDescription(
      `**${getGTDisplayDate()}**\nGrowtopia Time (GT)`
    )
    .addFields(
      {
        name: "Daily Quest",
        value: formatDailyQuest(daily),
        inline: false
      },
      {
        name: "Bi-Weekly Soul Stone Quest",
        value: formatBiweeklyQuest(),
        inline: false
      },
      {
        name: "Current Events",
        value: formatEvents(events),
        inline: false
      }
    )
    .setFooter({
      text: "GrowBuddy • Community Quest & Event Data",
      iconURL: interaction.client.user.displayAvatarURL()
    })
    .setTimestamp();

  const row = new ActionRowBuilder()
    .addComponents(
      new ButtonBuilder()
        .setCustomId("quest:refresh")
        .setLabel("Refresh")
        .setStyle(ButtonStyle.Secondary),

      new ButtonBuilder()
        .setLabel("Daily Quest")
        .setURL(DAILY_URL)
        .setStyle(ButtonStyle.Link),

      new ButtonBuilder()
        .setLabel("Event Calendar")
        .setURL(EVENT_URL)
        .setStyle(ButtonStyle.Link)
    );

  return {
    embeds: [embed],
    components: [row]
  };
}

async function execute(interaction) {
  await interaction.deferReply();

  try {
    const payload = await buildQuest(interaction);

    return await interaction.editReply(payload);

  } catch (error) {
    console.error("[QUEST ERROR]", error);

    return await interaction.editReply({
      content: "Unable to retrieve Growtopia quest information.",
      embeds: [],
      components: []
    });
  }
}

async function handleButton(interaction) {
  if (interaction.customId !== "quest:refresh") {
    return;
  }

  await interaction.deferUpdate();

  try {
    const payload = await buildQuest(
      interaction,
      true
    );

    return await interaction.editReply(payload);

  } catch (error) {
    console.error("[QUEST REFRESH]", error);

    return await interaction.followUp({
      content: "Unable to refresh quest information.",
      ephemeral: true
    });
  }
}

module.exports = {
  execute,
  handleButton
};
