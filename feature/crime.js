const {
  EmbedBuilder,
  AttachmentBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require("discord.js");

const {
  createCanvas,
  loadImage,
  registerFont
} = require("canvas");

const path = require("path");
const fs = require("fs");
const { randomUUID } = require("crypto");

const sessions = new Map();
const imageCache = new Map();

const MAX_CARDS = 5;
const CARDS_PER_PAGE = 20;
const SESSION_TIMEOUT = 15 * 60 * 1000;

const WIDTH = 1100;
const HEIGHT = 470;

const COLORS = {
  white: "#F5F5ED",
  yellow: "#E9EAA3",
  blue: "rgba(35, 126, 163, 0.82)",
  dark: "rgba(12, 45, 65, 0.75)",
  border: "#A3C9D9",
  green: "#92ED83",
  red: "#FF7777"
};

function findAsset(names) {
  const folders = [
    __dirname,
    path.join(__dirname, "assets"),
    path.join(__dirname, "images"),
    path.join(__dirname, ".."),
    path.join(__dirname, "..", "assets"),
    path.join(__dirname, "..", "images"),
    path.join(__dirname, "..", "fonts")
  ];

  for (const folder of folders) {
    for (const name of names) {
      const file = path.join(folder, name);

      if (fs.existsSync(file)) {
        return file;
      }
    }
  }

  return null;
}

const BACKGROUND_PATH = findAsset([
  "snowy.jpeg",
  "snowy.jpg",
  "snowy.png"
]);

const FONT_PATH = findAsset([
  "GROBOLD.ttf",
  "Grobold.ttf",
  "grobold.ttf",
  "GROBOLD.otf"
]);

let FONT = "Arial";

if (FONT_PATH) {
  try {
    registerFont(FONT_PATH, {
      family: "CrimeGrobold"
    });

    FONT = "CrimeGrobold";
  } catch (error) {
    console.error("[CRIME FONT]", error);
  }
}

const CARDS = [
  {
    key: "overcharge",
    name: "Overcharge",
    emoji: "1578974218522198157",
    type: "electric"
  },
  {
    key: "puddle",
    name: "Puddle",
    emoji: "1578974222594736269",
    type: "water"
  },
  {
    key: "enrage",
    name: "Enrage",
    emoji: "1578974225534820513",
    type: "physical"
  },
  {
    key: "frozenmirror",
    name: "Frozen Mirror",
    emoji: "1578974228814762114",
    type: "ice"
  },
  {
    key: "thunderstorm",
    name: "Thunderstorm",
    emoji: "1578974231310372864",
    type: "electric"
  },
  {
    key: "megawattpulse",
    name: "Megawatt Pulse",
    emoji: "1578974233936142377",
    type: "electric"
  },
  {
    key: "resuscitate",
    name: "Resuscitate",
    emoji: "1578974237786374274",
    type: "support"
  },
  {
    key: "banhammer",
    name: "Ban Hammer",
    emoji: "1578974240378454077",
    type: "physical"
  },
  {
    key: "crush",
    name: "Crush",
    emoji: "1578974243042099303",
    type: "physical"
  },
  {
    key: "gvirus",
    name: "G-Virus",
    emoji: "1578974246770708521",
    type: "toxic"
  },
  {
    key: "shockingfist",
    name: "Shocking Fist",
    emoji: "1578974249430032585",
    type: "electric"
  },
  {
    key: "regeneration",
    name: "Regeneration",
    emoji: "1578974253121011752",
    type: "support"
  },
  {
    key: "icebarrier",
    name: "Ice Barrier",
    emoji: "1578974256837173258",
    type: "ice"
  },
  {
    key: "frostbreath",
    name: "Frost Breath",
    emoji: "1578974260209262602",
    type: "ice"
  },
  {
    key: "deathray",
    name: "Death Ray",
    emoji: "1578974263120232478",
    type: "energy"
  },
  {
    key: "superstrength",
    name: "Super Strength",
    emoji: "1578974265947201739",
    type: "physical"
  },
  {
    key: "overheat",
    name: "Overheat",
    emoji: "1578974268786475110",
    type: "fire"
  },
  {
    key: "iceshards",
    name: "Ice Shards",
    emoji: "1578974271382749374",
    type: "ice"
  },
  {
    key: "alienegg",
    name: "Alien Egg",
    emoji: "1578974274327421088",
    type: "toxic"
  },
  {
    key: "superspeed",
    name: "Super Speed",
    emoji: "1578974277003255908",
    type: "physical"
  },
  {
    key: "flameon",
    name: "Flame On",
    emoji: "1578974279662575807",
    type: "fire"
  },
  {
    key: "liquify",
    name: "Liquify",
    emoji: "1578974282091073617",
    type: "fire"
  },
  {
    key: "ducttape",
    name: "Duct Tape",
    emoji: "1578974285182279782",
    type: "support"
  },
  {
    key: "incinerate",
    name: "Incinerate",
    emoji: "1578974289263206461",
    type: "fire"
  },
  {
    key: "heatvision",
    name: "Heat Vision",
    emoji: "1578974292543144139",
    type: "fire"
  },
  {
    key: "luckyshot",
    name: "Lucky Shot",
    emoji: "1578974296699707524",
    type: "physical"
  }
];

const VILLAINS = [
  {
    key: "genericthug",
    name: "Generic Thug",
    emoji: "1578976041232236728",
    threat: "Minor",
    location: "the local convenience store"
  },
  {
    key: "bigbertha",
    name: "Big Bertha",
    emoji: "1578976049172185169",
    threat: "Major",
    location: "the downtown shopping mall"
  },
  {
    key: "firebug",
    name: "The Firebug",
    emoji: "1578976043950280795",
    threat: "Major",
    location: "the city's industrial district"
  },
  {
    key: "drdestructo",
    name: "Dr. Destructo",
    emoji: "1578976038384566423",
    threat: "Mastermind",
    location: "the city's research laboratory"
  },
  {
    key: "everettkoop",
    name: "Everett Koop",
    emoji: "1578976035683307681",
    threat: "Major",
    location: "the central hospital"
  },
  {
    key: "devilham",
    name: "Devil Ham",
    emoji: "1578976032734576781",
    threat: "Major",
    location: "the city's power station"
  },
  {
    key: "professorpummel",
    name: "Professor Pummel",
    emoji: "1578976025973629009",
    threat: "Mastermind",
    location: "the science institute"
  },
  {
    key: "pinefresh",
    name: "Pine Fresh",
    emoji: "1578976023125430362",
    threat: "Major",
    location: "the botanical gardens"
  },
  {
    key: "bunnybarko",
    name: "Bunny Barko",
    emoji: "1578976019828838451",
    threat: "Minor",
    location: "the city park"
  },
  {
    key: "hrgeiger",
    name: "HR Geiger",
    emoji: "1578976078142116021",
    threat: "Mastermind",
    location: "the nuclear research facility"
  },
  {
    key: "shockinator",
    name: "Shockinator",
    emoji: "1578976075717804163",
    threat: "Mastermind",
    location: "the electrical power plant"
  },
  {
    key: "jimmysnow",
    name: "Jimmy Snow",
    emoji: "1578976072073093140",
    threat: "Major",
    location: "the city's water facility"
  },
  {
    key: "paddyomalice",
    name: "Paddy O'Malice",
    emoji: "1578976068382236732",
    threat: "Major",
    location: "the national treasury"
  },
  {
    key: "dragonhand",
    name: "Dragon Hand",
    emoji: "1578976065798279188",
    threat: "Mastermind",
    location: "the Credit High-Security Bank"
  },
  {
    key: "msterry",
    name: "Ms. Terry",
    emoji: "1578976063231492096",
    threat: "Mastermind",
    location: "the national museum"
  },
  {
    key: "elpeligro",
    name: "El Peligro",
    emoji: "1578976058525614101",
    threat: "Major",
    location: "the city's central plaza"
  },
  {
    key: "almightyseth",
    name: "Almighty Seth",
    emoji: "1578976056143253697",
    threat: "Mastermind",
    location: "the city's headquarters"
  },
  {
    key: "harvester",
    name: "The Harvester",
    emoji: "1578976051747495986",
    threat: "Mastermind",
    location: "the agricultural district"
  }
];

const CARD_MAP = new Map(
  CARDS.map(card => [card.key, card])
);

const VILLAIN_MAP = new Map(
  VILLAINS.map(villain => [
    villain.key,
    villain
  ])
);

function randomItem(array) {
  return array[
    Math.floor(Math.random() * array.length)
  ];
}

function emojiURL(id) {
  return `https://cdn.discordapp.com/emojis/${id}.png?size=128`;
}

async function getImage(source) {
  if (!source) return null;

  if (imageCache.has(source)) {
    return imageCache.get(source);
  }

  const promise = (async () => {
    try {
      if (/^https?:\/\//i.test(source)) {
        const response = await fetch(source, {
          signal: AbortSignal.timeout(5000)
        });

        if (!response.ok) {
          throw new Error(
            `Image request failed: ${response.status}`
          );
        }

        const buffer = Buffer.from(
          await response.arrayBuffer()
        );

        return await loadImage(buffer);
      }

      return await loadImage(source);
    } catch (error) {
      console.error("[CRIME IMAGE]", error.message);
      return null;
    }
  })();

  imageCache.set(source, promise);

  const image = await promise;

  if (!image) {
    imageCache.delete(source);
  }

  return image;
}

function drawText(
  ctx,
  text,
  x,
  y,
  size = 24,
  color = COLORS.white
) {
  ctx.font = `${size}px "${FONT}"`;
  ctx.fillStyle = color;
  ctx.textBaseline = "top";

  ctx.shadowColor = "rgba(0,0,0,0.35)";
  ctx.shadowBlur = 2;
  ctx.shadowOffsetY = 2;

  ctx.fillText(String(text), x, y);

  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
}

function drawWrappedText(
  ctx,
  text,
  x,
  y,
  maxWidth,
  size = 24,
  lineHeight = 30,
  color = COLORS.white
) {
  ctx.font = `${size}px "${FONT}"`;

  const words = String(text).split(/\s+/);
  let line = "";
  let currentY = y;

  for (const word of words) {
    const next = line
      ? `${line} ${word}`
      : word;

    if (
      ctx.measureText(next).width > maxWidth &&
      line
    ) {
      drawText(
        ctx,
        line,
        x,
        currentY,
        size,
        color
      );

      currentY += lineHeight;
      line = word;
    } else {
      line = next;
    }
  }

  if (line) {
    drawText(
      ctx,
      line,
      x,
      currentY,
      size,
      color
    );
  }

  return currentY + lineHeight;
}

function drawCenteredText(
  ctx,
  text,
  x,
  y,
  size,
  color
) {
  ctx.font = `${size}px "${FONT}"`;

  const width = ctx.measureText(
    String(text)
  ).width;

  drawText(
    ctx,
    text,
    x - width / 2,
    y,
    size,
    color
  );
}

function drawBackground(ctx, image) {
  ctx.fillStyle = "#3989A8";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  if (image) {
    const scale = Math.max(
      WIDTH / image.width,
      HEIGHT / image.height
    );

    const width = image.width * scale;
    const height = image.height * scale;

    ctx.drawImage(
      image,
      (WIDTH - width) / 2,
      (HEIGHT - height) / 2,
      width,
      height
    );
  }

  ctx.fillStyle = COLORS.blue;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 4;

  ctx.strokeRect(
    2,
    2,
    WIDTH - 4,
    HEIGHT - 4
  );
}

function createSession(interaction, villain) {
  return {
    id: randomUUID(),
    userId: interaction.user.id,
    username:
      interaction.member?.displayName ||
      interaction.user.username,
    guildId: interaction.guildId,
    channelId: interaction.channelId,
    messageId: null,
    villain,
    selected: [],
    usedCards: [],
    page: 0,
    phase: "selection",
    turn: 0,
    heroHP: 100,
    villainHP: 100,
    logs: [],
    effects: {},
    result: null,
    busy: false,
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
}

function isActive(session) {
  if (!session) return false;

  if (
    Date.now() - session.updatedAt >
    SESSION_TIMEOUT
  ) {
    return false;
  }

  return ![
    "victory",
    "defeat",
    "cancelled"
  ].includes(session.phase);
}

function touchSession(session) {
  session.updatedAt = Date.now();
}

async function drawCardSlot(
  ctx,
  card,
  x,
  y,
  size,
  used = false
) {
  ctx.fillStyle = COLORS.dark;

  ctx.fillRect(
    x,
    y,
    size,
    size
  );

  ctx.strokeStyle = used
    ? "#777777"
    : COLORS.border;

  ctx.lineWidth = 3;

  ctx.strokeRect(
    x,
    y,
    size,
    size
  );

  if (!card) {
    drawCenteredText(
      ctx,
      "?",
      x + size / 2,
      y + 18,
      34,
      "#B5D3DE"
    );

    return;
  }

  const image = await getImage(
    emojiURL(card.emoji)
  );

  if (image) {
    ctx.save();

    ctx.globalAlpha = used ? 0.3 : 1;
    ctx.imageSmoothingEnabled = false;

    ctx.drawImage(
      image,
      x + 5,
      y + 5,
      size - 10,
      size - 10
    );

    ctx.restore();
  } else {
    drawCenteredText(
      ctx,
      card.name.slice(0, 3),
      x + size / 2,
      y + 20,
      20,
      COLORS.white
    );
  }
}

function drawHealthBar(
  ctx,
  label,
  value,
  x,
  y,
  width,
  color
) {
  const hp = Math.max(
    0,
    Math.min(100, value)
  );

  drawText(
    ctx,
    `${label}: ${hp}%`,
    x,
    y,
    22,
    COLORS.white
  );

  ctx.fillStyle = COLORS.dark;
  ctx.fillRect(x, y + 32, width, 20);

  ctx.fillStyle = color;

  ctx.fillRect(
    x,
    y + 32,
    width * (hp / 100),
    20
  );

  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 2;

  ctx.strokeRect(
    x,
    y + 32,
    width,
    20
  );
}

async function renderCanvas(session) {
  const canvas = createCanvas(
    WIDTH,
    HEIGHT
  );

  const ctx = canvas.getContext("2d");

  const background = await getImage(
    BACKGROUND_PATH
  );

  drawBackground(ctx, background);

  const villain = session.villain;

  let heading = "Crime in Progress";

  if (session.phase === "victory") {
    heading = "Crime Defeated!";
  }

  if (session.phase === "defeat") {
    heading = "Crime Failed!";
  }

  if (session.phase === "cancelled") {
    heading = "Crime Cancelled";
  }

  drawText(
    ctx,
    heading,
    25,
    20,
    43,
    COLORS.white
  );

  let y = drawWrappedText(
    ctx,
    `${villain.name} is robbing ${villain.location}.`,
    25,
    80,
    WIDTH - 50,
    29,
    34,
    COLORS.yellow
  );

  y = drawWrappedText(
    ctx,
    `Threat Level: ${villain.threat}`,
    25,
    y + 5,
    WIDTH - 50,
    25,
    30,
    COLORS.white
  );

  if (session.phase === "selection") {
    y = drawWrappedText(
      ctx,
      "Select 5 Superpowers you will use to defeat this villain! Whether you win or lose, you will lose all 5 cards.",
      25,
      y + 5,
      WIDTH - 50,
      27,
      34,
      COLORS.white
    );

    drawText(
      ctx,
      `Superpowers Selected: ${session.selected.length}/5`,
      25,
      250,
      25,
      COLORS.yellow
    );

    const slotSize = 85;
    const gap = 16;

    await Promise.all(
      session.selected.map(key => {
        const card = CARD_MAP.get(key);

        return card
          ? getImage(emojiURL(card.emoji))
          : null;
      })
    );

    for (let i = 0; i < MAX_CARDS; i++) {
      const key = session.selected[i];
      const card = CARD_MAP.get(key);

      await drawCardSlot(
        ctx,
        card,
        25 + i * (slotSize + gap),
        295,
        slotSize
      );
    }

    drawText(
      ctx,
      `Card Page: ${session.page + 1}/${Math.ceil(CARDS.length / CARDS_PER_PAGE)}`,
      25,
      410,
      23,
      COLORS.white
    );
  }

  if (session.phase === "battle") {
    drawHealthBar(
      ctx,
      "Your Health",
      session.heroHP,
      25,
      165,
      500,
      COLORS.green
    );

    drawHealthBar(
      ctx,
      villain.name,
      session.villainHP,
      575,
      165,
      500,
      COLORS.red
    );

    drawText(
      ctx,
      `Turn: ${session.turn}`,
      25,
      235,
      25,
      COLORS.yellow
    );

    let logY = 275;

    for (const log of session.logs.slice(-3)) {
      logY = drawWrappedText(
        ctx,
        log,
        25,
        logY,
        WIDTH - 50,
        23,
        27,
        COLORS.white
      );
    }

    drawText(
      ctx,
      "Select a superpower to continue.",
      25,
      425,
      23,
      COLORS.yellow
    );
  }

  if (
    session.phase === "victory" ||
    session.phase === "defeat" ||
    session.phase === "cancelled"
  ) {
    const won = session.phase === "victory";

    drawWrappedText(
      ctx,
      session.result ||
        (won
          ? `${villain.name} has been defeated!`
          : "The crime fighting session has ended."),
      25,
      185,
      WIDTH - 50,
      30,
      36,
      won ? COLORS.green : COLORS.red
    );

    drawText(
      ctx,
      `Turns Used: ${session.turn}`,
      25,
      290,
      25,
      COLORS.white
    );

    drawText(
      ctx,
      `Superpowers Used: ${session.usedCards.length}/5`,
      25,
      335,
      25,
      COLORS.white
    );
  }

  return canvas.toBuffer("image/png");
}

function createSelectionButtons(session) {
  const rows = [];

  const start =
    session.page * CARDS_PER_PAGE;

  const cards = CARDS.slice(
    start,
    start + CARDS_PER_PAGE
  );

  for (let i = 0; i < cards.length; i += 5) {
    const row = new ActionRowBuilder();

    for (const card of cards.slice(i, i + 5)) {
      const selected =
        session.selected.includes(card.key);

      row.addComponents(
        new ButtonBuilder()
          .setCustomId(
            `crime:select:${session.id}:${card.key}`
          )
          .setEmoji({
            id: card.emoji
          })
          .setStyle(
            selected
              ? ButtonStyle.Success
              : ButtonStyle.Secondary
          )
          .setDisabled(
            !selected &&
            session.selected.length >= MAX_CARDS
          )
      );
    }

    rows.push(row);
  }

  const totalPages = Math.ceil(
    CARDS.length / CARDS_PER_PAGE
  );

  rows.push(
    new ActionRowBuilder()
      .addComponents(
        new ButtonBuilder()
          .setCustomId(
            `crime:previous:${session.id}`
          )
          .setLabel("Previous")
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(session.page === 0),

        new ButtonBuilder()
          .setCustomId(
            `crime:next:${session.id}`
          )
          .setLabel("Next")
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(
            session.page >= totalPages - 1
          ),

        new ButtonBuilder()
          .setCustomId(
            `crime:reset:${session.id}`
          )
          .setLabel("Reset")
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(
            session.selected.length === 0
          ),

        new ButtonBuilder()
          .setCustomId(
            `crime:start:${session.id}`
          )
          .setLabel(
            `Fight (${session.selected.length}/5)`
          )
          .setStyle(ButtonStyle.Success)
          .setDisabled(
            session.selected.length !== MAX_CARDS
          ),

        new ButtonBuilder()
          .setCustomId(
            `crime:cancel:${session.id}`
          )
          .setLabel("Cancel")
          .setStyle(ButtonStyle.Danger)
      )
  );

  return rows;
}

function createBattleButtons(session) {
  const row = new ActionRowBuilder();

  for (const key of session.selected) {
    const card = CARD_MAP.get(key);

    if (!card) continue;

    row.addComponents(
      new ButtonBuilder()
        .setCustomId(
          `crime:attack:${session.id}:${key}`
        )
        .setEmoji({
          id: card.emoji
        })
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(
          session.usedCards.includes(key)
        )
    );
  }

  return [row];
}

function createResultButtons(session) {
  return [
    new ActionRowBuilder()
      .addComponents(
        new ButtonBuilder()
          .setCustomId(
            `crime:again:${session.id}`
          )
          .setLabel("Fight Another Crime")
          .setStyle(ButtonStyle.Success)
      )
  ];
}

async function buildPayload(session) {
  const buffer = await renderCanvas(session);

  const attachment = new AttachmentBuilder(
    buffer,
    {
      name: "crime.png"
    }
  );

  let color = 0x57F287;

  if (session.phase === "defeat") {
    color = 0xED4245;
  }

  if (session.phase === "cancelled") {
    color = 0x747F8D;
  }

  const embed = new EmbedBuilder()
    .setColor(color)
    .setTitle(
      `${session.username} is fighting a crime`
    )
    .setThumbnail(
      emojiURL(session.villain.emoji)
    )
    .setImage("attachment://crime.png");

  let components = [];

  if (session.phase === "selection") {
    components = createSelectionButtons(session);
  } else if (session.phase === "battle") {
    components = createBattleButtons(session);
  } else {
    components = createResultButtons(session);
  }

  return {
    embeds: [embed],
    attachments: [],
    files: [attachment],
    components,
    allowedMentions: {
      parse: []
    }
  };
}

const CARD_EFFECTS = {
  overcharge: {
    damage: 18,
    boost: 1.5
  },
  puddle: {
    damage: 8,
    wet: 3
  },
  enrage: {
    damage: 15,
    boost: 1.6
  },
  frozenmirror: {
    damage: 10,
    reflect: true
  },
  thunderstorm: {
    damage: 35
  },
  megawattpulse: {
    damage: 30,
    stun: 1
  },
  resuscitate: {
    damage: 0,
    heal: 45
  },
  banhammer: {
    damage: 40
  },
  crush: {
    damage: 32
  },
  gvirus: {
    damage: 15,
    poison: 3
  },
  shockingfist: {
    damage: 24,
    stun: 1
  },
  regeneration: {
    damage: 0,
    heal: 35,
    regeneration: 2
  },
  icebarrier: {
    damage: 0,
    shield: 2
  },
  frostbreath: {
    damage: 20,
    freeze: 1
  },
  deathray: {
    damage: 45
  },
  superstrength: {
    damage: 34
  },
  overheat: {
    damage: 25,
    burn: 2
  },
  iceshards: {
    damage: 30
  },
  alienegg: {
    damage: 18,
    poison: 3
  },
  superspeed: {
    damage: 20,
    dodge: true
  },
  flameon: {
    damage: 25,
    burn: 2
  },
  liquify: {
    damage: 28
  },
  ducttape: {
    damage: 5,
    stun: 1
  },
  incinerate: {
    damage: 40,
    burn: 2
  },
  heatvision: {
    damage: 32
  },
  luckyshot: {
    damage: 25,
    critical: true
  }
};

const VILLAIN_RULES = {
  genericthug: {
    health: 65,
    attack: 10,
    weaknesses: ["physical"],
    resistance: [],
    moves: [
      "Punch",
      "Kick",
      "Heavy Punch"
    ]
  },

  bigbertha: {
    health: 90,
    attack: 18,
    weaknesses: ["electric", "ice"],
    resistance: ["physical"],
    moves: [
      "Body Slam",
      "Ground Smash",
      "Heavy Strike"
    ]
  },

  firebug: {
    health: 85,
    attack: 18,
    weaknesses: ["water", "ice"],
    resistance: ["fire"],
    moves: [
      "Fireball",
      "Flame Burst",
      "Inferno"
    ]
  },

  drdestructo: {
    health: 100,
    attack: 24,
    weaknesses: ["electric"],
    resistance: ["physical"],
    moves: [
      "Laser Beam",
      "Destruction Ray",
      "Energy Blast"
    ]
  },

  everettkoop: {
    health: 85,
    attack: 17,
    weaknesses: ["fire", "physical"],
    resistance: ["toxic"],
    moves: [
      "Chemical Spray",
      "Toxic Injection",
      "Experimental Gas"
    ]
  },

  devilham: {
    health: 90,
    attack: 20,
    weaknesses: ["ice", "water"],
    resistance: ["fire"],
    moves: [
      "Hellfire",
      "Flaming Strike",
      "Burning Charge"
    ]
  },

  professorpummel: {
    health: 100,
    attack: 23,
    weaknesses: ["electric", "toxic"],
    resistance: ["physical"],
    moves: [
      "Power Punch",
      "Mechanical Smash",
      "Shockwave"
    ]
  },

  pinefresh: {
    health: 85,
    attack: 17,
    weaknesses: ["fire"],
    resistance: ["toxic", "water"],
    moves: [
      "Vine Whip",
      "Root Trap",
      "Thorn Strike"
    ]
  },

  bunnybarko: {
    health: 70,
    attack: 14,
    weaknesses: ["ice", "electric"],
    resistance: [],
    moves: [
      "Rapid Kick",
      "Jump Attack",
      "Bunny Charge"
    ]
  },

  hrgeiger: {
    health: 100,
    attack: 24,
    weaknesses: ["ice", "energy"],
    resistance: ["toxic"],
    moves: [
      "Radiation Blast",
      "Mutant Strike",
      "Radioactive Pulse"
    ]
  },

  shockinator: {
    health: 100,
    attack: 23,
    weaknesses: ["physical", "ice"],
    resistance: ["electric"],
    moves: [
      "Electric Shock",
      "Thunder Strike",
      "High Voltage"
    ]
  },

  jimmysnow: {
    health: 90,
    attack: 19,
    weaknesses: ["fire"],
    resistance: ["ice"],
    moves: [
      "Snowball Barrage",
      "Frozen Strike",
      "Blizzard"
    ]
  },

  paddyomalice: {
    health: 85,
    attack: 19,
    weaknesses: ["toxic", "electric"],
    resistance: [],
    moves: [
      "Lucky Strike",
      "Golden Punch",
      "Cursed Coin"
    ]
  },

  dragonhand: {
    health: 100,
    attack: 25,
    weaknesses: ["ice", "water"],
    resistance: ["fire"],
    moves: [
      "Dragon Punch",
      "Flaming Claw",
      "Dragon Fury"
    ]
  },

  msterry: {
    health: 100,
    attack: 22,
    weaknesses: ["energy", "electric"],
    resistance: ["physical"],
    moves: [
      "Shadow Strike",
      "Illusion",
      "Mystery Blast"
    ]
  },

  elpeligro: {
    health: 90,
    attack: 21,
    weaknesses: ["ice", "electric"],
    resistance: ["physical"],
    moves: [
      "Wrestling Slam",
      "Power Kick",
      "Elbow Strike"
    ]
  },

  almightyseth: {
    health: 100,
    attack: 27,
    weaknesses: ["toxic", "energy"],
    resistance: ["physical"],
    moves: [
      "Divine Strike",
      "Almighty Smash",
      "Power Blast"
    ]
  },

  harvester: {
    health: 100,
    attack: 24,
    weaknesses: ["fire", "electric"],
    resistance: ["toxic"],
    moves: [
      "Harvest Strike",
      "Mechanical Slash",
      "Heavy Swing"
    ]
  }
};

function clamp(value, min, max) {
  return Math.max(
    min,
    Math.min(max, value)
  );
}

function randomInt(min, max) {
  return Math.floor(
    Math.random() * (max - min + 1)
  ) + min;
}

function addLog(session, text) {
  session.logs.push(text);

  if (session.logs.length > 20) {
    session.logs.shift();
  }
}

function getVillainRules(session) {
  return VILLAIN_RULES[
    session.villain.key
  ] || {
    health: 90,
    attack: 18,
    weaknesses: [],
    resistance: [],
    moves: ["Attack"]
  };
}

function startBattle(session) {
  const rules = getVillainRules(session);

  session.phase = "battle";
  session.turn = 0;
  session.heroHP = 100;
  session.villainHP = rules.health;
  session.usedCards = [];
  session.logs = [];

  session.effects = {
    boost: 1,
    shield: 0,
    stun: 0,
    freeze: 0,
    wet: 0,
    burn: 0,
    poison: 0,
    regeneration: 0,
    reflect: false,
    dodge: false
  };

  addLog(
    session,
    `You encountered ${session.villain.name}!`
  );

  addLog(
    session,
    "Choose your first superpower."
  );

  touchSession(session);
}

function applyCard(session, card) {
  const effect = CARD_EFFECTS[card.key];

  if (!effect) {
    throw new Error(
      `Unknown card effect: ${card.key}`
    );
  }

  const rules = getVillainRules(session);
  const effects = session.effects;

  let damage = effect.damage || 0;

  addLog(
    session,
    `You used ${card.name}!`
  );

  if (damage > 0) {
    if (rules.weaknesses.includes(card.type)) {
      damage *= 1.5;

      addLog(
        session,
        "It was super effective!"
      );
    }

    if (rules.resistance.includes(card.type)) {
      damage *= 0.5;

      addLog(
        session,
        `${session.villain.name} resisted the attack.`
      );
    }

    if (
      effects.wet > 0 &&
      card.type === "electric"
    ) {
      damage *= 1.6;

      addLog(
        session,
        "The electric attack was amplified by water!"
      );
    }

    if (effects.boost > 1) {
      damage *= effects.boost;
      effects.boost = 1;

      addLog(
        session,
        "Your superpower was amplified!"
      );
    }

    if (effect.critical) {
      if (Math.random() < 0.4) {
        damage *= 2;

        addLog(
          session,
          "Critical hit!"
        );
      }
    }

    damage = Math.max(
      1,
      Math.round(
        damage * randomInt(90, 110) / 100
      )
    );

    session.villainHP = clamp(
      session.villainHP - damage,
      0,
      100
    );

    addLog(
      session,
      `${session.villain.name} took ${damage} damage.`
    );
  }

  if (effect.heal) {
    const before = session.heroHP;

    session.heroHP = clamp(
      session.heroHP + effect.heal,
      0,
      100
    );

    addLog(
      session,
      `You recovered ${session.heroHP - before} health.`
    );
  }

  if (effect.boost) {
    effects.boost = Math.max(
      effects.boost,
      effect.boost
    );
  }

  if (effect.shield) {
    effects.shield = Math.max(
      effects.shield,
      effect.shield
    );

    addLog(
      session,
      "A protective barrier surrounds you."
    );
  }

  if (effect.stun) {
    effects.stun = Math.max(
      effects.stun,
      effect.stun
    );

    addLog(
      session,
      `${session.villain.name} was stunned!`
    );
  }

  if (effect.freeze) {
    effects.freeze = Math.max(
      effects.freeze,
      effect.freeze
    );

    addLog(
      session,
      `${session.villain.name} was frozen!`
    );
  }

  if (effect.wet) {
    effects.wet = Math.max(
      effects.wet,
      effect.wet
    );

    addLog(
      session,
      `${session.villain.name} is soaked.`
    );
  }

  if (effect.burn) {
    effects.burn = Math.max(
      effects.burn,
      effect.burn
    );
  }

  if (effect.poison) {
    effects.poison = Math.max(
      effects.poison,
      effect.poison
    );
  }

  if (effect.regeneration) {
    effects.regeneration = Math.max(
      effects.regeneration,
      effect.regeneration
    );
  }

  if (effect.reflect) {
    effects.reflect = true;

    addLog(
      session,
      "The next enemy attack will be reflected."
    );
  }

  if (effect.dodge) {
    effects.dodge = true;

    addLog(
      session,
      "You are ready to dodge the next attack."
    );
  }
}

function applyStatusEffects(session) {
  const effects = session.effects;

  if (effects.burn > 0) {
    const damage = 8;

    session.villainHP = clamp(
      session.villainHP - damage,
      0,
      100
    );

    effects.burn--;

    addLog(
      session,
      `${session.villain.name} took ${damage} burn damage.`
    );
  }

  if (effects.poison > 0) {
    const damage = 7;

    session.villainHP = clamp(
      session.villainHP - damage,
      0,
      100
    );

    effects.poison--;

    addLog(
      session,
      `${session.villain.name} took ${damage} poison damage.`
    );
  }

  if (effects.regeneration > 0) {
    const before = session.heroHP;

    session.heroHP = clamp(
      session.heroHP + 10,
      0,
      100
    );

    effects.regeneration--;

    if (session.heroHP > before) {
      addLog(
        session,
        `Regeneration restored ${session.heroHP - before} health.`
      );
    }
  }

  if (effects.wet > 0) {
    effects.wet--;
  }
}

function villainAttack(session) {
  const rules = getVillainRules(session);
  const effects = session.effects;

  if (session.villainHP <= 0) {
    return;
  }

  if (effects.stun > 0) {
    effects.stun--;

    addLog(
      session,
      `${session.villain.name} is stunned and cannot attack.`
    );

    return;
  }

  if (effects.freeze > 0) {
    effects.freeze--;

    addLog(
      session,
      `${session.villain.name} is frozen and cannot attack.`
    );

    return;
  }

  const move = randomItem(rules.moves);

  let damage = randomInt(
    Math.max(1, rules.attack - 5),
    rules.attack + 5
  );

  addLog(
    session,
    `${session.villain.name} used ${move}!`
  );

  if (effects.dodge) {
    effects.dodge = false;

    addLog(
      session,
      "You dodged the attack!"
    );

    return;
  }

  if (effects.reflect) {
    effects.reflect = false;

    session.villainHP = clamp(
      session.villainHP - damage,
      0,
      100
    );

    addLog(
      session,
      `You reflected ${damage} damage!`
    );

    return;
  }

  if (effects.shield > 0) {
    effects.shield--;

    damage = Math.round(
      damage * 0.35
    );

    addLog(
      session,
      "Your barrier reduced the damage."
    );
  }

  session.heroHP = clamp(
    session.heroHP - damage,
    0,
    100
  );

  addLog(
    session,
    `You took ${damage} damage.`
  );
}

function finishBattle(session, won, reason) {
  session.phase = won
    ? "victory"
    : "defeat";

  session.result = reason || (
    won
      ? `You successfully defeated ${session.villain.name} and stopped the crime!`
      : `${session.villain.name} escaped. You failed to stop the crime.`
  );

  touchSession(session);
}

function checkBattleResult(session) {
  if (session.villainHP <= 0) {
    finishBattle(
      session,
      true,
      `${session.villain.name} has been defeated! The crime has been stopped.`
    );

    return true;
  }

  if (session.heroHP <= 0) {
    finishBattle(
      session,
      false,
      `You were defeated by ${session.villain.name}.`
    );

    return true;
  }

  if (
    session.usedCards.length >= MAX_CARDS
  ) {
    finishBattle(
      session,
      false,
      `You ran out of superpowers! ${session.villain.name} escaped.`
    );

    return true;
  }

  return false;
}

function performTurn(session, cardKey) {
  if (session.phase !== "battle") {
    return false;
  }

  if (!session.selected.includes(cardKey)) {
    return false;
  }

  if (session.usedCards.includes(cardKey)) {
    return false;
  }

  const card = CARD_MAP.get(cardKey);

  if (!card) {
    return false;
  }

  session.turn++;
  session.usedCards.push(cardKey);

  applyCard(session, card);
  applyStatusEffects(session);

  if (session.villainHP <= 0) {
    finishBattle(session, true);
    return true;
  }

  villainAttack(session);
  checkBattleResult(session);

  touchSession(session);

  return true;
}

function findVillain(value) {
  if (!value) {
    return randomItem(VILLAINS);
  }

  const normalized = String(value)
    .trim()
    .toLowerCase();

  return VILLAINS.find(villain =>
    villain.key === normalized ||
    villain.name.toLowerCase() === normalized
  ) || null;
}

async function autocomplete(interaction) {
  const focused = interaction.options
    .getFocused()
    .toLowerCase()
    .trim();

  const choices = VILLAINS
    .filter(villain =>
      villain.name
        .toLowerCase()
        .includes(focused)
    )
    .sort((a, b) =>
      a.name.localeCompare(b.name)
    )
    .slice(0, 25)
    .map(villain => ({
      name: villain.name,
      value: villain.key
    }));

  return interaction.respond(choices);
}

async function getSessionMessage(
  interaction,
  session
) {
  if (
    !session.channelId ||
    !session.messageId
  ) {
    return null;
  }

  try {
    const channel =
      await interaction.client.channels.fetch(
        session.channelId
      );

    if (!channel?.isTextBased()) {
      return null;
    }

    return await channel.messages.fetch(
      session.messageId
    );
  } catch (error) {
    if (
      error.code === 10008 ||
      error.code === 10003
    ) {
      return null;
    }

    throw error;
  }
}

async function execute(interaction) {
  if (!interaction.guildId) {
    return interaction.reply({
      content: "This command can only be used in a server.",
      ephemeral: true
    });
  }

  const userId = interaction.user.id;

  await interaction.deferReply();

  let session;

  try {
    const existing = sessions.get(userId);

    if (existing?.busy) {
      return interaction.editReply({
        content: "Your crime fighting session is currently updating."
      });
    }

    if (isActive(existing)) {
      const message = await getSessionMessage(
        interaction,
        existing
      );

      if (message) {
        return interaction.editReply({
          content:
            `You already have an active crime fighting session.\n${message.url}`
        });
      }

      if (sessions.get(userId) === existing) {
        sessions.delete(userId);
      }
    }

    const selectedCriminal =
      interaction.options.getString(
        "criminal"
      );

    const villain = findVillain(
      selectedCriminal
    );

    if (!villain) {
      return interaction.editReply({
        content: "Invalid criminal selected. Please select a criminal from the list."
      });
    }

    const current = sessions.get(userId);

    if (current?.busy || isActive(current)) {
      return interaction.editReply({
        content: "You already have an active crime fighting session."
      });
    }

    session = createSession(
      interaction,
      villain
    );

    session.busy = true;

    sessions.set(userId, session);

    const payload = await buildPayload(
      session
    );

    const message =
      await interaction.editReply(payload);

    session.messageId = message.id;
    session.channelId = message.channelId;

    touchSession(session);

  } catch (error) {
    console.error("[CRIME EXECUTE]", error);

    if (
      session &&
      sessions.get(userId) === session
    ) {
      sessions.delete(userId);
    }

    await interaction.editReply({
      content: "Unable to start crime fighting. Please try again.",
      embeds: [],
      components: [],
      attachments: []
    }).catch(() => {});

  } finally {
    if (session) {
      session.busy = false;
    }
  }
}

async function handleButton(interaction) {
  if (!interaction.isButton()) {
    return;
  }

  if (
    !interaction.customId.startsWith("crime:")
  ) {
    return;
  }

  const parts =
    interaction.customId.split(":");

  const action = parts[1];
  const sessionId = parts[2];
  const cardKey = parts[3];

  const userId = interaction.user.id;
  const session = sessions.get(userId);

  if (
    !session ||
    session.id !== sessionId ||
    session.guildId !== interaction.guildId ||
    session.messageId !== interaction.message.id
  ) {
    return interaction.reply({
      content: "This is not your crime fighting session, or the session has expired.",
      ephemeral: true
    });
  }

  if (
    Date.now() - session.updatedAt >
    SESSION_TIMEOUT
  ) {
    sessions.delete(userId);

    return interaction.reply({
      content: "This crime fighting session has expired. Use /crime to start again.",
      ephemeral: true
    });
  }

  if (session.busy) {
    return interaction.reply({
      content: "Please wait for your previous action to finish.",
      ephemeral: true
    });
  }

  session.busy = true;

  let nextSession = null;

  try {
    await interaction.deferUpdate();

    if (action === "again") {
      if (isActive(session)) {
        return interaction.followUp({
          content: "Finish your current crime first.",
          ephemeral: true
        });
      }

      nextSession = createSession(
        interaction,
        randomItem(VILLAINS)
      );

      nextSession.busy = true;
      nextSession.messageId =
        interaction.message.id;

      nextSession.channelId =
        interaction.channelId;

      sessions.set(
        userId,
        nextSession
      );

      const payload = await buildPayload(
        nextSession
      );

      await interaction.editReply(payload);

      touchSession(nextSession);

      return;
    }

    if (action === "select") {
      if (session.phase !== "selection") {
        return;
      }

      if (!CARD_MAP.has(cardKey)) {
        return;
      }

      const index =
        session.selected.indexOf(cardKey);

      if (index !== -1) {
        session.selected.splice(index, 1);

      } else if (
        session.selected.length < MAX_CARDS
      ) {
        session.selected.push(cardKey);
      }
    }

    else if (action === "previous") {
      if (session.phase !== "selection") {
        return;
      }

      session.page = Math.max(
        0,
        session.page - 1
      );
    }

    else if (action === "next") {
      if (session.phase !== "selection") {
        return;
      }

      const maxPage = Math.ceil(
        CARDS.length / CARDS_PER_PAGE
      ) - 1;

      session.page = Math.min(
        maxPage,
        session.page + 1
      );
    }

    else if (action === "reset") {
      if (session.phase !== "selection") {
        return;
      }

      session.selected = [];
    }

    else if (action === "start") {
      if (session.phase !== "selection") {
        return;
      }

      if (
        session.selected.length !== MAX_CARDS
      ) {
        return interaction.followUp({
          content: "Select exactly 5 superpowers before fighting.",
          ephemeral: true
        });
      }

      startBattle(session);
    }

    else if (action === "attack") {
      if (session.phase !== "battle") {
        return;
      }

      const success = performTurn(
        session,
        cardKey
      );

      if (!success) {
        return interaction.followUp({
          content: "This superpower cannot be used.",
          ephemeral: true
        });
      }
    }

    else if (action === "cancel") {
      if (session.phase !== "selection") {
        return;
      }

      session.phase = "cancelled";

      session.result =
        "You cancelled the crime fighting session.";
    }

    else {
      return;
    }

    touchSession(session);

    const payload = await buildPayload(
      session
    );

    await interaction.editReply(payload);

  } catch (error) {
    console.error("[CRIME BUTTON]", error);

    if (
      nextSession &&
      sessions.get(userId) === nextSession
    ) {
      sessions.set(userId, session);
    }

    if (
      interaction.deferred ||
      interaction.replied
    ) {
      await interaction.followUp({
        content: "Something went wrong while updating the crime. Please try again.",
        ephemeral: true
      }).catch(() => {});

    } else {
      await interaction.reply({
        content: "Unable to process this action.",
        ephemeral: true
      }).catch(() => {});
    }

  } finally {
    session.busy = false;

    if (nextSession) {
      nextSession.busy = false;
    }
  }
}

async function handleMessageDelete(message) {
  if (!message?.id) {
    return;
  }

  for (const [userId, session] of sessions) {
    if (session.messageId === message.id) {
      sessions.delete(userId);
    }
  }
}

async function handleMessageDeleteBulk(messages) {
  for (const message of messages.values()) {
    await handleMessageDelete(message);
  }
}

function isCrimeActive(guildId, userId) {
  const session = sessions.get(userId);

  return Boolean(
    session &&
    session.guildId === guildId &&
    isActive(session)
  );
}

let started = false;
let cleanupTimer = null;

function start() {
  if (started) {
    return;
  }

  started = true;

  cleanupTimer = setInterval(() => {
    const now = Date.now();

    for (const [userId, session] of sessions) {
      if (
        !session.busy &&
        now - session.updatedAt >
        SESSION_TIMEOUT
      ) {
        sessions.delete(userId);
      }
    }
  }, 60 * 1000);

  cleanupTimer.unref?.();

  const sources = [
    BACKGROUND_PATH,
    ...CARDS.map(card =>
      emojiURL(card.emoji)
    )
  ].filter(Boolean);

  Promise.allSettled(
    sources.map(source =>
      getImage(source)
    )
  ).then(() => {
    console.log(
      "[CRIME] Image preloading completed."
    );
  });

  console.log(
    `[CRIME] Loaded ${VILLAINS.length} criminals and ${CARDS.length} superpowers.`
  );
}

module.exports = {
  start,
  execute,
  autocomplete,
  handleButton,
  handleMessageDelete,
  handleMessageDeleteBulk,
  isCrimeActive,
  CARDS,
  VILLAINS
};
