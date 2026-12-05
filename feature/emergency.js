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

const DATABASE_FILE = path.join(
  __dirname,
  "emergencies.json"
);

const WEATHER_FILE = path.join(
  __dirname,
  "..",
  "images",
  "snowy.jpeg"
);

const COLORS = {
  white: "#F5F5ED",
  blue: "#BDE5F5",
  green: "#80EF48",
  yellow: "#F2D58B",
  red: "#FF7777",
  orange: "#FFAA55",
  background: "#245F7B",
  dark: "#102F42",
  border: "#9DCAD8"
};

const CONFIG = {
  updateInterval: 5000,
  menuTimeout: 15 * 60 * 1000,
  historyLimit: 50,
  maximumBlood: 100,
  maximumTemperature: 110
};

const DIFFICULTIES = [
  {
    id: "standard",
    name: "Standard",
    license: null,
    licenseName: "None",
    duration: 180000,
    cooldown: 300000,
    deterioration: 0.65,
    complicationChance: 0.03,
    transfusions: 10,
    minimumCase: 0,
    maximumCase: 3
  },
  {
    id: "critical",
    name: "Critical",
    license: "intern",
    licenseName: "Medical Intern",
    duration: 120000,
    cooldown: 600000,
    deterioration: 0.85,
    complicationChance: 0.05,
    transfusions: 8,
    minimumCase: 0,
    maximumCase: 5
  },
  {
    id: "severe",
    name: "Severe",
    license: "licensed",
    licenseName: "Licensed Surgeon",
    duration: 90000,
    cooldown: 900000,
    deterioration: 1,
    complicationChance: 0.07,
    transfusions: 7,
    minimumCase: 2,
    maximumCase: 7
  },
  {
    id: "extreme",
    name: "Extreme",
    license: "specialist",
    licenseName: "Specialist Surgeon",
    duration: 60000,
    cooldown: 1800000,
    deterioration: 1.2,
    complicationChance: 0.09,
    transfusions: 6,
    minimumCase: 4,
    maximumCase: 8
  },
  {
    id: "codered",
    name: "Code Red",
    license: "chief",
    licenseName: "Chief Surgeon",
    duration: 45000,
    cooldown: 3600000,
    deterioration: 1.4,
    complicationChance: 0.12,
    transfusions: 5,
    minimumCase: 5,
    maximumCase: 9
  },
  {
    id: "impossible",
    name: "Impossible",
    license: "master",
    licenseName: "Master Surgeon",
    duration: 30000,
    cooldown: 7200000,
    deterioration: 1.65,
    complicationChance: 0.15,
    transfusions: 4,
    minimumCase: 8,
    maximumCase: 9
  }
];

const EMERGENCY_CASES = [
  {
    id: "critical_blood_loss",
    name: "Critical Blood Loss",
    base: "Appendicitis",
    blood: 45,
    bleeding: 2,
    temp: 99.2,
    fever: 0.05,
    broken: 0,
    shattered: 0,
    cuts: 1,
    dirt: 1,
    visibility: 90,
    heartRisk: 0.005,
    description:
      "The patient is suffering from severe blood loss."
  },
  {
    id: "traumatic_cardiac_arrest",
    name: "Traumatic Cardiac Arrest",
    base: "Heart Attack",
    blood: 75,
    bleeding: 0,
    temp: 99.8,
    fever: 0.05,
    broken: 0,
    shattered: 0,
    cuts: 1,
    dirt: 0,
    visibility: 100,
    heartRisk: 0.02,
    heartStopped: true,
    description:
      "The patient's heart has stopped. Immediate resuscitation is required."
  },
  {
    id: "acute_respiratory_failure",
    name: "Acute Respiratory Failure",
    base: "Lung Tumor",
    blood: 80,
    bleeding: 1,
    temp: 101.2,
    fever: 0.12,
    broken: 0,
    shattered: 0,
    cuts: 1,
    dirt: 1,
    visibility: 85,
    heartRisk: 0.015,
    description:
      "The patient's respiratory condition is rapidly deteriorating."
  },
  {
    id: "severe_septic_shock",
    name: "Severe Septic Shock",
    base: "Liver Infection",
    blood: 70,
    bleeding: 1,
    temp: 104.5,
    fever: 0.25,
    broken: 0,
    shattered: 0,
    cuts: 1,
    dirt: 3,
    visibility: 80,
    heartRisk: 0.015,
    description:
      "A severe infection is causing dangerous temperature increases."
  },
  {
    id: "cerebral_hemorrhage",
    name: "Cerebral Hemorrhage",
    base: "Brain Tumor",
    blood: 60,
    bleeding: 2,
    temp: 101.4,
    fever: 0.12,
    broken: 0,
    shattered: 0,
    cuts: 2,
    dirt: 1,
    visibility: 75,
    heartRisk: 0.02,
    description:
      "The patient has severe internal bleeding and neurological complications."
  },
  {
    id: "multiple_organ_failure",
    name: "Multiple Organ Failure",
    base: "Kidney Failure",
    blood: 65,
    bleeding: 2,
    temp: 103.2,
    fever: 0.2,
    broken: 0,
    shattered: 0,
    cuts: 2,
    dirt: 2,
    visibility: 75,
    heartRisk: 0.025,
    repairs: 2,
    description:
      "Multiple organs require immediate surgical intervention."
  },
  {
    id: "total_skeletal_collapse",
    name: "Total Skeletal Collapse",
    base: "Broken Everything",
    blood: 65,
    bleeding: 2,
    temp: 100.8,
    fever: 0.08,
    broken: 3,
    shattered: 2,
    cuts: 1,
    dirt: 2,
    visibility: 80,
    heartRisk: 0.015,
    description:
      "The patient has multiple broken and shattered bones."
  },
  {
    id: "unstable_systemic_collapse",
    name: "Unstable Systemic Collapse",
    base: "Systemic Collapse (Challenging)",
    blood: 55,
    bleeding: 2,
    temp: 103.5,
    fever: 0.22,
    broken: 2,
    shattered: 1,
    cuts: 2,
    dirt: 2,
    visibility: 65,
    heartRisk: 0.03,
    repairs: 2,
    description:
      "Multiple vital systems are failing simultaneously."
  },
  {
    id: "catastrophic_trauma",
    name: "Catastrophic Trauma",
    base: "Massive Trauma",
    blood: 50,
    bleeding: 3,
    temp: 103.8,
    fever: 0.25,
    broken: 3,
    shattered: 1,
    cuts: 2,
    dirt: 3,
    visibility: 60,
    heartRisk: 0.035,
    repairs: 2,
    description:
      "The patient has sustained catastrophic injuries."
  },
  {
    id: "complete_body_failure",
    name: "Complete Body Failure (Server Exclusive)",
    base: "Systemic Collapse (Challenging)",
    blood: 45,
    bleeding: 3,
    temp: 104.2,
    fever: 0.3,
    broken: 3,
    shattered: 2,
    cuts: 2,
    dirt: 3,
    visibility: 55,
    heartRisk: 0.04,
    repairs: 2,
    heartStopped: true,
    description:
      "The patient is experiencing complete systemic failure."
  }
];

const COMPLICATIONS = [
  {
    id: "internal_bleeding",
    name: "Internal Bleeding",
    minimumDifficulty: 0,
    description:
      "The patient has developed additional internal bleeding."
  },
  {
    id: "infection_spike",
    name: "Infection Spike",
    minimumDifficulty: 0,
    description:
      "The patient's temperature has suddenly increased."
  },
  {
    id: "visibility_loss",
    name: "Visibility Loss",
    minimumDifficulty: 0,
    description:
      "The operation site has become difficult to see."
  },
  {
    id: "anesthesia_resistance",
    name: "Anesthesia Resistance",
    minimumDifficulty: 1,
    description:
      "The patient is waking up unexpectedly."
  },
  {
    id: "cardiac_arrest",
    name: "Sudden Cardiac Arrest",
    minimumDifficulty: 1,
    description:
      "The patient's heart has suddenly stopped."
  },
  {
    id: "equipment_failure",
    name: "Equipment Malfunction",
    minimumDifficulty: 2,
    description:
      "A medical tool has temporarily malfunctioned."
  },
  {
    id: "bone_collapse",
    name: "Secondary Bone Fracture",
    minimumDifficulty: 2,
    description:
      "The patient has developed an additional fracture."
  },
  {
    id: "blood_shortage",
    name: "Blood Supply Shortage",
    minimumDifficulty: 3,
    description:
      "An available blood transfusion has been lost."
  }
];

const GRADES = [
  { name: "S+", minimum: 98 },
  { name: "S", minimum: 90 },
  { name: "A", minimum: 80 },
  { name: "B", minimum: 70 },
  { name: "C", minimum: 60 },
  { name: "D", minimum: 0 }
];

const sessions = new Map();
const menus = new Map();
const timers = new Map();

let database = {};
let initialized = false;
let weatherBase64 = null;

function clamp(value, minimum, maximum) {
  return Math.max(
    minimum,
    Math.min(maximum, value)
  );
}

function chance(probability) {
  return Math.random() < probability;
}

function pick(array) {
  return array[
    Math.floor(Math.random() * array.length)
  ];
}

function createId() {
  return randomUUID()
    .replace(/-/g, "")
    .slice(0, 16);
}

function userKey(guildId, userId) {
  return `${guildId}:${userId}`;
}

function getDifficulty(id) {
  return DIFFICULTIES.find(
    difficulty => difficulty.id === id
  ) || DIFFICULTIES[0];
}

