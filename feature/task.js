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

const TASK_CHANNEL_ID = "1578591201756708874";

const DATABASE_FILE = path.join(
  __dirname,
  "task.json"
);

const WEATHER_FILE = path.join(
  __dirname,
  "..",
  "images",
  "snowy.jpeg"
);

const CONFIG = {
  resetInterval: 24 * 60 * 60 * 1000,
  checkInterval: 30000,
  sessionTimeout: 15 * 60 * 1000,
  normalMinimum: 3,
  normalMaximum: 5,
  hardMinimum: 2,
  hardMaximum: 5,
  exclusiveMinimum: 1,
  exclusiveMaximum: 3
};

const COLORS = {
  white: "#F5F5ED",
  blue: "#BDE5F5",
  green: "#80EF48",
  yellow: "#F2D58B",
  orange: "#FFB45E",
  red: "#FF7777",
  purple: "#D3A5FF",
  background: "#245F7B",
  dark: "#102F42",
  border: "#9DCAD8"
};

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

const NORMAL_DIAGNOSES = [
  "Broken Arm",
  "Broken Leg",
  "Bird Flu",
  "Turtle Flu",
  "Monkey Flu",
  "Nose Job",
  "Lung Tumor",
  "Heart Attack",
  "Brain Tumor",
  "Liver Infection",
  "Kidney Failure",
  "Appendicitis",
  "Swallowed a World Lock",
  "Herniated Disc"
];

const HARD_DIAGNOSES = [
  "Broken Everything",
  "Serious Head Injury",
  "Serious Trauma",
  "Massive Trauma",
  "Torn Punching Muscle",
  "Gem Cuts",
  "Broken Heart",
  "Grumbleteeth",
  "Chicken Feet",
  "Chaos Infection",
  "Lupus",
  "Brainworms",
  "Moldy Guts",
  "Ecto-Bones",
  "Fatty-Liver",
  "Systemic Collapse (Challenging)"
];

const EXCLUSIVE_DIAGNOSES = [
  {
    id: "crystallized_heart",
    name: "Crystallized Heart",
    difficulty: "Hard",
    base: "Heart Attack",
    blood: 85,
    bleeding: 2,
    broken: 0,
    shattered: 0,
    temp: 100.8,
    fever: 0.3,
    dirt: 2,
    visibility: 85,
    cuts: 2,
    repairs: 2,
    heartRisk: 0.015,
    condition: "Tough Skin",
    requirements: {
      ultrasound: 1,
      clamp: 2
    }
  },
  {
    id: "frozen_lungs",
    name: "Frozen Lungs",
    difficulty: "Hard",
    base: "Lung Tumor",
    blood: 90,
    bleeding: 1,
    broken: 0,
    shattered: 0,
    temp: 101.5,
    fever: 0.5,
    dirt: 2,
    visibility: 80,
    cuts: 2,
    repairs: 1,
    heartRisk: 0.005,
    requirements: {
      labkit: 1,
      antibiotics: 2
    }
  },
  {
    id: "phantom_fracture",
    name: "Phantom Fracture",
    difficulty: "Hard",
    base: "Broken Everything",
    blood: 88,
    bleeding: 1,
    broken: 4,
    shattered: 1,
    temp: 99.5,
    fever: 0.1,
    dirt: 1,
    visibility: 90,
    cuts: 1,
    repairs: 1,
    heartRisk: 0.005,
    requirements: {
      ultrasound: 1,
      pins: 1,
      splint: 5
    }
  },
  {
    id: "corrupted_blood",
    name: "Corrupted Blood",
    difficulty: "Challenging",
    base: "Liver Infection",
    blood: 60,
    bleeding: 3,
    broken: 0,
    shattered: 0,
    temp: 103.5,
    fever: 0.6,
    dirt: 4,
    visibility: 65,
    cuts: 2,
    repairs: 2,
    heartRisk: 0.015,
    condition: "Hemophiliac",
    requirements: {
      labkit: 1,
      antibiotics: 3,
      transfusion: 2
    }
  },
  {
    id: "shattered_spine",
    name: "Shattered Spine",
    difficulty: "Extreme",
    base: "Massive Trauma",
    blood: 65,
    bleeding: 4,
    broken: 4,
    shattered: 4,
    temp: 100.5,
    fever: 0.2,
    dirt: 3,
    visibility: 60,
    cuts: 3,
    repairs: 2,
    heartRisk: 0.02,
    requirements: {
      ultrasound: 1,
      pins: 4,
      splint: 8
    }
  },
  {
    id: "burning_liver",
    name: "Burning Liver",
    difficulty: "Hard",
    base: "Liver Infection",
    blood: 85,
    bleeding: 1,
    broken: 0,
    shattered: 0,
    temp: 104.2,
    fever: 0.7,
    dirt: 2,
    visibility: 90,
    cuts: 2,
    repairs: 1,
    heartRisk: 0.005,
    requirements: {
      labkit: 1,
      antibiotics: 3
    }
  },
  {
    id: "shadow_infection",
    name: "Shadow Infection",
    difficulty: "Challenging",
    base: "Appendicitis",
    blood: 78,
    bleeding: 2,
    broken: 0,
    shattered: 0,
    temp: 103.2,
    fever: 0.5,
    dirt: 7,
    visibility: 45,
    cuts: 2,
    repairs: 2,
    heartRisk: 0.01,
    condition: "Absolutely Filthy",
    requirements: {
      antiseptic: 4,
      sponge: 2,
      antibiotics: 2
    }
  },
  {
    id: "crystal_bone_syndrome",
    name: "Crystal Bone Syndrome",
    difficulty: "Challenging",
    base: "Broken Everything",
    blood: 80,
    bleeding: 2,
    broken: 3,
    shattered: 3,
    temp: 100.2,
    fever: 0.2,
    dirt: 3,
    visibility: 75,
    cuts: 2,
    repairs: 2,
    heartRisk: 0.01,
    requirements: {
      ultrasound: 1,
      pins: 3,
      splint: 6
    }
  },
  {
    id: "toxic_kidney_failure",
    name: "Toxic Kidney Failure",
    difficulty: "Hard",
    base: "Kidney Failure",
    blood: 82,
    bleeding: 2,
    broken: 0,
    shattered: 0,
    temp: 102.8,
    fever: 0.4,
    dirt: 3,
    visibility: 85,
    cuts: 2,
    repairs: 1,
    heartRisk: 0.005,
    requirements: {
      labkit: 1,
      antibiotics: 2,
      transfusion: 1
    }
  },
  {
    id: "unstable_heart_syndrome",
    name: "Unstable Heart Syndrome",
    difficulty: "Extreme",
    base: "Heart Attack",
    blood: 72,
    bleeding: 3,
    broken: 0,
    shattered: 0,
    temp: 102.5,
    fever: 0.4,
    dirt: 3,
    visibility: 70,
    cuts: 3,
    repairs: 3,
    heartRisk: 0.035,
    heartStopped: true,
    requirements: {
      defibrillator: 1,
      transfusion: 2,
      clamp: 2
    }
  },
  {
    id: "parasitic_brain",
    name: "Parasitic Brain",
    difficulty: "Challenging",
    base: "Brain Tumor",
    blood: 80,
    bleeding: 2,
    broken: 0,
    shattered: 0,
    temp: 103.8,
    fever: 0.6,
    dirt: 4,
    visibility: 65,
    cuts: 3,
    repairs: 2,
    heartRisk: 0.015,
    requirements: {
      ultrasound: 1,
      labkit: 1,
      antibiotics: 3
    }
  },
  {
    id: "frostbite_fever",
    name: "Frostbite Fever",
    difficulty: "Hard",
    base: "Liver Infection",
    blood: 92,
    bleeding: 0,
    broken: 0,
    shattered: 0,
    temp: 104.5,
    fever: 0.8,
    dirt: 2,
    visibility: 90,
    cuts: 1,
    repairs: 1,
    heartRisk: 0.005,
    requirements: {
      labkit: 1,
      antibiotics: 4
    }
  },
  {
    id: "internal_crystal_growth",
    name: "Internal Crystal Growth",
    difficulty: "Challenging",
    base: "Kidney Failure",
    blood: 75,
    bleeding: 3,
    broken: 1,
    shattered: 1,
    temp: 101.8,
    fever: 0.3,
    dirt: 3,
    visibility: 70,
    cuts: 3,
    repairs: 2,
    heartRisk: 0.015,
    condition: "Tough Skin",
    requirements: {
      ultrasound: 1,
      pins: 1,
      splint: 2,
      clamp: 2
    }
  },
  {
    id: "collapsing_organs",
    name: "Collapsing Organs",
    difficulty: "Extreme",
    base: "Kidney Failure",
    blood: 60,
    bleeding: 4,
    broken: 0,
    shattered: 0,
    temp: 104.2,
    fever: 0.7,
    dirt: 5,
    visibility: 55,
    cuts: 3,
    repairs: 3,
    heartRisk: 0.025,
    requirements: {
      labkit: 1,
      antibiotics: 3,
      transfusion: 3
    }
  },
  {
    id: "phantom_heartbeat",
    name: "Phantom Heartbeat",
    difficulty: "Challenging",
    base: "Heart Attack",
    blood: 82,
    bleeding: 1,
    broken: 0,
    shattered: 0,
    temp: 101.2,
    fever: 0.3,
    dirt: 2,
    visibility: 80,
    cuts: 2,
    repairs: 2,
    heartRisk: 0.025,
    heartStopped: true,
    requirements: {
      defibrillator: 1,
      ultrasound: 1
    }
  },
  {
    id: "acidic_blood_syndrome",
    name: "Acidic Blood Syndrome",
    difficulty: "Challenging",
    base: "Liver Infection",
    blood: 65,
    bleeding: 3,
    broken: 0,
    shattered: 0,
    temp: 103.8,
    fever: 0.6,
    dirt: 4,
    visibility: 65,
    cuts: 2,
    repairs: 2,
    heartRisk: 0.015,
    requirements: {
      transfusion: 3,
      antibiotics: 3,
      antiseptic: 2
    }
  },
  {
    id: "golden_bone_fracture",
    name: "Golden Bone Fracture",
    difficulty: "Hard",
    base: "Broken Everything",
    blood: 90,
    bleeding: 1,
    broken: 5,
    shattered: 1,
    temp: 99.5,
    fever: 0.1,
    dirt: 1,
    visibility: 90,
    cuts: 1,
    repairs: 1,
    heartRisk: 0.005,
    requirements: {
      ultrasound: 1,
      pins: 1,
      splint: 6
    }
  },
  {
    id: "cursed_nervous_system",
    name: "Cursed Nervous System",
    difficulty: "Extreme",
    base: "Brain Tumor",
    blood: 70,
    bleeding: 3,
    broken: 1,
    shattered: 0,
    temp: 103.5,
    fever: 0.6,
    dirt: 4,
    visibility: 60,
    cuts: 3,
    repairs: 3,
    heartRisk: 0.03,
    condition: "Hyperactive",
    requirements: {
      anesthetic: 4,
      ultrasound: 1,
      antibiotics: 3
    }
  },
  {
    id: "mutated_brainworms",
    name: "Mutated Brainworms",
    difficulty: "Challenging",
    base: "Brain Tumor",
    blood: 78,
    bleeding: 2,
    broken: 0,
    shattered: 0,
    temp: 103.5,
    fever: 0.5,
    dirt: 5,
    visibility: 65,
    cuts: 3,
    repairs: 3,
    heartRisk: 0.015,
    requirements: {
      ultrasound: 1,
      antibiotics: 3,
      antiseptic: 3
    }
  },
  {
    id: "advanced_chaos_infection",
    name: "Advanced Chaos Infection",
    difficulty: "Extreme",
    base: "Liver Infection",
    blood: 65,
    bleeding: 4,
    broken: 1,
    shattered: 1,
    temp: 104.5,
    fever: 0.8,
    dirt: 7,
    visibility: 50,
    cuts: 3,
    repairs: 3,
    heartRisk: 0.025,
    condition: "Antibiotic Resistant",
    requirements: {
      labkit: 1,
      antibiotics: 5,
      antiseptic: 4
    }
  },
  {
    id: "bloodstone_infection",
    name: "Bloodstone Infection",
    difficulty: "Challenging",
    base: "Kidney Failure",
    blood: 65,
    bleeding: 3,
    broken: 2,
    shattered: 0,
    temp: 102.8,
    fever: 0.5,
    dirt: 4,
    visibility: 65,
    cuts: 2,
    repairs: 2,
    heartRisk: 0.015,
    requirements: {
      transfusion: 2,
      clamp: 3,
      splint: 2
    }
  },
  {
    id: "magnetic_bones",
    name: "Magnetic Bones",
    difficulty: "Hard",
    base: "Broken Everything",
    blood: 88,
    bleeding: 1,
    broken: 3,
    shattered: 2,
    temp: 99.8,
    fever: 0.1,
    dirt: 2,
    visibility: 85,
    cuts: 2,
    repairs: 1,
    heartRisk: 0.005,
    requirements: {
      ultrasound: 1,
      pins: 2,
      splint: 5
    }
  },
  {
    id: "eternal_fever",
    name: "Eternal Fever",
    difficulty: "Challenging",
    base: "Liver Infection",
    blood: 85,
    bleeding: 1,
    broken: 0,
    shattered: 0,
    temp: 105.2,
    fever: 0.9,
    dirt: 3,
    visibility: 80,
    cuts: 2,
    repairs: 2,
    heartRisk: 0.01,
    condition: "Antibiotic Resistant",
    requirements: {
      labkit: 1,
      antibiotics: 5
    }
  },
  {
    id: "necrotic_heart",
    name: "Necrotic Heart",
    difficulty: "Extreme",
    base: "Heart Attack",
    blood: 60,
    bleeding: 4,
    broken: 0,
    shattered: 0,
    temp: 103.5,
    fever: 0.5,
    dirt: 5,
    visibility: 55,
    cuts: 3,
    repairs: 3,
    heartRisk: 0.035,
    heartStopped: true,
    requirements: {
      defibrillator: 1,
      transfusion: 3,
      antiseptic: 3
    }
  },
  {
    id: "fractured_skull_syndrome",
    name: "Fractured Skull Syndrome",
    difficulty: "Challenging",
    base: "Serious Head Injury",
    blood: 75,
    bleeding: 3,
    broken: 2,
    shattered: 2,
    temp: 101.5,
    fever: 0.3,
    dirt: 3,
    visibility: 65,
    cuts: 2,
    repairs: 2,
    heartRisk: 0.015,
    requirements: {
      ultrasound: 1,
      pins: 2,
      splint: 4
    }
  },
  {
    id: "radioactive_blood",
    name: "Radioactive Blood",
    difficulty: "Extreme",
    base: "Liver Infection",
    blood: 55,
    bleeding: 3,
    broken: 0,
    shattered: 0,
    temp: 104.5,
    fever: 0.8,
    dirt: 5,
    visibility: 60,
    cuts: 3,
    repairs: 3,
    heartRisk: 0.025,
    requirements: {
      labkit: 1,
      transfusion: 4,
      antibiotics: 4
    }
  },
  {
    id: "shadow_lung_collapse",
    name: "Shadow Lung Collapse",
    difficulty: "Challenging",
    base: "Lung Tumor",
    blood: 75,
    bleeding: 3,
    broken: 1,
    shattered: 0,
    temp: 102.5,
    fever: 0.4,
    dirt: 3,
    visibility: 50,
    cuts: 3,
    repairs: 2,
    heartRisk: 0.015,
    requirements: {
      sponge: 3,
      ultrasound: 1,
      clamp: 2
    }
  },
  {
    id: "crystallized_brain",
    name: "Crystallized Brain",
    difficulty: "Extreme",
    base: "Brain Tumor",
    blood: 68,
    bleeding: 3,
    broken: 2,
    shattered: 2,
    temp: 103.2,
    fever: 0.5,
    dirt: 4,
    visibility: 55,
    cuts: 3,
    repairs: 3,
    heartRisk: 0.025,
    condition: "Tough Skin",
    requirements: {
      ultrasound: 1,
      pins: 2,
      splint: 4,
      anesthetic: 3
    }
  },
  {
    id: "molten_bone_syndrome",
    name: "Molten Bone Syndrome",
    difficulty: "Challenging",
    base: "Broken Everything",
    blood: 75,
    bleeding: 2,
    broken: 4,
    shattered: 2,
    temp: 104,
    fever: 0.6,
    dirt: 3,
    visibility: 70,
    cuts: 2,
    repairs: 2,
    heartRisk: 0.015,
    requirements: {
      pins: 2,
      splint: 6,
      antibiotics: 3
    }
  },
  {
    id: "void_parasite",
    name: "Void Parasite",
    difficulty: "Extreme",
    base: "Brain Tumor",
    blood: 65,
    bleeding: 3,
    broken: 0,
    shattered: 0,
    temp: 104.2,
    fever: 0.7,
    dirt: 6,
    visibility: 45,
    cuts: 3,
    repairs: 4,
    heartRisk: 0.025,
    requirements: {
      ultrasound: 1,
      labkit: 1,
      antibiotics: 4,
      antiseptic: 4
    }
  },
  {
    id: "reversed_heartbeat",
    name: "Reversed Heartbeat",
    difficulty: "Challenging",
    base: "Heart Attack",
    blood: 78,
    bleeding: 2,
    broken: 0,
    shattered: 0,
    temp: 101.8,
    fever: 0.3,
    dirt: 3,
    visibility: 75,
    cuts: 2,
    repairs: 2,
    heartRisk: 0.025,
    heartStopped: true,
    requirements: {
      defibrillator: 1,
      transfusion: 2,
      anesthetic: 2
    }
  },
  {
    id: "temporal_organ_failure",
    name: "Temporal Organ Failure",
    difficulty: "Extreme",
    base: "Kidney Failure",
    blood: 65,
    bleeding: 3,
    broken: 1,
    shattered: 1,
    temp: 104,
    fever: 0.6,
    dirt: 5,
    visibility: 60,
    cuts: 3,
    repairs: 4,
    heartRisk: 0.025,
    requirements: {
      ultrasound: 1,
      antibiotics: 4,
      transfusion: 3
    }
  },
  {
    id: "celestial_infection",
    name: "Celestial Infection",
    difficulty: "Extreme",
    base: "Liver Infection",
    blood: 70,
    bleeding: 2,
    broken: 0,
    shattered: 0,
    temp: 105,
    fever: 0.9,
    dirt: 8,
    visibility: 55,
    cuts: 3,
    repairs: 3,
    heartRisk: 0.02,
    condition: "Absolutely Filthy",
    requirements: {
      labkit: 1,
      antibiotics: 5,
      antiseptic: 5
    }
  },
  {
    id: "obsidian_skeleton",
    name: "Obsidian Skeleton",
    difficulty: "Extreme",
    base: "Massive Trauma",
    blood: 68,
    bleeding: 3,
    broken: 6,
    shattered: 4,
    temp: 101.5,
    fever: 0.3,
    dirt: 4,
    visibility: 65,
    cuts: 3,
    repairs: 3,
    heartRisk: 0.02,
    condition: "Tough Skin",
    requirements: {
      ultrasound: 1,
      pins: 4,
      splint: 10
    }
  },
  {
    id: "crimson_blood_curse",
    name: "Crimson Blood Curse",
    difficulty: "Extreme",
    base: "Liver Infection",
    blood: 50,
    bleeding: 4,
    broken: 0,
    shattered: 0,
    temp: 103.5,
    fever: 0.5,
    dirt: 4,
    visibility: 55,
    cuts: 3,
    repairs: 3,
    heartRisk: 0.025,
    condition: "Hemophiliac",
    requirements: {
      transfusion: 4,
      clamp: 4,
      antibiotics: 3
    }
  },
  {
    id: "frozen_circulation",
    name: "Frozen Circulation",
    difficulty: "Challenging",
    base: "Heart Attack",
    blood: 70,
    bleeding: 2,
    broken: 2,
    shattered: 0,
    temp: 101.5,
    fever: 0.3,
    dirt: 2,
    visibility: 75,
    cuts: 2,
    repairs: 2,
    heartRisk: 0.02,
    requirements: {
      transfusion: 2,
      splint: 2,
      ultrasound: 1
    }
  },
  {
    id: "unstable_cellular_mutation",
    name: "Unstable Cellular Mutation",
    difficulty: "Extreme",
    base: "Kidney Failure",
    blood: 65,
    bleeding: 3,
    broken: 2,
    shattered: 1,
    temp: 104.5,
    fever: 0.7,
    dirt: 6,
    visibility: 55,
    cuts: 3,
    repairs: 4,
    heartRisk: 0.025,
    requirements: {
      labkit: 1,
      antibiotics: 4,
      antiseptic: 4,
      transfusion: 3
    }
  },
  {
    id: "abyssal_organ_collapse",
    name: "Abyssal Organ Collapse",
    difficulty: "Nightmare",
    base: "Kidney Failure",
    blood: 55,
    bleeding: 4,
    broken: 2,
    shattered: 2,
    temp: 104.8,
    fever: 0.8,
    dirt: 7,
    visibility: 45,
    cuts: 4,
    repairs: 4,
    heartRisk: 0.035,
    condition: "Antibiotic Resistant",
    requirements: {
      ultrasound: 1,
      labkit: 1,
      antibiotics: 5,
      transfusion: 4,
      antiseptic: 4
    }
  },
  {
    id: "eternal_cardiac_arrest",
    name: "Eternal Cardiac Arrest",
    difficulty: "Nightmare",
    base: "Heart Attack",
    blood: 55,
    bleeding: 4,
    broken: 1,
    shattered: 1,
    temp: 104,
    fever: 0.6,
    dirt: 5,
    visibility: 50,
    cuts: 4,
    repairs: 4,
    heartRisk: 0.045,
    heartStopped: true,
    requirements: {
      defibrillator: 1,
      transfusion: 4,
      clamp: 4,
      antibiotics: 4
    }
  },
  {
    id: "catastrophic_system_failure",
    name: "Catastrophic System Failure",
    difficulty: "Nightmare",
    base: "Massive Trauma",
    blood: 50,
    bleeding: 5,
    broken: 5,
    shattered: 4,
    temp: 105,
    fever: 0.8,
    dirt: 8,
    visibility: 40,
    cuts: 4,
    repairs: 5,
    heartRisk: 0.04,
    heartStopped: true,
    condition: "Hemophiliac",
    requirements: {
      ultrasound: 1,
      labkit: 1,
      pins: 4,
      splint: 9,
      transfusion: 4,
      antibiotics: 5,
      antiseptic: 5
    }
  }
];

