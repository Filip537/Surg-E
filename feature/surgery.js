const {
  EmbedBuilder,
  AttachmentBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require("discord.js");

const fs = require("fs");
const path = require("path");
const sharp = require("sharp");
const { randomUUID } = require("crypto");

// ==========================================
// CONFIGURATION
// ==========================================

const CONFIG = {
  surgeonSkill: 100,
  baseSkillFail: 0.05,
  sessionTimeout: 15 * 60 * 1000,
  specialConditionChance: 0.15
};

const MALADY_FILE = path.join(
  __dirname,
  "maladies.json"
);

const FIST_FILE = path.join(
  __dirname,
  "..",
  "images",
  "fist.png"
);

const WEATHER_FILE = path.join(
  __dirname,
  "..",
  "images",
  "snowy.jpeg"
);

let weatherBase64 = null;

function getWeatherBackground() {
  if (!weatherBase64 && fs.existsSync(WEATHER_FILE)) {
    weatherBase64 = fs
      .readFileSync(WEATHER_FILE)
      .toString("base64");
  }

  return weatherBase64;
}

const sessions = new Map();
const publicPanels = new Map();
const pendingSurgeries = new Map();
let maladies = {};
let started = false;

// ==========================================
// SURGICAL TOOL EMOJIS
// ==========================================

const EMOJIS = {
  mandarin: "1578313309256425554",
  antiseptic: "1578253366834761849",
  scalpel: "1578253369921896529",
  fix: "1578253364142153728",
  labkit: "1578253333884571719",
  antibiotics: "1578253330508152862",
  splint: "1578253374376255608",
  clamp: "1578253355468464128",
  sponge: "1578253358295290046",
  transfusion: "1578253361411657808",
  anesthetic: "1578253311021162626",
  defibrillator: "1578253340888932362",
  pins: "1578253352435974175",
  stitches: "1578253347167801475",
  ultrasound: "1578253336879038624"
};

const COLORS = {
  white: "#F5F5ED",
  green: "#80EF48",
  yellow: "#F2D58B",
  red: "#FF7777",
  blue: "#BDE5F5",
  background: "#245F7B",
  border: "#9DCAD8"
};

// ==========================================
// NORMAL DIAGNOSES
// ==========================================

const NORMAL_DIAGNOSES = [
  {
    name: "Broken Arm",
    cuts: 0,
    broken: 1,
    bleeding: 1,
    type: "bones"
  },
  {
    name: "Broken Leg",
    cuts: 1,
    broken: 1,
    shattered: 1,
    bleeding: 1,
    type: "bones"
  },
  {
    name: "Bird Flu",
    cuts: 0,
    temp: 103,
    fever: 0.5,
    visibility: 40,
    type: "flu"
  },
  {
    name: "Turtle Flu",
    cuts: 0,
    temp: 101,
    fever: 0.9,
    visibility: 40,
    type: "flu"
  },
  {
    name: "Monkey Flu",
    cuts: 0,
    temp: 105,
    fever: 0.9,
    type: "flu"
  },
  {
    name: "Nose Job",
    cuts: 1,
    known: true
  },
  {
    name: "Lung Tumor",
    cuts: 1
  },
  {
    name: "Heart Attack",
    cuts: 2
  },
  {
    name: "Brain Tumor",
    cuts: 5
  },
  {
    name: "Liver Infection",
    cuts: 2,
    temp: 103,
    fever: 0.5,
    dirt: 2
  },
  {
    name: "Kidney Failure",
    cuts: 1,
    temp: 101,
    fever: 0.5,
    dirt: 2
  },
  {
    name: "Appendicitis",
    cuts: 3,
    temp: 101,
    fever: 0.9,
    dirt: 3
  },
  {
    name: "Swallowed a World Lock",
    cuts: 2,
    temp: 101,
    fever: 0.9,
    dirt: 2,
    visibility: 40
  },
  {
    name: "Herniated Disc",
    cuts: 3,
    temp: 100
  },
  {
    name: "Broken Everything",
    cuts: 2,
    shattered: 4,
    bleeding: 1,
    dirt: 3,
    visibility: 40
  },
  {
    name: "Serious Head Injury",
    cuts: 1,
    blood: 45,
    bleeding: 3,
    dirt: 3,
    visibility: 40
  },
  {
    name: "Serious Trauma",
    cuts: 2,
    broken: 2,
    shattered: 1,
    bleeding: 2,
    dirt: 3,
    visibility: 40
  },
  {
    name: "Massive Trauma",
    cuts: 3,
    blood: 75,
    broken: 3,
    shattered: 2,
    bleeding: 3,
    dirt: 3,
    visibility: 40
  },
  {
    name: "Systemic Collapse (Challenging)",
  cuts: 7,
  blood: 65,
  broken: 4,
  shattered: 3,
  bleeding: 3,
  temp: 106,
  fever: 1.2,
  dirt: 3,
  visibility: 30,
  heartRisk: 0.10,
  condition: "Antibiotic Resistant",
  challenging: true
}
];

// ==========================================
// MALADY DIAGNOSES
// ==========================================

const MALADY_DIAGNOSES = [
  {
    name: "Torn Punching Muscle",
    cuts: 1
  },
  {
    name: "Gem Cuts",
    cuts: 2,
    bleeding: 1
  },
  {
    name: "Broken Heart",
    cuts: 2,
    shattered: 2,
    temp: 105,
    fever: 0.9,
    heartRisk: 0.09
  },
  {
    name: "Grumbleteeth",
    cuts: 1,
    shattered: 1,
    temp: 103,
    fever: 0.3,
    visibility: 40
  },
  {
    name: "Chicken Feet",
    cuts: 2,
    shattered: 2,
    temp: 101,
    fever: 0.9,
    dirt: 3
  },
  {
    name: "Chaos Infection",
    cuts: 3,
    broken: 2,
    bleeding: 2,
    temp: 105,
    fever: 0.9,
    visibility: 40
  },
  {
    name: "Lupus",
    cuts: 3,
    blood: 45,
    temp: 100,
    fever: 0.9,
    bleeding: 1
  },
  {
    name: "Brainworms",
    cuts: 2,
    shattered: 1,
    temp: 103,
    fever: 0.5,
    bleeding: 2,
    visibility: 40
  },
  {
    name: "Moldy Guts",
    cuts: 2,
    shattered: 1,
    temp: 103,
    fever: 0.5,
    dirt: 3,
    visibility: 40
  },
  {
    name: "Ecto-Bones",
    cuts: 0,
    broken: 6,
    shattered: 2,
    visibility: 40,
    type: "bones"
  },
  {
    name: "Fatty-Liver",
    cuts: 3,
    temp: 103,
    fever: 0.9,
    heartRisk: 0.08
  }
].map(d => ({
  ...d,
  isMalady: true
}));

const CUSTOM_DIAGNOSES = [
  {
  name: "Mandarin’s Curse (Server Exclusive)",
  cuts: 4,
  blood: 70,
  broken: 2,
  shattered: 1,
  bleeding: 2,
  temp: 104,
  fever: 0.6,
  dirt: 2,
  visibility: 45,
  heartRisk: 0.04,
  difficulty: 3,
  challenging: false
},
  {
    name: "Dizzy Brain (Customs)",
    cuts: 1,
    blood: 100,
    temp: 100,
    fever: 0.2,
    visibility: 80,
    difficulty: 1
  },
  {
    name: "Frozen Bones (Customs)",
    cuts: 2,
    blood: 100,
    broken: 3,
    shattered: 2,
    temp: 98.6,
    visibility: 60,
    difficulty: 2
  },
  {
    name: "Toxic Blood (Customs)",
    cuts: 4,
    blood: 50,
    bleeding: 3,
    temp: 105,
    fever: 0.9,
    dirt: 2,
    visibility: 40,
    heartRisk: 0.05,
    difficulty: 3
  },
  {
    name: "Cursed Soul (Customs)",
    cuts: 6,
    blood: 40,
    broken: 2,
    shattered: 4,
    bleeding: 3,
    temp: 107,
    fever: 1.2,
    dirt: 3,
    visibility: 30,
    heartRisk: 0.15,
    condition: "Antibiotic Resistant",
    difficulty: 4,
    challenging: true
  },

  {
    name: "Clouded Vision (Customs)",
  cuts: 1,
  visibility: 0,
  difficulty: 1,
  description: "The operation site is completely obscured."
},
{
  name: "Rubber Spine (Customs)",
  cuts: 1,
  broken: 1,
  difficulty: 1,
  description: "The patient's spine has become unusually flexible."
},
{
  name: "Sleeping Nerves (Customs)",
  cuts: 1,
  condition: "Hyperactive",
  difficulty: 1,
  description: "The patient's nervous system is unusually active."
},
{
  name: "Crystal Rash (Customs)",
  cuts: 1,
  dirt: 3,
  difficulty: 1,
  description: "Crystalline particles have contaminated the skin."
},
{
  name: "Leaky Veins (Customs)",
  cuts: 1,
  bleeding: 2,
  blood: 85,
  difficulty: 1,
  description: "Several small blood vessels are leaking."
},
{
  name: "Bubble Lung (Customs)",
  cuts: 2,
  difficulty: 1,
  description: "An unusual air pocket has formed inside the lung."
},
{
  name: "Sticky Bones (Customs)",
  cuts: 0,
  broken: 2,
  type: "bones",
  difficulty: 1,
  description: "The patient's bones have fused incorrectly."
},
{
  name: "Sugar Fever (Customs)",
  cuts: 0,
  temp: 103,
  fever: 0.4,
  type: "flu",
  difficulty: 1,
  description: "A strange sugary infection is raising body temperature."
},
{
  name: "Paper Skin (Customs)",
  cuts: 1,
  bleeding: 1,
  difficulty: 1,
  description: "The patient's skin tears unusually easily."
},
{
  name: "Twisted Thumb (Customs)",
  cuts: 1,
  shattered: 1,
  difficulty: 1,
  description: "A small but complicated fracture requires treatment."
},

  {
  name: "Phantom Fever (Customs)",
  cuts: 1,
  temp: 104,
  fever: 0.5,
  mechanic: "relapse",
  difficulty: 2,
  maxTurns: 24,
  description: "The patient's fever repeatedly returns."
},
{
  name: "Glass Skeleton (Customs)",
  cuts: 2,
  shattered: 1,
  mechanic: "fragile",
  difficulty: 2,
  description: "The patient's bones fracture under surgical pressure."
},
{
  name: "Midnight Blindness (Customs)",
  cuts: 2,
  visibility: 30,
  mechanic: "blind",
  difficulty: 2,
  description: "Visibility periodically deteriorates."
},
{
  name: "Restless Spirit (Customs)",
  cuts: 2,
  mechanic: "restless",
  difficulty: 2,
  description: "The patient struggles to remain unconscious."
},
{
  name: "Crimson Leak (Customs)",
  cuts: 2,
  blood: 65,
  bleeding: 1,
  mechanic: "hemorrhage",
  difficulty: 2,
  description: "Hidden internal bleeding causes sudden blood loss."
},
{
  name: "Rotten Tissue (Customs)",
  cuts: 2,
  dirt: 2,
  temp: 102,
  fever: 0.3,
  mechanic: "contamination",
  difficulty: 2,
  description: "Damaged tissue contaminates new incisions."
},
{
  name: "Echo Heart (Customs)",
  cuts: 1,
  heartRisk: 0.04,
  mechanic: "cardiac",
  difficulty: 2,
  description: "The patient's heartbeat is dangerously irregular."
},
{
  name: "Reversed Healing (Customs)",
  cuts: 2,
  bleeding: 1,
  mechanic: "reopen",
  difficulty: 2,
  description: "Damaged vessels repeatedly reopen."
},
{
  name: "Corrupted Cells (Customs)",
  cuts: 2,
  temp: 104,
  fever: 0.5,
  mechanic: "rebound",
  difficulty: 2,
  description: "The infection responds unpredictably to antibiotics."
},
{
  name: "Static Shock (Customs)",
  cuts: 2,
  blood: 80,
  visibility: 60,
  mechanic: "shock",
  difficulty: 2,
  description: "Periodic shocks destabilize the patient."
},
  {
  name: "Scarlet Collapse (Customs)",
  cuts: 2,
  blood: 35,
  bleeding: 2,
  mechanic: "hemorrhage",
  maxTurns: 24,
  difficulty: 3,
  description: "Critical blood loss requires immediate attention."
},
{
  name: "Obsidian Bones (Customs)",
  cuts: 2,
  broken: 2,
  shattered: 2,
  mechanic: "fragile",
  maxTurns: 30,
  difficulty: 3,
  description: "Brittle obsidian-like bones fracture during treatment."
},
{
  name: "Silent Cardiac Arrest (Customs)",
  cuts: 1,
  heartStopped: true,
  blood: 60,
  mechanic: "cardiac",
  maxTurns: 18,
  difficulty: 3,
  description: "The patient appears motionless and unresponsive."
},
{
  name: "Nightmare Syndrome (Customs)",
  cuts: 3,
  condition: "Hyperactive",
  mechanic: "restless",
  maxTurns: 28,
  difficulty: 3,
  description: "The patient is experiencing violent resistance to sedation."
},
{
  name: "Blackout Infection (Customs)",
  cuts: 2,
  temp: 105,
  fever: 0.6,
  visibility: 0,
  mechanic: "blind",
  maxTurns: 28,
  difficulty: 3,
  description: "A spreading infection repeatedly obscures the operation site."
},
{
  name: "Necrotic Bloom (Customs)",
  cuts: 3,
  dirt: 3,
  temp: 105,
  fever: 0.6,
  mechanic: "contamination",
  maxTurns: 30,
  difficulty: 3,
  description: "An aggressive growth contaminates exposed tissue."
},
{
  name: "Cracked Core (Customs)",
  cuts: 2,
  blood: 55,
  broken: 2,
  mechanic: "shock",
  maxTurns: 24,
  difficulty: 3,
  description: "Internal damage causes recurring shock."
},
{
  name: "Recurrent Plague (Customs)",
  cuts: 2,
  temp: 106,
  fever: 0.8,
  condition: "Antibiotic Resistant",
  mechanic: "relapse",
  maxTurns: 30,
  difficulty: 3,
  description: "A persistent infection repeatedly returns after treatment."
},
{
  name: "Ruptured Vessel (Customs)",
  cuts: 3,
  startingIncisions: 1,
  blood: 65,
  bleeding: 2,
  mechanic: "reopen",
  maxTurns: 26,
  difficulty: 3,
  description: "The patient arrives with an existing open wound."
},
{
  name: "Mutating Virus (Customs)",
  cuts: 1,
  temp: 106,
  fever: 0.9,
  mechanic: "rebound",
  maxTurns: 22,
  difficulty: 3,
  description: "The virus changes its response to treatment."
},
  {
  name: "Last Heartbeat (Customs)",
  cuts: 1,
  heartStopped: true,
  blood: 45,
  maxTurns: 12,
  mechanic: "cardiac",
  difficulty: 4,
  challenging: true,
  description: "The patient has very little time remaining."
},
{
  name: "False Recovery (Customs)",
  cuts: 1,
  temp: 104,
  fever: 0.6,
  mechanic: "relapse",
  maxTurns: 14,
  difficulty: 4,
  challenging: true,
  description: "The patient's condition may appear to improve temporarily."
},
{
  name: "Vanishing Pulse (Customs)",
  cuts: 1,
  blood: 30,
  bleeding: 2,
  mechanic: "hemorrhage",
  maxTurns: 14,
  difficulty: 4,
  challenging: true,
  description: "The patient's pulse is fading rapidly."
},
{
  name: "Shattered Silence (Customs)",
  cuts: 1,
  shattered: 2,
  visibility: 40,
  maxTurns: 17,
  difficulty: 4,
  challenging: true,
  description: "Hidden fractures must be identified and repaired quickly."
},
{
  name: "The Blind Surgeon (Customs)",
  cuts: 1,
  visibility: 0,
  mechanic: "blind",
  maxTurns: 12,
  difficulty: 4,
  challenging: true,
  description: "The operation site repeatedly disappears from view."
},
{
  name: "Sleepless Curse (Customs)",
  cuts: 2,
  condition: "Hyperactive",
  mechanic: "restless",
  maxTurns: 16,
  difficulty: 4,
  challenging: true,
  description: "The patient refuses to remain unconscious."
},
{
  name: "Terminal Contamination (Customs)",
  cuts: 1,
  dirt: 3,
  temp: 105,
  fever: 0.5,
  mechanic: "contamination",
  maxTurns: 15,
  difficulty: 4,
  challenging: true,
  description: "Every incision risks further contamination."
},
{
  name: "Emergency Awakening (Customs)",
  cuts: 2,
  startingIncisions: 1,
  blood: 65,
  bleeding: 1,
  mechanic: "restless",
  maxTurns: 14,
  difficulty: 4,
  challenging: true,
  description: "The patient arrives awake with an unfinished operation."
},
{
  name: "Zero Hour (Customs)",
  cuts: 1,
  temp: 107,
  fever: 0.5,
  maxTurns: 12,
  difficulty: 4,
  challenging: true,
  description: "A critical infection leaves almost no room for mistakes."
},
{
  name: "Paradox Syndrome (Customs)",
  cuts: 1,
  blood: 50,
  visibility: 40,
  mechanic: "shock",
  maxTurns: 13,
  difficulty: 4,
  challenging: true,
  description: "Several symptoms contradict the patient's apparent stability."
}
].map(d => ({
  ...d,
  custom: true,
  isMalady: true
}));

const DIAGNOSES = [
  ...CUSTOM_DIAGNOSES,
  ...NORMAL_DIAGNOSES,
  ...MALADY_DIAGNOSES
];

const CONDITIONS = [
  "Tough Skin",
  "Antibiotic Resistant",
  "Absolutely Filthy",
  "Hyperactive",
  "Hemophiliac"
];

// ==========================================
// UTILITIES
// ==========================================

function chance(value) {
  return Math.random() < value;
}

function pick(array) {
  return array[
    Math.floor(Math.random() * array.length)
  ];
}

function limit(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function normalize(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function findDiagnosis(value) {
  let input = normalize(value);

  if (!input) return null;

  if (input === "heartbroken") {
    input = "brokenheart";
  }

  const exact = DIAGNOSES.find(
    d => normalize(d.name) === input
  );

  if (exact) return exact;

  const matches = DIAGNOSES.filter(
    d => normalize(d.name).includes(input)
  );

  return matches.length === 1 ? matches[0] : null;
}
function escapeXML(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function wrapText(text, maxLength = 60) {
  const lines = [];

  for (const paragraph of String(text).split("\n")) {
    let current = "";

    for (const word of paragraph.split(/\s+/)) {
      if (
        current.length &&
        current.length + word.length + 1 > maxLength
      ) {
        lines.push(current);
        current = word;
      } else {
        current +=
          (current ? " " : "") + word;
      }
    }

    if (current) lines.push(current);
  }

  return lines;
}

// ==========================================
// MALADY DATABASE
// ==========================================

function loadMaladies() {
  if (!fs.existsSync(MALADY_FILE)) {
    maladies = {};
    return;
  }

  const data = JSON.parse(
    fs.readFileSync(MALADY_FILE, "utf8")
  );

  if (
    !data ||
    typeof data !== "object" ||
    Array.isArray(data)
  ) {
    throw new Error("Invalid malady database.");
  }

maladies = data;

let changed = false;

for (const [key, record] of Object.entries(maladies)) {
  if (
    record &&
    !record.cured &&
ADMIN_MALADIES.includes(record.name) &&
    (
![
  "1412474556077051965",
  "1108921222030426172"
].includes(record.infectedBy) ||
      record.enforced !== true
    )
  ) {
    delete maladies[key];
    changed = true;
  }
}

if (changed) {
  saveMaladies();
}
}

function saveMaladies() {
  const temp = MALADY_FILE + ".tmp";

  fs.writeFileSync(
    temp,
    JSON.stringify(maladies, null, 2),
    "utf8"
  );

  fs.renameSync(temp, MALADY_FILE);
}

function maladyKey(guildId, userId) {
  return `${guildId}:${userId}`;
}

function getMalady(guildId, userId) {
  return maladies[
    maladyKey(guildId, userId)
  ] || null;
}

function assignMalady(guildId, userId) {
  const key = maladyKey(guildId, userId);

  if (maladies[key]) {
    return maladies[key];
  }

const diagnosis = pick(
  MALADY_DIAGNOSES.filter(
    d => !ADMIN_MALADIES.includes(d.name)
  )
);

  const record = {
    id: randomUUID(),
    name: diagnosis.name,
    infectedAt: Date.now(),
    cured: false
  };

  maladies[key] = record;

  try {
    saveMaladies();
  } catch (error) {
    delete maladies[key];
    throw error;
  }

  return record;
}

function cureMalady(p) {
  if (!p.targetId || !p.maladyId) {
    return false;
  }

  const key = maladyKey(
    p.guildId,
    p.targetId
  );

  const record = maladies[key];

  if (!record || record.id !== p.maladyId) {
    return false;
  }

  if (record.cured) return true;

  maladies[key] = {
    ...record,
    cured: true,
    curedAt: Date.now(),
curedBy: p.userId,
immunityUntil: Date.now() + 2 * 60 * 60 * 1000
  };

  try {
    saveMaladies();
    return true;
  } catch (error) {
    maladies[key] = record;
    throw error;
  }
}

const MALADY_NOTIFICATION_CHANNEL = "1578281741343522826";
const MALADY_IMMUNITY = 2 * 60 * 60 * 1000;
const PUNCHING_COOLDOWN = 5000;

const maladyMessageTimes = new Map();
const maladyWarningTimes = new Map();

const ADMIN_MALADIES = [
  "Grumbleteeth",
  "Torn Punching Muscle",
  "Broken Heart"
];

async function setMalady(interaction) {
  if (
    !interaction.guildId ||
    ![
      "1412474556077051965",
      "1108921222030426172"
    ].includes(interaction.user.id)
  ) {
    return interaction.reply({
      content: "You are not authorized to use this command.",
      ephemeral: true
    });
  }
  const target = interaction.options.getUser("user", true);
  const selected = interaction.options.getString("malady", true);

  if (target.bot) {
    return interaction.reply({
      content: "Bots cannot be infected with maladies.",
      ephemeral: true
    });
  }

  if (!ADMIN_MALADIES.includes(selected)) {
    return interaction.reply({
      content: "Invalid malady selected.",
      ephemeral: true
    });
  }

  const member = await interaction.guild.members
    .fetch(target.id)
    .catch(() => null);

  if (!member) {
    return interaction.reply({
      content: "This user is not a member of this server.",
      ephemeral: true
    });
  }

  const key = maladyKey(interaction.guildId, target.id);
  const previous = maladies[key];
  const now = Date.now();

  const immunityUntil =
    previous?.immunityUntil ||
    (previous?.curedAt
      ? previous.curedAt + MALADY_IMMUNITY
      : 0);

  if (immunityUntil > now) {
    return interaction.reply({
      content:
        `<@${target.id}> is currently immune to maladies.\n` +
        `Immunity expires <t:${Math.floor(immunityUntil / 1000)}:R>.`,
      ephemeral: true
    });
  }

  if (previous && !previous.cured) {
    return interaction.reply({
      content:
        `<@${target.id}> already has **${previous.name}**. ` +
        "They must receive treatment before being infected again.",
      ephemeral: true
    });
  }

  if (activePatient(interaction.guildId, target.id)) {
    return interaction.reply({
      content: "This member is currently undergoing surgery.",
      ephemeral: true
    });
  }

  const channel = await interaction.guild.channels
    .fetch(MALADY_NOTIFICATION_CHANNEL)
    .catch(() => null);

  if (!channel?.isTextBased()) {
    return interaction.reply({
      content: "The malady notification channel is unavailable.",
      ephemeral: true
    });
  }

  if (
    maladies[key] !== previous ||
    activePatient(interaction.guildId, target.id)
  ) {
    return interaction.reply({
      content: "The patient's status has changed. Please try again.",
      ephemeral: true
    });
  }

  maladies[key] = {
    id: randomUUID(),
    name: selected,
    infectedAt: Date.now(),
    infectedBy: interaction.user.id,
    cured: false,
    immunityUntil: 0,
    enforced: true
  };

  try {
    saveMaladies();
  } catch (error) {
    if (previous) {
      maladies[key] = previous;
    } else {
      delete maladies[key];
    }

    throw error;
  }

  maladyMessageTimes.delete(key);
  maladyWarningTimes.delete(key);

  let announcement;

  if (selected === "Grumbleteeth") {
    announcement =
      `## Malady Outbreak!\n` +
      `<@${target.id}> has been infected with **Grumbleteeth**!\n\n` +
      `Oh no! Their teeth have decided to stop cooperating. ` +
      `Everything they try to say comes out as unintelligible mumbling.\n\n` +
      `Doctors, grab your surgical tools! This patient needs immediate treatment.\n` +
      `Use \`/surgery user:\` to cure them.`;
} else if (selected === "Broken Heart") {
  announcement =
    `## Malady Outbreak!\n` +
    `<@${target.id}> has developed **Broken Heart**!\n\n` +
    `Unfortunately, love was not on their side today.\n` +
    `They desperately need some love, attention and a qualified surgeon!\n\n` +
    `Use \`/surgery user:\` to mend their broken heart.`;
} else {
    announcement =
      `## Malady Outbreak!\n` +
      `<@${target.id}> has developed **Torn Punching Muscle**!\n\n` +
      `Apparently, punching too many blocks was not a great idea. ` +
      `They can now only send one message every **5 seconds**.\n\n` +
      `A qualified surgeon is urgently needed!\n` +
      `Use \`/surgery user:\` to treat them.`;
  }

  let announced = true;

  try {
    await channel.send({
      content: announcement,
      allowedMentions: {
        users: [target.id]
      }
    });
  } catch (error) {
    announced = false;
    console.error("[MALADY ANNOUNCEMENT]", error);
  }

  return interaction.reply({
    content:
      `Successfully infected <@${target.id}> with **${selected}**.` +
      (announced ? "" : "\nThe announcement could not be sent."),
    ephemeral: true
  });
}

async function adminCure(interaction) {
  if (
    !interaction.guildId ||
    !interaction.memberPermissions?.has("Administrator")
  ) {
    return interaction.reply({
      content: "Only administrators can use this command.",
      ephemeral: true
    });
  }

  const target = interaction.options.getUser("user", true);
  const key = maladyKey(interaction.guildId, target.id);
  const record = getMalady(interaction.guildId, target.id);

  if (!record || record.cured) {
    return interaction.reply({
      content: `<@${target.id}> has no active malady.`,
      ephemeral: true
    });
  }

  if (activePatient(interaction.guildId, target.id)) {
    return interaction.reply({
      content: "This member is currently undergoing surgery.",
      ephemeral: true
    });
  }

  const cured = cureMalady({
    guildId: interaction.guildId,
    targetId: target.id,
    maladyId: record.id,
    userId: interaction.user.id
  });

  if (!cured) {
    return interaction.reply({
      content: "Unable to cure this member.",
      ephemeral: true
    });
  }

  maladyMessageTimes.delete(key);
  maladyWarningTimes.delete(key);

  await interaction.reply({
    content: `Successfully cured <@${target.id}> of **${record.name}**.`,
    ephemeral: true
  });

  const channel = await interaction.guild.channels
    .fetch(MALADY_NOTIFICATION_CHANNEL)
    .catch(() => null);

  if (channel?.isTextBased()) {
    await channel.send({
      content:
        `## Malady Recovery!\n` +
        `<@${target.id}> has officially recovered from **${record.name}**!\n\n` +
        `All malady restrictions have been removed by an administrator.\n` +
        `Malady immunity: **2 hours**.`,
      allowedMentions: {
        users: [target.id]
      }
    }).catch(console.error);
  }
}
async function handleMaladyMessage(message) {
  if (!message.guildId || message.author.bot) return;

  const key = maladyKey(
    message.guildId,
    message.author.id
  );

  const record = getMalady(
    message.guildId,
    message.author.id
  );

  if (!record || record.cured || !record.enforced) {
    maladyMessageTimes.delete(key);
    maladyWarningTimes.delete(key);
    return;
  }

  if (record.name === "Broken Heart") {
  await message.reply({
    content: "Your heart is broken! You need some love. Someone give this poor soul a hug before it's too late!",
    allowedMentions: {
      repliedUser: false
    }
  }).catch(console.error);

  return;
}
  const now = message.createdTimestamp;
  const previous = maladyMessageTimes.get(key);

  let warning;

  if (record.name === "Grumbleteeth") {
    warning =
      `<@${message.author.id}> Mmmph... mmhmm?! ` +
      `It seems your **Grumbleteeth** is getting worse! ` +
      `Nobody understands what you're saying. ` +
      `Find a doctor before trying to speak again!`;
  } else if (record.name === "Torn Punching Muscle") {
    if (
      previous === undefined ||
      now - previous >= PUNCHING_COOLDOWN
    ) {
      maladyMessageTimes.set(key, now);
      return;
    }

    warning =
      `<@${message.author.id}> Ouch! Slow down! ` +
      `Your **Torn Punching Muscle** can't handle that much typing. ` +
      `Wait 5 seconds between messages or find a surgeon to fix it!`;
  } else {
    return;
  }

  if (!message.deletable) return;

  try {
    await message.delete();
  } catch (error) {
    console.error("[MALADY DELETE]", error);
    return;
  }

  const current = getMalady(
    message.guildId,
    message.author.id
  );

  if (!current || current.cured || current.id !== record.id) {
    return;
  }

  const lastWarning = maladyWarningTimes.get(key) || 0;

  if (Date.now() - lastWarning < 5000) return;

  maladyWarningTimes.set(key, Date.now());

  await message.channel.send({
    content: warning,
    allowedMentions: {
      users: [message.author.id]
    }
  }).catch(console.error);
}
// ==========================================
// START SYSTEM
// ==========================================

function start() {
  if (started) return;

  loadMaladies();
  started = true;

  console.log(
    `[SURG-E] Loaded ${DIAGNOSES.length} diagnoses.`
  );
}

// ==========================================
// MALADY SCANNER
// ==========================================

async function displayMaladies(interaction) {
  if (!interaction.guildId) {
    return interaction.reply({
      content: "Use this command in a server.",
      ephemeral: true
    });
  }

  const patients = Object.entries(maladies)
    .filter(([key, record]) =>
      key.startsWith(`${interaction.guildId}:`) &&
      record &&
      !record.cured
    )
    .map(([key, record]) => ({
      userId: key.split(":")[1],
      ...record
    }))
    .sort((a, b) => a.infectedAt - b.infectedAt);

  const avatar = interaction.client.user.displayAvatarURL({
    size: 256
  });

  if (!patients.length) {
    const embed = new EmbedBuilder()
      .setColor("#57F287")
      .setTitle("Active Maladies")
      .setThumbnail(avatar)
      .setDescription(
        "There are currently no infected members.\n\n" +
        "Everyone is healthy!"
      )
      .setFooter({
        text: "Total patients: 0"
      })
      .setTimestamp();

    return interaction.reply({
      embeds: [embed],
      allowedMentions: { parse: [] }
    });
  }

  const pages = [];

  for (let i = 0; i < patients.length; i += 15) {
    pages.push(patients.slice(i, i + 15));
  }

  for (let i = 0; i < pages.length; i++) {
    const description = pages[i]
      .map((patient, index) => {
        const infectedAt = patient.infectedAt
          ? `<t:${Math.floor(patient.infectedAt / 1000)}:R>`
          : "Unknown";

        return (
          `**${i * 15 + index + 1}.** <@${patient.userId}>\n` +
          `Malady: **${patient.name}**\n` +
          `Infected: ${infectedAt}`
        );
      })
      .join("\n\n");

    const embed = new EmbedBuilder()
      .setColor("#ED4245")
      .setTitle("Active Maladies")
      .setThumbnail(avatar)
      .setDescription(
        `**Total infected members: ${patients.length}**\n\n` +
        description +
        "\n\nUse `/surgery user:` to treat a patient."
      )
      .setFooter({
        text: `Surg-E • Page ${i + 1}/${pages.length}`
      })
      .setTimestamp();

    const payload = {
      embeds: [embed],
      allowedMentions: { parse: [] }
    };

    if (i === 0) {
      await interaction.reply(payload);
    } else {
      await interaction.followUp(payload);
    }
  }
}
async function scan(interaction) {
  if (!interaction.guildId) {
    return interaction.reply({
      content: "Use this command in a server.",
      ephemeral: true
    });
  }

  const target = interaction.options.getUser("user");

  if (!target || target.bot) {
    return interaction.reply({
      content: "Please select a valid member.",
      ephemeral: true
    });
  }

  try {
const record =
  getMalady(interaction.guildId, target.id) ||
  { cured: true };

    const embed = new EmbedBuilder()
      .setTitle("Malady Scanner")
      .setColor(
        record.cured ? 0x80EF48 : 0xFF7777
      )
      .setThumbnail(
        target.displayAvatarURL({ size: 256 })
      )
      .setDescription(
        record.cured
          ? `Patient: <@${target.id}>\n\nNo malady detected.`
          : `Patient: <@${target.id}>\n\n` +
            `**Malady:** ${record.name}\n\n` +
            "Use `/surgery user:` to treat this patient."
      )
      .setFooter({
        text: "Surg-E Surgery Simulator"
      });

    return interaction.reply({
      embeds: [embed],
      allowedMentions: { parse: [] }
    });

  } catch (error) {
    console.error("[MALADY]", error);

    return interaction.reply({
      content: "Unable to scan this patient.",
      ephemeral: true
    });
  }
}

// ==========================================
// CREATE PATIENT
// ==========================================

function createPatient(
  userId,
  username,
  guildId,
  target = null,
  record = null,
  selectedMalady = null
) {
  let diagnosis;

if (target && record) {
  diagnosis = findDiagnosis(record.name);
} else if (selectedMalady) {
  diagnosis = findDiagnosis(selectedMalady);
} else {
diagnosis = pick(
  DIAGNOSES.filter(
    d => !d.challenging &&
      !d.custom &&
      !ADMIN_MALADIES.includes(d.name)
  )
);
}

  if (!diagnosis) {
    throw new Error("Invalid diagnosis.");
  }

  const condition = diagnosis.condition ||
  (
    chance(CONFIG.specialConditionChance)
      ? pick(CONDITIONS)
      : null
  );

  return {
    id: randomUUID().slice(0, 12),

    userId,
    username,
    guildId,

    targetId: target?.id || null,

    targetName:
      target?.globalName ||
      target?.username ||
      "Surg-E",

    maladyId: record?.id || null,
    selectedMalady,

    diagnosis: diagnosis.name,
    isMalady: Boolean(diagnosis.isMalady),
custom: Boolean(diagnosis.custom),

difficulty: diagnosis.difficulty || 2,

maxTurns: diagnosis.maxTurns || null,

mechanic: diagnosis.mechanic || null,
    type: diagnosis.type || "operation",

    diagnosed: Boolean(diagnosis.known),

    ultrasound: false,
    lab: false,

    condition,
    conditionRevealed: false,

    requiredCuts: diagnosis.cuts,

incisions: diagnosis.startingIncisions || 0,

    broken: diagnosis.broken || 0,
    shattered: diagnosis.shattered || 0,

    blood: diagnosis.blood ?? 100,
    bleeding: diagnosis.bleeding || 0,
    incisionBleeding: 0,

    temp: diagnosis.temp ?? 98.6,
    fever: diagnosis.fever || 0,
        antibioticTurns: 0,

    dirt: diagnosis.dirt || 0,
    visibility: diagnosis.visibility ?? 100,

    sleep: 0,

heartStopped: Boolean(diagnosis.heartStopped),
    heartTurns: 0,
    heartRisk: diagnosis.heartRisk ?? 0.005,

    fixUnlocked: false,
    fixed: false,
    mandarinUses: 0,

    turns: 0,
    skillFails: 0,

    finished: false,
    success: false,
    busy: false,
    imageFallback: false,

    createdAt: Date.now(),
    updatedAt: Date.now(),

    feedback: "You begin examining the patient."
  };
}

// ==========================================
// BLEEDING SYSTEM
// ==========================================

function incisionBleedingLevel(cuts) {
  if (cuts >= 7) return 3;
  if (cuts >= 5) return 2;
  if (cuts >= 3) return 1;

  return 0;
}

function totalBleeding(p) {
  return limit(
    p.bleeding + p.incisionBleeding,
    0,
    6
  );
}

function bleedingStatus(p) {
  const bleeding = totalBleeding(p);

  if (bleeding >= 3) {
    return "Losing blood quickly!";
  }

  if (bleeding >= 2) {
    return "Losing blood";
  }

  if (bleeding > 0) {
    return "Losing blood slowly";
  }

  return "None";
}

function reduceBleeding(p, amount) {
  const reduced = Math.min(
    p.bleeding,
    amount
  );

  p.bleeding -= reduced;
  amount -= reduced;

  p.incisionBleeding = Math.max(
    0,
    p.incisionBleeding - amount
  );
}

// ==========================================
// PATIENT STATUS
// ==========================================

function pulse(p) {
  if (p.heartStopped || p.blood <= 0) {
    return "No pulse";
  }

  if (p.blood >= 80) return "Strong";
  if (p.blood >= 55) return "Steady";
  if (p.blood >= 25) return "Weak";

  return "Extremely weak";
}

function consciousness(p) {
  if (p.heartStopped) {
    return "Heart stopped!";
  }

  if (p.sleep <= 0) {
    return "Awake";
  }

  const hyper = p.condition === "Hyperactive";

  if (p.sleep >= (hyper ? 7 : 14)) {
    return "Near coma";
  }

  if (p.sleep <= (hyper ? 1 : 2)) {
    return "Coming to";
  }

  return "Unconscious";
}

function sanitation(p) {
  if (p.dirt >= 3) return "Unsanitary";
  if (p.dirt >= 2) return "Unclean";
  if (p.dirt >= 1) return "Not sanitized";

  return "Clean";
}

function visibilityStatus(p) {
  if (p.visibility <= 0) {
    return "You can't see what you are doing!";
  }

  if (p.visibility <= 50) {
    return "It is becoming hard to see your work.";
  }

  return "Clear";
}

function feverStatus(p) {
  if (p.antibioticTurns > 0) {
    if (p.temp > 98.6) {
      return "Patient's fever is going down.";
    }

    return "Patient's temperature is stable.";
  }

  if (p.fever >= 0.8) {
    return "Patient's fever is climbing rapidly!";
  }

  if (p.fever >= 0.4) {
    return "Patient's fever is climbing.";
  }

  if (p.fever > 0) {
    return "Patient's fever is slowly rising.";
  }

  if (p.temp > 100.4) {
    return "Patient still has a fever.";
  }

  return "Patient's temperature is stable.";
}
// ==========================================
// TOOL AVAILABILITY
// ==========================================

function canUse(p, tool) {
  if (p.finished) return false;

  if (tool === "cancel") return true;

  if (tool === "defibrillator") {
    return p.heartStopped;
  }

  if (p.visibility <= 0) {
    return tool === "sponge";
  }

  const tough = p.condition === "Tough Skin";

  switch (tool) {
      case "mandarin":
  return (
    p.diagnosis === "Mandarin’s Curse (Server Exclusive)" &&
    p.diagnosed &&
    p.incisions >= p.requiredCuts &&
    p.sleep > 0 &&
    p.mandarinUses < 2 &&
    !p.heartStopped &&
    !p.fixed
  );
    case "ultrasound":
      return (
        !p.ultrasound &&
        p.type !== "flu" &&
        p.diagnosis !== "Nose Job"
      );

    case "labkit":
      return !p.lab;

    case "antibiotics":
      return p.lab;

    case "pins":
      return (
        p.ultrasound &&
        p.shattered > 0 &&
        p.incisions >= 1
      );

    case "splint":
  return (
    p.ultrasound &&
    p.broken > 0
  );

    case "clamp":
      return p.incisions >= (tough ? 2 : 1);

    case "fix":
  return p.fixUnlocked && !p.fixed;
    case "sponge":
    case "anesthetic":
    case "stitches":
    case "scalpel":
    case "antiseptic":
    case "transfusion":
      return true;

    default:
      return false;
  }
}

// ==========================================
// SURGERY RESULTS
// ==========================================

function finish(p, success, reason) {
  if (p.finished) return;

  p.finished = true;
  p.success = success;
  p.feedback = reason;

if (
    !p.training &&
    !p.trainingExam &&
    !p.examination &&
    !p.practice &&
    !p.emergency &&
    !p.tournament
  ) {
    try {
require("./examination.js").recordSurgery(p);
    } catch (error) {
      console.error(
        "[SURGERY STATISTICS]",
        error
      );
    }
  }
}

function checkResult(p) {
  if (p.finished) return;

  if (p.blood <= 0) {
    return finish(
      p,
      false,
      "The patient has bled out!"
    );
  }

  if (p.temp > 110) {
    return finish(
      p,
      false,
      "The patient has succumbed to infection."
    );
  }

  if (p.heartStopped && p.heartTurns >= 2) {
    return finish(
      p,
      false,
      "The patient was not resuscitated in time."
    );
  }

  const maxSleep =
    p.condition === "Hyperactive" ? 7 : 15;

  if (p.sleep > maxSleep) {
    return finish(
      p,
      false,
      "You put the patient to sleep. Permanently."
    );
  }

  if (
    p.type === "bones" &&
    p.ultrasound &&
    p.broken === 0 &&
    p.shattered === 0
  ) {
    p.fixed = true;
  }

  if (p.type === "flu") {
    p.fixed =
      p.lab &&
      p.temp <= 100.4;
  }

  if (
    p.fixed &&
    p.incisions === 0 &&
    p.broken === 0 &&
    p.shattered === 0 &&
    totalBleeding(p) === 0 &&
    p.temp <= 100.4 &&
    !p.heartStopped
  ) {
    return finish(
      p,
      true,
      p.isMalady
        ? `You successfully cured ${p.diagnosis}!`
        : "You successfully completed the surgery!"
    );
  }
  if (
  !p.finished &&
  p.maxTurns &&
  p.turns >= p.maxTurns
) {
  return finish(
    p,
    false,
    "You ran out of turns before stabilizing the patient!"
  );
}
}

function unlockFix(p) {
  if (
  p.diagnosis === "Mandarin’s Curse (Server Exclusive)" &&
  p.mandarinUses < 2
) {
  return;
}
  if (
    !p.diagnosed ||
    p.type !== "operation" ||
    p.fixed ||
    p.fixUnlocked
  ) {
    return;
  }

  const required =
    p.condition === "Tough Skin"
      ? Math.max(2, p.requiredCuts)
      : p.requiredCuts;

  if (p.incisions >= required) {
    p.fixUnlocked = true;
  }
}

// ==========================================
// MALADY COMPLICATIONS
// ==========================================

function maladyEvents(p) {
  if (p.fixed || p.finished) return;
  if (
  p.diagnosis === "Mandarin’s Curse (Server Exclusive)" &&
  p.mandarinUses < 2 &&
  chance(0.10)
) {
  p.temp += 0.6;

  p.visibility = Math.max(
    0,
    p.visibility - 15
  );

  p.feedback +=
    "\nThe Mandarin's Curse is spreading throughout the patient's body!";
}
  if (
  p.diagnosis === "Dizzy Brain (Customs)" &&
  chance(0.05)
) {
  p.visibility = Math.max(0, p.visibility - 15);

  p.feedback +=
    "\nThe patient's dizziness has obscured the operation site!";
}

if (
  p.diagnosis === "Frozen Bones (Customs)" &&
  p.broken + p.shattered < 5 &&
  chance(0.10)
) {
  p.broken++;

  p.feedback +=
    "\nOne of the patient's fragile bones has fractured again!";
}

if (
  p.diagnosis === "Toxic Blood (Customs)" &&
  chance(0.15)
) {
  p.blood = Math.max(0, p.blood - 8);

  p.feedback +=
    "\nThe toxins have caused sudden blood loss!";
}

if (
  p.diagnosis === "Cursed Soul (Customs)" &&
  chance(0.10)
) {
  if (p.incisions > 0) {
    p.incisions++;
    p.bleeding = Math.min(6, p.bleeding + 1);

    p.feedback +=
      "\nThe curse has reopened an incision!";
  }
}
if (
  p.diagnosis === "Systemic Collapse (Challenging)" &&
  chance(0.15)
) {
  const event = pick([
    "bleeding",
    "infection",
    "visibility"
  ]);

  if (event === "bleeding") {
    p.bleeding = Math.min(6, p.bleeding + 1);
    p.feedback += "\nInternal bleeding has worsened!";
  }

  if (event === "infection") {
    p.fever = Math.min(1.5, p.fever + 0.3);
    p.temp += 0.5;
    p.feedback += "\nThe infection is spreading!";
  }

  if (event === "visibility") {
    p.visibility = Math.max(0, p.visibility - 30);
    p.feedback += "\nThe operation site is becoming obscured!";
  }
}
  if (
    p.diagnosis === "Lupus" &&
    chance(0.10)
  ) {
    p.incisions++;
    p.bleeding++;

    p.feedback += "\nAn incision has reopened!";
  }

  if (
    p.diagnosis === "Moldy Guts" &&
    chance(0.07)
  ) {
    p.visibility = 0;

    p.feedback +=
      "\nThe operation site is obscured.";
  }

  if (
    p.diagnosis === "Chaos Infection" &&
    chance(0.12)
  ) {
    const event = pick([
      "fever",
      "awake",
      "heart"
    ]);

    if (event === "fever") {
      p.temp += 0.8;
    }

    if (event === "awake") {
      p.sleep = 0;
    }

    if (event === "heart" && !p.heartStopped) {
      p.heartStopped = true;
      p.heartTurns = 0;
    }

    p.feedback +=
      "\nChaos infection altered the patient.";
  }
}

// ==========================================
// TURN PROGRESSION
// ==========================================
function getEconomyEffects(p) {
  const defaults = {
    skillMultiplier: 1,
    dirtMultiplier: 1,
    gemMultiplier: 1,
    luckMultiplier: 1
  };

  if (
    !p.guildId ||
    !p.userId ||
    p.training ||
    p.trainingExam ||
    p.practice ||
    p.examination ||
    p.tournament ||
    p.emergency ||
    p.task ||
p.draft

  ) {
    return defaults;
  }

  try {
    return {
      ...defaults,
      ...require("./economy.js")
        .getSurgeryEffects(
          p.guildId,
          p.userId,
          p
        )
    };
  } catch (error) {
    console.error(
      "[SURGERY ECONOMY EFFECTS]",
      error
    );

    return defaults;
  }
}
function advanceTurn(
  p,
  tool,
  heartWasStopped,
  worked
) {
  if (p.finished) return;

  if (!(tool === "anesthetic" && worked)) {
    p.sleep = Math.max(0, p.sleep - 1);
  }

  if (p.incisions > 0 && p.sleep === 0) {
    p.bleeding++;
    p.visibility -= 15;

    p.feedback +=
      "\nThe patient is screaming and flailing!";
  }

  p.bleeding = limit(p.bleeding, 0, 6);

  const bleeding = totalBleeding(p);

  if (bleeding > 0) {
    const multiplier =
      p.condition === "Hemophiliac" ? 1.5 : 1;

    p.blood -= bleeding * 1.8 * multiplier;

    if (tool !== "sponge" || !worked) {
      p.visibility -= bleeding * 3;
    }
  }

  if (
    p.incisions > 0 &&
    (tool !== "sponge" || !worked)
  ) {
    p.visibility -= p.incisions * 2;
  }

  if (bleeding > 0 || p.incisions > 0) {
    if (tool !== "antiseptic" || !worked) {
const effects = getEconomyEffects(p);

p.dirt +=
  (
    p.condition === "Absolutely Filthy"
      ? 0.45
      : 0.15
  ) * effects.dirtMultiplier;
    }

    if (p.dirt >= 3) {
      p.fever = Math.max(p.fever, 0.3);
    }
  }

    if (tool === "antibiotics" && worked) {
    p.antibioticTurns = 3;
  } else if (p.antibioticTurns > 0) {
    const resistant =
      p.condition === "Antibiotic Resistant";

    const reduction = resistant ? 0.4 : 0.8;

    p.temp = Math.max(
      98.6,
      p.temp - reduction
    );

    p.antibioticTurns--;
  } else if (p.fever > 0) {
    p.temp += p.fever;
  }

  if (p.heartStopped && heartWasStopped) {
    p.heartTurns++;
  }

  p.blood = limit(p.blood, 0, 100);
  p.visibility = limit(p.visibility, 0, 100);
  p.dirt = limit(p.dirt, 0, 3);

  checkResult(p);

  if (p.finished) return;

applyCustomComplication(p, tool);

  if (
    !p.heartStopped &&
    tool !== "defibrillator" &&
    chance(p.heartRisk)
  ) {
    p.heartStopped = true;
    p.heartTurns = 0;

    p.feedback +=
      "\nThe patient's heart has stopped!";
  }

  unlockFix(p);
  checkResult(p);
}

// ==========================================
// SKILL FAILURES
// ==========================================

function skillFailRate(p) {
  if (p.training || p.examination) return 0;

  const base =
    CONFIG.baseSkillFail +
    (100 - CONFIG.surgeonSkill) * 0.0015;

  const rate = limit(
    base * (1 + (100 - p.visibility) / 100),
    0,
    0.10
  );

  const effects = getEconomyEffects(p);

  return limit(
    rate * effects.skillMultiplier,
    0,
    0.10
  );
}
function applySkillFail(p, tool, rate) {
  p.skillFails++;

  const messages = {
    mandarin:
  "The Mandarin failed to neutralize the curse.",
    defibrillator:
      "You accidentally shocked yourself.",
    sponge:
      "You failed to clear the operation site.",
    anesthetic:
      "The anesthetic was administered incorrectly.",
    stitches:
      "You tangled the surgical stitches.",
    scalpel:
      "Your incision went wrong.",
    ultrasound:
      "The ultrasound examination failed.",
    antiseptic:
      "You failed to disinfect the operation site.",
    labkit:
      "The lab work failed.",
    antibiotics:
      "The antibiotics were administered incorrectly.",
    transfusion:
      "The blood transfusion failed.",
    pins:
      "You failed to repair the shattered bone.",
    splint:
      "The splint was applied incorrectly.",
    clamp:
      "You failed to clamp the blood vessels.",
    fix:
      "You failed to resolve the diagnosis."
  };

  p.feedback =
    `Skill Fail! (${Math.round(rate * 100)}%)\n` +
    (messages[tool] || "The tool failed.");

  if (tool === "scalpel") {
    p.bleeding++;
  }

  if (
    tool === "pins" &&
    p.diagnosis === "Ecto-Bones"
  ) {
    p.shattered++;
  }
}

// ==========================================
// SURGERY ENGINE
// ==========================================
function applyCustomComplication(p, tool) {
  if (
    !p.custom ||
    !p.mechanic ||
    p.finished ||
    p.fixed
  ) return;

  const warn = text => {
    p.feedback += "\n" + text;
  };

  switch (p.mechanic) {
    case "relapse":
      if (p.turns % 4 === 0) {
        p.fever += 0.25;
        p.temp += 0.4;
        warn("The infection has returned.");
      }
      break;

    case "fragile":
      if (
        tool === "scalpel" &&
        p.broken + p.shattered < 3
      ) {
        p.broken++;
        warn("A fragile bone has fractured.");
      }
      break;

    case "blind":
      if (p.turns % 4 === 0 && tool !== "sponge") {
        p.visibility = Math.max(
          0,
          p.visibility - 45
        );
        warn("The operation site suddenly became obscured.");
      }
      break;

    case "restless":
      if (p.turns % 3 === 0 && tool !== "anesthetic") {
        p.sleep = Math.max(0, p.sleep - 2);
        warn("The patient is resisting the anesthetic.");
      }
      break;

    case "hemorrhage":
      if (p.turns % 4 === 0) {
        p.blood = Math.max(0, p.blood - 12);
        warn("Unexpected internal blood loss!");
      }
      break;

    case "contamination":
      if (tool === "scalpel") {
        p.dirt = Math.min(3, p.dirt + 1);
        warn("The incision has contaminated the operation site.");
      }
      break;

    case "cardiac":
      if (
        p.turns % 5 === 0 &&
        tool !== "defibrillator" &&
        !p.heartStopped
      ) {
        p.heartStopped = true;
        p.heartTurns = 0;
        warn("The patient's heart has stopped!");
      }
      break;

    case "reopen":
      if (
        p.turns % 5 === 0 &&
        p.incisions > 0
      ) {
        p.bleeding = Math.min(6, p.bleeding + 1);
        warn("A damaged blood vessel has reopened.");
      }
      break;

    case "rebound":
      if (
        tool === "antibiotics" &&
        p.turns % 2 === 0
      ) {
        p.temp += 0.5;
        warn("The infection is resisting treatment.");
      }
      break;

    case "shock":
      if (p.turns % 4 === 0) {
        p.visibility = Math.max(0, p.visibility - 20);
        p.blood = Math.max(0, p.blood - 8);
        warn("The patient is experiencing sudden shock.");
      }
      break;
  }
}
function applyTool(p, tool) {
  if (!canUse(p, tool)) return;

  if (tool === "cancel") {
    return finish(
      p,
      false,
      "You couldn't save them!"
    );
  }

  p.turns++;
  p.updatedAt = Date.now();

  const heartWasStopped = p.heartStopped;

  if (tool === "scalpel" && p.sleep <= 0) {
    return finish(
      p,
      false,
      "You used a scalpel on an awake patient!"
    );
  }

  const rate = skillFailRate(p);

  if (chance(rate)) {
    applySkillFail(p, tool, rate);

    return advanceTurn(
      p,
      tool,
      heartWasStopped,
      false
    );
  }

  switch (tool) {
case "mandarin":
  p.mandarinUses++;

  p.temp = Math.max(98.6, p.temp - 1.5);
  p.fever = Math.max(0, p.fever - 0.3);
  p.visibility = Math.min(100, p.visibility + 20);

  if (p.mandarinUses >= 2) {
    p.feedback =
      "The Mandarin has successfully neutralized the curse! You can now treat the underlying diagnosis.";
  } else {
    p.feedback =
      "The Mandarin has weakened the curse. Another Mandarin is required.";
  }

  break;
    case "sponge":
      p.visibility = 100;

      p.feedback =
        "You cleared the operation site.";

      break;

    case "anesthetic":
      p.sleep +=
        p.condition === "Hyperactive" ? 4 : 9;

      p.feedback =
        "You administered anesthetic.";

      break;

    case "scalpel": {
      const previousLevel =
        incisionBleedingLevel(p.incisions);

      p.incisions++;

      const newLevel =
        incisionBleedingLevel(p.incisions);

      p.incisionBleeding += Math.max(
        0,
        newLevel - previousLevel
      );

      if (
        p.diagnosis === "Swallowed a World Lock"
      ) {
        p.visibility -= 15;
        p.dirt += 1;
      }

      p.feedback = "You made an incision.";

      break;
    }

    case "stitches":
      if (p.incisions > 0) {
        p.incisions--;

        p.incisionBleeding = Math.min(
          p.incisionBleeding,
          incisionBleedingLevel(p.incisions)
        );

        if (p.incisions === 0) {
          p.incisionBleeding = 0;
          p.bleeding = 0;
        } else {
          reduceBleeding(p, 1);
        }

        p.feedback =
          "You stitched up an incision.";
      } else {
        reduceBleeding(p, 1.5);

        p.feedback =
          "You applied surgical stitches.";
      }

      break;

    case "ultrasound":
      p.ultrasound = true;
      p.diagnosed = true;
      p.conditionRevealed = true;

      p.feedback = `Diagnosis: ${p.diagnosis}`;

      break;

    case "labkit":
      p.lab = true;
      p.conditionRevealed = true;

      if (p.type === "flu") {
        p.diagnosed = true;

        p.feedback = `Diagnosis: ${p.diagnosis}`;
      } else {
        p.feedback = "Lab work completed.";
      }

      break;

    case "antiseptic":
      p.dirt = Math.max(
        0,
        p.dirt - (
          p.condition === "Absolutely Filthy"
            ? 1
            : 2
        )
      );

      p.feedback =
        "You disinfected the operation site.";

      break;

        case "antibiotics": {
      const resistant =
        p.condition === "Antibiotic Resistant";

      p.fever = Math.max(
        0,
        p.fever - (resistant ? 0.2 : 0.5)
      );

      p.temp = Math.max(
        98.6,
        p.temp - (resistant ? 0.8 : 1.8)
      );

      p.antibioticTurns = 3;

      p.feedback =
        "You administered antibiotics.";

      break;
    }

    case "transfusion":
      p.blood = Math.min(100, p.blood + 35);

      p.feedback =
        "You performed a blood transfusion.";

      break;

    case "defibrillator":
      p.heartStopped = false;
      p.heartTurns = 0;

      p.feedback =
        "You restarted the patient's heart.";

      break;

    case "pins":
      p.shattered--;
      p.broken++;

      p.feedback =
        "You repaired a shattered bone.";

      break;

    case "splint":
      p.broken--;

      p.feedback =
        "You repaired a broken bone.";

      break;

    case "clamp":
      reduceBleeding(p, 1);

      p.feedback = "You reduced blood loss.";

      break;

    case "fix":
      if (
        p.diagnosis === "Brainworms" &&
        chance(0.25)
      ) {
        p.feedback = "The brainworms escaped!";
      } else {
        p.fixed = true;

        const remaining = [];

        if (p.incisions > 0) {
          remaining.push(
            "Close remaining incisions."
          );
        }

        if (p.broken > 0 || p.shattered > 0) {
          remaining.push(
            "Repair remaining bones."
          );
        }

        if (totalBleeding(p) > 0) {
          remaining.push("Stop the bleeding.");
        }

        if (p.temp > 100.4) {
          remaining.push(
            "Reduce the patient's fever."
          );
        }

        p.feedback = "You resolved the diagnosis!";

        if (remaining.length) {
          p.feedback +=
            "\n" + remaining.join("\n");
        }
      }

      break;
  }

  unlockFix(p);
  checkResult(p);

  if (!p.finished) {
    advanceTurn(
      p,
      tool,
      heartWasStopped,
      true
    );
  }
}

// ==========================================
// DIAGNOSIS DESCRIPTION
// ==========================================

function diagnosisText(p) {
  if (!p.diagnosed && !p.finished) {
    return "You haven't diagnosed the patient yet.";
  }
const customDiagnosis = CUSTOM_DIAGNOSES.find(
  d => d.name === p.diagnosis
);

if (customDiagnosis?.description) {
  return customDiagnosis.description;
}
  const descriptions = {
    "Mandarin’s Curse (Server Exclusive)":
  "Patient is suffering from a mysterious citrus curse causing internal bleeding, fever and bone damage. Only the Mandarin can neutralize the curse.",
    "Dizzy Brain (Server Exclusive)":
  "Patient is experiencing severe dizziness and mild neurological complications.",

"Frozen Bones (Server Exclusive)":
  "Patient's bones have become extremely brittle and are prone to repeated fractures.",

"Toxic Blood (Server Exclusive)":
  "Patient's bloodstream is contaminated with toxins, causing severe fever and internal bleeding.",

"Cursed Soul (Server Exclusive)":
  "Patient is suffering from a mysterious curse causing extensive fractures, severe infection and cardiac instability.",
    "Systemic Collapse (Server Exclusive)":
  "Patient is suffering from multiple organ failure, severe internal bleeding, extensive fractures and a critical infection.",
    "Broken Everything":
      "Patient was run over by a truck.",

    "Broken Arm":
      "Patient has a broken arm.",

    "Broken Leg":
      "Patient has a broken leg.",

    "Brain Tumor":
      "Patient has a brain tumor.",

    "Lung Tumor":
      "Patient has a lung tumor.",

    "Heart Attack":
      "Patient suffered a heart attack.",

    "Nose Job":
      "Patient wants a nose job.",

    "Swallowed a World Lock":
      "Patient swallowed a World Lock.",

    "Herniated Disc":
      "Patient has a damaged spine."
  };

  return descriptions[p.diagnosis] ||
    `Patient has ${p.diagnosis}.`;
}

// ==========================================
// STATUS COLORS
// ==========================================

function pulseColor(p) {
  if (p.heartStopped || p.blood < 25) {
    return COLORS.red;
  }

  if (p.blood < 80) return COLORS.yellow;

  return COLORS.green;
}

function temperatureColor(p) {
  if (p.temp > 106) return COLORS.red;
  if (p.temp > 100.4) return COLORS.yellow;

  return COLORS.blue;
}

function consciousnessColor(p) {
  const status = consciousness(p);

  if (
    status === "Heart stopped!" ||
    status === "Near coma" ||
    (status === "Awake" && p.incisions > 0)
  ) {
    return COLORS.red;
  }

  if (status === "Unconscious") {
    return COLORS.green;
  }

  return COLORS.yellow;
}

function sanitationColor(p) {
  if (p.dirt >= 2) return COLORS.red;
  if (p.dirt >= 1) return COLORS.yellow;

  return COLORS.green;
}

function bleedingColor(p) {
  if (totalBleeding(p) >= 3) {
    return COLORS.red;
  }

  if (totalBleeding(p) > 0) {
    return COLORS.yellow;
  }

  return COLORS.green;
}

// ==========================================
// FIST IMAGE
// ==========================================

let fistBase64 = null;

function fistSVG(x, y, size = 64) {
  if (!fistBase64) {
    if (!fs.existsSync(FIST_FILE)) {
      return "";
    }

    fistBase64 = fs
      .readFileSync(FIST_FILE)
      .toString("base64");
  }

  return `
    <image
      x="${x}"
      y="${y}"
      width="${size}"
      height="${size}"
      xlink:href="data:image/png;base64,${fistBase64}"
    />
  `;
}

// ==========================================
// SURGERY IMAGE
// ==========================================

function surgerySVG(p) {
  const width = 960;
  const elements = [];

  let y = 120;

  function drawText(
    text,
    x,
    baseline,
    color = COLORS.white,
    size = 27,
    weight = 600
  ) {
    elements.push(`
      <text
        x="${x}"
        y="${baseline}"
        fill="${color}"
        font-size="${size}"
font-weight="normal"
font-family="GROBOLD"
      >${escapeXML(text)}</text>
    `);
  }

  function status(label, value, color, x = 28) {
    elements.push(`
      <text
        x="${x}"
        y="${y}"
        font-size="26"
font-weight="normal"
font-family="GROBOLD"
      >
        <tspan fill="${COLORS.white}">
          ${escapeXML(label)}:
        </tspan>
        <tspan fill="${color}">
          ${escapeXML(value)}
        </tspan>
      </text>
    `);
  }

  function paragraph(
    text,
    color = COLORS.white,
    size = 26
  ) {
    for (const line of wrapText(text, 60)) {
      drawText(line, 28, y, color, size);
      y += 35;
    }
  }

  elements.push(fistSVG(26, 18, 64));

  drawText(
    p.targetName.slice(0, 25),
    fs.existsSync(FIST_FILE) ? 110 : 28,
    68,
    COLORS.white,
    44,
    700
  );

  paragraph(diagnosisText(p), COLORS.white, 28);

  y += 4;

  status(
    "Pulse",
    pulse(p),
    pulseColor(p),
    28
  );

  status(
    "Status",
    consciousness(p),
    consciousnessColor(p),
    450
  );

  y += 40;

  status(
    "Temp",
    p.temp.toFixed(2),
    temperatureColor(p),
    28
  );

  status(
    "Operation site",
    sanitation(p),
    sanitationColor(p),
    450
  );

  y += 40;

  status(
    "Incisions",
    String(p.incisions),
    p.incisions > 0
      ? COLORS.yellow
      : COLORS.blue
  );

  y += 40;

  if (p.ultrasound) {
    status(
      "Bones",
      `${p.broken} broken, ${p.shattered} shattered`,
      p.broken || p.shattered
        ? COLORS.red
        : COLORS.green
    );

    y += 40;
  }

  if (p.conditionRevealed && p.condition) {
    paragraph(
      `Condition: ${p.condition}`,
      COLORS.yellow
    );
  }

  if (totalBleeding(p) > 0) {
    paragraph(
      bleedingStatus(p),
      bleedingColor(p)
    );
  }

  if (p.visibility <= 50) {
    paragraph(
      visibilityStatus(p),
      p.visibility <= 0
        ? COLORS.red
        : COLORS.yellow
    );
  }

  if (p.fever > 0 || p.temp > 100.4) {
    paragraph(
      feverStatus(p),
      p.fever >= 0.8 || p.temp > 106
        ? COLORS.red
        : COLORS.yellow
    );
  }

  if (canUse(p, "fix")) {
    paragraph(
      "The underlying problem has been located.",
      COLORS.green
    );
  }

  if (p.fixed && !p.finished) {
    paragraph(
      "The underlying condition has been treated.",
      COLORS.green
    );
  }

  y += 5;

  elements.push(`
    <line
      x1="28"
      y1="${y}"
      x2="${width - 28}"
      y2="${y}"
      stroke="#A4CDDC"
      stroke-opacity="0.35"
      stroke-width="2"
    />
  `);

  y += 40;

  let feedbackColor = COLORS.blue;

  if (p.finished) {
    feedbackColor =
      p.success ? COLORS.green : COLORS.red;
  } else if (
    p.feedback.includes("Skill Fail!") ||
    p.feedback.includes("heart has stopped")
  ) {
    feedbackColor = COLORS.red;
  }

  paragraph(p.feedback, feedbackColor);

  if (p.finished) {
    y += 8;

    paragraph(
      p.success
        ? "Surgery Successful!"
        : "Surgery Failed!",
      p.success ? COLORS.green : COLORS.red,
      31
    );

    const seconds = Math.floor(
      (Date.now() - p.createdAt) / 1000
    );

    paragraph(
      `Time Taken: ${seconds}s`,
      COLORS.blue,
      22
    );
  }

  if (p.training) {
  y += 18;

  const panelTop = y;
  const panelElements = elements.length;

  y += 38;

  if (p.finished) {
    drawText(
      p.success
        ? "Training Completed!"
        : "Training Incomplete!",
      48,
      y,
      p.success ? COLORS.green : COLORS.red,
      30
    );

    y += 36;

    const message = p.success
      ? "Excellent work, Doctor! Do you remember everything you learned? Are you ready to perform the same surgery without guidance?"
      : "Don't give up, Doctor! Repeat your training to improve your surgical skills.";

    for (const line of wrapText(message, 50)) {
      drawText(line, 48, y, COLORS.white, 25);
      y += 34;
    }
  } else {
    const guide = getTrainingStep(p);

    drawText(
      `Step ${p.turns + 1}: Use ${guide.label}`,
      48,
      y,
      COLORS.green,
      30
    );

    y += 38;

    for (const line of wrapText(guide.reason, 50)) {
      drawText(line, 48, y, COLORS.white, 25);
      y += 34;
    }

    y += 6;

    drawText(
      "Select the highlighted green tool below.",
      48,
      y,
      COLORS.yellow,
      23
    );

    y += 34;
  }

  elements.splice(
    panelElements,
    0,
    `
      <rect
        x="28"
        y="${panelTop}"
        width="${width - 56}"
        height="${y - panelTop}"
        rx="8"
        fill="#102F42"
        fill-opacity="0.92"
        stroke="#F2D58B"
        stroke-width="2"
      />
    `
  );

  y += 35;
}
  y += 5;
if (p.maxTurns && !p.finished) {
  const remaining = Math.max(
    0,
    p.maxTurns - p.turns
  );

  paragraph(
    `Turns Remaining: ${remaining}/${p.maxTurns}`,
    remaining <= 3
      ? COLORS.red
      : remaining <= 7
        ? COLORS.yellow
        : COLORS.green,
    24
  );

  y += 5;
}
  drawText(
    `Surgeon Skill: ${CONFIG.surgeonSkill} | Turns: ${p.turns} | Skill Fails: ${p.skillFails}`,
    28,
    y,
    COLORS.blue,
    20
  );

    const height = y + 28;
  const weather = getWeatherBackground();

  return `
    <svg
      xmlns="http://www.w3.org/2000/svg"
      xmlns:xlink="http://www.w3.org/1999/xlink"
      width="${width}"
      height="${height}"
      viewBox="0 0 ${width} ${height}"
    >
      <defs>
        <clipPath id="panelClip">
          <rect
            x="3"
            y="3"
            width="${width - 6}"
            height="${height - 6}"
            rx="5"
          />
        </clipPath>

        <linearGradient
          id="blueOverlay"
          x1="0%"
          y1="0%"
          x2="0%"
          y2="100%"
        >
          <stop
            offset="0%"
            stop-color="#245F7B"
            stop-opacity="0.72"
          />
          <stop
            offset="100%"
            stop-color="#123E58"
            stop-opacity="0.82"
          />
        </linearGradient>
      </defs>

      <g clip-path="url(#panelClip)">
        <rect
          width="${width}"
          height="${height}"
          fill="#245F7B"
        />

        ${weather ? `
          <image
            x="0"
            y="0"
            width="${width}"
            height="${height}"
            preserveAspectRatio="xMidYMid slice"
            xlink:href="data:image/jpeg;base64,${weather}"
          />
        ` : ""}

        <rect
          width="${width}"
          height="${height}"
          fill="url(#blueOverlay)"
        />
      </g>

      <rect
        x="3"
        y="3"
        width="${width - 6}"
        height="${height - 6}"
        rx="5"
        fill="none"
        stroke="${COLORS.border}"
        stroke-width="4"
      />

      ${elements.join("")}
    </svg>
  `;
}
async function renderSurgeryImage(p) {
  return sharp(
    Buffer.from(surgerySVG(p))
  )
    .png({ compressionLevel: 6 })
    .toBuffer();
}

// ==========================================
// EMBED FALLBACK
// ==========================================

function buildEmbed(p) {
  const rows = [
    `**Pulse:** ${pulse(p)}`,
    `**Status:** ${consciousness(p)}`,
    `**Temp:** ${p.temp.toFixed(2)}`,
    `**Operation site:** ${sanitation(p)}`,
    `**Incisions:** ${p.incisions}`
  ];

  if (p.ultrasound) {
    rows.push(
      `**Bones:** ${p.broken} broken, ${p.shattered} shattered`
    );
  }

  if (p.conditionRevealed && p.condition) {
    rows.push(`**Condition:** ${p.condition}`);
  }

  if (totalBleeding(p) > 0) {
    rows.push(bleedingStatus(p));
  }

  if (p.visibility <= 50) {
    rows.push(visibilityStatus(p));
  }

  if (p.fever > 0 || p.temp > 100.4) {
    rows.push(feverStatus(p));
  }

  if (canUse(p, "fix")) {
    rows.push(
      "The underlying problem has been located."
    );
  }

  return new EmbedBuilder()
    .setColor(
      p.finished
        ? p.success
          ? 0x80EF48
          : 0xFF7777
        : 0x32758E
    )
    .setTitle(
      p.finished
        ? p.success
          ? "Surgery Successful!"
          : "Surgery Failed!"
        : p.targetName
    )
    .setDescription(
      diagnosisText(p) +
      "\n\n" +
      rows.join("\n") +
      "\n\n" +
      p.feedback
    )
    .setFooter({
      text:
        `Surgeon Skill: ${CONFIG.surgeonSkill} | ` +
        `Turns: ${p.turns} | ` +
        `Skill Fails: ${p.skillFails}`
    });
}

// ==========================================
// SURGICAL TOOL BUTTONS
// ==========================================

const TOOL_ROWS = [
  [
    ["defibrillator", "Defibrillator"],
    ["sponge", "Sponge"],
    ["anesthetic", "Anesthetic"]
  ],
  [
    ["stitches", "Stitches"],
    ["scalpel", "Scalpel"],
    ["ultrasound", "Ultrasound"]
  ],
  [
    ["pins", "Pins"],
    ["splint", "Splint"],
    ["antiseptic", "Antiseptic"]
  ],
  [
    ["fix", "Fix It"],
    ["labkit", "Lab Kit"],
    ["antibiotics", "Antibiotics"]
  ],
  [
    ["transfusion", "Transfusion"],
    ["clamp", "Clamp"],
    ["cancel", "Cancel"]
  ]
];

function getTrainingStep(p) {
  const step = (tool, label, reason) => ({
    tool,
    label,
    reason
  });

  if (p.heartStopped) {
    return step(
      "defibrillator",
      "Defibrillator",
      "The patient's heart has stopped! Restart their heart immediately."
    );
  }

  if (p.visibility <= 0) {
    return step(
      "sponge",
      "Sponge",
      "You cannot see the operation site. Use a Sponge to restore visibility."
    );
  }

  if (p.blood <= 55) {
    return step(
      "transfusion",
      "Transfusion",
      "The patient has lost too much blood. Restore their blood supply."
    );
  }

  if (p.incisions > 0 && p.sleep <= 1) {
    return step(
      "anesthetic",
      "Anesthetic",
      "The patient is waking up. Administer Anesthetic before continuing."
    );
  }

  if (totalBleeding(p) >= 2) {
    if (canUse(p, "clamp")) {
      return step(
        "clamp",
        "Clamp",
        "The patient is losing blood. Use a Clamp to reduce bleeding."
      );
    }

    if (p.incisions === 0) {
      return step(
        "stitches",
        "Stitches",
        "Use Stitches to stop external bleeding."
      );
    }
  }

  if (p.temp >= 103 || p.fever >= 0.8) {
    if (!p.lab) {
      return step(
        "labkit",
        "Lab Kit",
        "The patient has a high fever. Perform lab work to unlock Antibiotics."
      );
    }

    return step(
      "antibiotics",
      "Antibiotics",
      "Administer Antibiotics to reduce the patient's fever."
    );
  }

  if (p.type === "flu" && !p.lab) {
    return step(
      "labkit",
      "Lab Kit",
      "Perform lab work to diagnose the patient's flu."
    );
  }

  if (!p.ultrasound && canUse(p, "ultrasound")) {
    return step(
      "ultrasound",
      "Ultrasound",
      "Examine the patient to reveal their diagnosis and damaged bones."
    );
  }

  if (p.visibility <= 50) {
    return step(
      "sponge",
      "Sponge",
      "The operation site is becoming difficult to see. Clear it with a Sponge."
    );
  }

  if (p.dirt >= 2) {
    return step(
      "antiseptic",
      "Antiseptic",
      "Disinfect the operation site to prevent further infection."
    );
  }

  if (p.shattered > 0) {
    if (p.incisions === 0) {
      if (p.sleep <= 2) {
        return step(
          "anesthetic",
          "Anesthetic",
          "Put the patient to sleep before making an incision."
        );
      }

      return step(
        "scalpel",
        "Scalpel",
        "Make an incision to access the shattered bones."
      );
    }

    if (canUse(p, "pins")) {
      return step(
        "pins",
        "Pins",
        "Repair a shattered bone using Pins. It will then require a Splint."
      );
    }
  }

  if (p.broken > 0 && canUse(p, "splint")) {
    return step(
      "splint",
      "Splint",
      "Use a Splint to repair the patient's broken bones."
    );
  }

  if (
  p.diagnosis === "Mandarin’s Curse (Server Exclusive)" &&
  canUse(p, "mandarin")
) {
  return step(
    "mandarin",
    "Mandarin",
    `Administer the Mandarin to neutralize the curse. Treatment progress: ${p.mandarinUses}/2.`
  );
}
  if (!p.fixed && p.type === "operation") {
    if (canUse(p, "fix")) {
      return step(
        "fix",
        "Fix It",
        "The underlying problem has been located. Use Fix It to treat it."
      );
    }

    if (p.sleep <= 2) {
      return step(
        "anesthetic",
        "Anesthetic",
        "The patient must be unconscious before making another incision."
      );
    }

    return step(
      "scalpel",
      "Scalpel",
      "Make another incision until Fix It becomes available."
    );
  }

  if (p.incisions > 0) {
    return step(
      "stitches",
      "Stitches",
      "Close the remaining surgical incisions."
    );
  }

  if (totalBleeding(p) > 0) {
    return step(
      "stitches",
      "Stitches",
      "Stop the remaining bleeding."
    );
  }

  if (p.temp > 100.4 || p.fever > 0) {
    if (!p.lab) {
      return step(
        "labkit",
        "Lab Kit",
        "Perform lab work to unlock Antibiotics."
      );
    }

    return step(
      "antibiotics",
      "Antibiotics",
      "Reduce the remaining fever to complete the treatment."
    );
  }

  return step(
    "sponge",
    "Sponge",
    "Clear the operation site and reassess the patient."
  );
}
function buildButtons(p) {
  if (p.finished) {
    const row = new ActionRowBuilder();

    if (p.training) {
      if (p.success) {
        row.addComponents(
          new ButtonBuilder()
            .setCustomId(`surg:${p.id}:restart:exam`)
            .setLabel("I'm Ready - Perform Surgery")
            .setStyle(ButtonStyle.Success)
        );
      }

      row.addComponents(
        new ButtonBuilder()
          .setCustomId(`surg:${p.id}:restart:training`)
          .setLabel("Repeat Training")
          .setStyle(ButtonStyle.Secondary)
      );
    } else {
      row.addComponents(
        new ButtonBuilder()
          .setCustomId(`surg:${p.id}:restart`)
          .setLabel("Perform Surgery Again")
          .setStyle(ButtonStyle.Success)
      );
    }

    return [row];
  }

  const recommended = p.training
    ? getTrainingStep(p).tool
    : null;

const rows = TOOL_ROWS.map(row => [...row]);

if (p.diagnosis === "Mandarin’s Curse (Server Exclusive)") {
  rows[4].splice(2, 0, ["mandarin", "Mandarin"]);
}

return rows.map(row =>
    new ActionRowBuilder()
      .addComponents(
        row.map(([tool, label]) => {
          const button = new ButtonBuilder()
            .setCustomId(
              `surg:${p.id}:${p.turns}:${tool}`
            )
            .setLabel(label)
            .setStyle(
              tool === "cancel"
                ? ButtonStyle.Danger
                : p.training
                  ? tool === recommended
                    ? ButtonStyle.Success
                    : ButtonStyle.Secondary
                  : tool === "fix"
                    ? ButtonStyle.Success
                    : ButtonStyle.Secondary
            )
            .setDisabled(!canUse(p, tool));

          if (EMOJIS[tool]) {
            button.setEmoji({
              id: EMOJIS[tool]
            });
          }

          return button;
        })
      )
  );
}

// ==========================================
// UPDATE PUBLIC SURGERY MESSAGE
// ==========================================

async function updatePanel(interaction, p) {
  const surgeonName =
    interaction.member?.displayName ||
    interaction.user.globalName ||
    interaction.user.username;

  const patientName = p.targetId
    ? `<@${p.targetId}>`
    : "Surg-E";

  const title = p.finished
    ? p.success
      ? `${surgeonName} successfully completed a surgery`
      : `${surgeonName} failed a surgery`
    : `${surgeonName} is performing a surgery`;

  const avatar = interaction.client.user.displayAvatarURL({
    size: 256
  });
const rewardText = p.economyReward?.rewarded
  ? require("./economy.js")
      .formatSurgeryReward(p.economyReward)
  : p.economyRewardError
    ? "Your surgery was successful, but the rewards could not be processed. Please contact an administrator."
    : "";
  const common = {
content: null,
    components: buildButtons(p),
    allowedMentions: {
      parse: []
    }
  };

  try {
    const buffer = await renderSurgeryImage(p);

    const filename = `surgery-${p.id}-${p.turns}-${randomUUID()}.png`;

    const attachment = new AttachmentBuilder(buffer, {
      name: filename
    });

const embed = new EmbedBuilder()
  .setColor(
    p.finished
      ? p.success
        ? 0x57F287
        : 0xED4245
      : 0x32758E
  )
  .setTitle(title)
  .setDescription(`**Patient:** ${patientName}`)
  .setThumbnail(avatar)
  .setImage(`attachment://${filename}`);

if (rewardText) {
  embed.addFields({
    name: p.economyReward?.rewarded
      ? "Rewards Received"
      : "Reward Status",
    value: rewardText.replace(
      "**Surgery Rewards**\n",
      ""
    ),
    inline: false
  });
}

    return await interaction.editReply({
      ...common,
      embeds: [embed],
      attachments: [],
      files: [attachment]
    });

  } catch (error) {
    console.error("[SURGERY IMAGE]", error);

    const fallback = buildEmbed(p)
      .setColor("#57F287")
      .setTitle(title)
      .setThumbnail(avatar);

fallback.setDescription(
  `**Patient:** ${patientName}\n\n` +
  fallback.data.description +
  (
    rewardText
      ? `\n\n${rewardText}`
      : ""
  )
);

        return await interaction.editReply({
      ...common,
      content: p.training
        ? p.finished
          ? p.success
            ? "Training completed! Are you ready to perform surgery without guidance?"
            : "Training incomplete. Try again!"
          : `**Step ${p.turns + 1}: ${getTrainingStep(p).label}**\n${getTrainingStep(p).reason}`
        : null,
      attachments: [],
      embeds: [fallback]
    });
  }
}

// ==========================================
// ACTIVE SESSION CHECK
// ==========================================

function isActive(p) {
  return p && (
    p.busy ||
    (
      
      !p.finished &&
      Date.now() - p.updatedAt <
        CONFIG.sessionTimeout
    )
  );
}

function hasActiveSurgery(guildId, userId) {
  const patient = sessions.get(userId);

  return Boolean(
    patient &&
    patient.guildId === guildId &&
    isActive(patient)
  );
}
function activePatient(guildId, targetId) {
  return Array.from(sessions.values()).find(
    p =>
      p.guildId === guildId &&
      p.targetId === targetId &&
      isActive(p)
  );
}

// ==========================================
// /SURGERY COMMAND
// ==========================================

async function execute(interaction) {
  const userId = interaction.user.id;
  const guildId = interaction.guildId;
  if (
    guildId &&
    require("./examination.js").isExamActive(guildId, userId)
  ) {
    return interaction.reply({
      content:
        "You are currently participating in a medical examination. Please complete your examination before starting another surgery.",
      ephemeral: true
    });
  }

  const target =
  interaction.commandName === "train-e"
    ? null
    : interaction.options.getUser("user");

const selectedCustom =
  interaction.options.getString("customs");

const selectedNormal =
  interaction.options.getString("malady");

if (selectedCustom && selectedNormal) {
  return interaction.reply({
    content: "Please select either a Growtopia malady or a custom malady, not both.",
    ephemeral: true
  });
}

let selectedMalady = null;

if (selectedCustom) {
  const diagnosis =
    selectedCustom === "random_custom"
      ? pick(CUSTOM_DIAGNOSES)
      : CUSTOM_DIAGNOSES.find(
          d => normalize(d.name) === normalize(selectedCustom)
        );

  if (!diagnosis) {
    return interaction.reply({
      content: "Invalid custom malady. Please select a custom malady from the list.",
      ephemeral: true
    });
  }

  selectedMalady = diagnosis.name;
} else if (selectedNormal) {
  const diagnosis = [
    ...NORMAL_DIAGNOSES,
    ...MALADY_DIAGNOSES
  ].find(
    d => normalize(d.name) === normalize(selectedNormal)
  );

  if (!diagnosis) {
    return interaction.reply({
      content: "Invalid Growtopia malady. Please select an original Growtopia malady from the list.",
      ephemeral: true
    });
  }

  selectedMalady = diagnosis.name;
}

  if (!guildId) {
    return interaction.reply({
      content: "Use this command in a server.",
      ephemeral: true
    });
  }

  if (target?.id === userId) {
  return interaction.reply({
    content:
      "Even the best doctors cannot operate on themselves! Find another surgeon to treat your malady.",
    ephemeral: true
  });
}
  if (target?.bot) {
    return interaction.reply({
      content: "You cannot perform surgery on bots.",
      ephemeral: true
    });
  }

  if (target && selectedMalady) {
    return interaction.reply({
      content:
        "You cannot select a malady while treating another member.",
      ephemeral: true
    });
  }

  if (selectedMalady && !findDiagnosis(selectedMalady)) {
  return interaction.reply({
    content: `Diagnosis "${selectedMalady}" was not found. Please select a diagnosis from the autocomplete list.`,
    ephemeral: true
  });
}
const channel = interaction.commandName === "surgery"
  ? interaction.options.getChannel("channel")
  : null;

if (channel) {
  if (!interaction.memberPermissions?.has("Administrator")) {
    return interaction.reply({
      content: "Only administrators can post surgery panels.",
      ephemeral: true
    });
  }

  if (target || !selectedMalady) {
    return interaction.reply({
      content: "Select a malady or custom malady without a user to post a panel.",
      ephemeral: true
    });
  }

  if (
    channel.guildId !== guildId ||
    ![0, 5].includes(channel.type)
  ) {
    return interaction.reply({
      content: "Select a text or announcement channel in this server.",
      ephemeral: true
    });
  }

  await interaction.deferReply({
    ephemeral: true
  });

  const id = randomUUID();

  const panel = {
    guildId,
    diagnosis: selectedMalady,
    claimed: false
  };

  publicPanels.set(id, panel);

  try {
    const embed = new EmbedBuilder()
      .setColor(0x57F287)
      .setTitle("Surg-E | Surgery Challenge")
      .setDescription(
        `A patient is waiting for treatment.\n\n` +
        `**Malady:** ${selectedMalady}\n` +
        `**Status:** Available\n` +
        `**Available Slots:** 1/1\n\n` +
        `Click the button below to perform surgery.`
      )
      .setThumbnail(
        interaction.client.user.displayAvatarURL()
      )
      .setFooter({
        text: "Surg-E • First come, first served"
      });

    const row = new ActionRowBuilder()
      .addComponents(
        new ButtonBuilder()
          .setCustomId(`surg:claim:${id}`)
          .setLabel("Perform Surgery")
          .setStyle(ButtonStyle.Success)
      );

    const message = await channel.send({
      embeds: [embed],
      components: [row]
    });

    panel.messageId = message.id;

    await interaction.editReply({
      content: `Surgery panel posted in ${channel}.`
    });

  } catch (error) {
    if (!panel.messageId) {
      publicPanels.delete(id);
    }

    console.error("[SURGERY PANEL]", error);

    await interaction.editReply({
      content: "Unable to confirm panel delivery. Check the selected channel and bot permissions."
    }).catch(() => {});
  }

  return;
}
  const existing = sessions.get(userId);

if (isActive(existing)) {
  if (existing.busy) {
    return interaction.reply({
      content: "Your surgery is currently being updated. Please try again.",
      ephemeral: true
    });
  }

  let deleted = false;

  if (existing.channelId && existing.messageId) {
    try {
      const channel = await interaction.client.channels.fetch(
        existing.channelId
      );

      await channel.messages.fetch({
        message: existing.messageId,
        force: true
      });
    } catch (error) {
      if (Number(error.code) === 10008 ||
          Number(error.code) === 10003) {
        deleted = true;
      }
    }
  }

  if (deleted && sessions.get(userId) === existing && !existing.busy) {
    sessions.delete(userId);
  } else {
    return interaction.reply({
      content: "You already have an active surgery.",
      ephemeral: true
    });
  }
}
  let record = null;

  if (target) {
    if (activePatient(guildId, target.id)) {
      return interaction.reply({
        content:
          "This patient is already undergoing surgery.",
        ephemeral: true
      });
    }

    record = getMalady(guildId, target.id);

    if (!record) {
      return interaction.reply({
        content:
"This patient has no active malady.",
        ephemeral: true
      });
    }

    if (record.cured) {
      return interaction.reply({
        content: "This patient has no active malady.",
        ephemeral: true
      });
    }
  }
if (interaction.commandName === "surgery") {
  const id = randomUUID();

  pendingSurgeries.set(id, {
    userId,
    guildId,
    target,
    selectedMalady,
    expiresAt: Date.now() + 5 * 60 * 1000
  });

  const timer = setTimeout(() => {
    pendingSurgeries.delete(id);
  }, 5 * 60 * 1000);

  timer.unref();

  const embed = new EmbedBuilder()
    .setColor("#57F287")
    .setTitle("Ready to perform surgery?")
    .setThumbnail(
      interaction.client.user.displayAvatarURL()
    )
    .setDescription(
      "A patient is waiting for you, Doctor!\n\n" +
      "Keep in mind that every failed surgery will require you to use " +
      "<:legalbriefs:1581243646202609664> **1 Legal Brief** before you can perform another surgery. " +
      "After **3 failed surgeries**, you'll have to wait **2 hours** before operating again.\n\n" +
      "Good luck, and try to keep your patient alive!"
    );

  const row = new ActionRowBuilder()
    .addComponents(
      new ButtonBuilder()
        .setCustomId(`surg:start:${id}`)
        .setLabel("Start Surgery")
        .setStyle(ButtonStyle.Success)
    );

  return interaction.reply({
    embeds: [embed],
    components: [row]
  });
}
  let patient;

  try {
    patient = createPatient(
      userId,
      interaction.user.username,
      guildId,
      target,
      record,
      selectedMalady
    );

    patient.training =
  interaction.commandName === "train-e";

patient.trainingExam = false;

if (patient.training) {
  patient.feedback =
    "Welcome, Doctor! Follow the recommended tools to complete your training.";
}
    patient.busy = true;

    sessions.set(userId, patient);

    await interaction.deferReply();

const surgeryMessage = await updatePanel(interaction, patient);

patient.messageId = surgeryMessage.id;
patient.channelId = surgeryMessage.channelId;

  } catch (error) {
    sessions.delete(userId);

    console.error("[SURGERY EXECUTE]", error);

    if (interaction.deferred || interaction.replied) {
      await interaction.editReply({
        content: "Unable to start surgery.",
        attachments: [],
        embeds: [],
        components: []
      }).catch(() => {});
    } else {
      await interaction.reply({
        content: "Unable to start surgery.",
        ephemeral: true
      }).catch(() => {});
    }

  } finally {
    if (patient) {
      patient.busy = false;
    }
  }
}

// ==========================================
// BUTTON INTERACTIONS
// ==========================================

async function handleButton(interaction) {
  if (
    !interaction.isButton() ||
    !interaction.customId.startsWith("surg:")
  ) {
    return;
  }

  const parts = interaction.customId.split(":");
  if (parts[1] === "start") {
  const pending = pendingSurgeries.get(parts[2]);

  if (!pending || pending.expiresAt < Date.now()) {
    pendingSurgeries.delete(parts[2]);

    return interaction.reply({
      content: "This surgery request has expired. Use /surgery again.",
      ephemeral: true
    });
  }

  if (
    pending.userId !== interaction.user.id ||
    pending.guildId !== interaction.guildId
  ) {
    return interaction.reply({
      content: "Only the doctor who requested this surgery can start it.",
      ephemeral: true
    });
  }

  if (
    isActive(sessions.get(interaction.user.id)) ||
    require("./examination.js").isExamActive(
      interaction.guildId,
      interaction.user.id
    )
  ) {
    return interaction.reply({
      content: "Complete your active surgery or examination first.",
      ephemeral: true
    });
  }

  pendingSurgeries.delete(parts[2]);

  let patient;

  try {
    const record = pending.target
      ? getMalady(interaction.guildId, pending.target.id)
      : null;

    if (pending.target && (
      !record ||
      record.cured ||
      activePatient(interaction.guildId, pending.target.id)
    )) {
      return interaction.update({
        content: "This patient is no longer available for surgery.",
        embeds: [],
        components: []
      });
    }

    patient = createPatient(
      interaction.user.id,
      interaction.user.username,
      interaction.guildId,
      pending.target,
      record,
      pending.selectedMalady
    );

    patient.busy = true;
    sessions.set(interaction.user.id, patient);

    await interaction.deferUpdate();

    const message = await updatePanel(interaction, patient);

    patient.messageId = message.id;
    patient.channelId = message.channelId;
  } catch (error) {
    if (sessions.get(interaction.user.id) === patient) {
      sessions.delete(interaction.user.id);
    }

    console.error("[SURGERY START]", error);

    const payload = {
      content: "Unable to start surgery.",
      embeds: [],
      components: []
    };

    if (interaction.deferred || interaction.replied) {
      await interaction.editReply(payload).catch(() => {});
    } else {
      await interaction.update(payload).catch(() => {});
    }
  } finally {
    if (patient) patient.busy = false;
  }

  return;
}
if (parts[1] === "claim") {
  const panel = publicPanels.get(parts[2]);
  const userId = interaction.user.id;

  if (
    !panel ||
    panel.guildId !== interaction.guildId ||
    panel.claimed ||
    (panel.messageId && panel.messageId !== interaction.message.id)
  ) {
    return interaction.reply({
      content: "This surgery panel is already claimed or has expired.",
      ephemeral: true
    });
  }

  if (
    isActive(sessions.get(userId)) ||
    require("./examination.js").isExamActive(interaction.guildId, userId)
  ) {
    return interaction.reply({
      content: "Complete your active surgery or examination first.",
      ephemeral: true
    });
  }

  let patient;

  try {
    patient = createPatient(
      userId,
      interaction.user.username,
      interaction.guildId,
      null,
      null,
      panel.diagnosis
    );

    panel.claimed = true;
    patient.busy = true;
    sessions.set(userId, patient);

    await interaction.update({
      embeds: [
        new EmbedBuilder()
          .setColor(0x57F287)
          .setTitle("Surgery Claimed")
          .setDescription(
            `**Malady:** ${panel.diagnosis}\n**Surgeon:** <@${userId}>`
          )
      ],
      components: []
    });

    const message = await updatePanel(interaction, patient);

    patient.messageId = message.id;
    patient.channelId = message.channelId;

    publicPanels.delete(parts[2]);

  } catch (error) {
    if (patient && sessions.get(userId) === patient) {
      sessions.delete(userId);
    }

    console.error("[SURGERY CLAIM]", error);

    if (!interaction.replied && !interaction.deferred) {
      panel.claimed = false;

      await interaction.reply({
        content: "Unable to start surgery. Please try again.",
        ephemeral: true
      }).catch(() => {});
    } else {
      publicPanels.delete(parts[2]);

      await interaction.editReply({
        content: "Unable to start surgery. Ask an administrator to post another panel.",
        embeds: [],
        components: [],
        attachments: []
      }).catch(() => {});
    }
  } finally {
    if (patient) patient.busy = false;
  }

  return;
}
  const sessionId = parts[1];
  const restarting = parts[2] === "restart";

  const turn = restarting
    ? null
    : Number(parts[2]);

  const tool = restarting
    ? "restart"
    : parts[3];

  const userId = interaction.user.id;

  const patient = Array.from(
    sessions.values()
  ).find(
    p =>
      p.id === sessionId &&
      p.guildId === interaction.guildId
  );

  if (
    !patient ||
    Date.now() - patient.updatedAt >
      CONFIG.sessionTimeout
  ) {
    return interaction.reply({
      content:
        "This surgery session has expired. Use /surgery again.",
      ephemeral: true
    });
  }

  if (patient.userId !== userId) {
    return interaction.reply({
      content:
        "Only the surgeon who started this surgery can use these tools.",
      ephemeral: true
    });
  }

  if (
    patient.busy ||
    (!restarting && turn !== patient.turns)
  ) {
    return interaction.reply({
      content: "Please use the updated surgery buttons.",
      ephemeral: true
    });
  }

  patient.busy = true;

  let previousState = null;
  let cureCommitted = false;

  try {
    await interaction.deferUpdate();

    // RESTART SURGERY

    if (restarting && patient.finished) {
if (
  require("./examination.js").isExamActive(
    patient.guildId,
    userId
  )
) {
  return interaction.followUp({
    content: "You must complete your medical examination first.",
    ephemeral: true
  });
}
  const next = createPatient(
    userId,
    interaction.user.username,
    patient.guildId,
    null,
    null,
    patient.training || patient.trainingExam
      ? patient.diagnosis
      : patient.selectedMalady
  );

  next.training =
    Boolean(patient.training) &&
    parts[3] !== "exam";

  next.trainingExam =
    Boolean(patient.trainingExam) ||
    (patient.training && parts[3] === "exam");
      next.busy = true;

      sessions.set(userId, next);

      try {
const surgeryMessage = await updatePanel(interaction, next);

next.messageId = surgeryMessage.id;
next.channelId = surgeryMessage.channelId;
      } catch (error) {
        sessions.set(userId, patient);
        throw error;
      } finally {
        next.busy = false;
      }

      return;
    }

    if (!canUse(patient, tool)) {
const surgeryMessage = await updatePanel(interaction, patient);

patient.messageId = surgeryMessage.id;
patient.channelId = surgeryMessage.channelId;
      return;
    }

    previousState = { ...patient };

    // APPLY SURGICAL TOOL

if (
  patient.training &&
  tool !== "cancel" &&
  tool !== getTrainingStep(patient).tool
) {
  patient.feedback =
    "Not quite, Doctor! " +
    getTrainingStep(patient).reason;

  await updatePanel(interaction, patient);
  return;
}

applyTool(patient, tool);

    patient.updatedAt = Date.now();

    // CURE MEMBER MALADY

    if (
      patient.finished &&
      patient.success &&
      patient.targetId
    ) {
cureCommitted = cureMalady(patient);

if (cureCommitted) {
  await interaction.channel.send({
    content:
      `<@${patient.targetId}> has officially recovered from **${patient.diagnosis}**!\n` +
      `Thanks to Dr. <@${patient.userId}>, the patient can finally return to normal.\n` +
      `Malady immunity: **2 hours**.`,
    allowedMentions: {
      users: [patient.targetId, patient.userId]
    }
  }).catch(console.error);
}
    }
if (
  patient.finished &&
  patient.success &&
  (!patient.targetId || cureCommitted)
) {
  try {
    const economy = require("./economy.js");

    if (economy.isEligibleSurgery(patient)) {
      patient.economyReward =
        await economy.grantSurgeryReward(patient);

      patient.economyRewardError =
        !patient.economyReward?.rewarded;

      console.log(
        "[SURGERY REWARD]",
        patient.userId,
        patient.economyReward
      );
    }
  } catch (error) {
    console.error("[SURGERY REWARD]", error);
    patient.economyRewardError = true;
  }
}
    // UPDATE THE SAME MESSAGE

await updatePanel(interaction, patient);
  } catch (error) {
if (
  previousState &&
  !cureCommitted &&
  !patient.economyReward?.rewarded
) {
      Object.assign(patient, previousState);
    }

    console.error("[SURGERY BUTTON]", error);

    const payload = {
      content: cureCommitted
        ? "The patient was cured, but the panel failed to update."
        : "An error occurred during surgery.",
      ephemeral: true
    };

    if (interaction.deferred || interaction.replied) {
      await interaction.followUp(payload)
        .catch(() => {});
    } else {
      await interaction.reply(payload)
        .catch(() => {});
    }

  } finally {
    patient.busy = false;
  }
}

// ==========================================
// CLEAN UP EXPIRED SESSIONS
// ==========================================

const cleanupTimer = setInterval(() => {
  const now = Date.now();

  for (const [userId, patient] of sessions) {
    if (
      !patient.busy &&
      now - patient.updatedAt >
        CONFIG.sessionTimeout
    ) {
      sessions.delete(userId);
    }
  }
}, 60 * 1000);

cleanupTimer.unref();

// ==========================================
// EXPORTS
// ==========================================

async function autocomplete(interaction) {
  const focused = interaction.options.getFocused(true);
  const input = normalize(focused.value);
  const isCustom = focused.name === "customs";

  const pool = isCustom
    ? CUSTOM_DIAGNOSES
    : [...NORMAL_DIAGNOSES, ...MALADY_DIAGNOSES];

  const difficulties = {
    1: "Easy",
    2: "Normal",
    3: "Hard",
    4: "Challenging"
  };

  const choices = pool
    .filter(d =>
      normalize(d.name).includes(input) ||
      normalize(difficulties[d.difficulty]).includes(input)
    )
    .sort((a, b) =>
      (a.difficulty || 2) - (b.difficulty || 2) ||
      a.name.localeCompare(b.name)
    )
    .slice(0, isCustom ? 24 : 25)
.map(d => ({
  name: d.name,
  value: d.name
}));

  if (
    isCustom &&
    (!input || "randomcustommalady".includes(input))
  ) {
    choices.unshift({
      name: "Random Custom Malady",
      value: "random_custom"
    });
  }

  await interaction.respond(choices.slice(0, 25));
}
module.exports = {
  start,
  execute,
  scan,
  handleButton,
  autocomplete,
  setMalady,
  handleMaladyMessage,
  adminCure,
  displayMaladies,
  hasActiveSurgery,
  examEngine: {
    diagnoses: DIAGNOSES,
    createPatient,
    applyTool,
    canUse,
    finish,
    checkResult,
    buildButtons,
    buildEmbed,
    renderSurgeryImage,
    getTrainingStep,
    totalBleeding
  }
};
