const {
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
  normalMinimum: 5,
  normalMaximum: 15,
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
    dirt: 4,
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
let weatherBase64 = null;

let database = {
  version: 1,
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
  return JSON.parse(
    JSON.stringify(value)
  );
}

function randomInt(min, max) {
  return Math.floor(
    Math.random() *
    (max - min + 1)
  ) + min;
}

function pick(array) {
  if (!array.length) {
    return null;
  }

  return array[
    randomInt(
      0,
      array.length - 1
    )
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
      version: 1,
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
    JSON.stringify(
      database,
      null,
      2
    ),
    "utf8"
  );

  fs.renameSync(
    temporary,
    DATABASE_FILE
  );
}

function getCompatibleDiagnoses(pool) {
  const engine = getEngine();

  const names = new Set(
    engine.diagnoses.map(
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
function generateAdvancedTask(
  hardDiagnosis,
  hardAmount
) {
  if (Math.random() < 0.5) {
    return {
      id: 2,
      type: "hard",
      title: "Advanced Surgery",
      difficulty: "Hard",
      diagnosis: hardDiagnosis,
      required: hardAmount,
      description:
        `Successfully treat ${hardDiagnosis} ${hardAmount} times.`
    };
  }

  const challenges = [
    {
      licenseId: "intern",
      licenseName: "Medical Intern",
      minimumScore: 70,
      required: 2
    },
    {
      licenseId: "intern",
      licenseName: "Medical Intern",
      minimumScore: 90,
      required: 1
    },
    {
      licenseId: "licensed",
      licenseName: "Licensed Surgeon",
      minimumScore: 75,
      required: 1
    },
    {
      licenseId: "licensed",
      licenseName: "Licensed Surgeon",
      minimumScore: 85,
      required: 1
    },
    {
      licenseId: null,
      licenseName: null,
      minimumScore: 80,
      required: 2
    },
    {
      licenseId: null,
      licenseName: null,
      minimumScore: 90,
      required: 1
    }
  ];

  const challenge = pick(challenges);

  const examName = challenge.licenseName
    ? `${challenge.licenseName} examination`
    : "examination";

  return {
    id: 2,
    type: "examination",
    title: "Examination Challenge",
    difficulty: "Hard",
    licenseId: challenge.licenseId,
    minimumScore: challenge.minimumScore,
    required: challenge.required,
    description:
      `Complete ${challenge.required} ${examName}${challenge.required > 1 ? "s" : ""} with a score of at least ${challenge.minimumScore}%. Practice examinations are accepted.`
  };
}
function generateDailyTasks(previous = null) {
  const now = Date.now();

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
        availableNames.has(
          diagnosis.base
        )
    );

  if (
    !normalPool.length ||
    !hardPool.length ||
    !exclusivePool.length
  ) {
    throw new Error(
      "Compatible daily task diagnoses are missing."
    );
  }

  const previousHard =
    previous?.tasks?.[1]?.diagnosis;

  const previousExclusive =
    previous?.tasks?.[2]?.exclusiveId;

  const filteredHard =
    hardPool.filter(
      name => name !== previousHard
    );

  const filteredExclusive =
    exclusivePool.filter(
      diagnosis =>
        diagnosis.id !== previousExclusive
    );

  const hardDiagnosis = pick(
    filteredHard.length
      ? filteredHard
      : hardPool
  );

  const exclusive = pick(
    filteredExclusive.length
      ? filteredExclusive
      : exclusivePool
  );

  const normalAmount = randomInt(
    CONFIG.normalMinimum,
    CONFIG.normalMaximum
  );

  const hardAmount = randomInt(
    CONFIG.hardMinimum,
    CONFIG.hardMaximum
  );

  const exclusiveAmount =
    exclusive.difficulty === "Nightmare"
      ? 1
      : exclusive.difficulty === "Extreme"
        ? randomInt(1, 2)
        : randomInt(
            CONFIG.exclusiveMinimum,
            CONFIG.exclusiveMaximum
          );

  return {
    id: createId(),

    number:
      (previous?.number || 0) + 1,

    createdAt: now,

    expiresAt:
      now + CONFIG.resetInterval,

    tasks: [
      {
        id: 1,
        type: "normal",
        title: "Normal Surgery",
        difficulty: "Normal",
        diagnosis: null,
        required: normalAmount,
        description:
          `Successfully complete ${normalAmount} normal surgeries.`
      },
generateAdvancedTask(
  hardDiagnosis,
  hardAmount
),
      {
        id: 3,
        type: "exclusive",
        title: "Task Exclusive",
        difficulty: exclusive.difficulty,
        exclusiveId: exclusive.id,
        diagnosis:
          `${exclusive.name} (Task Exclusive)`,
        required: exclusiveAmount,
        description:
          `Successfully treat ${exclusive.name} ${exclusiveAmount} ${exclusiveAmount === 1 ? "time" : "times"}.`
      }
    ]
  };
}

function getCurrentCycle() {
  loadDatabase();

  if (
    !database.cycle ||
    !Array.isArray(
      database.cycle.tasks
    ) ||
    database.cycle.tasks.length !== 3 ||
    Date.now() >=
      database.cycle.expiresAt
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

  let record =
    database.progress[key];

  if (
    !record ||
    record.cycleId !== cycle.id
  ) {
    record = {
      cycleId: cycle.id,
      counts: {
        1: 0,
        2: 0,
        3: 0
      },
      completed: {
        1: false,
        2: false,
        3: false
      },
      updatedAt: Date.now()
    };

    database.progress[key] =
      record;
  }

  return record;
}

function getProgress(guildId, userId) {
  const cycle = getCurrentCycle();

  const record = getProgressRecord(
    guildId,
    userId
  );

  if (!cycle || !record) {
    return null;
  }

  const tasks = cycle.tasks.map(
    task => {
      const current = Math.min(
        task.required,
        Number(
          record.counts[task.id]
        ) || 0
      );

      return {
        ...clone(task),
        current,
        completed:
          current >= task.required
      };
    }
  );

  return {
    cycleId: cycle.id,
    cycleNumber: cycle.number,
    expiresAt: cycle.expiresAt,
    tasks,
    completed: tasks.filter(
      task => task.completed
    ).length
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

  const task = cycle.tasks.find(
    item => item.id === taskId
  );

  if (!task) {
    return {
      counted: false,
      reason: "invalid_task"
    };
  }

  const processedKey =
    `${guildId}:${userId}:${cycleId}:${taskId}:${surgeryId}`;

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

  const record = getProgressRecord(
    guildId,
    userId
  );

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
    record.counts[taskId] =
      Math.min(
        task.required,
        record.counts[taskId] + 1
      );

    record.completed[taskId] =
      record.counts[taskId] >=
      task.required;

    record.updatedAt =
      Date.now();

    database.processedSurgeries[
      processedKey
    ] = Date.now();

    saveDatabase();

    return {
      counted: true,
      current:
        record.counts[taskId],
      required:
        task.required,
      completed:
        record.completed[taskId],
      allCompleted:
        cycle.tasks.every(
          item =>
            record.completed[
              item.id
            ]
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

  if (!cycle) {
    return [];
  }

  if (
    Number(patient.createdAt) <
    cycle.createdAt
  ) {
    return [];
  }

  const results = [];

  for (const task of cycle.tasks) {
    if (task.type === "exclusive") {
      continue;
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
        patient.diagnosis ===
        task.diagnosis;
    }

    if (!qualifies) {
      continue;
    }

    const result =
      recordTaskCompletion(
        patient.guildId,
        patient.userId,
        task.id,
        patient.id,
        cycle.id
      );

    if (result.counted) {
      results.push({
        taskId: task.id,
        ...result
      });
    }
  }

  return results;
}
function recordExamination(result) {
  if (
    !result ||
    !result.id ||
    !result.guildId ||
    !result.userId ||
    !Number.isFinite(result.score) ||
    !Number.isFinite(result.startedAt) ||
    !Number.isFinite(result.completedAt)
  ) {
    return [];
  }

  const cycle = getCurrentCycle();

  if (!cycle) {
    return [];
  }

  if (
    result.startedAt < cycle.createdAt ||
    result.completedAt >= cycle.expiresAt
  ) {
    return [];
  }

  const results = [];

  for (const task of cycle.tasks) {
    if (task.type !== "examination") {
      continue;
    }

    if (
      task.licenseId &&
      result.licenseId !== task.licenseId
    ) {
      continue;
    }

    if (
      result.score <
      (task.minimumScore || 0)
    ) {
      continue;
    }

    const completion =
      recordTaskCompletion(
        result.guildId,
        result.userId,
        task.id,
        `exam-${result.id}`,
        cycle.id
      );

    if (completion.counted) {
      results.push({
        taskId: task.id,
        ...completion
      });
    }
  }

  return results;
}
function getSession(guildId, userId) {
  return sessions.get(
    getUserKey(
      guildId,
      userId
    )
  ) || null;
}

function isTaskActive(guildId, userId) {
  const session = getSession(
    guildId,
    userId
  );

  return Boolean(
    session &&
    !session.finished
  );
}

function getAvailability(
  guildId,
  userId
) {
  if (
    isTaskActive(
      guildId,
      userId
    )
  ) {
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
    ],
    [
      "./surgdraft.js",
      "isDraftActive",
      "You are currently participating in a surgical draft."
    ]
  ];

  for (
    const [
      filename,
      functionName,
      message
    ] of checks
  ) {
    const fullPath = path.join(
      __dirname,
      filename
    );

    if (!fs.existsSync(fullPath)) {
      continue;
    }

    const feature = require(
      filename
    );

    if (
      typeof feature[
        functionName
      ] !== "function"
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

  const patient =
    engine.createPatient(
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
  patient.taskExclusiveId =
    exclusive.id;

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

  patient.blood =
    exclusive.blood;

  patient.bleeding =
    exclusive.bleeding;

  patient.incisionBleeding = 0;

  patient.broken =
    exclusive.broken;

  patient.shattered =
    exclusive.shattered;

  patient.temp =
    exclusive.temp;

  patient.fever =
    exclusive.fever;

  patient.dirt =
    exclusive.dirt;

  patient.visibility =
    exclusive.visibility;

  patient.requiredCuts =
    exclusive.cuts;

  patient.incisions = 0;

  patient.heartRisk =
    exclusive.heartRisk;

  patient.heartStopped =
    Boolean(
      exclusive.heartStopped
    );

  patient.heartTurns = 0;

  patient.condition =
    exclusive.condition || null;

  patient.conditionRevealed =
    false;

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

  const patient =
    engine.createPatient(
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
  const patient =
    createTaskPatient(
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

    guildId:
      interaction.guildId,

    channelId:
      interaction.channelId,

    userId:
      interaction.user.id,

    username:
      interaction.user.username,

    task: clone(task),

    patient,

    exclusiveId:
      exclusive?.id || null,

    repairsRequired:
      exclusive?.repairs || 1,

    repairsCompleted: 0,

    requirements:
      clone(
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

function getRemainingRequirements(session) {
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

function requirementsCompleted(session) {
  return getRemainingRequirements(
    session
  ).length === 0;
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
    Math.floor(
      milliseconds / 1000
    )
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
    const words =
      String(value).split(/\s+/);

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
  const button =
    new ButtonBuilder()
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

function getTaskButtons(
  cycle,
  disabled = false
) {
  return [
    new ActionRowBuilder()
      .addComponents(
        createButton(
          `task:daily:${cycle.id}:1`,
          "Task 1",
          ButtonStyle.Success,
          disabled
        ),
        createButton(
          `task:daily:${cycle.id}:2`,
          "Task 2",
          ButtonStyle.Secondary,
          disabled
        ),
        createButton(
          `task:daily:${cycle.id}:3`,
          "Task 3",
          ButtonStyle.Danger,
          disabled
        ),
        createButton(
          `task:daily:${cycle.id}:progress`,
          "My Progress",
          ButtonStyle.Primary,
          disabled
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

  for (const task of cycle.tasks) {
const color =
  task.type === "normal"
    ? COLORS.green
    : task.type === "hard"
      ? COLORS.yellow
      : task.type === "examination"
        ? COLORS.blue
        : COLORS.red;

const title =
  task.type === "normal"
    ? "NORMAL"
    : task.type === "hard"
      ? "HARD"
      : task.type === "examination"
        ? "EXAMINATION"
        : "TASK EXCLUSIVE";

    canvas.paragraph(
      `TASK 0${task.id} - ${title}`,
      color,
      34
    );

    canvas.paragraph(
      task.description,
      COLORS.white,
      29
    );

    if (
      task.type === "exclusive"
    ) {
      canvas.status(
        "Difficulty",
        task.difficulty,
        getDifficultyColor(
          task.difficulty
        )
      );

      canvas.paragraph(
        "Available exclusively through daily tasks.",
        COLORS.purple,
        23
      );
    }

    canvas.status(
      "Required Completions",
      String(task.required),
      color
    );

    canvas.space(8);
    canvas.line();
  }

  canvas.centered(
    "New Tasks In",
    COLORS.blue,
    27
  );

  canvas.centered(
    formatRemaining(
      cycle.expiresAt -
      Date.now()
    ),
    COLORS.yellow,
    35
  );

  canvas.centered(
    "Tasks refresh every 24 hours.",
    COLORS.white,
    23
  );

  return canvas.render();
}

async function renderProgress(
  guildId,
  userId,
  username
) {
  const progress = getProgress(
    guildId,
    userId
  );

  const canvas = createCanvas();

  canvas.heading(
    "Daily Task Progress",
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

  for (const task of progress.tasks) {
    const color =
      task.completed
        ? COLORS.green
        : task.type === "exclusive"
          ? COLORS.purple
          : COLORS.yellow;

    canvas.paragraph(
      `TASK 0${task.id} - ${task.title.toUpperCase()}`,
      color,
      30
    );

    canvas.paragraph(
      task.description,
      COLORS.white,
      26
    );

    canvas.status(
      "Progress",
      `${task.current}/${task.required}`,
      color
    );

    canvas.progressBar(
      task.current,
      task.required,
      color
    );

    canvas.status(
      "Status",
      task.completed
        ? "COMPLETED"
        : "INCOMPLETE",
      task.completed
        ? COLORS.green
        : COLORS.yellow
    );

    canvas.line();
  }

  canvas.centered(
    `Daily Tasks Completed: ${progress.completed}/3`,
    progress.completed === 3
      ? COLORS.green
      : COLORS.yellow,
    32
  );

  canvas.progressBar(
    progress.completed,
    3
  );

  if (
    progress.completed === 3
  ) {
    canvas.centered(
      "ALL DAILY TASKS COMPLETED",
      COLORS.green,
      32
    );
  }

  canvas.centered(
    "New Tasks In",
    COLORS.blue,
    25
  );

  canvas.centered(
    formatRemaining(
      progress.expiresAt -
      Date.now()
    ),
    COLORS.white,
    29
  );

  return canvas.render();
}

async function addEntertainmentFooter(buffer) {
  const metadata = await sharp(buffer).metadata();

  const width = metadata.width || 960;
  const height = metadata.height || 500;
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

  const payload = imagePayload(
    buffer,
    getTaskButtons(cycle),
    `Daily surgery tasks reset ${discordTimestamp(
      cycle.expiresAt
    )}.`
  );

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
    messageId: message.id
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
    await message.edit({
      content:
        "These daily tasks have expired.",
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
  reason = "Your daily task surgery has expired."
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

    database.cycle = next;

    database.progress = {};

    database.processedSurgeries = {};

    database.panel = {
      channelId: TASK_CHANNEL_ID,
      messageId: null
    };

    saveDatabase();

    await expireOldSessions();

    await postTaskPanel(next);

    console.log(
      `[TASK] Daily Challenge #${next.number} generated.`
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

  if (!message) {
    await postTaskPanel(cycle);
  }
}

let schedulerBusy = false;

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
    "[TASK] Daily surgery task system started."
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

    for (const component of rowData.components || []) {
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
        tool === "again"
      ) {
        continue;
      }

      if (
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
      !requirementsCompleted(
        session
      )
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

  if (
    session.requirements.pins
  ) {
    session.requirements.pins =
      Math.min(
        session.requirements.pins,
        patient.shattered
      );
  }

  if (
    session.requirements.splint
  ) {
    session.requirements.splint =
      Math.min(
        session.requirements.splint,
        patient.broken +
        patient.shattered
      );
  }

  if (
    session.requirements.clamp
  ) {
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
}

async function renderSurgeryHeader(
  session,
  width
) {
  const canvas = createCanvas();

  canvas.heading(
    `Daily Task ${session.taskId}`,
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
      exclusive.name,
      COLORS.white,
      35
    );

    canvas.status(
      "Difficulty",
      exclusive.difficulty,
      getDifficultyColor(
        exclusive.difficulty
      )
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

      for (const requirement of requirements) {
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

  const progress = getProgress(
    session.guildId,
    session.userId
  );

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
        background: COLORS.background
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
    }

    if (result.allCompleted) {
      canvas.centered(
        "ALL THREE TASKS COMPLETED",
        COLORS.yellow,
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
    "Return to the daily task panel.",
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

  const completed =
    isTaskCompleted(
      session.guildId,
      session.userId,
      session.taskId
    );

  return [
    new ActionRowBuilder()
      .addComponents(
        createButton(
          `task:retry:${session.cycleId}:${session.taskId}:${session.userId}`,
          completed
            ? "Task Completed"
            : "Try Again",
          completed
            ? ButtonStyle.Success
            : ButtonStyle.Primary,
          completed
        )
      )
  ];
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

function getFailureReason(session) {
  const patient =
    session.patient;

  if (
    patient.blood <= 0
  ) {
    return "The patient lost too much blood.";
  }

  if (
    patient.temp > 110
  ) {
    return "The patient's temperature became critical.";
  }

  if (
    patient.heartStopped &&
    patient.heartTurns >= 2
  ) {
    return "The patient's heart could not be stabilized.";
  }

  if (
    patient.finished &&
    !patient.success
  ) {
    return "The patient did not survive the surgery.";
  }

  return null;
}

function isExclusiveTreatmentComplete(
  session
) {
  const patient =
    session.patient;

  return (
    session.repairsCompleted >=
      session.repairsRequired &&

    requirementsCompleted(
      session
    ) &&

    patient.fixed &&

    patient.incisions === 0 &&

    patient.broken === 0 &&

    patient.shattered === 0 &&

    patient.bleeding <= 0 &&

    patient.incisionBleeding <= 0 &&

    patient.temp <= 100.4 &&

    patient.blood > 0 &&

    !patient.heartStopped
  );
}

function applyExclusiveTool(
  session,
  tool
) {
  const engine =
    getEngine();

  const patient =
    session.patient;

  const previousFixed =
    patient.fixed;

  const previousFails =
    patient.skillFails || 0;

  const previousTurns =
    patient.turns || 0;

  engine.applyTool(
    patient,
    tool
  );

  const successfulAction =
    (patient.turns || 0) >
      previousTurns &&

    (patient.skillFails || 0) ===
      previousFails;

  if (successfulAction) {
    session.toolUsage[tool] =
      (session.toolUsage[tool] || 0) + 1;
  }

  if (
    tool === "fix" &&
    !previousFixed &&
    patient.fixed &&
    successfulAction
  ) {
    session.repairsCompleted++;

    if (
      session.repairsCompleted <
      session.repairsRequired
    ) {
      patient.fixed = false;

      patient.fixUnlocked = true;

      if (
        patient.finished &&
        patient.success
      ) {
        patient.finished = false;
        patient.success = false;
      }

      session.feedback =
        `Repair ${session.repairsCompleted}/${session.repairsRequired} completed. Continue repairing the patient.`;
    } else {
      session.feedback =
        "All required surgical repairs have been completed.";
    }
  } else {
    session.feedback =
      successfulAction
        ? `${getToolName(tool)} used successfully.`
        : `${getToolName(tool)} was unsuccessful.`;
  }

  const failure =
    getFailureReason(
      session
    );

  if (failure) {
    patient.finished = true;
    patient.success = false;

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
        "The exclusive diagnosis has been successfully treated."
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
  const engine =
    getEngine();

  const patient =
    session.patient;

  const previousFails =
    patient.skillFails || 0;

  engine.applyTool(
    patient,
    tool
  );

  const successfulAction =
    (patient.skillFails || 0) ===
    previousFails;

  if (successfulAction) {
    session.toolUsage[tool] =
      (session.toolUsage[tool] || 0) + 1;
  }

  session.feedback =
    successfulAction
      ? `${getToolName(tool)} used.`
      : `${getToolName(tool)} was unsuccessful.`;

  if (
    patient.finished &&
    patient.success
  ) {
    session.repairsCompleted = 1;

    return {
      finished: true,
      success: true,
      reason:
        "The patient has been successfully treated."
    };
  }

  if (patient.finished) {
    return {
      finished: true,
      success: false,
      reason:
        getFailureReason(
          session
        ) ||
        "The surgery was unsuccessful."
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
    session.success;

  let result = null;

  if (session.success) {
    result =
      recordTaskCompletion(
        session.guildId,
        session.userId,
        session.taskId,
        session.patient.id,
        session.cycleId
      );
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

    await session.message.edit(
      imagePayload(
        buffer,
        getResultButtons(
          session
        )
      )
    );
  } catch (error) {
    if (
      Number(error.code) !== 10008
    ) {
      console.error(
        "[TASK] Result rendering:",
        error
      );

      await session.message.edit({
        content: session.success
          ? "Surgery successful. Check My Progress on the daily task panel."
          : "Surgery failed. You may attempt the task again.",
        components:
          getResultButtons(session)
      }).catch(() => {});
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

async function beginTask(
  interaction,
  taskId,
  expectedCycleId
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
      `Daily tasks are available in <#${TASK_CHANNEL_ID}>.`
    );
  }

  if (rotatingTasks) {
    return replyPrivate(
      interaction,
      "New daily tasks are being prepared. Please try again."
    );
  }

  const cycle =
    getCurrentCycle();

  if (
    !cycle ||
    cycle.id !== expectedCycleId
  ) {
    return replyPrivate(
      interaction,
      "These tasks have expired. Use the latest daily task panel."
    );
  }

  const task =
    cycle.tasks.find(
      item =>
        item.id === taskId
    );

  if (!task) {
    return replyPrivate(
      interaction,
      "This daily task does not exist."
    );
  }

  if (
    isTaskCompleted(
      interaction.guildId,
      interaction.user.id,
      taskId
    )
  ) {
    return replyPrivate(
      interaction,
      "You have already completed this daily task."
    );
  }
if (task.type === "examination") {
  return replyPrivate(
    interaction,
    `Daily Examination Challenge\n\n` +
    `${task.description}\n\n` +
    `Use /examination and select Practice Examination or Start Examination.\n\n` +
    `Your progress will be recorded automatically.`
  );
}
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

  const session =
    createSession(
      interaction,
      task,
      cycle
    );

  normalizeExclusiveRequirements(
    session
  );

  const key =
    getUserKey(
      session.guildId,
      session.userId
    );

  session.busy = true;

  sessions.set(
    key,
    session
  );

  try {
    await interaction.deferReply({
      ephemeral: false
    });

    const buffer =
      await renderTaskSurgery(
        session
      );

    if (
      session.finished ||
      getCurrentCycle()?.id !==
        session.cycleId
    ) {
      releaseSession(session);

      return interaction.editReply({
        content:
          "The daily tasks have reset. Please start again.",
        components: []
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

    session.message = message;
    session.messageId = message.id;

    session.updatedAt =
      Date.now();

    session.busy = false;
  } catch (error) {
    releaseSession(session);

    console.error(
      "[TASK] Start surgery:",
      error
    );

    if (interaction.deferred) {
      await interaction.editReply({
        content:
          "Unable to start the task surgery. Please try again.",
        components: []
      }).catch(() => {});
    } else {
      await replyPrivate(
        interaction,
        "Unable to start the task surgery."
      ).catch(() => {});
    }
  }
}

async function showProgress(
  interaction
) {
  if (!interaction.guildId) {
    return replyPrivate(
      interaction,
      "Daily tasks are only available inside the server."
    );
  }

  await interaction.deferReply({
    ephemeral: true
  });

  const buffer =
    await renderProgress(
      interaction.guildId,
      interaction.user.id,
      interaction.user.username
    );

  const image =
    await addEntertainmentFooter(
      buffer
    );

  return interaction.editReply(
    imagePayload(image)
  );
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
      "This is not the daily task channel."
    );
  }

  if (
    interaction.message.id !==
    database.panel.messageId
  ) {
    return replyPrivate(
      interaction,
      "This daily task panel is no longer active."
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
      "These daily tasks have expired."
    );
  }

  if (
    action === "progress"
  ) {
    return showProgress(
      interaction
    );
  }

  const taskId =
    Number(action);

  if (
    ![1, 2, 3].includes(taskId)
  ) {
    return replyPrivate(
      interaction,
      "Invalid daily task."
    );
  }

  return beginTask(
    interaction,
    taskId,
    cycleId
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
      "This task result belongs to another surgeon."
    );
  }

  if (
    ![1, 2, 3].includes(taskId)
  ) {
    return replyPrivate(
      interaction,
      "Invalid daily task."
    );
  }

  return beginTask(
    interaction,
    taskId,
    cycleId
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

  const session =
    getSession(
      interaction.guildId,
      interaction.user.id
    );

  if (
    !session ||
    session.id !== sessionId
  ) {
    return replyPrivate(
      interaction,
      "This task surgery is no longer active or belongs to another surgeon."
    );
  }

  if (
    interaction.message.id !==
    session.messageId
  ) {
    return replyPrivate(
      interaction,
      "This surgery panel is no longer active."
    );
  }

  if (
    session.finished
  ) {
    return replyPrivate(
      interaction,
      "This task surgery has already ended."
    );
  }

  if (
    revision !==
    session.revision
  ) {
    return replyPrivate(
      interaction,
      "The surgery panel has changed. Please use the updated buttons."
    );
  }

  if (
    session.busy
  ) {
    return replyPrivate(
      interaction,
      "Your previous surgical action is still processing."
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
      "This daily task has expired."
    );
  }

  if (
    tool !== "cancel" &&
    !Object.prototype.hasOwnProperty.call(
      EMOJIS,
      tool
    )
  ) {
    return replyPrivate(
      interaction,
      "Invalid surgical tool."
    );
  }

  if (
    tool !== "cancel" &&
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

  try {
    await interaction.deferUpdate();

    if (
      session.finished ||
      getCurrentCycle()?.id !==
        session.cycleId
    ) {
      if (!session.finished) {
        await expireSession(
          session
        );
      }

      return;
    }

    if (tool === "cancel") {
      return await finishTaskSession(
        session,
        false,
        "You abandoned the task surgery."
      );
    }

    const result =
      session.taskType === "exclusive"
        ? applyExclusiveTool(
            session,
            tool
          )
        : applyNormalTaskTool(
            session,
            tool
          );

    session.revision++;

    session.updatedAt =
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
    console.error(
      "[TASK] Surgical action:",
      error
    );

    if (
      Number(error.code) === 10008
    ) {
      releaseSession(
        session
      );

      return;
    }

    await expireSession(
      session,
      "A technical issue interrupted your task surgery. You may start again without a penalty."
    );

    await replyPrivate(
      interaction,
      "The surgery was interrupted by a technical issue."
    ).catch(() => {});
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

  loadDatabase();

  const parts =
    interaction.customId.split(":");

  try {
    switch (parts[1]) {
      case "daily":
        await handleDailyButton(
          interaction,
          parts
        );

        return true;

      case "retry":
        await handleRetryButton(
          interaction,
          parts
        );

        return true;

      case "tool":
        await handleToolButton(
          interaction,
          parts
        );

        return true;

      default:
        await replyPrivate(
          interaction,
          "Invalid task interaction."
        );

        return true;
    }
  } catch (error) {
    console.error(
      "[TASK] Button interaction:",
      error
    );

    await replyPrivate(
      interaction,
      "A technical issue occurred while processing your task."
    ).catch(() => {});

    return true;
  }
}

async function execute(
  interaction
) {
  loadDatabase();

  if (!interaction.guildId) {
    return replyPrivate(
      interaction,
      "Daily tasks are only available inside the server."
    );
  }

  if (
    !getCurrentCycle()
  ) {
    await replyPrivate(
      interaction,
      "New daily tasks are being prepared."
    );

    await runScheduler();

    return;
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

  loadDatabase();

  for (const session of sessions.values()) {
    if (
      session.messageId ===
      message.id
    ) {
      releaseSession(
        session
      );

      console.log(
        `[TASK] Released deleted surgery session for ${session.userId}.`
      );
    }
  }

  if (
    message.id !==
    database.panel.messageId
  ) {
    return;
  }

  database.panel.messageId =
    null;

  saveDatabase();

  if (
    !rotatingTasks &&
    !schedulerBusy
  ) {
    await runScheduler();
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
      ? messages.values()
      : messages;

  for (const message of collection) {
    await handleMessageDelete(
      message
    );
  }
}

function getDailyTasks() {
  const cycle =
    getCurrentCycle();

  return cycle
    ? clone(cycle)
    : null;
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