const sessions = new Map();

let clientInstance = null;
let scheduler = null;
let initialized = false;
let rotatingTasks = false;
let schedulerBusy = false;
let weatherBase64 = null;

let database = {
  version: 2,
  cycle: null,
  panel: {
    channelId: TASK_CHANNEL_ID,
    messageId: null
  },
  progress: {},
  processedSurgeries: {}
};

function createId() {
  return randomUUID()
    .replace(/-/g, "")
    .slice(0, 16);
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function randomInt(min, max) {
  return Math.floor(
    Math.random() * (max - min + 1)
  ) + min;
}

function pick(array) {
  if (!array.length) {
    return null;
  }

  return array[
    randomInt(0, array.length - 1)
  ];
}

function clamp(value, minimum, maximum) {
  return Math.max(
    minimum,
    Math.min(maximum, value)
  );
}

function getUserKey(guildId, userId) {
  return `${guildId}:${userId}`;
}

function getEngine() {
  const engine =
    require("./surgery.js").examEngine;

  if (
    !engine ||
    typeof engine.createPatient !== "function" ||
    typeof engine.applyTool !== "function" ||
    typeof engine.canUse !== "function" ||
    typeof engine.buildButtons !== "function" ||
    typeof engine.renderSurgeryImage !== "function"
  ) {
    throw new Error(
      "Task surgery engine is unavailable."
    );
  }

  return engine;
}

function loadDatabase() {
  if (initialized) {
    return;
  }

  if (fs.existsSync(DATABASE_FILE)) {
    const saved = JSON.parse(
      fs.readFileSync(
        DATABASE_FILE,
        "utf8"
      )
    );

    if (
      !saved ||
      typeof saved !== "object" ||
      Array.isArray(saved)
    ) {
      throw new Error(
        "Invalid task database."
      );
    }

    database = {
      version: 2,
      cycle: saved.cycle || null,
      panel: saved.panel || {
        channelId: TASK_CHANNEL_ID,
        messageId: null
      },
      progress: saved.progress || {},
      processedSurgeries:
        saved.processedSurgeries || {}
    };
  }

  initialized = true;
}

function saveDatabase() {
  const temporary =
    DATABASE_FILE + ".tmp";

  fs.writeFileSync(
    temporary,
    JSON.stringify(database, null, 2),
    "utf8"
  );

  fs.renameSync(
    temporary,
    DATABASE_FILE
  );
}

function getCompatibleDiagnoses(pool) {
  const names = new Set(
    getEngine().diagnoses.map(
      diagnosis => diagnosis.name
    )
  );

  return pool.filter(
    name => names.has(name)
  );
}

function getExclusiveDiagnosis(id) {
  return EXCLUSIVE_DIAGNOSES.find(
    diagnosis => diagnosis.id === id
  ) || null;
}

function getDifficultyColor(difficulty) {
  switch (difficulty) {
    case "Normal":
      return COLORS.green;

    case "Hard":
      return COLORS.yellow;

    case "Challenging":
      return COLORS.orange;

    case "Extreme":
      return COLORS.red;

    case "Nightmare":
      return COLORS.purple;

    default:
      return COLORS.blue;
  }
}

function generateDailyTasks(previous = null) {
  const now = Date.now();

  return {
    id: createId(),
    number: (previous?.number || 0) + 1,
    createdAt: now,
    expiresAt: now + CONFIG.resetInterval,
    personal: true
  };
}

function generatePersonalTasks() {
  const normalPool =
    getCompatibleDiagnoses(
      NORMAL_DIAGNOSES
    );

  const hardPool =
    getCompatibleDiagnoses(
      HARD_DIAGNOSES
    );

  const availableNames = new Set(
    getEngine().diagnoses.map(
      diagnosis => diagnosis.name
    )
  );

  const exclusivePool =
    EXCLUSIVE_DIAGNOSES.filter(
      diagnosis =>
        availableNames.has(diagnosis.base)
    );

  if (!normalPool.length) {
    throw new Error(
      "Compatible normal diagnoses are missing."
    );
  }

  if (Math.random() < 0.25) {
    const minimumScore = pick([
      65,
      70,
      75,
      80
    ]);

    return [
      {
        id: 1,
        type: "examination",
        title: "Examination Challenge",
        difficulty: "Challenging",
        licenseId: null,
        minimumScore,
        required: 1,
        description:
          `Complete an examination with a score of at least ${minimumScore}%. Practice examinations are accepted.`
      }
    ];
  }

  const taskCount = randomInt(1, 3);

  const normalAmount = randomInt(
    CONFIG.normalMinimum,
    CONFIG.normalMaximum
  );

  const tasks = [
    {
      id: 1,
      type: "normal",
      title: "Daily Surgery",
      difficulty: "Normal",
      diagnosis: null,
      required: normalAmount,
      description:
        `Successfully complete ${normalAmount} normal surgeries.`
    }
  ];

  if (
    taskCount >= 2 &&
    hardPool.length
  ) {
    const diagnosis = pick(hardPool);
    const required = randomInt(1, 3);

    tasks.push({
      id: tasks.length + 1,
      type: "hard",
      title: "Advanced Surgery",
      difficulty: "Hard",
      diagnosis,
      required,
      description:
        `Successfully treat ${diagnosis} ${required} ${required === 1 ? "time" : "times"}.`
    });
  }

  if (
    taskCount >= 3 &&
    exclusivePool.length
  ) {
    const exclusive = pick(exclusivePool);

    tasks.push({
      id: tasks.length + 1,
      type: "exclusive",
      title: "Task Exclusive",
      difficulty: exclusive.difficulty,
      exclusiveId: exclusive.id,
      diagnosis:
        `${exclusive.name} (Task Exclusive)`,
      required: 1,
      description:
        `Successfully treat ${exclusive.name}.`
    });
  }

  return tasks;
}

function getCurrentCycle() {
  loadDatabase();

  if (
    !database.cycle ||
    Date.now() >= database.cycle.expiresAt
  ) {
    return null;
  }

  return database.cycle;
}

function getProgressRecord(
  guildId,
  userId
) {
  const cycle = getCurrentCycle();

  if (!cycle) {
    return null;
  }

  const key = getUserKey(
    guildId,
    userId
  );

  let record = database.progress[key];

  if (
    !record ||
    record.cycleId !== cycle.id
  ) {
    const tasks = generatePersonalTasks();

    record = {
      cycleId: cycle.id,
      tasks,
      counts: {},
      completed: {},
      updatedAt: Date.now()
    };

    for (const task of tasks) {
      record.counts[task.id] = 0;
      record.completed[task.id] = false;
    }

    database.progress[key] = record;

    try {
      saveDatabase();
    } catch (error) {
      delete database.progress[key];
      throw error;
    }
  } else if (
    !Array.isArray(record.tasks) ||
    !record.tasks.length
  ) {
    const hasProgress = Object.values(
      record.counts || {}
    ).some(count => Number(count) > 0);

    record.tasks =
      hasProgress &&
      Array.isArray(cycle.tasks) &&
      cycle.tasks.length
        ? clone(cycle.tasks)
        : generatePersonalTasks();

    record.counts =
      record.counts || {};

    record.completed =
      record.completed || {};

    for (const task of record.tasks) {
      record.counts[task.id] = Math.min(
        task.required,
        Number(record.counts[task.id]) || 0
      );

      record.completed[task.id] =
        record.counts[task.id] >=
        task.required;
    }

    saveDatabase();
  }

  return record;
}

function getProgress(guildId, userId) {
  const cycle = getCurrentCycle();

  if (!cycle) {
    return null;
  }

  const record = getProgressRecord(
    guildId,
    userId
  );

  if (!record) {
    return null;
  }

  let previousCompleted = true;

  const tasks = record.tasks.map(task => {
    const current = Math.min(
      task.required,
      Number(record.counts[task.id]) || 0
    );

    const completed =
      current >= task.required;

    const unlocked =
      previousCompleted;

    previousCompleted =
      previousCompleted && completed;

    return {
      ...clone(task),
      current,
      completed,
      unlocked
    };
  });

  const activeTask = tasks.find(
    task => !task.completed
  );

  return {
    cycleId: cycle.id,
    cycleNumber: cycle.number,
    expiresAt: cycle.expiresAt,
    tasks,
    total: tasks.length,
    completed: tasks.filter(
      task => task.completed
    ).length,
    activeTaskId:
      activeTask?.id || null,
    allCompleted:
      tasks.every(task => task.completed)
  };
}

function isTaskCompleted(
  guildId,
  userId,
  taskId
) {
  const progress = getProgress(
    guildId,
    userId
  );

  return Boolean(
    progress?.tasks.find(
      task =>
        task.id === taskId &&
        task.completed
    )
  );
}

function isTaskUnlocked(
  guildId,
  userId,
  taskId
) {
  const progress = getProgress(
    guildId,
    userId
  );

  return Boolean(
    progress?.tasks.find(
      task =>
        task.id === taskId &&
        task.unlocked
    )
  );
}

function recordTaskCompletion(
  guildId,
  userId,
  taskId,
  surgeryId,
  cycleId
) {
  const cycle = getCurrentCycle();

  if (
    !cycle ||
    cycle.id !== cycleId ||
    !surgeryId
  ) {
    return {
      counted: false,
      reason: "expired"
    };
  }

  const record = getProgressRecord(
    guildId,
    userId
  );

  const task = record?.tasks.find(
    item => item.id === taskId
  );

  if (!task) {
    return {
      counted: false,
      reason: "invalid_task"
    };
  }

  if (
    !isTaskUnlocked(
      guildId,
      userId,
      taskId
    )
  ) {
    return {
      counted: false,
      reason: "locked"
    };
  }

  const processedKey =
    `${guildId}:${userId}:${cycleId}:${surgeryId}`;

  if (
    database.processedSurgeries[
      processedKey
    ]
  ) {
    return {
      counted: false,
      reason: "duplicate"
    };
  }

  if (
    record.counts[taskId] >=
    task.required
  ) {
    return {
      counted: false,
      reason: "completed"
    };
  }

  const backup = clone(database);

  try {
    record.counts[taskId] = Math.min(
      task.required,
      (Number(record.counts[taskId]) || 0) + 1
    );

    record.completed[taskId] =
      record.counts[taskId] >=
      task.required;

    record.updatedAt = Date.now();

    database.processedSurgeries[
      processedKey
    ] = Date.now();

    saveDatabase();

    return {
      counted: true,
      current: record.counts[taskId],
      required: task.required,
      completed: record.completed[taskId],
      allCompleted: record.tasks.every(
        item => record.completed[item.id]
      )
    };
  } catch (error) {
    database = backup;
    throw error;
  }
}

function recordSurgery(patient) {
  if (
    !patient ||
    !patient.finished ||
    !patient.success ||
    !patient.guildId ||
    !patient.userId ||
    !patient.id ||
    patient.training ||
    patient.trainingExam ||
    patient.examination ||
    patient.practice ||
    patient.emergency ||
    patient.tournament ||
    patient.draft ||
    patient.task
  ) {
    return [];
  }

  const cycle = getCurrentCycle();

  if (
    !cycle ||
    Number(patient.createdAt) <
      cycle.createdAt
  ) {
    return [];
  }

  const progress = getProgress(
    patient.guildId,
    patient.userId
  );

  const task = progress?.tasks.find(
    item =>
      item.id === progress.activeTaskId
  );

  if (!task) {
    return [];
  }

  let qualifies = false;

  if (task.type === "normal") {
    qualifies =
      NORMAL_DIAGNOSES.includes(
        patient.diagnosis
      );
  }

  if (task.type === "hard") {
    qualifies =
      patient.diagnosis === task.diagnosis;
  }

  if (!qualifies) {
    return [];
  }

  const result = recordTaskCompletion(
    patient.guildId,
    patient.userId,
    task.id,
    patient.id,
    cycle.id
  );

  return result.counted
    ? [{
        taskId: task.id,
        ...result
      }]
    : [];
}

function recordExamination(result) {
  if (
    !result ||
    !result.id ||
    !result.guildId ||
    !result.userId ||
    result.aborted ||
    !Number.isFinite(result.score) ||
    !Number.isFinite(result.startedAt) ||
    !Number.isFinite(result.completedAt)
  ) {
    return [];
  }

  const cycle = getCurrentCycle();

  if (
    !cycle ||
    result.startedAt < cycle.createdAt ||
    result.completedAt >= cycle.expiresAt
  ) {
    return [];
  }

  const progress = getProgress(
    result.guildId,
    result.userId
  );

  const task = progress?.tasks.find(
    item =>
      item.id === progress.activeTaskId
  );

  if (
    !task ||
    task.type !== "examination"
  ) {
    return [];
  }

  if (
    task.licenseId &&
    result.licenseId !== task.licenseId
  ) {
    return [];
  }

  if (
    result.score < task.minimumScore
  ) {
    return [];
  }

  const completion =
    recordTaskCompletion(
      result.guildId,
      result.userId,
      task.id,
      `exam-${result.id}`,
      cycle.id
    );

  return completion.counted
    ? [{
        taskId: task.id,
        ...completion
      }]
    : [];
}

function getSession(guildId, userId) {
  return sessions.get(
    getUserKey(guildId, userId)
  ) || null;
}

function isTaskActive(guildId, userId) {
  const session = getSession(
    guildId,
    userId
  );

  return Boolean(
    session && !session.finished
  );
}

function getAvailability(guildId, userId) {
  if (isTaskActive(guildId, userId)) {
    return "You already have an active task surgery.";
  }

  const checks = [
    [
      "./surgery.js",
      "hasActiveSurgery",
      "You are currently performing another surgery."
    ],
    [
      "./examination.js",
      "isExamActive",
      "You are currently taking a medical examination."
    ],
    [
      "./emergency.js",
      "isEmergencyActive",
      "You are currently handling an emergency."
    ],
    [
      "./tournament.js",
      "isTournamentActive",
      "You are currently participating in a tournament."
    ]
  ];

  for (const [
    filename,
    functionName,
    message
  ] of checks) {
    const fullPath = path.join(
      __dirname,
      filename
    );

    if (!fs.existsSync(fullPath)) {
      continue;
    }

    const feature = require(filename);

    if (
      typeof feature[functionName] !==
      "function"
    ) {
      throw new Error(
        `${filename} is missing ${functionName}.`
      );
    }

    if (
      feature[functionName](
        guildId,
        userId
      )
    ) {
      return message;
    }
  }

  return null;
}

function createExclusivePatient(
  interaction,
  exclusive
) {
  const engine = getEngine();

  const patient = engine.createPatient(
    interaction.user.id,
    interaction.user.username,
    interaction.guildId,
    null,
    null,
    exclusive.base
  );

  patient.id = createId();

  patient.task = true;
  patient.taskExclusive = true;
  patient.taskExclusiveId = exclusive.id;

  patient.taskDisplayDiagnosis =
    `${exclusive.name} (Task Exclusive)`;

  patient.examination = true;
  patient.training = false;
  patient.trainingExam = false;
  patient.practice = false;

  patient.targetId = null;
  patient.targetName =
    "Task Exclusive Patient";

  patient.maladyId = null;
  patient.type = "operation";

  patient.blood = exclusive.blood;
  patient.bleeding = exclusive.bleeding;
  patient.incisionBleeding = 0;

  patient.broken = exclusive.broken;
  patient.shattered = exclusive.shattered;

  patient.temp = exclusive.temp;
  patient.fever = exclusive.fever;
  patient.dirt = exclusive.dirt;

  patient.visibility =
    exclusive.visibility;

  patient.requiredCuts =
    exclusive.cuts;

  patient.incisions = 0;

  patient.heartRisk =
    exclusive.heartRisk;

  patient.heartStopped =
    Boolean(exclusive.heartStopped);

  patient.heartTurns = 0;

  patient.condition =
    exclusive.condition || null;

  patient.conditionRevealed = false;

  patient.sleep = 0;
  patient.diagnosed = false;
  patient.ultrasound = false;
  patient.lab = false;

  patient.antibioticTurns = 0;

  patient.fixUnlocked = false;
  patient.fixed = false;

  patient.turns = 0;
  patient.skillFails = 0;

  patient.finished = false;
  patient.success = false;
  patient.busy = false;

  patient.createdAt = Date.now();
  patient.updatedAt = Date.now();

  return patient;
}

function createTaskPatient(
  interaction,
  task
) {
  if (task.type === "exclusive") {
    const exclusive =
      getExclusiveDiagnosis(
        task.exclusiveId
      );

    if (!exclusive) {
      throw new Error(
        "Task Exclusive diagnosis is unavailable."
      );
    }

    return createExclusivePatient(
      interaction,
      exclusive
    );
  }

  if (task.type === "examination") {
    throw new Error(
      "Examination tasks must be completed through /examination."
    );
  }

  const engine = getEngine();

  const diagnosis =
    task.type === "normal"
      ? pick(
          getCompatibleDiagnoses(
            NORMAL_DIAGNOSES
          )
        )
      : task.diagnosis;

  if (!diagnosis) {
    throw new Error(
      "No compatible task patient."
    );
  }

  const patient = engine.createPatient(
    interaction.user.id,
    interaction.user.username,
    interaction.guildId,
    null,
    null,
    diagnosis
  );

  patient.id = createId();

  patient.task = true;
  patient.taskExclusive = false;

  patient.examination = true;
  patient.training = false;
  patient.trainingExam = false;
  patient.practice = false;

  patient.targetId = null;
  patient.targetName =
    "Daily Task Patient";

  patient.maladyId = null;

  patient.finished = false;
  patient.success = false;
  patient.busy = false;

  patient.createdAt = Date.now();
  patient.updatedAt = Date.now();

  return patient;
}

function createSession(
  interaction,
  task,
  cycle
) {
  const patient = createTaskPatient(
    interaction,
    task
  );

  const exclusive =
    task.type === "exclusive"
      ? getExclusiveDiagnosis(
          task.exclusiveId
        )
      : null;

  return {
    id: createId(),
    cycleId: cycle.id,
    taskId: task.id,
    taskType: task.type,

    guildId: interaction.guildId,
    channelId: interaction.channelId,

    userId: interaction.user.id,
    username: interaction.user.username,

    task: clone(task),

    patient,

    exclusiveId:
      exclusive?.id || null,

    repairsRequired:
      exclusive?.repairs || 1,

    repairsCompleted: 0,

    requirements: clone(
      exclusive?.requirements || {}
    ),

    toolUsage: {},

    revision: 0,

    message: null,
    messageId: null,

    busy: false,
    finished: false,
    success: false,

    createdAt: Date.now(),
    updatedAt: Date.now(),

    feedback:
      "Begin treating your patient."
  };
}

function getRemainingRequirements(
  session
) {
  return Object.entries(
    session.requirements
  )
    .map(([tool, required]) => ({
      tool,
      required,
      current:
        session.toolUsage[tool] || 0
    }))
    .filter(
      requirement =>
        requirement.current <
        requirement.required
    );
}

function requirementsCompleted(
  session
) {
  return (
    getRemainingRequirements(session)
      .length === 0
  );
}

function getToolName(tool) {
  const names = {
    mandarin: "Mandarin",
    antiseptic: "Antiseptic",
    scalpel: "Scalpel",
    fix: "Fix It",
    labkit: "Lab Kit",
    antibiotics: "Antibiotics",
    splint: "Splint",
    clamp: "Clamp",
    sponge: "Sponge",
    transfusion: "Transfusion",
    anesthetic: "Anesthetic",
    defibrillator: "Defibrillator",
    pins: "Pins",
    stitches: "Stitches",
    ultrasound: "Ultrasound"
  };

  return names[tool] || tool;
}

function escapeXML(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function formatRemaining(milliseconds) {
  const seconds = Math.max(
    0,
    Math.floor(milliseconds / 1000)
  );

  const hours = Math.floor(
    seconds / 3600
  );

  const minutes = Math.floor(
    (seconds % 3600) / 60
  );

  const remainingSeconds =
    seconds % 60;

  return (
    `${hours}h ` +
    `${minutes}m ` +
    `${remainingSeconds}s`
  );
}

function discordTimestamp(milliseconds) {
  return `<t:${Math.floor(
    milliseconds / 1000
  )}:R>`;
}

function getWeatherBackground() {
  if (
    !weatherBase64 &&
    fs.existsSync(WEATHER_FILE)
  ) {
    weatherBase64 = fs
      .readFileSync(WEATHER_FILE)
      .toString("base64");
  }

  return weatherBase64;
}

function createCanvas() {
  const width = 960;
  const elements = [];

  let y = 60;

  function text(
    value,
    x,
    baseline,
    color = COLORS.white,
    size = 27,
    anchor = "start"
  ) {
    elements.push(`
      <text
        x="${x}"
        y="${baseline}"
        fill="${color}"
        font-family="GROBOLD, sans-serif"
        font-size="${size}"
        text-anchor="${anchor}"
      >${escapeXML(value)}</text>
    `);
  }

  function centered(
    value,
    color = COLORS.white,
    size = 30
  ) {
    text(
      value,
      width / 2,
      y,
      color,
      size,
      "middle"
    );

    y += size + 12;
  }

  function paragraph(
    value,
    color = COLORS.white,
    size = 28
  ) {
    const words = String(value)
      .split(/\s+/);

    let current = "";

    const maximumCharacters =
      Math.floor(1450 / size);

    for (const word of words) {
      if (
        current &&
        current.length +
          word.length + 1 >
          maximumCharacters
      ) {
        text(
          current,
          32,
          y,
          color,
          size
        );

        y += size + 10;

        current = word;
      } else {
        current +=
          (current ? " " : "") +
          word;
      }
    }

    if (current) {
      text(
        current,
        32,
        y,
        color,
        size
      );

      y += size + 10;
    }
  }

  function line() {
    elements.push(`
      <line
        x1="30"
        y1="${y}"
        x2="${width - 30}"
        y2="${y}"
        stroke="${COLORS.border}"
        stroke-opacity="0.65"
        stroke-width="2"
      />
    `);

    y += 38;
  }

  function status(
    label,
    value,
    color = COLORS.blue
  ) {
    text(
      label,
      32,
      y,
      COLORS.white,
      26
    );

    text(
      value,
      width - 32,
      y,
      color,
      26,
      "end"
    );

    y += 40;
  }

  function progressBar(
    current,
    total,
    color = COLORS.green
  ) {
    const ratio = clamp(
      total > 0
        ? current / total
        : 0,
      0,
      1
    );

    elements.push(`
      <rect
        x="32"
        y="${y}"
        width="896"
        height="23"
        rx="6"
        fill="${COLORS.dark}"
      />

      <rect
        x="32"
        y="${y}"
        width="${896 * ratio}"
        height="23"
        rx="6"
        fill="${color}"
      />

      <rect
        x="32"
        y="${y}"
        width="896"
        height="23"
        rx="6"
        fill="none"
        stroke="${COLORS.border}"
        stroke-width="1"
      />
    `);

    y += 48;
  }

  function heading(
    title,
    subtitle
  ) {
    centered(
      title,
      COLORS.white,
      43
    );

    if (subtitle) {
      centered(
        subtitle,
        COLORS.blue,
        27
      );
    }

    line();
  }

  function space(amount = 15) {
    y += amount;
  }

  async function render() {
    const height = Math.max(
      200,
      y + 25
    );

    const weather =
      getWeatherBackground();

    const svg = `
      <svg
        xmlns="http://www.w3.org/2000/svg"
        xmlns:xlink="http://www.w3.org/1999/xlink"
        width="${width}"
        height="${height}"
      >
        <rect
          width="${width}"
          height="${height}"
          fill="${COLORS.background}"
        />

        ${weather ? `
          <image
            width="${width}"
            height="${height}"
            preserveAspectRatio="xMidYMid slice"
            xlink:href="data:image/jpeg;base64,${weather}"
          />
        ` : ""}

        <rect
          width="${width}"
          height="${height}"
          fill="#16465F"
          fill-opacity="0.78"
        />

        <rect
          x="3"
          y="3"
          width="${width - 6}"
          height="${height - 6}"
          fill="none"
          stroke="${COLORS.border}"
          stroke-width="4"
        />

        ${elements.join("")}
      </svg>
    `;

    return sharp(
      Buffer.from(svg)
    )
      .png({
        compressionLevel: 6
      })
      .toBuffer();
  }

  return {
    text,
    centered,
    paragraph,
    line,
    status,
    progressBar,
    heading,
    space,
    render
  };
}

function createButton(
  id,
  label,
  style = ButtonStyle.Secondary,
  disabled = false,
  emoji = null
) {
  const button = new ButtonBuilder()
    .setCustomId(id)
    .setLabel(label)
    .setStyle(style)
    .setDisabled(disabled);

  if (emoji) {
    button.setEmoji(emoji);
  }

  return button;
}

function imagePayload(
  buffer,
  components = [],
  content = null
) {
  return {
    content,
    embeds: [],
    attachments: [],
    files: [
      new AttachmentBuilder(
        buffer,
        {
          name: "surgtask.png"
        }
      )
    ],
    components,
    allowedMentions: {
      parse: []
    }
  };
}

function createTaskEmbed(
  title,
  description,
  withImage = false
) {
  const embed = new EmbedBuilder()
    .setColor(0x57F287)
    .setTitle(title)
    .setDescription(description);

  if (clientInstance?.user) {
    embed.setThumbnail(
      clientInstance.user.displayAvatarURL({
        size: 256
      })
    );
  }

  if (withImage) {
    embed.setImage(
      "attachment://surgtask.png"
    );
  }

  return embed;
}

function getTaskButtons(
  cycle,
  disabled = false
) {
  return [
    new ActionRowBuilder()
      .addComponents(
        createButton(
          `task:daily:${cycle.id}:personal`,
          "My Daily Tasks",
          ButtonStyle.Success,
          disabled
        )
      )
  ];
}

function getSelectedTask(
  progress,
  requestedTaskId = null
) {
  if (!progress?.tasks.length) {
    return null;
  }

  const requested =
    progress.tasks.find(
      task =>
        task.id === Number(requestedTaskId) &&
        task.unlocked
    );

  if (requested) {
    return requested;
  }

  return (
    progress.tasks.find(
      task =>
        task.unlocked &&
        !task.completed
    ) ||
    progress.tasks[
      progress.tasks.length - 1
    ]
  );
}

function getPersonalTaskButtons(
  progress,
  selectedTask,
  userId
) {
  if (!progress || !selectedTask) {
    return [];
  }

  const index =
    progress.tasks.findIndex(
      task => task.id === selectedTask.id
    );

  const previous =
    progress.tasks[index - 1];

  const next =
    progress.tasks[index + 1];

  const prefix =
    `task:personal:${progress.cycleId}:${userId}`;

  return [
    new ActionRowBuilder()
      .addComponents(
        createButton(
          `${prefix}:view:${previous?.id || selectedTask.id}`,
          "Previous",
          ButtonStyle.Secondary,
          !previous
        ),

        createButton(
          `${prefix}:start:${selectedTask.id}`,
          selectedTask.completed
            ? "Completed"
            : selectedTask.type === "examination"
              ? "Examination"
              : "Start Task",
          ButtonStyle.Success,
          selectedTask.completed ||
            !selectedTask.unlocked
        ),

        createButton(
          `${prefix}:view:${next?.id || selectedTask.id}`,
          "Next Task",
          ButtonStyle.Primary,
          !next ||
            !selectedTask.completed ||
            !next.unlocked
        ),

        createButton(
          `${prefix}:refresh:${selectedTask.id}`,
          "Refresh",
          ButtonStyle.Secondary
        )
      )
  ];
}

async function renderDailyTasks(cycle) {
  const canvas = createCanvas();

  canvas.heading(
    "Surg-E Daily Tasks",
    `Daily Challenge #${String(
      cycle.number
    ).padStart(3, "0")}`
  );

  canvas.centered(
    "YOUR DAILY CHALLENGE",
    COLORS.green,
    38
  );

  canvas.space(8);

  canvas.paragraph(
    "Every surgeon receives their own randomized daily objectives.",
    COLORS.white,
    29
  );

  canvas.paragraph(
    "Complete your current task to unlock the next one.",
    COLORS.white,
    29
  );

  canvas.line();

  canvas.paragraph(
    "Your challenge may contain surgery objectives, exclusive diagnoses or a medical examination.",
    COLORS.blue,
    27
  );

  canvas.paragraph(
    "Advanced challenges may be assigned as a single daily objective.",
    COLORS.yellow,
    27
  );

  canvas.line();

  canvas.centered(
    "No penalties for unfinished tasks.",
    COLORS.green,
    29
  );

  canvas.centered(
    "Select My Daily Tasks to begin.",
    COLORS.white,
    27
  );

  return canvas.render();
}

async function renderProgress(
  guildId,
  userId,
  username,
  selectedTaskId = null
) {
  const progress = getProgress(
    guildId,
    userId
  );

  const canvas = createCanvas();

  canvas.heading(
    "My Daily Tasks",
    username.slice(0, 30)
  );

  if (!progress) {
    canvas.centered(
      "New tasks are being prepared.",
      COLORS.yellow,
      30
    );

    return canvas.render();
  }

  const task = getSelectedTask(
    progress,
    selectedTaskId
  );

  if (!task) {
    canvas.centered(
      "No tasks are currently available.",
      COLORS.yellow,
      30
    );

    return canvas.render();
  }

  canvas.centered(
    `TASK ${String(task.id).padStart(2, "0")} OF ${String(progress.total).padStart(2, "0")}`,
    COLORS.blue,
    34
  );

  canvas.space(5);

  canvas.centered(
    task.title.toUpperCase(),
    task.completed
      ? COLORS.green
      : COLORS.yellow,
    36
  );

  canvas.line();

  canvas.paragraph(
    task.description,
    COLORS.white,
    30
  );

  canvas.space(15);

  if (task.type === "exclusive") {
    canvas.paragraph(
      "This diagnosis is available exclusively through daily tasks.",
      COLORS.purple,
      25
    );
  }

  if (task.type === "examination") {
    canvas.paragraph(
      "Use /examination to complete this objective. Practice examinations are accepted.",
      COLORS.blue,
      25
    );

    canvas.status(
      "Required Score",
      `${task.minimumScore}%`,
      COLORS.yellow
    );
  }

  canvas.status(
    "Progress",
    `${task.current}/${task.required}`,
    task.completed
      ? COLORS.green
      : COLORS.yellow
  );

  canvas.progressBar(
    task.current,
    task.required,
    task.completed
      ? COLORS.green
      : COLORS.yellow
  );

  canvas.status(
    "Status",
    task.completed
      ? "COMPLETED"
      : "IN PROGRESS",
    task.completed
      ? COLORS.green
      : COLORS.yellow
  );

  canvas.line();

  canvas.status(
    "Daily Tasks Completed",
    `${progress.completed}/${progress.total}`,
    progress.allCompleted
      ? COLORS.green
      : COLORS.blue
  );

  canvas.progressBar(
    progress.completed,
    progress.total
  );

  if (progress.allCompleted) {
    canvas.centered(
      "ALL DAILY TASKS COMPLETED",
      COLORS.green,
      34
    );

    canvas.paragraph(
      "Your daily challenge is complete. New tasks will be available after the next reset.",
      COLORS.white,
      25
    );
  } else if (task.completed) {
    const next =
      progress.tasks.find(
        item =>
          item.id > task.id &&
          item.unlocked
      );

    if (next) {
      canvas.centered(
        "NEXT TASK UNLOCKED",
        COLORS.green,
        31
      );

      canvas.paragraph(
        "Select Next Task to continue your daily challenge.",
        COLORS.blue,
        25
      );
    }
  } else {
    canvas.paragraph(
      "Complete this objective to continue.",
      COLORS.blue,
      25
    );
  }

  return canvas.render();
}

async function addEntertainmentFooter(
  buffer
) {
  const metadata =
    await sharp(buffer).metadata();

  const width =
    metadata.width || 960;

  const height =
    metadata.height || 500;

  const footerHeight = 48;

  const footer = Buffer.from(`
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="${width}"
      height="${footerHeight}"
    >
      <rect
        width="${width}"
        height="${footerHeight}"
        fill="#16465F"
      />

      <line
        x1="20"
        y1="1"
        x2="${width - 20}"
        y2="1"
        stroke="#9DCAD8"
        stroke-width="2"
      />

      <text
        x="${width / 2}"
        y="30"
        text-anchor="middle"
        font-family="GROBOLD, sans-serif"
        font-size="21"
        fill="#BDE5F5"
      >For entertainment purposes only.</text>
    </svg>
  `);

  return sharp({
    create: {
      width,
      height: height + footerHeight,
      channels: 4,
      background: "#16465F"
    }
  })
    .composite([
      {
        input: buffer,
        top: 0,
        left: 0
      },
      {
        input: footer,
        top: height,
        left: 0
      }
    ])
    .png()
    .toBuffer();
}

async function buildPersonalTaskPayload(
  interaction,
  selectedTaskId = null
) {
  const progress = getProgress(
    interaction.guildId,
    interaction.user.id
  );

  if (!progress) {
    return {
      content:
        "New daily tasks are being prepared.",
      embeds: [],
      components: [],
      attachments: []
    };
  }

  const task = getSelectedTask(
    progress,
    selectedTaskId
  );

  if (!task) {
    return {
      content:
        "No personal tasks are currently available.",
      embeds: [],
      components: [],
      attachments: []
    };
  }

  const buffer = await renderProgress(
    interaction.guildId,
    interaction.user.id,
    interaction.user.username,
    task.id
  );

  const image =
    await addEntertainmentFooter(buffer);

  const description =
    `Your personal daily surgery challenge.\n\n` +
    `**Completed:** ${progress.completed}/${progress.total}\n` +
    `**Next Reset:** ${discordTimestamp(progress.expiresAt)}\n\n` +
    `Unfinished tasks expire without a penalty.`;

  const embed = createTaskEmbed(
    "My Daily Tasks",
    description,
    true
  );

  return {
    ...imagePayload(
      image,
      getPersonalTaskButtons(
        progress,
        task,
        interaction.user.id
      )
    ),
    embeds: [embed]
  };
}

async function getTaskChannel() {
  if (!clientInstance) {
    return null;
  }

  const channel =
    await clientInstance.channels.fetch(
      TASK_CHANNEL_ID
    );

  if (
    !channel ||
    !channel.isTextBased() ||
    typeof channel.send !== "function"
  ) {
    throw new Error(
      "Daily task channel is unavailable."
    );
  }

  return channel;
}

async function fetchTaskPanel(channel) {
  if (
    !database.panel ||
    !database.panel.messageId
  ) {
    return null;
  }

  try {
    return await channel.messages.fetch({
      message: database.panel.messageId,
      force: true
    });
  } catch (error) {
    if (
      Number(error.code) === 10008 ||
      Number(error.code) === 10003
    ) {
      return null;
    }

    throw error;
  }
}

async function renderPublicPanel(cycle) {
  const image =
    await renderDailyTasks(cycle);

  return addEntertainmentFooter(
    image
  );
}

async function postTaskPanel(cycle) {
  const channel =
    await getTaskChannel();

  if (!channel) {
    return null;
  }

  const buffer =
    await renderPublicPanel(cycle);

  const embed = createTaskEmbed(
    "Surg-E Daily Tasks",

    `Every surgeon receives a personalized daily challenge.\n\n` +

    `Complete your tasks in order to unlock the next objective. Advanced challenges may contain only one task.\n\n` +

    `**Next Reset:** ${discordTimestamp(cycle.expiresAt)}\n\n` +

    `Select **My Daily Tasks** below to view your objectives and progress.`,

    true
  );

  const payload = {
    ...imagePayload(
      buffer,
      getTaskButtons(cycle)
    ),

    content: null,

    embeds: [embed]
  };

  const existing =
    await fetchTaskPanel(channel);

  let message;

  if (existing) {
    message =
      await existing.edit(payload);
  } else {
    message =
      await channel.send(payload);
  }

  database.panel = {
    channelId: channel.id,
    messageId: message.id,
    designVersion: 2
  };

  saveDatabase();

  return message;
}

async function disablePreviousPanel() {
  const channel =
    await getTaskChannel();

  if (!channel) {
    return;
  }

  const message =
    await fetchTaskPanel(channel);

  if (!message) {
    return;
  }

  try {
    const embed = new EmbedBuilder()
      .setColor(0x747F8D)
      .setTitle("Daily Tasks Expired")
      .setDescription(
        "This daily challenge has ended. Use the latest daily task panel to receive your new objectives."
      );

    if (clientInstance?.user) {
      embed.setThumbnail(
        clientInstance.user.displayAvatarURL({
          size: 256
        })
      );
    }

    await message.edit({
      content: null,
      embeds: [embed],
      attachments: [],
      components: []
    });
  } catch (error) {
    if (
      Number(error.code) !== 10008
    ) {
      throw error;
    }
  }
}

function releaseSession(session) {
  const key = getUserKey(
    session.guildId,
    session.userId
  );

  if (
    sessions.get(key)?.id ===
    session.id
  ) {
    sessions.delete(key);
  }

  session.finished = true;
  session.busy = false;
}

async function expireSession(
  session,
  reason =
    "Your daily task surgery has expired."
) {
  if (session.finished) {
    return;
  }

  releaseSession(session);

  if (!session.message) {
    return;
  }

  try {
    await session.message.edit({
      content: reason,
      components: []
    });
  } catch (error) {
    if (
      Number(error.code) !== 10008
    ) {
      console.error(
        "[TASK] Expire session:",
        error
      );
    }
  }
}

async function expireOldSessions() {
  const now = Date.now();

  const cycle =
    getCurrentCycle();

  for (const session of sessions.values()) {
    if (session.finished) {
      releaseSession(session);
      continue;
    }

    if (
      !cycle ||
      session.cycleId !== cycle.id
    ) {
      await expireSession(
        session,
        "The daily tasks have reset. Start a new task from the current panel."
      );

      continue;
    }

    if (
      !session.busy &&
      now - session.updatedAt >=
        CONFIG.sessionTimeout
    ) {
      await expireSession(
        session,
        "Your task surgery expired due to inactivity."
      );

      continue;
    }

    if (
      !session.busy &&
      session.messageId &&
      session.message?.channel
    ) {
      try {
        await session.message.channel.messages.fetch({
          message: session.messageId,
          force: true
        });
      } catch (error) {
        if (
          Number(error.code) === 10008 ||
          Number(error.code) === 10003
        ) {
          releaseSession(session);
        }
      }
    }
  }
}

async function rotateDailyTasks() {
  if (rotatingTasks) {
    return;
  }

  rotatingTasks = true;

  try {
    loadDatabase();

    const previous =
      database.cycle;

    const next =
      generateDailyTasks(previous);

    if (previous) {
      await disablePreviousPanel();
    }

    const backup = clone(database);

    try {
      database.cycle = next;

      database.progress = {};

      database.processedSurgeries = {};

      database.panel = {
        channelId: TASK_CHANNEL_ID,
        messageId: null,
        designVersion: 2
      };

      saveDatabase();
    } catch (error) {
      database = backup;
      throw error;
    }

    await expireOldSessions();

    await postTaskPanel(next);

    console.log(
      `[TASK] Personal Daily Challenge #${next.number} generated.`
    );
  } catch (error) {
    console.error(
      "[TASK] Daily reset:",
      error
    );
  } finally {
    rotatingTasks = false;
  }
}

async function ensureDailyTasks() {
  if (rotatingTasks) {
    return;
  }

  loadDatabase();

  const cycle =
    getCurrentCycle();

  if (!cycle) {
    await rotateDailyTasks();
    return;
  }

  const channel =
    await getTaskChannel();

  if (!channel) {
    return;
  }

  const message =
    await fetchTaskPanel(channel);

  const correctButton =
    message?.components?.some(
      row =>
        row.components?.some(
          component =>
            component.customId ===
            `task:daily:${cycle.id}:personal`
        )
    );

  const correctEmbed =
    message?.embeds?.some(
      embed =>
        embed.title === "Surg-E Daily Tasks" &&
        embed.color === 0x57F287
    );

  if (
    !message ||
    !correctButton ||
    !correctEmbed ||
    database.panel.designVersion !== 2
  ) {
    await postTaskPanel(cycle);
  }
}

async function runScheduler() {
  if (
    schedulerBusy ||
    rotatingTasks
  ) {
    return;
  }

  schedulerBusy = true;

  try {
    await ensureDailyTasks();

    await expireOldSessions();
  } catch (error) {
    console.error(
      "[TASK] Scheduler:",
      error
    );
  } finally {
    schedulerBusy = false;
  }
}

function start(client) {
  if (client) {
    clientInstance = client;
  }

  if (!clientInstance) {
    throw new Error(
      "task.start(client) requires a Discord client."
    );
  }

  loadDatabase();

  if (scheduler) {
    return;
  }

  scheduler = setInterval(
    () => {
      runScheduler().catch(
        console.error
      );
    },
    CONFIG.checkInterval
  );

  if (
    typeof scheduler.unref ===
    "function"
  ) {
    scheduler.unref();
  }

  runScheduler().catch(
    console.error
  );

  console.log(
    "[TASK] Personal daily task system started."
  );
}

function stop() {
  if (scheduler) {
    clearInterval(scheduler);
    scheduler = null;
  }
}

function getTaskToolButtons(session) {
  const engine = getEngine();

  const originalRows =
    engine.buildButtons(
      session.patient
    );

  const rows = [];

  for (const originalRow of originalRows) {
    const rowData =
      typeof originalRow.toJSON ===
      "function"
        ? originalRow.toJSON()
        : originalRow;

    const row =
      new ActionRowBuilder();

    for (
      const component of
      rowData.components || []
    ) {
      const data =
        typeof component.toJSON ===
        "function"
          ? component.toJSON()
          : component;

      const originalId =
        data.custom_id ||
        data.customId;

      if (!originalId) {
        continue;
      }

      const tool =
        originalId
          .split(":")
          .pop();

      if (
        tool === "restart" ||
        tool === "again" ||
        tool === "mandarin"
      ) {
        continue;
      }

      if (tool === "cancel") {
        row.addComponents(
          createButton(
            `task:tool:${session.id}:${session.revision}:cancel`,
            "Abandon",
            ButtonStyle.Danger,
            session.finished
          )
        );

        continue;
      }

      const button =
        new ButtonBuilder(data)
          .setCustomId(
            `task:tool:${session.id}:${session.revision}:${tool}`
          )
          .setDisabled(
            session.finished ||
            !canUseTaskTool(
              session,
              tool
            )
          );

      row.addComponents(button);
    }

    if (row.components.length) {
      rows.push(row);
    }
  }

  return rows.slice(0, 5);
}

function canUseTaskTool(
  session,
  tool
) {
  if (
    session.finished ||
    session.patient.finished
  ) {
    return false;
  }

  if (tool === "cancel") {
    return true;
  }

  if (tool === "mandarin") {
    return false;
  }

  const patient =
    session.patient;

  if (
    tool === "fix" &&
    session.taskType === "exclusive"
  ) {
    if (
      !requirementsCompleted(session)
    ) {
      return false;
    }

    if (
      patient.sleep <= 0 ||
      patient.heartStopped
    ) {
      return false;
    }
  }

  return getEngine().canUse(
    patient,
    tool
  );
}

function normalizeExclusiveRequirements(
  session
) {
  if (
    session.taskType !==
    "exclusive"
  ) {
    return;
  }

  const patient =
    session.patient;

  if (session.requirements.pins) {
    session.requirements.pins =
      Math.min(
        session.requirements.pins,
        patient.shattered
      );
  }

  if (session.requirements.splint) {
    session.requirements.splint =
      Math.min(
        session.requirements.splint,
        patient.broken +
          patient.shattered
      );
  }

  if (session.requirements.clamp) {
    session.requirements.clamp =
      Math.min(
        session.requirements.clamp,
        patient.bleeding +
          patient.requiredCuts
      );
  }

  if (
    session.requirements.defibrillator &&
    !patient.heartStopped
  ) {
    delete session.requirements.defibrillator;
  }

  for (
    const [tool, required] of
    Object.entries(session.requirements)
  ) {
    if (required <= 0) {
      delete session.requirements[tool];
    }
  }
}

async function renderSurgeryHeader(
  session,
  width
) {
  const canvas = createCanvas();

  const progress = getProgress(
    session.guildId,
    session.userId
  );

  canvas.heading(
    `Daily Task ${session.taskId}/${progress?.total || 1}`,
    session.username.slice(0, 30)
  );

  if (
    session.taskType ===
    "exclusive"
  ) {
    const exclusive =
      getExclusiveDiagnosis(
        session.exclusiveId
      );

    canvas.centered(
      "TASK EXCLUSIVE",
      COLORS.purple,
      30
    );

    canvas.paragraph(
      exclusive?.name ||
        session.task.diagnosis,
      COLORS.white,
      35
    );

    canvas.status(
      "Surgical Repairs",
      `${session.repairsCompleted}/${session.repairsRequired}`,
      COLORS.yellow
    );

    canvas.progressBar(
      session.repairsCompleted,
      session.repairsRequired,
      COLORS.purple
    );

    const requirements =
      getRemainingRequirements(
        session
      );

    if (requirements.length) {
      canvas.paragraph(
        "Additional Treatment Requirements",
        COLORS.yellow,
        27
      );

      for (
        const requirement of
        requirements
      ) {
        canvas.status(
          getToolName(
            requirement.tool
          ),

          `${requirement.current}/${requirement.required}`,

          COLORS.blue
        );
      }
    } else {
      canvas.centered(
        "All additional requirements completed.",
        COLORS.green,
        25
      );
    }
  } else {
    canvas.paragraph(
      session.task.description,
      COLORS.white,
      27
    );
  }

  const current =
    progress?.tasks.find(
      task =>
        task.id === session.taskId
    );

  if (current) {
    canvas.status(
      "Daily Task Progress",
      `${current.current}/${current.required}`,
      COLORS.green
    );
  }

  if (session.feedback) {
    canvas.paragraph(
      session.feedback,
      COLORS.blue,
      25
    );
  }

  const buffer =
    await canvas.render();

  return sharp(buffer)
    .resize({
      width
    })
    .png()
    .toBuffer();
}

async function renderTaskSurgery(
  session
) {
  const engine =
    getEngine();

  const patientImage =
    await engine.renderSurgeryImage(
      session.patient
    );

  const patientMetadata =
    await sharp(
      patientImage
    ).metadata();

  const width =
    patientMetadata.width || 960;

  const patientHeight =
    patientMetadata.height || 600;

  const header =
    await renderSurgeryHeader(
      session,
      width
    );

  const headerMetadata =
    await sharp(header).metadata();

  const headerHeight =
    headerMetadata.height;

  const combined =
    await sharp({
      create: {
        width,

        height:
          headerHeight +
          patientHeight,

        channels: 4,

        background:
          COLORS.background
      }
    })
      .composite([
        {
          input: header,
          top: 0,
          left: 0
        },
        {
          input: patientImage,
          top: headerHeight,
          left: 0
        }
      ])
      .png()
      .toBuffer();

  return addEntertainmentFooter(
    combined
  );
}

async function renderTaskResult(
  session,
  result,
  reason
) {
  const canvas = createCanvas();

  const success =
    session.success;

  canvas.heading(
    success
      ? "Surgery Successful"
      : "Surgery Failed",

    `Daily Task ${session.taskId}`
  );

  canvas.centered(
    success
      ? "PATIENT CURED"
      : "TREATMENT UNSUCCESSFUL",

    success
      ? COLORS.green
      : COLORS.red,

    37
  );

  canvas.paragraph(
    session.taskType === "exclusive"
      ? session.task.diagnosis
      : session.patient.diagnosis,

    COLORS.white,
    30
  );

  canvas.status(
    "Surgeon",
    session.username.slice(0, 25)
  );

  canvas.status(
    "Tools Used",
    String(
      session.patient.turns || 0
    )
  );

  canvas.status(
    "Blood Remaining",

    `${Math.max(
      0,
      Math.round(
        session.patient.blood
      )
    )}%`,

    session.patient.blood > 30
      ? COLORS.green
      : COLORS.red
  );

  if (
    session.taskType ===
    "exclusive"
  ) {
    canvas.status(
      "Repairs Completed",

      `${session.repairsCompleted}/${session.repairsRequired}`,

      COLORS.purple
    );
  }

  canvas.line();

  if (reason) {
    canvas.paragraph(
      reason,

      success
        ? COLORS.green
        : COLORS.red,

      27
    );
  }

  if (
    success &&
    result?.counted
  ) {
    canvas.status(
      "Task Progress",

      `${result.current}/${result.required}`,

      COLORS.green
    );

    canvas.progressBar(
      result.current,
      result.required
    );

    if (result.completed) {
      canvas.centered(
        "DAILY TASK COMPLETED",
        COLORS.green,
        35
      );

      if (!result.allCompleted) {
        canvas.centered(
          "NEXT TASK UNLOCKED",
          COLORS.yellow,
          30
        );
      }
    }

    if (result.allCompleted) {
      canvas.centered(
        "ALL DAILY TASKS COMPLETED",
        COLORS.green,
        31
      );
    }
  } else if (success) {
    canvas.paragraph(
      "This surgery did not increase daily task progress.",
      COLORS.yellow,
      25
    );
  } else {
    canvas.paragraph(
      "Failed attempts do not increase task progress.",
      COLORS.yellow,
      25
    );

    canvas.paragraph(
      "You may attempt the task again without a penalty.",
      COLORS.blue,
      25
    );
  }

  canvas.line();

  canvas.centered(
    "Select My Daily Tasks to continue.",
    COLORS.blue,
    26
  );

  const buffer =
    await canvas.render();

  return addEntertainmentFooter(
    buffer
  );
}

function getResultButtons(session) {
  const cycle =
    getCurrentCycle();

  if (
    !cycle ||
    cycle.id !== session.cycleId
  ) {
    return [];
  }

  const progress = getProgress(
    session.guildId,
    session.userId
  );

  if (!progress) {
    return [];
  }

  const task =
    progress.tasks.find(
      item =>
        item.id === session.taskId
    );

  const completed =
    Boolean(task?.completed);

  const nextTask =
    progress.tasks.find(
      item =>
        item.id > session.taskId &&
        item.unlocked &&
        !item.completed
    );

  const row =
    new ActionRowBuilder();

  if (!completed) {
    row.addComponents(
      createButton(
        `task:retry:${session.cycleId}:${session.taskId}:${session.userId}`,
        session.success
          ? "Continue Task"
          : "Try Again",
        ButtonStyle.Success
      )
    );
  }

  if (completed && nextTask) {
    row.addComponents(
      createButton(
        `task:personal:${cycle.id}:${session.userId}:open:${nextTask.id}`,
        "Next Task",
        ButtonStyle.Success
      )
    );
  }

  row.addComponents(
    createButton(
      `task:personal:${cycle.id}:${session.userId}:open:${session.taskId}`,
      "My Daily Tasks",
      ButtonStyle.Primary
    )
  );

  return [row];
}

async function updateSessionMessage(
  session
) {
  if (
    session.finished ||
    !session.message
  ) {
    return;
  }

  const buffer =
    await renderTaskSurgery(
      session
    );

  if (session.finished) {
    return;
  }

  await session.message.edit(
    imagePayload(
      buffer,

      getTaskToolButtons(
        session
      )
    )
  );
}

function getFailureReason(patient) {
  if (patient.blood <= 0) {
    return "The patient lost too much blood.";
  }

  if (patient.temp > 110) {
    return "The patient's temperature became critical.";
  }

  if (
    patient.heartStopped &&
    patient.heartTurns >= 2
  ) {
    return "The patient's heart could not be restarted.";
  }

  if (
    patient.finished &&
    !patient.success
  ) {
    return (
      patient.feedback ||
      "The surgery was unsuccessful."
    );
  }

  return null;
}

function isExclusiveTreatmentComplete(
  session
) {
  const patient = session.patient;

  return (
    session.repairsCompleted >=
      session.repairsRequired &&

    requirementsCompleted(session) &&

    patient.fixed &&

    patient.incisions <= 0 &&

    patient.broken <= 0 &&

    patient.shattered <= 0 &&

    patient.bleeding <= 0 &&

    (patient.incisionBleeding || 0) <= 0 &&

    patient.temp <= 100.4 &&

    patient.blood > 0 &&

    !patient.heartStopped
  );
}

function applyExclusiveTool(
  session,
  tool
) {
  const engine = getEngine();

  const patient =
    session.patient;

  const previousTurns =
    patient.turns || 0;

  const previousSkillFails =
    patient.skillFails || 0;

  const previouslyFixed =
    Boolean(patient.fixed);

  engine.applyTool(
    patient,
    tool
  );

  const successfulAction =
    patient.turns > previousTurns &&
    patient.skillFails ===
      previousSkillFails;

  if (successfulAction) {
    session.toolUsage[tool] =
      (session.toolUsage[tool] || 0) + 1;
  }

  if (
    tool === "fix" &&
    successfulAction &&
    !previouslyFixed &&
    patient.fixed
  ) {
    session.repairsCompleted =
      Math.min(
        session.repairsRequired,
        session.repairsCompleted + 1
      );

    if (
      session.repairsCompleted <
      session.repairsRequired
    ) {
      patient.fixed = false;
      patient.fixUnlocked = true;

      if (patient.success) {
        patient.finished = false;
        patient.success = false;
      }

      session.feedback =
        `Repair completed. ${session.repairsRequired - session.repairsCompleted} additional repair(s) required.`;
    } else {
      session.feedback =
        "All surgical repairs have been completed.";
    }
  } else {
    session.feedback =
      patient.feedback ||
      `${getToolName(tool)} used.`;
  }

  const failure =
    getFailureReason(patient);

  if (failure) {
    return {
      finished: true,
      success: false,
      reason: failure
    };
  }

  if (
    isExclusiveTreatmentComplete(
      session
    )
  ) {
    patient.finished = true;
    patient.success = true;

    return {
      finished: true,
      success: true,
      reason:
        "The exclusive diagnosis was successfully treated."
    };
  }

  if (
    patient.finished &&
    patient.success
  ) {
    patient.finished = false;
    patient.success = false;
  }

  return {
    finished: false,
    success: false,
    reason: null
  };
}

function applyNormalTaskTool(
  session,
  tool
) {
  const engine = getEngine();

  engine.applyTool(
    session.patient,
    tool
  );

  session.feedback =
    session.patient.feedback ||
    `${getToolName(tool)} used.`;

  if (
    session.patient.finished
  ) {
    return {
      finished: true,

      success:
        Boolean(
          session.patient.success
        ),

      reason:
        session.patient.success
          ? "The patient was successfully treated."
          : getFailureReason(
              session.patient
            ) ||
            "The surgery was unsuccessful."
    };
  }

  const failure =
    getFailureReason(
      session.patient
    );

  if (failure) {
    return {
      finished: true,
      success: false,
      reason: failure
    };
  }

  return {
    finished: false,
    success: false,
    reason: null
  };
}

async function finishTaskSession(
  session,
  success,
  reason
) {
  if (session.finished) {
    return;
  }

  session.success =
    Boolean(success);

  session.patient.finished = true;

  session.patient.success =
    Boolean(success);

  session.updatedAt =
    Date.now();

  let result = null;

  if (success) {
    try {
      result =
        recordTaskCompletion(
          session.guildId,
          session.userId,
          session.taskId,
          session.patient.id,
          session.cycleId
        );
    } catch (error) {
      console.error(
        "[TASK] Save completion:",
        error
      );

      reason =
        "The surgery was successful, but task progress could not be saved.";
    }
  }

  releaseSession(session);

  if (!session.message) {
    return;
  }

  try {
    const buffer =
      await renderTaskResult(
        session,
        result,
        reason
      );

    const buttons =
      getResultButtons(session);

    const embed =
      createTaskEmbed(
        success
          ? "Task Surgery Successful"
          : "Task Surgery Failed",

        success
          ? result?.counted
            ? `**Progress:** ${result.current}/${result.required}\n\n${
                result.allCompleted
                  ? "All your daily tasks have been completed."
                  : result.completed
                    ? "Your next task has been unlocked."
                    : "Continue your current task to complete the objective."
              }`
            : "The surgery was successful, but no additional task progress was recorded."
          : "You may retry this task without a penalty.",

        true
      );

    await session.message.edit({
      ...imagePayload(
        buffer,
        buttons
      ),

      embeds: [embed]
    });
  } catch (error) {
    if (
      Number(error.code) === 10008 ||
      Number(error.code) === 10003
    ) {
      return;
    }

    console.error(
      "[TASK] Render result:",
      error
    );

    try {
      const description =
        success
          ? result?.counted
            ? `Task progress: ${result.current}/${result.required}`
            : reason
          : reason;

      await session.message.edit({
        content:
          `${success ? "Surgery successful." : "Surgery failed."}\n${description || ""}`,

        embeds: [],
        attachments: [],

        components:
          getResultButtons(session),

        allowedMentions: {
          parse: []
        }
      });
    } catch (fallbackError) {
      console.error(
        "[TASK] Result fallback:",
        fallbackError
      );
    }
  }
}

async function replyPrivate(
  interaction,
  content
) {
  const payload = {
    content,

    ephemeral: true,

    allowedMentions: {
      parse: []
    }
  };

  try {
    if (
      interaction.deferred ||
      interaction.replied
    ) {
      return await interaction.followUp(
        payload
      );
    }

    return await interaction.reply(
      payload
    );
  } catch (error) {
    if (
      Number(error.code) !== 10062 &&
      Number(error.code) !== 40060
    ) {
      console.error(
        "[TASK] Private reply:",
        error
      );
    }

    return null;
  }
}

async function recoverActiveSession(
  guildId,
  userId
) {
  const session =
    getSession(
      guildId,
      userId
    );

  if (!session) {
    return;
  }

  if (session.finished) {
    releaseSession(session);
    return;
  }

  const cycle =
    getCurrentCycle();

  if (
    !cycle ||
    session.cycleId !== cycle.id
  ) {
    await expireSession(
      session,
      "This daily task has expired."
    );

    return;
  }

  if (session.busy) {
    return;
  }

  if (
    Date.now() -
      session.updatedAt >=
      CONFIG.sessionTimeout
  ) {
    await expireSession(
      session,
      "Your previous task surgery expired due to inactivity."
    );

    return;
  }

  if (
    !session.messageId ||
    !session.message
  ) {
    if (
      Date.now() -
        session.createdAt >
      30000
    ) {
      releaseSession(session);
    }

    return;
  }

  try {
    await session.message.channel.messages.fetch({
      message:
        session.messageId,

      force: true
    });
  } catch (error) {
    if (
      Number(error.code) === 10008 ||
      Number(error.code) === 10003
    ) {
      releaseSession(session);
      return;
    }

    console.error(
      "[TASK] Recover session:",
      error
    );
  }
}

async function beginTask(
  interaction,
  cycleId,
  taskId
) {
  if (!interaction.guildId) {
    return replyPrivate(
      interaction,
      "Daily tasks can only be completed inside the server."
    );
  }

  if (
    interaction.channelId !==
    TASK_CHANNEL_ID
  ) {
    return replyPrivate(
      interaction,
      `Daily tasks are available in <#${TASK_CHANNEL_ID}>.`
    );
  }

  const cycle =
    getCurrentCycle();

  if (
    !cycle ||
    cycle.id !== cycleId
  ) {
    return replyPrivate(
      interaction,
      "These daily tasks have expired. Please use the latest daily task panel."
    );
  }

  const progress =
    getProgress(
      interaction.guildId,
      interaction.user.id
    );

  const task =
    progress?.tasks.find(
      item =>
        item.id === Number(taskId)
    );

  if (!task) {
    return replyPrivate(
      interaction,
      "This task is unavailable."
    );
  }

  if (task.completed) {
    return replyPrivate(
      interaction,
      "You have already completed this task."
    );
  }

  if (!task.unlocked) {
    return replyPrivate(
      interaction,
      "Complete your previous task before starting this one."
    );
  }

  if (
    task.type === "examination"
  ) {
    const embed =
      createTaskEmbed(
        "Daily Examination Challenge",

        `Complete an examination with a score of at least **${task.minimumScore}%**.\n\n` +

        `**How to complete:**\n` +

        `1. Use the \`/examination\` command in the surgery channel.\n` +

        `2. Start an available examination or practice examination.\n` +

        `3. Complete the examination and achieve the required score.\n\n` +

        `Your daily task progress will update automatically.\n\n` +

        `**Next Reset:** ${discordTimestamp(cycle.expiresAt)}`
      );

    const payload = {
      embeds: [embed],
      ephemeral: true
    };

    if (
      interaction.deferred ||
      interaction.replied
    ) {
      return interaction.followUp(
        payload
      );
    }

    return interaction.reply(
      payload
    );
  }

  await recoverActiveSession(
    interaction.guildId,
    interaction.user.id
  );

  const unavailable =
    getAvailability(
      interaction.guildId,
      interaction.user.id
    );

  if (unavailable) {
    return replyPrivate(
      interaction,
      unavailable
    );
  }

  const latestCycle =
    getCurrentCycle();

  if (
    !latestCycle ||
    latestCycle.id !== cycleId
  ) {
    return replyPrivate(
      interaction,
      "Your daily tasks have reset. Please open the latest task panel."
    );
  }

  const latestProgress =
    getProgress(
      interaction.guildId,
      interaction.user.id
    );

  const latestTask =
    latestProgress?.tasks.find(
      item =>
        item.id === Number(taskId)
    );

  if (
    !latestTask ||
    latestTask.completed ||
    !latestTask.unlocked
  ) {
    return replyPrivate(
      interaction,
      "This task is no longer available."
    );
  }

  const session =
    createSession(
      interaction,
      latestTask,
      latestCycle
    );

  normalizeExclusiveRequirements(
    session
  );

  const key =
    getUserKey(
      session.guildId,
      session.userId
    );

  sessions.set(
    key,
    session
  );

  session.busy = true;

  try {
    await interaction.deferReply({
      ephemeral: false
    });

    const buffer =
      await renderTaskSurgery(
        session
      );

    const currentCycle =
      getCurrentCycle();

    if (
      session.finished ||
      !currentCycle ||
      currentCycle.id !== session.cycleId
    ) {
      releaseSession(session);

      return interaction.editReply({
        content:
          "This daily task has expired.",

        components: [],
        embeds: [],
        attachments: []
      });
    }

    const message =
      await interaction.editReply(
        imagePayload(
          buffer,

          getTaskToolButtons(
            session
          ),

          `<@${session.userId}>`
        )
      );

    session.message =
      message;

    session.messageId =
      message.id;

    session.updatedAt =
      Date.now();

    if (session.finished) {
      await message.edit({
        content:
          "This task surgery is no longer active.",

        components: []
      }).catch(() => {});

      return;
    }

    session.busy = false;

    return message;
  } catch (error) {
    releaseSession(session);

    console.error(
      "[TASK] Start surgery:",
      error
    );

    if (
      interaction.deferred ||
      interaction.replied
    ) {
      return interaction.editReply({
        content:
          "Unable to start your task surgery. Please try again.",

        components: [],
        embeds: [],
        attachments: []
      }).catch(() => {});
    }

    return replyPrivate(
      interaction,
      "Unable to start your task surgery. Please try again."
    );
  } finally {
    session.busy = false;
  }
}

async function showProgress(
  interaction,
  selectedTaskId = null
) {
  if (!interaction.guildId) {
    return replyPrivate(
      interaction,
      "Daily tasks are only available inside the server."
    );
  }

  try {
    await interaction.deferReply({
      ephemeral: true
    });

    const payload =
      await buildPersonalTaskPayload(
        interaction,
        selectedTaskId
      );

    return interaction.editReply(
      payload
    );
  } catch (error) {
    console.error(
      "[TASK] Show progress:",
      error
    );

    if (
      interaction.deferred ||
      interaction.replied
    ) {
      return interaction.editReply({
        content:
          "Unable to load your daily tasks. Please try again.",

        components: [],
        embeds: [],
        attachments: []
      }).catch(() => {});
    }

    return replyPrivate(
      interaction,
      "Unable to load your daily tasks."
    );
  }
}

async function handleDailyButton(
  interaction,
  parts
) {
  const cycleId =
    parts[2];

  const action =
    parts[3];

  if (
    interaction.channelId !==
    TASK_CHANNEL_ID
  ) {
    return replyPrivate(
      interaction,
      `Please use the daily task panel in <#${TASK_CHANNEL_ID}>.`
    );
  }

  const cycle =
    getCurrentCycle();

  if (
    !cycle ||
    cycle.id !== cycleId
  ) {
    return replyPrivate(
      interaction,
      "This daily task panel has expired."
    );
  }

  if (
    database.panel?.messageId &&
    interaction.message?.id !==
      database.panel.messageId
  ) {
    return replyPrivate(
      interaction,
      "Please use the latest daily task panel."
    );
  }

  if (
    action === "personal" ||
    action === "progress"
  ) {
    return showProgress(
      interaction
    );
  }

  return replyPrivate(
    interaction,
    "This task button is outdated. Please use My Daily Tasks."
  );
}

async function handlePersonalButton(
  interaction,
  parts
) {
  const cycleId =
    parts[2];

  const ownerId =
    parts[3];

  const action =
    parts[4];

  const taskId =
    Number(parts[5]);

  if (
    interaction.user.id !==
    ownerId
  ) {
    return replyPrivate(
      interaction,
      "These daily tasks belong to another surgeon."
    );
  }

  if (
    interaction.channelId !==
    TASK_CHANNEL_ID
  ) {
    return replyPrivate(
      interaction,
      `Daily tasks are available in <#${TASK_CHANNEL_ID}>.`
    );
  }

  const cycle =
    getCurrentCycle();

  if (
    !cycle ||
    cycle.id !== cycleId
  ) {
    return replyPrivate(
      interaction,
      "Your daily tasks have expired. Open the latest daily task panel."
    );
  }

  if (
    !Number.isInteger(taskId) ||
    taskId < 1 ||
    taskId > 3
  ) {
    return replyPrivate(
      interaction,
      "Invalid daily task."
    );
  }

  const progress =
    getProgress(
      interaction.guildId,
      interaction.user.id
    );

  const task =
    progress?.tasks.find(
      item => item.id === taskId
    );

  if (!task) {
    return replyPrivate(
      interaction,
      "This task does not exist."
    );
  }

  if (!task.unlocked) {
    return replyPrivate(
      interaction,
      "Complete your previous task to unlock this objective."
    );
  }

  if (action === "start") {
    return beginTask(
      interaction,
      cycleId,
      taskId
    );
  }

  if (action === "open") {
    return showProgress(
      interaction,
      taskId
    );
  }

  if (
    action === "view" ||
    action === "refresh"
  ) {
    try {
      await interaction.deferUpdate();

      const payload =
        await buildPersonalTaskPayload(
          interaction,
          taskId
        );

      return interaction.editReply(
        payload
      );
    } catch (error) {
      console.error(
        "[TASK] Personal navigation:",
        error
      );

      return replyPrivate(
        interaction,
        "Unable to update your daily task panel."
      );
    }
  }

  return replyPrivate(
    interaction,
    "Invalid task action."
  );
}

async function handleRetryButton(
  interaction,
  parts
) {
  const cycleId =
    parts[2];

  const taskId =
    Number(parts[3]);

  const ownerId =
    parts[4];

  if (
    interaction.user.id !==
    ownerId
  ) {
    return replyPrivate(
      interaction,
      "Only the original surgeon can continue this task."
    );
  }

  if (
    !Number.isInteger(taskId) ||
    taskId < 1 ||
    taskId > 3
  ) {
    return replyPrivate(
      interaction,
      "Invalid daily task."
    );
  }

  return beginTask(
    interaction,
    cycleId,
    taskId
  );
}

async function handleToolButton(
  interaction,
  parts
) {
  const sessionId =
    parts[2];

  const revision =
    Number(parts[3]);

  const tool =
    parts[4];

  if (!interaction.guildId) {
    return replyPrivate(
      interaction,
      "This surgery is unavailable."
    );
  }

  const session =
    getSession(
      interaction.guildId,
      interaction.user.id
    );

  if (
    !session ||
    session.id !== sessionId
  ) {
    const otherSession =
      Array.from(
        sessions.values()
      ).find(
        item =>
          item.id === sessionId &&
          item.guildId === interaction.guildId
      );

    if (otherSession) {
      return replyPrivate(
        interaction,
        "Only the assigned surgeon can use these tools."
      );
    }

    return replyPrivate(
      interaction,
      "This task surgery is no longer active."
    );
  }

  if (
    session.userId !==
    interaction.user.id
  ) {
    return replyPrivate(
      interaction,
      "This surgery belongs to another surgeon."
    );
  }

  if (
    session.channelId !==
    interaction.channelId
  ) {
    return replyPrivate(
      interaction,
      "This surgery is unavailable in this channel."
    );
  }

  if (
    session.messageId &&
    interaction.message?.id !==
      session.messageId
  ) {
    return replyPrivate(
      interaction,
      "This surgery message is outdated."
    );
  }

  if (session.finished) {
    return replyPrivate(
      interaction,
      "This surgery has already ended."
    );
  }

  if (session.busy) {
    return replyPrivate(
      interaction,
      "Your previous action is still being processed."
    );
  }

  if (
    revision !== session.revision
  ) {
    return replyPrivate(
      interaction,
      "The surgery has already been updated. Please use the latest buttons."
    );
  }

  const cycle =
    getCurrentCycle();

  if (
    !cycle ||
    cycle.id !== session.cycleId
  ) {
    await expireSession(
      session,
      "The daily tasks have reset."
    );

    return replyPrivate(
      interaction,
      "Your daily tasks have expired."
    );
  }

  if (
    Date.now() -
      session.updatedAt >=
      CONFIG.sessionTimeout
  ) {
    await expireSession(
      session,
      "Your task surgery expired due to inactivity."
    );

    return replyPrivate(
      interaction,
      "Your surgery has expired. You may start a new one."
    );
  }

  const validTools = [
    "antiseptic",
    "scalpel",
    "fix",
    "labkit",
    "antibiotics",
    "splint",
    "clamp",
    "sponge",
    "transfusion",
    "anesthetic",
    "defibrillator",
    "pins",
    "stitches",
    "ultrasound",
    "cancel"
  ];

  if (!validTools.includes(tool)) {
    return replyPrivate(
      interaction,
      "Invalid surgical tool."
    );
  }

  if (
    !canUseTaskTool(
      session,
      tool
    )
  ) {
    return replyPrivate(
      interaction,
      "You cannot use this tool at the moment."
    );
  }

  session.busy = true;

  let backup = null;

  try {
    await interaction.deferUpdate();

    if (session.finished) {
      return;
    }

    const currentCycle =
      getCurrentCycle();

    if (
      !currentCycle ||
      currentCycle.id !==
        session.cycleId
    ) {
      await expireSession(
        session,
        "Your daily tasks have reset."
      );

      return;
    }

    if (
      !session.message &&
      interaction.message
    ) {
      session.message =
        interaction.message;

      session.messageId =
        interaction.message.id;
    }

    if (tool === "cancel") {
      return await finishTaskSession(
        session,
        false,
        "The surgeon abandoned the treatment."
      );
    }

    backup = {
      patient:
        clone(session.patient),

      toolUsage:
        clone(session.toolUsage),

      repairsCompleted:
        session.repairsCompleted,

      revision:
        session.revision,

      feedback:
        session.feedback,

      updatedAt:
        session.updatedAt
    };

    let result;

    if (
      session.taskType ===
      "exclusive"
    ) {
      result =
        applyExclusiveTool(
          session,
          tool
        );
    } else {
      result =
        applyNormalTaskTool(
          session,
          tool
        );
    }

    session.revision += 1;

    session.updatedAt =
      Date.now();

    session.patient.updatedAt =
      Date.now();

    if (result.finished) {
      return await finishTaskSession(
        session,
        result.success,
        result.reason
      );
    }

    await updateSessionMessage(
      session
    );
  } catch (error) {
    if (
      Number(error.code) === 10008 ||
      Number(error.code) === 10003
    ) {
      releaseSession(session);

      return replyPrivate(
        interaction,
        "Your surgery message was deleted. You can now start another task surgery."
      );
    }

    if (
      backup &&
      !session.finished
    ) {
      session.patient =
        backup.patient;

      session.toolUsage =
        backup.toolUsage;

      session.repairsCompleted =
        backup.repairsCompleted;

      session.revision =
        backup.revision;

      session.feedback =
        backup.feedback;

      session.updatedAt =
        backup.updatedAt;
    }

    console.error(
      "[TASK] Surgical tool:",
      error
    );

    if (!session.finished) {
      return replyPrivate(
        interaction,
        "Unable to process this tool. Please try again."
      );
    }
  } finally {
    session.busy = false;
  }
}

async function handleButton(
  interaction
) {
  if (
    !interaction.isButton() ||
    !interaction.customId.startsWith(
      "task:"
    )
  ) {
    return false;
  }

  const parts =
    interaction.customId.split(":");

  const action =
    parts[1];

  try {
    loadDatabase();

    if (action === "daily") {
      await handleDailyButton(
        interaction,
        parts
      );

      return true;
    }

    if (action === "personal") {
      await handlePersonalButton(
        interaction,
        parts
      );

      return true;
    }

    if (action === "retry") {
      await handleRetryButton(
        interaction,
        parts
      );

      return true;
    }

    if (action === "tool") {
      await handleToolButton(
        interaction,
        parts
      );

      return true;
    }

    await replyPrivate(
      interaction,
      "This daily task button is invalid."
    );

    return true;
  } catch (error) {
    console.error(
      "[TASK] Interaction:",
      error
    );

    await replyPrivate(
      interaction,
      "An error occurred while processing your daily task. Please try again."
    );

    return true;
  }
}

async function execute(
  interaction
) {
  if (!interaction.guildId) {
    return replyPrivate(
      interaction,
      "Daily tasks are only available inside the server."
    );
  }

  if (
    interaction.channelId !==
    TASK_CHANNEL_ID
  ) {
    return replyPrivate(
      interaction,
      `Please visit <#${TASK_CHANNEL_ID}> to view your daily tasks.`
    );
  }

  const cycle =
    getCurrentCycle();

  if (!cycle) {
    return replyPrivate(
      interaction,
      "New daily tasks are being prepared. Please try again shortly."
    );
  }

  return showProgress(
    interaction
  );
}

async function handleMessageDelete(
  message
) {
  if (!message?.id) {
    return;
  }

  for (
    const session of
    sessions.values()
  ) {
    if (
      session.messageId ===
        message.id ||

      session.message?.id ===
        message.id
    ) {
      releaseSession(session);

      console.log(
        `[TASK] Released deleted surgery session for ${session.userId}.`
      );
    }
  }

  if (
    database.panel?.messageId ===
    message.id
  ) {
    database.panel.messageId =
      null;

    try {
      saveDatabase();
    } catch (error) {
      console.error(
        "[TASK] Save deleted panel:",
        error
      );
    }

    if (clientInstance) {
      await runScheduler();
    }
  }
}

async function handleMessageDeleteBulk(
  messages
) {
  if (!messages) {
    return;
  }

  const collection =
    typeof messages.values ===
    "function"
      ? Array.from(
          messages.values()
        )
      : Array.isArray(messages)
        ? messages
        : [];

  let panelDeleted = false;

  const deletedIds =
    new Set(
      collection
        .filter(
          message => message?.id
        )
        .map(
          message => message.id
        )
    );

  for (
    const session of
    sessions.values()
  ) {
    if (
      deletedIds.has(
        session.messageId
      ) ||

      deletedIds.has(
        session.message?.id
      )
    ) {
      releaseSession(session);

      console.log(
        `[TASK] Released bulk-deleted surgery session for ${session.userId}.`
      );
    }
  }

  if (
    database.panel?.messageId &&
    deletedIds.has(
      database.panel.messageId
    )
  ) {
    database.panel.messageId =
      null;

    panelDeleted = true;
  }

  if (panelDeleted) {
    try {
      saveDatabase();
    } catch (error) {
      console.error(
        "[TASK] Save bulk-deleted panel:",
        error
      );
    }

    if (clientInstance) {
      await runScheduler();
    }
  }
}

function getDailyTasks(
  guildId = null,
  userId = null
) {
  const cycle =
    getCurrentCycle();

  if (!cycle) {
    return null;
  }

  if (
    guildId &&
    userId
  ) {
    return getProgress(
      guildId,
      userId
    );
  }

  return clone(cycle);
}

function getExclusiveDiagnoses() {
  return clone(
    EXCLUSIVE_DIAGNOSES
  );
}

module.exports = {
  start,
  stop,
  execute,
  handleButton,
  handleMessageDelete,
  handleMessageDeleteBulk,
  recordSurgery,
  recordExamination,
  isTaskActive,
  getProgress,
  getDailyTasks,
  getExclusiveDiagnoses
};