function getDifficultyIndex(difficulty) {
  return DIFFICULTIES.findIndex(
    item => item.id === difficulty.id
  );
}

function getEngine() {
  const surgery = require("./surgery.js");

  const engine =
    surgery.examEngine ||
    surgery.engine;

  if (
    !engine ||
    typeof engine.createPatient !== "function" ||
    typeof engine.applyTool !== "function" ||
    typeof engine.canUse !== "function" ||
    typeof engine.buildButtons !== "function" ||
    typeof engine.renderSurgeryImage !== "function"
  ) {
    throw new Error(
      "The emergency surgery engine is not connected."
    );
  }

  return engine;
}

function getExamination() {
  return require("./examination.js");
}

function saveDatabase() {
  const temporary = DATABASE_FILE + ".tmp";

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

function start() {
  if (initialized) return;

  if (fs.existsSync(DATABASE_FILE)) {
    const data = JSON.parse(
      fs.readFileSync(
        DATABASE_FILE,
        "utf8"
      )
    );

    if (
      !data ||
      typeof data !== "object" ||
      Array.isArray(data)
    ) {
      throw new Error(
        "Invalid emergency database."
      );
    }

    database = data;
  }

  let changed = false;

  for (const record of Object.values(database)) {
    if (record.activeEmergency) {
      record.activeEmergency = null;
      changed = true;
    }
  }

  if (
    changed ||
    !fs.existsSync(DATABASE_FILE)
  ) {
    saveDatabase();
  }

  initialized = true;

  console.log(
    "[EMERGENCY] Emergency system loaded."
  );
}

function getRecord(guildId, userId) {
  if (!initialized) start();

  const key = userKey(
    guildId,
    userId
  );

  if (!database[key]) {
    database[key] = {
      successful: 0,
      failed: 0,
      totalScore: 0,
      highestScore: 0,
      bestGrade: null,
      currentStreak: 0,
      bestStreak: 0,
      fastestTime: null,
      cooldownUntil: 0,
      activeEmergency: null,
      completedCases: {},
      difficultyRecords: {},
      grades: {
        "S+": 0,
        S: 0,
        A: 0,
        B: 0,
        C: 0,
        D: 0,
        F: 0
      },
      history: [],
      processedSessions: [],
      createdAt: Date.now()
    };
  }

  return database[key];
}

function getStatistics(guildId, userId) {
  const record = getRecord(
    guildId,
    userId
  );

  const total =
    record.successful +
    record.failed;

  return {
    successful: record.successful,
    failed: record.failed,
    total,
    rate: total
      ? record.successful / total * 100
      : 0,
    averageScore: total
      ? record.totalScore / total
      : 0,
    highestScore: record.highestScore,
    bestGrade: record.bestGrade || "None",
    currentStreak: record.currentStreak,
    bestStreak: record.bestStreak,
    fastestTime: record.fastestTime,
    uniqueCases: Object.keys(
      record.completedCases
    ).length,
    grades: record.grades,
    cooldownUntil: record.cooldownUntil,
    difficultyRecords: record.difficultyRecords,
    history: record.history
  };
}

function getCooldown(guildId, userId) {
  const record = getRecord(
    guildId,
    userId
  );

  return Math.max(
    0,
    record.cooldownUntil - Date.now()
  );
}

function getSession(guildId, userId) {
  return sessions.get(
    userKey(guildId, userId)
  );
}

function isEmergencyActive(guildId, userId) {
  const session = getSession(
    guildId,
    userId
  );

  return Boolean(
    session &&
    !session.finished
  );
}

function hasRequiredLicense(
  guildId,
  userId,
  difficulty
) {
  if (!difficulty.license) {
    return true;
  }

  return getExamination().hasLicense(
    guildId,
    userId,
    difficulty.license
  );
}

function getEligibility(
  guildId,
  userId,
  difficulty,
  practice
) {
  const cooldown = getCooldown(
    guildId,
    userId
  );

  const licensed = practice ||
    hasRequiredLicense(
      guildId,
      userId,
      difficulty
    );

  const activeEmergency =
    isEmergencyActive(
      guildId,
      userId
    );

  const activeExamination =
    getExamination().isExamActive(
      guildId,
      userId
    );

  const surgery = require("./surgery.js");

  const activeSurgery =
    typeof surgery.hasActiveSurgery === "function"
      ? surgery.hasActiveSurgery(
          guildId,
          userId
        )
      : false;

  const activeTournament =
    require("./tournament.js").isTournamentActive(
      guildId,
      userId
    );

  const activeTask =
    require("./task.js").isTaskActive(
      guildId,
      userId
    );

  return {
    licensed,
    cooldown,
    activeEmergency,
    activeExamination,
    activeSurgery,
    activeTournament,
    activeTask,
    eligible:
      licensed &&
      (practice || cooldown === 0) &&
      !activeEmergency &&
      !activeExamination &&
      !activeSurgery &&
      !activeTournament &&
      !activeTask
  };
}
function selectEmergencyCase(difficulty) {
  const available = EMERGENCY_CASES.slice(
    difficulty.minimumCase,
    difficulty.maximumCase + 1
  );

  return pick(available);
}

function createEmergencyPatient(
  interaction,
  difficulty,
  emergencyCase
) {
  const engine = getEngine();

  const patient = engine.createPatient(
    interaction.user.id,
    interaction.user.username,
    interaction.guildId,
    null,
    null,
    emergencyCase.base
  );

  patient.emergency = true;
  patient.examination = true;
  patient.trainingExam = false;
  patient.training = false;

  patient.targetName =
    "Emergency Patient";

  patient.emergencyDiagnosis =
    emergencyCase.name;

  patient.blood =
    emergencyCase.blood;

  patient.bleeding =
    emergencyCase.bleeding;

  patient.temp =
    emergencyCase.temp;

  patient.fever =
    emergencyCase.fever;

  patient.broken =
    emergencyCase.broken;

  patient.shattered =
    emergencyCase.shattered;

  patient.requiredCuts =
    emergencyCase.cuts;

  patient.dirt =
    emergencyCase.dirt;

  patient.visibility =
    emergencyCase.visibility;

  patient.heartRisk =
    emergencyCase.heartRisk;

  patient.heartStopped =
    Boolean(emergencyCase.heartStopped);

  patient.heartTurns = 0;
  patient.sleep = 0;
  patient.fixed = false;
  patient.fixUnlocked = false;
  patient.finished = false;
  patient.success = false;
  patient.busy = false;

  patient.feedback =
    emergencyCase.description;

  return patient;
}

function createSession(
  interaction,
  difficulty,
  practice
) {
  const emergencyCase =
    selectEmergencyCase(difficulty);

  const patient =
    createEmergencyPatient(
      interaction,
      difficulty,
      emergencyCase
    );

  patient.practice = practice;

  return {
    id: createId(),
    guildId: interaction.guildId,
    channelId: interaction.channelId,
    userId: interaction.user.id,
    username: interaction.user.username,

    difficulty,
    emergencyCase,
    practice,
    patient,

    message: null,
    messageId: null,

    startedAt: 0,
    deadline: 0,
    lastTick: 0,
    lastRender: 0,

    revision: 0,
    busy: true,
    finished: false,
    success: false,

    toolsUsed: 0,
    invalidActions: 0,
    transfusionsUsed: 0,
    transfusionsRemaining:
      difficulty.transfusions,

    repairsRequired:
      emergencyCase.repairs || 1,

    repairsCompleted: 0,

    complications: [],
    disabledTools: {},

    heartDeadline: null,

    lowestBlood: patient.blood,
    highestTemperature: patient.temp,

    alerts: [
      emergencyCase.description
    ],

    score: 0,
    grade: null,
    finishReason: null
  };
}

function addAlert(session, message) {
  session.alerts.unshift(
    String(message)
  );

  session.alerts =
    session.alerts.slice(0, 3);
}

function getRemainingTime(session) {
  return Math.max(
    0,
    session.deadline - Date.now()
  );
}

function formatTime(milliseconds) {
  const seconds = Math.max(
    0,
    Math.ceil(milliseconds / 1000)
  );

  const minutes =
    Math.floor(seconds / 60);

  const remaining =
    seconds % 60;

  return (
    String(minutes).padStart(2, "0") +
    ":" +
    String(remaining).padStart(2, "0")
  );
}

function formatDuration(milliseconds) {
  const seconds = Math.max(
    0,
    Math.ceil(milliseconds / 1000)
  );

  const hours =
    Math.floor(seconds / 3600);

  const minutes =
    Math.floor((seconds % 3600) / 60);

  const remaining =
    seconds % 60;

  if (hours) {
    return `${hours}h ${minutes}m`;
  }

  if (minutes) {
    return `${minutes}m ${remaining}s`;
  }

  return `${remaining}s`;
}

function getStability(session) {
  const patient = session.patient;

  let stability = 100;

  stability -=
    (100 - patient.blood) * 0.55;

  stability -=
    Math.max(
      0,
      patient.temp - 98.6
    ) * 4;

  stability -=
    patient.bleeding * 5;

  stability -=
    patient.broken * 3;

  stability -=
    patient.shattered * 5;

  stability -=
    (100 - patient.visibility) * 0.1;

  if (patient.heartStopped) {
    stability -= 35;
  }

  return Math.round(
    clamp(stability, 0, 100)
  );
}

function getStabilityColor(stability) {
  if (stability >= 75) {
    return COLORS.green;
  }

  if (stability >= 40) {
    return COLORS.yellow;
  }

  return COLORS.red;
}

function escapeXML(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function wrapText(value, maximum = 52) {
  const lines = [];

  for (
    const paragraph of
    String(value).split("\n")
  ) {
    let current = "";

    for (
      const word of
      paragraph.split(/\s+/)
    ) {
      if (
        current &&
        current.length +
          word.length + 1 >
          maximum
      ) {
        lines.push(current);
        current = word;
      } else {
        current +=
          (current ? " " : "") +
          word;
      }
    }

    if (current) {
      lines.push(current);
    }
  }

  return lines;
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

  let y = 65;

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

  function paragraph(
    value,
    color = COLORS.white,
    size = 27,
    maximum = 52
  ) {
    for (
      const line of
      wrapText(value, maximum)
    ) {
      text(
        line,
        30,
        y,
        color,
        size
      );

      y += size + 10;
    }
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

  function rectangle(
    x,
    top,
    w,
    h,
    fill,
    opacity = 1,
    radius = 5
  ) {
    elements.push(`
      <rect
        x="${x}"
        y="${top}"
        width="${Math.max(0, w)}"
        height="${Math.max(0, h)}"
        rx="${radius}"
        fill="${fill}"
        fill-opacity="${opacity}"
      />
    `);
  }

  function line() {
    elements.push(`
      <line
        x1="28"
        y1="${y}"
        x2="${width - 28}"
        y2="${y}"
        stroke="${COLORS.border}"
        stroke-opacity="0.4"
        stroke-width="2"
      />
    `);

    y += 35;
  }

  function heading(title, subtitle) {
    text(
      title,
      28,
      y,
      COLORS.white,
      43
    );

    y += 43;

    if (subtitle) {
      paragraph(
        subtitle,
        COLORS.blue,
        25
      );
    }

    y += 5;

    line();
  }

  function status(
    label,
    value,
    color = COLORS.blue
  ) {
    text(
      label,
      30,
      y,
      COLORS.white,
      25
    );

    text(
      value,
      width - 30,
      y,
      color,
      25,
      "end"
    );

    y += 35;
  }

  function progressBar(
    progress,
    color = COLORS.green
  ) {
    const ratio =
      clamp(progress, 0, 1);

    rectangle(
      30,
      y,
      width - 60,
      16,
      COLORS.dark,
      0.85
    );

    rectangle(
      30,
      y,
      (width - 60) * ratio,
      16,
      color
    );

    y += 38;
  }

  function space(amount = 15) {
    y += amount;
  }

  async function render() {
    const height = Math.max(
      200,
      y + 20
    );

    const weather =
      getWeatherBackground();

    const svg = `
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
            fill="${COLORS.background}"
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
    paragraph,
    centered,
    rectangle,
    line,
    heading,
    status,
    progressBar,
    space,
    render,

    get y() {
      return y;
    }
  };
}

function createButton(
  id,
  label,
  style = ButtonStyle.Secondary,
  disabled = false
) {
  return new ButtonBuilder()
    .setCustomId(id)
    .setLabel(label)
    .setStyle(style)
    .setDisabled(disabled);
}

function createImagePayload(
  buffer,
  components = [],
  filename = "emergency.png",
  content = null
) {
  return {
    content,
    embeds: [],
    attachments: [],
    files: [
      new AttachmentBuilder(
        buffer,
        { name: filename }
      )
    ],
    components
  };
}

async function renderMenu(menu) {
  const canvas = createCanvas();

  const difficulty =
    menu.difficulty;

  const eligibility =
    getEligibility(
      menu.guildId,
      menu.userId,
      difficulty,
      menu.practice
    );

  canvas.heading(
    "Surg-E Emergency Department",
    "Emergency Medical Response"
  );

  canvas.status(
    "Surgeon",
    menu.username.slice(0, 25)
  );

  canvas.status(
    "Difficulty",
    difficulty.name,
    COLORS.yellow
  );

  canvas.status(
    "Mode",
    menu.practice
      ? "Practice"
      : "Official",
    menu.practice
      ? COLORS.yellow
      : COLORS.green
  );

  canvas.line();

  canvas.paragraph(
    "Emergency Information",
    COLORS.yellow,
    32
  );

  canvas.status(
    "Time Limit",
    formatDuration(
      difficulty.duration
    )
  );

  canvas.status(
    "Required License",
    difficulty.licenseName,
    eligibility.licensed
      ? COLORS.green
      : COLORS.red
  );

  canvas.status(
    "Available Transfusions",
    String(
      difficulty.transfusions
    )
  );

  canvas.status(
    "Failure Cooldown",
    menu.practice
      ? "None"
      : formatDuration(
          difficulty.cooldown
        )
  );

  canvas.line();

  canvas.paragraph(
    "Emergency patients deteriorate in real time. Stabilize the patient, perform the required surgery and complete treatment before the deadline.",
    COLORS.white,
    26
  );

  canvas.space(10);

  if (eligibility.activeEmergency) {
    canvas.centered(
      "EMERGENCY ALREADY ACTIVE",
      COLORS.red,
      32
    );
} else if (eligibility.activeTournament) {
    canvas.centered(
      "TOURNAMENT ALREADY ACTIVE",
      COLORS.red,
      30
    );
    } else if (eligibility.activeTask) {
  canvas.centered(
    "DAILY TASK SURGERY ACTIVE",
    COLORS.red,
    30
  );
  } else if (
    eligibility.activeExamination ||
    eligibility.activeSurgery
  ) {
    canvas.centered(
      "ANOTHER PROCEDURE IS ACTIVE",
      COLORS.red,
      30
    );
  } else if (!eligibility.licensed) {
    canvas.centered(
      "MEDICAL LICENSE REQUIRED",
      COLORS.red,
      32
    );

    canvas.centered(
      "Practice mode is available.",
      COLORS.blue,
      24
    );
  } else if (
    eligibility.cooldown > 0 &&
    !menu.practice
  ) {
    canvas.centered(
      "EMERGENCY COOLDOWN",
      COLORS.red,
      34
    );

    canvas.centered(
      formatDuration(
        eligibility.cooldown
      ),
      COLORS.yellow,
      28
    );
  } else {
    canvas.centered(
      "READY FOR EMERGENCY",
      COLORS.green,
      35
    );
  }

  return canvas.render();
}

function getMenuButtons(menu) {
  const eligibility =
    getEligibility(
      menu.guildId,
      menu.userId,
      menu.difficulty,
      menu.practice
    );

  return [
    new ActionRowBuilder()
      .addComponents(
        createButton(
          `emg:menu:${menu.id}:start`,
          "Start Emergency",
          ButtonStyle.Success,
          !eligibility.eligible
        ),
        createButton(
          `emg:menu:${menu.id}:practice`,
          menu.practice
            ? "Switch to Official"
            : "Switch to Practice",
          ButtonStyle.Primary
        )
      ),

    new ActionRowBuilder()
      .addComponents(
        createButton(
          `emg:menu:${menu.id}:guide`,
          "How to Play"
        ),
        createButton(
          `emg:menu:${menu.id}:difficulty`,
          "Difficulty Guide"
        ),
        createButton(
          `emg:menu:${menu.id}:stats`,
          "My Statistics"
        )
      ),

    new ActionRowBuilder()
      .addComponents(
        createButton(
          `emg:menu:${menu.id}:previous`,
          "Previous Difficulty",
          ButtonStyle.Secondary,
          getDifficultyIndex(
            menu.difficulty
          ) === 0
        ),
        createButton(
          `emg:menu:${menu.id}:next`,
          "Next Difficulty",
          ButtonStyle.Secondary,
          getDifficultyIndex(
            menu.difficulty
          ) === DIFFICULTIES.length - 1
        )
      )
  ];
}

function getBackButtons(menu) {
  return [
    new ActionRowBuilder()
      .addComponents(
        createButton(
          `emg:menu:${menu.id}:back`,
          "Return to Emergency Department",
          ButtonStyle.Primary
        )
      )
  ];
}

async function renderGuide() {
  const canvas = createCanvas();

  canvas.heading(
    "Emergency Guide",
    "How to Play"
  );

  const steps = [
    {
      title: "1. Select Your Difficulty",
      description:
        "Higher difficulties have shorter deadlines, more dangerous patients and limited blood supplies."
    },
    {
      title: "2. Stabilize the Patient",
      description:
        "Check the patient's heart, blood level, temperature and visibility before beginning surgery."
    },
    {
      title: "3. Monitor the Countdown",
      description:
        "The patient's condition deteriorates even when you are not using any tools. Do not leave the patient unattended."
    },
    {
      title: "4. Perform the Surgery",
      description:
        "Use the same surgical tools as normal surgery. Some emergency patients require multiple repairs."
    },
    {
      title: "5. Manage Complications",
      description:
        "Unexpected bleeding, cardiac arrest, infection spikes and equipment failures may occur."
    },
    {
      title: "6. Complete Treatment",
      description:
        "Repair the underlying problem, close all incisions and stabilize the patient before time expires."
    },
    {
      title: "7. Receive Your Grade",
      description:
        "Your grade depends on survival, remaining time, patient stability and treatment accuracy."
    }
  ];

  for (const step of steps) {
    canvas.paragraph(
      step.title,
      COLORS.yellow,
      30
    );

    canvas.paragraph(
      step.description,
      COLORS.white,
      25
    );

    canvas.space(8);
    canvas.line();
  }

  canvas.paragraph(
    "Practice Mode",
    COLORS.green,
    32
  );

  canvas.paragraph(
    "Practice mode bypasses medical license requirements and cooldowns. Practice results do not affect your official emergency statistics.",
    COLORS.white,
    25
  );

  return canvas.render();
}

async function renderDifficultyGuide() {
  const canvas = createCanvas();

  canvas.heading(
    "Emergency Difficulty Guide",
    "Medical License Requirements"
  );

  for (
    const difficulty of DIFFICULTIES
  ) {
    canvas.paragraph(
      difficulty.name,
      difficulty.id === "impossible"
        ? COLORS.red
        : COLORS.yellow,
      34
    );

    canvas.status(
      "Required License",
      difficulty.licenseName
    );

    canvas.status(
      "Time Limit",
      formatDuration(
        difficulty.duration
      )
    );

    canvas.status(
      "Failure Cooldown",
      formatDuration(
        difficulty.cooldown
      )
    );

    canvas.status(
      "Blood Transfusions",
      String(
        difficulty.transfusions
      )
    );

    canvas.space(5);
    canvas.line();
  }

  canvas.centered(
    "All difficulties are available in practice mode.",
    COLORS.green,
    23
  );

  return canvas.render();
}

async function renderStatistics(menu) {
  const canvas = createCanvas();

  const stats = getStatistics(
    menu.guildId,
    menu.userId
  );

  canvas.heading(
    "Emergency Statistics",
    menu.username.slice(0, 30)
  );

  canvas.status(
    "Total Emergencies",
    String(stats.total)
  );

  canvas.status(
    "Patients Saved",
    String(stats.successful),
    COLORS.green
  );

  canvas.status(
    "Patients Lost",
    String(stats.failed),
    COLORS.red
  );

  canvas.status(
    "Success Rate",
    `${stats.rate.toFixed(1)}%`,
    stats.rate >= 75
      ? COLORS.green
      : COLORS.yellow
  );

  canvas.progressBar(
    stats.rate / 100
  );

  canvas.status(
    "Average Score",
    `${stats.averageScore.toFixed(1)}%`
  );

  canvas.status(
    "Highest Score",
    `${stats.highestScore.toFixed(1)}%`,
    COLORS.green
  );

  canvas.status(
    "Best Grade",
    stats.bestGrade,
    COLORS.yellow
  );

  canvas.status(
    "Current Streak",
    String(stats.currentStreak)
  );

  canvas.status(
    "Best Streak",
    String(stats.bestStreak)
  );

  canvas.status(
    "Fastest Completion",
    stats.fastestTime === null
      ? "None"
      : `${(stats.fastestTime / 1000).toFixed(1)}s`
  );

  canvas.status(
    "Emergency Diagnoses Cured",
    `${stats.uniqueCases}/${EMERGENCY_CASES.length}`
  );

  canvas.line();

  canvas.paragraph(
    "Grade Distribution",
    COLORS.yellow,
    32
  );

  for (
    const grade of
    ["S+", "S", "A", "B", "C", "D", "F"]
  ) {
    canvas.status(
      `Grade ${grade}`,
      String(
        stats.grades[grade] || 0
      ),
      grade === "F"
        ? COLORS.red
        : COLORS.green
    );
  }

  canvas.line();

  canvas.paragraph(
    "Difficulty Records",
    COLORS.yellow,
    32
  );

  for (
    const difficulty of DIFFICULTIES
  ) {
    const record =
      stats.difficultyRecords[
        difficulty.id
      ] || {
        successful: 0,
        failed: 0
      };

    canvas.status(
      difficulty.name,
      `${record.successful} saved / ${record.failed} lost`
    );
  }

  return canvas.render();
}

function getGrade(score, success) {
  if (!success) {
    return "F";
  }

  const grade = GRADES.find(
    item => score >= item.minimum
  );

  return grade?.name || "D";
}

function calculatePerformance(
  session,
  success
) {
  if (!success) {
    return {
      score: 0,
      grade: "F"
    };
  }

  const remainingRatio = clamp(
    getRemainingTime(session) /
      session.difficulty.duration,
    0,
    1
  );

  const stability =
    getStability(session);

  const accuracy = clamp(
    100 -
      session.invalidActions * 8 -
      (session.patient.skillFails || 0) * 5,
    0,
    100
  );

  const blood = clamp(
    session.patient.blood,
    0,
    100
  );

  const score = clamp(
    60 +
      remainingRatio * 15 +
      stability * 0.10 +
      accuracy * 0.10 +
      blood * 0.05,
    0,
    100
  );

  return {
    score,
    grade: getGrade(score, true)
  };
}

function saveEmergencyResult(
  session,
  success,
  reason
) {
  if (session.practice) return;

  const record = getRecord(
    session.guildId,
    session.userId
  );

  if (
    record.processedSessions.includes(
      session.id
    )
  ) {
    return;
  }

  const previous = JSON.parse(
    JSON.stringify(record)
  );

  const duration = Math.max(
    0,
    Date.now() - session.startedAt
  );

  const result =
    calculatePerformance(
      session,
      success
    );

  const difficultyId =
    session.difficulty.id;

  if (
    !record.difficultyRecords[
      difficultyId
    ]
  ) {
    record.difficultyRecords[
      difficultyId
    ] = {
      successful: 0,
      failed: 0
    };
  }

  const difficultyRecord =
    record.difficultyRecords[
      difficultyId
    ];

  record.activeEmergency = null;

  record.processedSessions.push(
    session.id
  );

  record.processedSessions =
    record.processedSessions.slice(-2000);

  record.totalScore += result.score;

  record.grades[result.grade] =
    (record.grades[result.grade] || 0) + 1;

  if (success) {
    record.successful++;
    record.currentStreak++;
    difficultyRecord.successful++;

    record.bestStreak = Math.max(
      record.bestStreak,
      record.currentStreak
    );

    if (
      record.fastestTime === null ||
      duration < record.fastestTime
    ) {
      record.fastestTime = duration;
    }

    if (
      !record.bestGrade ||
      result.score >= record.highestScore
    ) {
      record.highestScore =
        result.score;

      record.bestGrade =
        result.grade;
    }

    const caseId =
      session.emergencyCase.id;

    record.completedCases[caseId] =
      (record.completedCases[caseId] || 0) + 1;
  } else {
    record.failed++;
    record.currentStreak = 0;
    difficultyRecord.failed++;

    record.cooldownUntil =
      Date.now() +
      session.difficulty.cooldown;
  }

  record.history.unshift({
    id: session.id,
    diagnosis:
      session.emergencyCase.name,
    difficulty:
      session.difficulty.name,
    success,
    score: result.score,
    grade: result.grade,
    duration,
    toolsUsed:
      session.toolsUsed,
    complications:
      session.complications.length,
    reason,
    completedAt: Date.now()
  });

  record.history =
    record.history.slice(
      0,
      CONFIG.historyLimit
    );

  try {
    saveDatabase();
  } catch (error) {
    database[
      userKey(
        session.guildId,
        session.userId
      )
    ] = previous;

    throw error;
  }
}

async function renderResults(session) {
  const canvas = createCanvas();

  canvas.heading(
    "Emergency Medical Report",
    session.difficulty.name +
      " Emergency"
  );

  canvas.status(
    "Surgeon",
    session.username.slice(0, 25)
  );

  canvas.paragraph(
    session.emergencyCase.name,
    COLORS.yellow,
    30
  );

  canvas.line();

  canvas.centered(
    session.success
      ? "PATIENT SAVED"
      : "PATIENT LOST",
    session.success
      ? COLORS.green
      : COLORS.red,
    42
  );

  canvas.centered(
    `GRADE ${session.grade}`,
    session.success
      ? COLORS.yellow
      : COLORS.red,
    65
  );

  canvas.centered(
    `${session.score.toFixed(1)}%`,
    COLORS.white,
    35
  );

  canvas.progressBar(
    session.score / 100,
    session.success
      ? COLORS.green
      : COLORS.red
  );

  canvas.status(
    "Tools Used",
    String(session.toolsUsed)
  );

  canvas.status(
    "Complications",
    String(
      session.complications.length
    )
  );

  canvas.status(
    "Transfusions Used",
    String(
      session.transfusionsUsed
    )
  );

  canvas.status(
    "Repairs Completed",
    `${session.repairsCompleted}/${session.repairsRequired}`
  );

  canvas.status(
    "Remaining Blood",
    `${session.patient.blood.toFixed(1)}%`
  );

  canvas.status(
    "Patient Stability",
    `${getStability(session)}%`
  );

  canvas.line();

  canvas.paragraph(
    session.finishReason ||
      "Emergency completed.",
    session.success
      ? COLORS.green
      : COLORS.red,
    26
  );

  if (session.practice) {
    canvas.centered(
      "PRACTICE MODE",
      COLORS.yellow,
      30
    );

    canvas.centered(
      "Official statistics were not affected.",
      COLORS.blue,
      23
    );
  } else if (!session.success) {
    canvas.status(
      "Retry Cooldown",
      formatDuration(
        session.difficulty.cooldown
      ),
      COLORS.yellow
    );
  }

  return canvas.render();
}

function getDisabledTool(session, tool) {
  const expires =
    session.disabledTools[tool] || 0;

  if (expires <= Date.now()) {
    delete session.disabledTools[tool];
    return false;
  }

  return true;
}

function canUseEmergencyTool(session, tool) {
  if (session.finished) {
    return false;
  }

  if (tool === "cancel") {
    return true;
  }

  if (
    tool === "transfusion" &&
    session.transfusionsRemaining <= 0
  ) {
    return false;
  }

  if (getDisabledTool(session, tool)) {
    return false;
  }

  return getEngine().canUse(
    session.patient,
    tool
  );
}

function getEmergencyButtons(session) {
  const engine = getEngine();

  const rows = engine.buildButtons(
    session.patient
  );

  return rows.map(row => {
    const components = row.components.map(
      component => {
        const data = component.toJSON();

        const tool = String(
          data.custom_id || ""
        ).split(":").pop();

        if (tool === "cancel") {
          return createButton(
            `emg:tool:${session.id}:${session.revision}:cancel`,
            "Abandon",
            ButtonStyle.Danger,
            session.finished
          );
        }

        const button =
          ButtonBuilder.from(data);

        button.setCustomId(
          `emg:tool:${session.id}:${session.revision}:${tool}`
        );

        button.setDisabled(
          !canUseEmergencyTool(
            session,
            tool
          )
        );

        if (
          tool === "transfusion"
        ) {
          button.setLabel(
            `Transfusion (${session.transfusionsRemaining})`
          );
        }

        if (
          getDisabledTool(session, tool)
        ) {
          button.setStyle(
            ButtonStyle.Secondary
          );
        }

        if (
          tool === "defibrillator" &&
          session.patient.heartStopped
        ) {
          button.setStyle(
            ButtonStyle.Success
          );
        }

        return button;
      }
    );

    return new ActionRowBuilder()
      .addComponents(components);
  });
}

function getResultButtons(menu) {
  return [
    new ActionRowBuilder()
      .addComponents(
        createButton(
          `emg:menu:${menu.id}:back`,
          "Return to Emergency Department",
          ButtonStyle.Primary
        )
      ),

    new ActionRowBuilder()
      .addComponents(
        createButton(
          `emg:menu:${menu.id}:stats`,
          "My Statistics"
        ),
        createButton(
          `emg:menu:${menu.id}:guide`,
          "How to Play"
        )
      )
  ];
}

async function renderEmergency(session) {
  const patient = session.patient;
  const canvas = createCanvas();

  const remaining =
    getRemainingTime(session);

  const timeRatio = clamp(
    remaining /
      session.difficulty.duration,
    0,
    1
  );

  const stability =
    getStability(session);

  canvas.heading(
    "Surg-E Emergency Room",
    session.difficulty.name +
      " Emergency"
  );

  canvas.status(
    "Surgeon",
    session.username.slice(0, 25)
  );

  canvas.status(
    "Mode",
    session.practice
      ? "Practice"
      : "Official",
    session.practice
      ? COLORS.yellow
      : COLORS.green
  );

  canvas.paragraph(
    session.emergencyCase.name,
    COLORS.yellow,
    30,
    45
  );

  canvas.line();

  canvas.centered(
    formatTime(remaining),
    remaining <= 15000
      ? COLORS.red
      : remaining <= 30000
        ? COLORS.yellow
        : COLORS.white,
    65
  );

  canvas.progressBar(
    timeRatio,
    remaining <= 15000
      ? COLORS.red
      : COLORS.yellow
  );

  canvas.status(
    "Patient Stability",
    `${stability}%`,
    getStabilityColor(stability)
  );

  canvas.progressBar(
    stability / 100,
    getStabilityColor(stability)
  );

  canvas.status(
    "Blood Level",
    `${patient.blood.toFixed(1)}%`,
    patient.blood <= 30
      ? COLORS.red
      : patient.blood <= 60
        ? COLORS.yellow
        : COLORS.green
  );

  canvas.progressBar(
    patient.blood / 100,
    patient.blood <= 30
      ? COLORS.red
      : COLORS.green
  );

  canvas.status(
    "Temperature",
    `${patient.temp.toFixed(1)} F`,
    patient.temp >= 104
      ? COLORS.red
      : patient.temp > 100.4
        ? COLORS.yellow
        : COLORS.green
  );

  canvas.status(
    "Heart Status",
    patient.heartStopped
      ? "CARDIAC ARREST"
      : "Beating",
    patient.heartStopped
      ? COLORS.red
      : COLORS.green
  );

  if (
    patient.heartStopped &&
    session.heartDeadline
  ) {
    canvas.status(
      "Resuscitation Time",
      formatTime(
        Math.max(
          0,
          session.heartDeadline -
            Date.now()
        )
      ),
      COLORS.red
    );
  }

  canvas.status(
    "Consciousness",
    patient.sleep > 0
      ? `Asleep (${Math.ceil(patient.sleep)})`
      : "Awake",
    patient.sleep > 0
      ? COLORS.green
      : COLORS.yellow
  );

  canvas.status(
    "Visibility",
    `${Math.round(patient.visibility)}%`,
    patient.visibility <= 30
      ? COLORS.red
      : COLORS.blue
  );

  canvas.status(
    "Bleeding",
    String(
      patient.bleeding +
      (patient.incisionBleeding || 0)
    ),
    patient.bleeding > 0 ||
      patient.incisionBleeding > 0
      ? COLORS.red
      : COLORS.green
  );

  canvas.status(
    "Broken Bones",
    String(patient.broken),
    patient.broken > 0
      ? COLORS.red
      : COLORS.green
  );

  canvas.status(
    "Shattered Bones",
    String(patient.shattered),
    patient.shattered > 0
      ? COLORS.red
      : COLORS.green
  );

  canvas.status(
    "Open Incisions",
    String(patient.incisions),
    patient.incisions > 0
      ? COLORS.yellow
      : COLORS.green
  );

  canvas.status(
    "Sanitation",
    patient.dirt <= 0
      ? "Clean"
      : patient.dirt <= 2
        ? "Contaminated"
        : "Very Dirty",
    patient.dirt <= 0
      ? COLORS.green
      : COLORS.red
  );

  canvas.status(
    "Patient Condition",
    patient.conditionRevealed
      ? String(patient.condition || "Normal")
      : "Unknown"
  );

  canvas.line();

  canvas.paragraph(
    "Treatment Progress",
    COLORS.yellow,
    32
  );

  canvas.status(
    "Diagnosis",
    patient.diagnosed
      ? "Identified"
      : "Not Identified",
    patient.diagnosed
      ? COLORS.green
      : COLORS.yellow
  );

  canvas.status(
    "Ultrasound",
    patient.ultrasound
      ? "Completed"
      : "Pending",
    patient.ultrasound
      ? COLORS.green
      : COLORS.yellow
  );

  canvas.status(
    "Laboratory Test",
    patient.lab
      ? "Completed"
      : "Pending",
    patient.lab
      ? COLORS.green
      : COLORS.yellow
  );

  canvas.status(
    "Repairs Completed",
    `${session.repairsCompleted}/${session.repairsRequired}`,
    session.repairsCompleted >=
      session.repairsRequired
      ? COLORS.green
      : COLORS.yellow
  );

  canvas.progressBar(
    session.repairsCompleted /
      session.repairsRequired
  );

  canvas.status(
    "Blood Supplies",
    `${session.transfusionsRemaining}/${session.difficulty.transfusions}`,
    session.transfusionsRemaining <= 2
      ? COLORS.red
      : COLORS.blue
  );

  canvas.status(
    "Tools Used",
    String(session.toolsUsed)
  );

  canvas.status(
    "Complications",
    String(
      session.complications.length
    )
  );

  const disabledTools =
    Object.entries(
      session.disabledTools
    ).filter(
      ([tool, expires]) =>
        expires > Date.now()
    );

  if (disabledTools.length) {
    canvas.line();

    canvas.paragraph(
      "Equipment Malfunction",
      COLORS.red,
      29
    );

    for (
      const [tool, expires]
      of disabledTools
    ) {
      canvas.status(
        tool.charAt(0).toUpperCase() +
          tool.slice(1),
        formatTime(
          expires - Date.now()
        ),
        COLORS.red
      );
    }
  }

  canvas.line();

  canvas.paragraph(
    "Emergency Alerts",
    COLORS.yellow,
    32
  );

  if (patient.heartStopped) {
    canvas.paragraph(
      "The patient's heart has stopped!",
      COLORS.red,
      27
    );
  }

  for (const alert of session.alerts) {
    canvas.paragraph(
      alert,
      COLORS.white,
      24,
      58
    );

    canvas.space(5);
  }

  if (patient.feedback) {
    const feedback = Array.isArray(
      patient.feedback
    )
      ? patient.feedback.join(" ")
      : String(patient.feedback);

    canvas.paragraph(
      feedback,
      COLORS.blue,
      24,
      58
    );
  }

  return canvas.render();
}

function clearEmergencyTimer(session) {
  const timer = timers.get(
    session.id
  );

  if (timer) {
    clearTimeout(timer);

    timers.delete(
      session.id
    );
  }
}

function removeSession(session) {
  clearEmergencyTimer(session);

  const key = userKey(
    session.guildId,
    session.userId
  );

  if (
    sessions.get(key)?.id ===
    session.id
  ) {
    sessions.delete(key);
  }
}

function createMenu(
  interaction,
  difficulty,
  practice
) {
  const menu = {
    id: createId(),
    guildId: interaction.guildId,
    channelId: interaction.channelId,
    userId: interaction.user.id,
    username: interaction.user.username,
    difficulty,
    practice,
    messageId: null,
    busy: false,
    createdAt: Date.now(),
    updatedAt: Date.now()
  };

  menus.set(
    menu.id,
    menu
  );

  return menu;
}

function createResultMenu(session) {
  const menu = {
    id: createId(),
    guildId: session.guildId,
    channelId: session.channelId,
    userId: session.userId,
    username: session.username,
    difficulty: session.difficulty,
    practice: session.practice,
    messageId: session.messageId,
    busy: false,
    createdAt: Date.now(),
    updatedAt: Date.now()
  };

  menus.set(
    menu.id,
    menu
  );

  return menu;
}

function saveActiveEmergency(session) {
  if (session.practice) {
    return;
  }

  const record = getRecord(
    session.guildId,
    session.userId
  );

  record.activeEmergency = {
    id: session.id,
    difficulty: session.difficulty.id,
    diagnosis: session.emergencyCase.id,
    startedAt: session.startedAt,
    messageId: session.messageId,
    channelId: session.channelId
  };

  saveDatabase();
}

function clearActiveEmergency(session) {
  if (session.practice) {
    return;
  }

  const record = getRecord(
    session.guildId,
    session.userId
  );

  if (
    record.activeEmergency?.id ===
    session.id
  ) {
    record.activeEmergency = null;

    saveDatabase();
  }
}

function getHeartDuration(session) {
  const durations = {
    standard: 15000,
    critical: 12000,
    severe: 10000,
    extreme: 9000,
    codered: 8000,
    impossible: 7000
  };

  return durations[
    session.difficulty.id
  ] || 15000;
}

function synchronizeHeart(session) {
  const patient = session.patient;

  if (patient.heartStopped) {
    if (!session.heartDeadline) {
      session.heartDeadline =
        Date.now() +
        getHeartDuration(session);

      addAlert(
        session,
        "Cardiac arrest detected. Immediate resuscitation required."
      );
    }
  } else {
    session.heartDeadline = null;
    patient.heartTurns = 0;
  }
}

function applyComplication(session) {
  const patient = session.patient;

  const difficultyIndex =
    getDifficultyIndex(
      session.difficulty
    );

  const available =
    COMPLICATIONS.filter(
      complication => {
        if (
          complication.minimumDifficulty >
          difficultyIndex
        ) {
          return false;
        }

        if (
          complication.id ===
            "cardiac_arrest" &&
          patient.heartStopped
        ) {
          return false;
        }

        if (
          complication.id ===
            "anesthesia_resistance" &&
          patient.sleep <= 0
        ) {
          return false;
        }

        if (
          complication.id ===
            "blood_shortage" &&
          session.transfusionsRemaining <= 1
        ) {
          return false;
        }

        return true;
      }
    );

  if (!available.length) {
    return;
  }

  const complication =
    pick(available);

  switch (complication.id) {
    case "internal_bleeding": {
      patient.bleeding = Math.min(
        6,
        patient.bleeding + 1
      );

      patient.blood = Math.max(
        0,
        patient.blood - 3
      );

      break;
    }

    case "infection_spike": {
      patient.temp +=
        0.7 +
        Math.random() * 0.8;

      patient.fever += 0.05;

      break;
    }

    case "visibility_loss": {
      patient.visibility = Math.max(
        0,
        patient.visibility - 25
      );

      break;
    }

    case "anesthesia_resistance": {
      patient.sleep = Math.max(
        0,
        patient.sleep - 2
      );

      break;
    }

    case "cardiac_arrest": {
      patient.heartStopped = true;
      patient.heartTurns = 0;

      synchronizeHeart(session);

      break;
    }

    case "equipment_failure": {
      const tools = [
        "ultrasound",
        "labkit",
        "antiseptic",
        "pins",
        "splint"
      ].filter(
        tool =>
          !getDisabledTool(
            session,
            tool
          )
      );

      if (!tools.length) {
        return;
      }

      const tool = pick(tools);

      session.disabledTools[tool] =
        Date.now() +
        5000 +
        difficultyIndex * 500;

      addAlert(
        session,
        `${tool.charAt(0).toUpperCase() + tool.slice(1)} is temporarily unavailable.`
      );

      break;
    }

    case "bone_collapse": {
      patient.broken = Math.min(
        8,
        patient.broken + 1
      );

      break;
    }

    case "blood_shortage": {
      session.transfusionsRemaining =
        Math.max(
          0,
          session.transfusionsRemaining - 1
        );

      break;
    }

    default:
      return;
  }

  session.complications.push({
    id: complication.id,
    name: complication.name,
    occurredAt: Date.now()
  });

  addAlert(
    session,
    complication.description
  );
}

function applyDeterioration(session) {
  if (
    session.finished ||
    !session.startedAt
  ) {
    return;
  }

  const now = Date.now();

  const elapsed = Math.max(
    0,
    now - session.lastTick
  );

  if (elapsed <= 0) {
    return;
  }

  session.lastTick = now;

  const seconds =
    elapsed / 1000;

  const patient =
    session.patient;

  const multiplier =
    session.difficulty.deterioration;

  const totalBleeding =
    patient.bleeding +
    (patient.incisionBleeding || 0);

  if (totalBleeding > 0) {
    let bloodLoss =
      totalBleeding *
      0.22 *
      multiplier *
      seconds;

    if (
      patient.condition ===
      "Hemophiliac"
    ) {
      bloodLoss *= 1.3;
    }

    patient.blood = Math.max(
      0,
      patient.blood - bloodLoss
    );
  }

  if (patient.fever > 0) {
    patient.temp +=
      patient.fever *
      0.12 *
      multiplier *
      seconds;
  }

  if (patient.sleep > 0) {
    patient.sleep = Math.max(
      0,
      patient.sleep -
        seconds * 0.12
    );
  }

  if (patient.incisions > 0) {
    const visibilityLoss =
      patient.incisions *
      0.22 *
      multiplier *
      seconds;

    patient.visibility = Math.max(
      0,
      patient.visibility -
        visibilityLoss
    );
  }

  if (
    patient.incisions > 0 &&
    patient.sleep <= 0
  ) {
    patient.blood = Math.max(
      0,
      patient.blood -
        seconds * 0.35 * multiplier
    );

    patient.visibility = Math.max(
      0,
      patient.visibility -
        seconds * 0.4
    );
  }

  session.complicationElapsed =
    (session.complicationElapsed || 0) +
    elapsed;

  while (
    session.complicationElapsed >=
    CONFIG.updateInterval
  ) {
    session.complicationElapsed -=
      CONFIG.updateInterval;

    if (
      chance(
        session.difficulty.complicationChance
      )
    ) {
      applyComplication(session);
    }
  }

  synchronizeHeart(session);

  session.lowestBlood = Math.min(
    session.lowestBlood,
    patient.blood
  );

  session.highestTemperature = Math.max(
    session.highestTemperature,
    patient.temp
  );

  patient.blood = clamp(
    patient.blood,
    0,
    100
  );

  patient.visibility = clamp(
    patient.visibility,
    0,
    100
  );
}

function getFailureReason(session) {
  const patient = session.patient;

  if (patient.blood <= 0) {
    return "The patient died from critical blood loss.";
  }

  if (
    patient.temp >
    CONFIG.maximumTemperature
  ) {
    return "The patient succumbed to a severe infection.";
  }

  if (
    patient.heartStopped &&
    session.heartDeadline &&
    Date.now() >= session.heartDeadline
  ) {
    return "The patient could not be resuscitated in time.";
  }

  if (
    getRemainingTime(session) <= 0
  ) {
    return "The emergency treatment deadline has expired.";
  }

  if (
    patient.finished &&
    !patient.success
  ) {
    return "The emergency surgical procedure failed.";
  }

  return null;
}

function isTreatmentComplete(session) {
  const patient =
    session.patient;

  return (
    session.repairsCompleted >=
      session.repairsRequired &&
    patient.fixed &&
    patient.incisions === 0 &&
    patient.broken === 0 &&
    patient.shattered === 0 &&
    patient.bleeding === 0 &&
    (patient.incisionBleeding || 0) === 0 &&
    patient.temp <= 100.4 &&
    patient.blood > 0 &&
    !patient.heartStopped
  );
}

async function updateEmergencyMessage(
  session
) {
  if (
    session.finished ||
    !session.message
  ) {
    return;
  }

  const buffer =
    await renderEmergency(session);

  if (session.finished) {
    return;
  }

  const payload =
    createImagePayload(
      buffer,
      getEmergencyButtons(session),
      `emergency-${session.id}.png`,
      session.practice
        ? "Practice Emergency"
        : "Official Emergency"
    );

  const updated =
    await session.message.edit(
      payload
    );

  session.message = updated;
  session.messageId = updated.id;
  session.lastRender = Date.now();
}

async function finishEmergency(
  session,
  success,
  reason
) {
  if (session.finished) {
    return;
  }

  clearEmergencyTimer(session);

  const result =
    calculatePerformance(
      session,
      success
    );

  session.success = success;
  session.score = result.score;
  session.grade = result.grade;
  session.finishReason = reason;

  saveEmergencyResult(
    session,
    success,
    reason
  );

  session.finished = true;

  session.patient.finished = true;
  session.patient.success = success;

  removeSession(session);

  const menu =
    createResultMenu(session);

  try {
    const buffer =
      await renderResults(session);

    if (session.message) {
      await session.message.edit(
        createImagePayload(
          buffer,
          getResultButtons(menu),
          "emergency-results.png"
        )
      );
    }
  } catch (error) {
    console.error(
      "[EMERGENCY RESULTS]",
      error
    );

    if (session.message) {
      await session.message.edit({
        content:
          `${success ? "Patient Saved" : "Patient Lost"}\n` +
          `Diagnosis: ${session.emergencyCase.name}\n` +
          `Difficulty: ${session.difficulty.name}\n` +
          `Grade: ${session.grade}\n` +
          `Score: ${session.score.toFixed(1)}%\n` +
          `Reason: ${reason}`,
        embeds: [],
        attachments: [],
        components:
          getResultButtons(menu)
      }).catch(() => {});
    }
  }
}

async function handleSessionError(
  session,
  error
) {
  console.error(
    "[EMERGENCY SESSION ERROR]",
    error
  );

  if (session.finished) {
    return;
  }

  session.finished = true;

  removeSession(session);

  try {
    clearActiveEmergency(
      session
    );
  } catch (databaseError) {
    console.error(
      "[EMERGENCY DATABASE ERROR]",
      databaseError
    );
  }

  if (session.message) {
    const menu =
      createResultMenu(session);

    await session.message.edit({
      content:
        "The emergency encountered a technical issue. No failure penalty has been applied. Please try again.",
      embeds: [],
      attachments: [],
      components:
        getResultButtons(menu)
    }).catch(() => {});
  }
}

async function processEmergencyTick(
  session
) {
  if (session.finished) {
    return;
  }

  applyDeterioration(session);

  const failure =
    getFailureReason(session);

  if (failure) {
    await finishEmergency(
      session,
      false,
      failure
    );

    return;
  }

  if (
    isTreatmentComplete(session)
  ) {
    await finishEmergency(
      session,
      true,
      "The patient has been successfully stabilized and treated."
    );

    return;
  }

  if (
    Date.now() - session.lastRender >=
    CONFIG.updateInterval
  ) {
    await updateEmergencyMessage(
      session
    );
  }
}

function scheduleEmergencyTick(
  session
) {
  clearEmergencyTimer(session);

  if (session.finished) {
    return;
  }

  const timer = setTimeout(
    async () => {
      if (session.finished) {
        return;
      }

      if (session.busy) {
        scheduleEmergencyTick(
          session
        );

        return;
      }

      session.busy = true;

      try {
        await processEmergencyTick(
          session
        );
      } catch (error) {
        await handleSessionError(
          session,
          error
        );
      } finally {
        session.busy = false;

        if (!session.finished) {
          scheduleEmergencyTick(
            session
          );
        }
      }
    },
    1000
  );

  timers.set(
    session.id,
    timer
  );
}

function getEligibilityMessage(
  eligibility,
  difficulty,
  practice
) {
  if (eligibility.activeEmergency) {
    return "You already have an active emergency.";
  }

  if (eligibility.activeExamination) {
    return "Complete your active examination before starting an emergency.";
  }

  if (eligibility.activeSurgery) {
    return "Complete your active surgery before starting an emergency.";
  }

  if (eligibility.activeTournament) {
  return "Complete your active tournament before starting an emergency.";
}
  if (eligibility.activeTask) {
  return "Complete your active daily task surgery before starting an emergency.";
}
  if (!eligibility.licensed) {
    return `You need the ${difficulty.licenseName} license to access this difficulty. You can still use practice mode.`;
  }

  if (
    eligibility.cooldown > 0 &&
    !practice
  ) {
    return `Your emergency cooldown expires in ${formatDuration(eligibility.cooldown)}.`;
  }

  return "You are not currently eligible to start an emergency.";
}

async function beginEmergency(
  interaction,
  menu
) {
  const eligibility =
    getEligibility(
      interaction.guildId,
      interaction.user.id,
      menu.difficulty,
      menu.practice
    );

  if (!eligibility.eligible) {
    return interaction.reply({
      content:
        getEligibilityMessage(
          eligibility,
          menu.difficulty,
          menu.practice
        ),
      ephemeral: true
    });
  }

  let session;

  try {
    session = createSession(
      interaction,
      menu.difficulty,
      menu.practice
    );

    sessions.set(
      userKey(
        session.guildId,
        session.userId
      ),
      session
    );

    await interaction.deferUpdate();

    session.message =
      interaction.message;

    session.messageId =
      interaction.message.id;

    menus.delete(menu.id);

    await interaction.editReply({
      content:
        "Preparing emergency patient...",
      embeds: [],
      attachments: [],
      components: []
    });

    session.startedAt =
      Date.now();

    session.deadline =
      session.startedAt +
      session.difficulty.duration;

    session.lastTick =
      session.startedAt;

    synchronizeHeart(session);

    await updateEmergencyMessage(
      session
    );

    session.startedAt =
      Date.now();

    session.deadline =
      session.startedAt +
      session.difficulty.duration;

    session.lastTick =
      session.startedAt;

    if (
      session.patient.heartStopped
    ) {
      session.heartDeadline =
        Date.now() +
        getHeartDuration(session);
    }

    saveActiveEmergency(session);

    scheduleEmergencyTick(
      session
    );
  } catch (error) {
    console.error(
      "[EMERGENCY START]",
      error
    );

    if (session) {
      await handleSessionError(
        session,
        error
      );
    }

    if (
      !interaction.deferred &&
      !interaction.replied
    ) {
      await interaction.reply({
        content:
          "Unable to start the emergency. Please try again.",
        ephemeral: true
      }).catch(() => {});
    }
  } finally {
    if (session) {
      session.busy = false;
    }
  }
}

async function execute(interaction) {
  if (!interaction.guildId) {
    return interaction.reply({
      content:
        "This command can only be used in a server.",
      ephemeral: true
    });
  }

  if (
  require("./tournament.js").isTournamentActive(
    interaction.guildId,
    interaction.user.id
  )
) {
  return interaction.reply({
    content: "You are currently participating in a tournament. Complete your tournament before starting an emergency.",
    ephemeral: true
  });
}
  if (
  require("./task.js").isTaskActive(
    interaction.guildId,
    interaction.user.id
  )
) {
  return interaction.reply({
    content: "Complete your active daily task surgery before starting an emergency.",
    ephemeral: true
  });
}
  const active =
    getSession(
      interaction.guildId,
      interaction.user.id
    );

  if (
    active &&
    !active.finished
  ) {
    let exists = true;

    if (
      active.messageId &&
      active.message?.channel
    ) {
      try {
        await active.message.channel.messages.fetch({
          message: active.messageId,
          force: true
        });
      } catch (error) {
        if (error.code === 10008) {
          exists = false;
        }
      }
    }

    if (!exists) {
      await handleSessionError(
        active,
        new Error(
          "Emergency message deleted."
        )
      );
    } else {
      const link =
        active.messageId
          ? `https://discord.com/channels/${active.guildId}/${active.channelId}/${active.messageId}`
          : null;

      return interaction.reply({
        content:
          "You already have an active emergency." +
          (
            link
              ? `\nContinue here: ${link}`
              : ""
          ),
        ephemeral: true
      });
    }
  }

  await interaction.deferReply();

  const difficulty =
    getDifficulty(
      interaction.options.getString(
        "difficulty"
      ) || "standard"
    );

  const practice =
    interaction.options.getBoolean(
      "practice"
    ) ?? false;

  const menu = createMenu(
    interaction,
    difficulty,
    practice
  );

  try {
    const buffer =
      await renderMenu(menu);

    const message =
      await interaction.editReply(
        createImagePayload(
          buffer,
          getMenuButtons(menu),
          "emergency-department.png"
        )
      );

    menu.messageId = message.id;
  } catch (error) {
    menus.delete(menu.id);

    console.error(
      "[EMERGENCY COMMAND]",
      error
    );

    await interaction.editReply({
      content:
        "Unable to display the emergency department. Please try again.",
      embeds: [],
      attachments: [],
      components: []
    }).catch(() => {});
  }
}

async function updateMenu(
  interaction,
  menu
) {
  const buffer =
    await renderMenu(menu);

  const message =
    await interaction.editReply(
      createImagePayload(
        buffer,
        getMenuButtons(menu),
        "emergency-department.png"
      )
    );

  menu.messageId = message.id;
  menu.updatedAt = Date.now();
}

async function handleMenuButton(
  interaction,
  parts
) {
  const menuId = parts[2];
  const action = parts[3];

  const menu =
    menus.get(menuId);

  if (!menu) {
    return interaction.reply({
      content:
        "This emergency menu has expired. Use /emergency again.",
      ephemeral: true
    });
  }

  if (
    interaction.user.id !==
    menu.userId
  ) {
    return interaction.reply({
      content:
        "This emergency menu belongs to another surgeon.",
      ephemeral: true
    });
  }

  if (
    interaction.guildId !==
      menu.guildId ||
    interaction.message.id !==
      menu.messageId
  ) {
    return interaction.reply({
      content:
        "This emergency menu is no longer valid.",
      ephemeral: true
    });
  }

  if (
    Date.now() - menu.updatedAt >
    CONFIG.menuTimeout
  ) {
    menus.delete(menu.id);

    return interaction.reply({
      content:
        "This emergency menu has expired. Use /emergency again.",
      ephemeral: true
    });
  }

  if (menu.busy) {
    return interaction.reply({
      content:
        "Your previous action is still being processed.",
      ephemeral: true
    });
  }

  menu.busy = true;
  menu.updatedAt = Date.now();

  try {
    if (action === "start") {
      return await beginEmergency(
        interaction,
        menu
      );
    }

    await interaction.deferUpdate();

    if (
      action === "back" ||
      action === "refresh"
    ) {
      return await updateMenu(
        interaction,
        menu
      );
    }

    if (action === "practice") {
      menu.practice =
        !menu.practice;

      return await updateMenu(
        interaction,
        menu
      );
    }

    if (action === "previous") {
      const index =
        getDifficultyIndex(
          menu.difficulty
        );

      menu.difficulty =
        DIFFICULTIES[
          Math.max(
            0,
            index - 1
          )
        ];

      return await updateMenu(
        interaction,
        menu
      );
    }

    if (action === "next") {
      const index =
        getDifficultyIndex(
          menu.difficulty
        );

      menu.difficulty =
        DIFFICULTIES[
          Math.min(
            DIFFICULTIES.length - 1,
            index + 1
          )
        ];

      return await updateMenu(
        interaction,
        menu
      );
    }

    if (action === "guide") {
      const buffer =
        await renderGuide();

      return await interaction.editReply(
        createImagePayload(
          buffer,
          getBackButtons(menu),
          "emergency-guide.png"
        )
      );
    }

    if (action === "difficulty") {
      const buffer =
        await renderDifficultyGuide();

      return await interaction.editReply(
        createImagePayload(
          buffer,
          getBackButtons(menu),
          "emergency-difficulties.png"
        )
      );
    }

    if (action === "stats") {
      const buffer =
        await renderStatistics(menu);

      return await interaction.editReply(
        createImagePayload(
          buffer,
          getBackButtons(menu),
          "emergency-statistics.png"
        )
      );
    }

    return await updateMenu(
      interaction,
      menu
    );
  } catch (error) {
    console.error(
      "[EMERGENCY MENU]",
      error
    );

    const payload = {
      content:
        "Unable to update the emergency menu. Please try again.",
      ephemeral: true
    };

    if (
      interaction.deferred ||
      interaction.replied
    ) {
      await interaction.followUp(
        payload
      ).catch(() => {});
    } else {
      await interaction.reply(
        payload
      ).catch(() => {});
    }
  } finally {
    menu.busy = false;
  }
}

async function applyEmergencyTool(
  session,
  tool
) {
  const patient =
    session.patient;

  const engine =
    getEngine();

  if (
    !canUseEmergencyTool(
      session,
      tool
    )
  ) {
    return false;
  }

  const previouslyFixed =
    patient.fixed;

  const previouslyStopped =
    patient.heartStopped;

  session.toolsUsed++;

  if (tool === "transfusion") {
    session.transfusionsRemaining--;

    session.transfusionsUsed++;
  }

  if (
    tool === "defibrillator" &&
    patient.heartStopped
  ) {
    patient.heartTurns = 0;
  }

  await engine.applyTool(
    patient,
    tool
  );

  if (
    !previouslyFixed &&
    patient.fixed
  ) {
    session.repairsCompleted++;

    if (
      session.repairsCompleted <
      session.repairsRequired
    ) {
      patient.fixed = false;

      if (patient.success) {
        patient.finished = false;
        patient.success = false;
      }

      addAlert(
        session,
        "The initial repair was successful. Additional surgical repairs are required."
      );
    } else {
      session.repairsCompleted =
        session.repairsRequired;

      addAlert(
        session,
        "All required surgical repairs have been completed."
      );
    }
  }

  if (
    previouslyStopped &&
    !patient.heartStopped
  ) {
    session.heartDeadline = null;

    addAlert(
      session,
      "The patient's heartbeat has been restored."
    );
  }

  if (
    patient.heartStopped &&
    !previouslyStopped
  ) {
    synchronizeHeart(session);
  }

  if (
    patient.finished &&
    patient.success &&
    !isTreatmentComplete(session)
  ) {
    patient.finished = false;
    patient.success = false;
  }

  session.lowestBlood = Math.min(
    session.lowestBlood,
    patient.blood
  );

  session.highestTemperature = Math.max(
    session.highestTemperature,
    patient.temp
  );

  return true;
}

async function handleToolButton(
  interaction,
  parts
) {
  const sessionId = parts[2];

  const revision =
    Number(parts[3]);

  const tool = parts[4];

  const session =
    Array.from(
      sessions.values()
    ).find(
      item =>
        item.id === sessionId
    );

  if (
    !session ||
    session.finished
  ) {
    return interaction.reply({
      content:
        "This emergency has expired or already ended.",
      ephemeral: true
    });
  }

  if (
    interaction.user.id !==
    session.userId
  ) {
    return interaction.reply({
      content:
        "Only the assigned surgeon can use these tools.",
      ephemeral: true
    });
  }

  if (
    interaction.guildId !==
      session.guildId ||
    interaction.message.id !==
      session.messageId
  ) {
    return interaction.reply({
      content:
        "This emergency message is no longer valid.",
      ephemeral: true
    });
  }

  if (
    revision !== session.revision
  ) {
    return interaction.reply({
      content:
        "The emergency panel has already been updated.",
      ephemeral: true
    });
  }

  if (session.busy) {
    return interaction.reply({
      content:
        "Your previous action is still being processed.",
      ephemeral: true
    });
  }

  const allowedTools = [
    "defibrillator",
    "sponge",
    "anesthetic",
    "stitches",
    "scalpel",
    "ultrasound",
    "pins",
    "splint",
    "antiseptic",
    "fix",
    "labkit",
    "antibiotics",
    "transfusion",
    "clamp",
    "mandarin",
    "cancel"
  ];

  if (!allowedTools.includes(tool)) {
    return interaction.reply({
      content:
        "This surgical tool is unavailable.",
      ephemeral: true
    });
  }

  session.busy = true;

  try {
    await interaction.deferUpdate();

    applyDeterioration(session);

    const failure =
      getFailureReason(session);

    if (failure) {
      await finishEmergency(
        session,
        false,
        failure
      );

      return;
    }

    if (tool === "cancel") {
      await finishEmergency(
        session,
        false,
        "The surgeon abandoned the emergency procedure."
      );

      return;
    }

    if (
      !canUseEmergencyTool(
        session,
        tool
      )
    ) {
      session.invalidActions++;

      if (
        tool === "transfusion" &&
        session.transfusionsRemaining <= 0
      ) {
        addAlert(
          session,
          "No blood transfusions remain."
        );
      } else if (
        getDisabledTool(
          session,
          tool
        )
      ) {
        addAlert(
          session,
          "This tool is temporarily unavailable."
        );
      } else {
        addAlert(
          session,
          "This tool cannot be used in the patient's current condition."
        );
      }

      session.revision++;

      await updateEmergencyMessage(
        session
      );

      return;
    }

    await applyEmergencyTool(
      session,
      tool
    );

    if (session.finished) {
      return;
    }

    const newFailure =
      getFailureReason(session);

    if (newFailure) {
      await finishEmergency(
        session,
        false,
        newFailure
      );

      return;
    }

    if (
      isTreatmentComplete(session)
    ) {
      await finishEmergency(
        session,
        true,
        "The patient has been successfully stabilized and treated."
      );

      return;
    }

    session.revision++;

    await updateEmergencyMessage(
      session
    );
  } catch (error) {
    console.error(
      "[EMERGENCY TOOL]",
      error
    );

    await handleSessionError(
      session,
      error
    );
  } finally {
    session.busy = false;
  }
}

async function handleButton(interaction) {
  if (
    !interaction.customId ||
    !interaction.customId.startsWith(
      "emg:"
    )
  ) {
    return false;
  }

  if (!interaction.guildId) {
    await interaction.reply({
      content:
        "Emergencies are only available in servers.",
      ephemeral: true
    });

    return true;
  }

  const parts =
    interaction.customId.split(":");

  const action = parts[1];

  if (action === "menu") {
    await handleMenuButton(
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

  return false;
}

async function handleMessageDelete(
  message
) {
  if (!message?.id) {
    return;
  }

  for (
    const [id, menu]
    of menus.entries()
  ) {
    if (
      menu.messageId ===
      message.id
    ) {
      menus.delete(id);
    }
  }

  const session =
    Array.from(
      sessions.values()
    ).find(
      item =>
        item.messageId ===
        message.id
    );

  if (
    !session ||
    session.finished
  ) {
    return;
  }

  session.finished = true;

  removeSession(session);

  try {
    clearActiveEmergency(
      session
    );
  } catch (error) {
    console.error(
      "[EMERGENCY MESSAGE DELETE]",
      error
    );
  }

  console.log(
    `[EMERGENCY] Deleted session cleared for ${session.userId}.`
  );
}

async function handleMessageDeleteBulk(
  messages
) {
  for (
    const message of
    messages.values()
  ) {
    await handleMessageDelete(
      message
    );
  }
}

function getEmergencyRank(
  guildId,
  userId
) {
  const stats =
    getStatistics(
      guildId,
      userId
    );

  if (
    stats.successful >= 500 &&
    stats.rate >= 90
  ) {
    return "Emergency Master";
  }

  if (
    stats.successful >= 250 &&
    stats.rate >= 85
  ) {
    return "Emergency Chief";
  }

  if (
    stats.successful >= 100 &&
    stats.rate >= 80
  ) {
    return "Emergency Specialist";
  }

  if (
    stats.successful >= 50 &&
    stats.rate >= 70
  ) {
    return "Emergency Surgeon";
  }

  if (
    stats.successful >= 10
  ) {
    return "Emergency Responder";
  }

  return "Emergency Trainee";
}

const cleanupTimer = setInterval(
  () => {
    const now = Date.now();

    for (
      const [id, menu]
      of menus.entries()
    ) {
      if (
        !menu.busy &&
        now - menu.updatedAt >
          CONFIG.menuTimeout
      ) {
        menus.delete(id);
      }
    }

    for (
      const session of
      sessions.values()
    ) {
      if (session.finished) {
        removeSession(session);

        continue;
      }

      if (
        !session.busy &&
        session.startedAt &&
        now >
          session.deadline + 30000
      ) {
        session.busy = true;

        finishEmergency(
          session,
          false,
          "The emergency treatment deadline has expired."
        )
          .catch(
            error =>
              handleSessionError(
                session,
                error
              )
          )
          .finally(() => {
            session.busy = false;
          });
      }
    }
  },
  30000
);

cleanupTimer.unref();

module.exports = {
  start,
  execute,
  handleButton,
  handleMessageDelete,
  handleMessageDeleteBulk,
  isEmergencyActive,
  getStatistics,
  getEmergencyRank
};
