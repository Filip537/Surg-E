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

const CONFIG = {
  surgeonSkill: 100,
  baseSkillFail: 0.05,
  sessionTimeout: 15 * 60 * 1000,
  specialConditionChance: 0.15
};

const MALADY_FILE = path.join(__dirname, "maladies.json");
const FIST_FILE = path.join(__dirname, "..", "images", "fist.png");
const WEATHER_FILE = path.join(__dirname, "..", "images", "snowy.jpeg");

let weatherBase64 = null;

function getWeatherBackground() {
  if (!weatherBase64 && fs.existsSync(WEATHER_FILE)) {
    weatherBase64 = fs.readFileSync(WEATHER_FILE).toString("base64");
  }
  return weatherBase64;
}

const sessions = new Map();
const publicPanels = new Map();
let maladies = {};
let started = false;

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
    fever: 0.9,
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

function chance(value) {
  return Math.random() < value;
}

function pick(array) {
  return array[Math.floor(Math.random() * array.length)];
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
        current += (current ? " " : "") + word;
      }
    }

    if (current) lines.push(current);
  }

  return lines;
}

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

const MALADY_IMMUNITY = 2 * 60 * 60 * 1000;

const ADMIN_MALADIES = [
  "Grumbleteeth",
  "Torn Punching Muscle",
  "Broken Heart"
];

async function setMalady(interaction) {
  if (
    !interaction.guildId ||
    !interaction.memberPermissions?.has("Administrator")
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

  const channel = interaction.channel;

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
    enforced: false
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

  const announcement =
    `## Malady Outbreak!\n` +
    `<@${target.id}> has developed **${selected}**!\n` +
    `Use \`/surgery user:\` to treat them.`;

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

  await interaction.reply({
    content: `Successfully cured <@${target.id}> of **${record.name}**.`,
    ephemeral: true
  });

  const channel = interaction.channel;

  if (channel?.isTextBased()) {
    await channel.send({
      content:
        `## Malady Recovery!\n` +
        `<@${target.id}> has officially recovered from **${record.name}**!\n\n` +
        `The malady has been cured by an administrator.\n` +
        `Malady immunity: **2 hours**.`,
      allowedMentions: {
        users: [target.id]
      }
    }).catch(console.error);
  }
}

async function handleMaladyMessage() {}

function start() {
  if (started) return;

  loadMaladies();
  started = true;

  console.log(
    `[GROWBUDDY] Loaded ${DIAGNOSES.length} diagnoses.`
  );
}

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
        text: `GrowBuddy • Page ${i + 1}/${pages.length}`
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
        text: "GrowBuddy Surgery Simulator"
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
      "GrowBuddy",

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

