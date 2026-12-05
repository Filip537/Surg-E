const {
  AttachmentBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionFlagsBits,
  ChannelType
} = require("discord.js");

const fs = require("fs");
const path = require("path");
const sharp = require("sharp");
const { randomUUID } = require("crypto");

const DATABASE_FILE = path.join(
  __dirname,
  "tournaments.json"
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
  gold: "#FFD700",
  background: "#245F7B",
  dark: "#102F42",
  border: "#9DCAD8",
  muted: "#91B3C4"
};

const CONFIG = {
  lobbyTimeout: 15 * 60 * 1000,
  preparationTime: 10000,
  roundBreak: 15000,
  updateInterval: 5000,
  historyLimit: 50,
  allowedSizes: [4, 8, 16]
};

const DIFFICULTIES = [
  {
    id: "normal",
    name: "Normal",
    duration: 180000,
    minimumDifficulty: 0,
    maximumDifficulty: 1
  },
  {
    id: "hard",
    name: "Hard",
    duration: 150000,
    minimumDifficulty: 1,
    maximumDifficulty: 3
  },
  {
    id: "challenging",
    name: "Challenging",
    duration: 180000,
    minimumDifficulty: 3,
    maximumDifficulty: 5
  },
  {
    id: "progressive",
    name: "Progressive",
    duration: 180000,
    minimumDifficulty: 0,
    maximumDifficulty: 5
  }
];

const CASES = [
  {
    name: "Broken Arm",
    difficulty: 0
  },
  {
    name: "Broken Leg",
    difficulty: 0
  },
  {
    name: "Bird Flu",
    difficulty: 0
  },
  {
    name: "Turtle Flu",
    difficulty: 0
  },
  {
    name: "Nose Job",
    difficulty: 0
  },
  {
    name: "Lung Tumor",
    difficulty: 1
  },
  {
    name: "Heart Attack",
    difficulty: 1
  },
  {
    name: "Appendicitis",
    difficulty: 1
  },
  {
    name: "Gem Cuts",
    difficulty: 1
  },
  {
    name: "Torn Punching Muscle",
    difficulty: 1
  },
  {
    name: "Monkey Flu",
    difficulty: 2
  },
  {
    name: "Brain Tumor",
    difficulty: 2
  },
  {
    name: "Liver Infection",
    difficulty: 2
  },
  {
    name: "Kidney Failure",
    difficulty: 2
  },
  {
    name: "Herniated Disc",
    difficulty: 2
  },
  {
    name: "Swallowed a World Lock",
    difficulty: 2
  },
  {
    name: "Grumbleteeth",
    difficulty: 2
  },
  {
    name: "Chicken Feet",
    difficulty: 2
  },
  {
    name: "Dizzy Brain (Customs)",
    difficulty: 2
  },
  {
    name: "Serious Head Injury",
    difficulty: 3
  },
  {
    name: "Serious Trauma",
    difficulty: 3
  },
  {
    name: "Broken Everything",
    difficulty: 3
  },
  {
    name: "Broken Heart",
    difficulty: 3
  },
  {
    name: "Chaos Infection",
    difficulty: 3
  },
  {
    name: "Lupus",
    difficulty: 3
  },
  {
    name: "Brainworms",
    difficulty: 3
  },
  {
    name: "Moldy Guts",
    difficulty: 3
  },
  {
    name: "Fatty-Liver",
    difficulty: 3
  },
  {
    name: "Frozen Bones (Customs)",
    difficulty: 3
  },
  {
    name: "Massive Trauma",
    difficulty: 4
  },
  {
    name: "Ecto-Bones",
    difficulty: 4
  },
  {
    name: "Toxic Blood (Customs)",
    difficulty: 4
  },
  {
    name: "Mandarin’s Curse (Server Exclusive)",
    difficulty: 4
  },
  {
    name: "Cursed Soul (Customs)",
    difficulty: 5
  },
  {
    name: "Systemic Collapse (Challenging)",
    difficulty: 5
  }
];

const tournaments = new Map();
const playerSessions = new Map();
const timers = new Map();

let database = {};
let initialized = false;
let weatherBase64 = null;

function createId() {
  return randomUUID()
    .replace(/-/g, "")
    .slice(0, 16);
}

function clamp(value, min, max) {
  return Math.max(
    min,
    Math.min(max, value)
  );
}

function pick(array) {
  return array[
    Math.floor(
      Math.random() * array.length
    )
  ];
}

function shuffle(array) {
  const result = [...array];

  for (
    let i = result.length - 1;
    i > 0;
    i--
  ) {
    const j = Math.floor(
      Math.random() * (i + 1)
    );

    [
      result[i],
      result[j]
    ] = [
      result[j],
      result[i]
    ];
  }

  return result;
}

function clone(value) {
  return JSON.parse(
    JSON.stringify(value)
  );
}

function playerKey(guildId, userId) {
  return `${guildId}:${userId}`;
}

function getDifficulty(id) {
  return DIFFICULTIES.find(
    difficulty =>
      difficulty.id === id
  ) || DIFFICULTIES[3];
}

function getEngine() {
  const surgery = require(
    "./surgery.js"
  );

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
      "The surgery engine is unavailable."
    );
  }

  return engine;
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

function start() {
  if (initialized) {
    return;
  }

  if (
    fs.existsSync(
      DATABASE_FILE
    )
  ) {
    const loaded = JSON.parse(
      fs.readFileSync(
        DATABASE_FILE,
        "utf8"
      )
    );

    if (
      !loaded ||
      typeof loaded !== "object" ||
      Array.isArray(loaded)
    ) {
      throw new Error(
        "Invalid tournament database."
      );
    }

    database = loaded;
  }

  initialized = true;

  console.log(
    "[SURGTOURNAMENT] Tournament system loaded."
  );
}

function getRecord(
  guildId,
  userId
) {
  const key = playerKey(
    guildId,
    userId
  );

  if (!database[key]) {
    database[key] = {
      tournamentsPlayed: 0,
      championships: 0,
      runnerUps: 0,
      matchesPlayed: 0,
      matchesWon: 0,
      matchesLost: 0,
      successfulSurgeries: 0,
      failedSurgeries: 0,
      currentStreak: 0,
      bestStreak: 0,
      fastestTime: null,
      totalPoints: 0,
      highestScore: 0,
      history: [],
      processedMatches: [],
      processedTournaments: [],
      createdAt: Date.now()
    };
  }

  return database[key];
}

function getStatistics(
  guildId,
  userId
) {
  const record = getRecord(
    guildId,
    userId
  );

  return {
    tournamentsPlayed:
      record.tournamentsPlayed,

    championships:
      record.championships,

    runnerUps:
      record.runnerUps,

    matchesPlayed:
      record.matchesPlayed,

    matchesWon:
      record.matchesWon,

    matchesLost:
      record.matchesLost,

    winRate:
      record.matchesPlayed > 0
        ? Math.round(
            record.matchesWon /
            record.matchesPlayed *
            1000
          ) / 10
        : 0,

    successfulSurgeries:
      record.successfulSurgeries,

    failedSurgeries:
      record.failedSurgeries,

    currentStreak:
      record.currentStreak,

    bestStreak:
      record.bestStreak,

    fastestTime:
      record.fastestTime,

    totalPoints:
      record.totalPoints,

    highestScore:
      record.highestScore,

    history:
      record.history
  };
}

function getTournamentRank(
  guildId,
  userId
) {
  const stats = getStatistics(
    guildId,
    userId
  );

  if (
    stats.championships >= 50 &&
    stats.winRate >= 85
  ) {
    return "Grandmaster";
  }

  if (
    stats.championships >= 25 &&
    stats.winRate >= 75
  ) {
    return "Elite Champion";
  }

  if (
    stats.championships >= 10
  ) {
    return "Master Surgeon";
  }

  if (
    stats.championships >= 5
  ) {
    return "Champion";
  }

  if (
    stats.championships >= 1
  ) {
    return "Tournament Winner";
  }

  if (
    stats.matchesWon >= 10
  ) {
    return "Experienced Competitor";
  }

  return "Rookie";
}

function getTournament(
  tournamentId
) {
  return tournaments.get(
    tournamentId
  ) || null;
}

function getPlayerSession(
  guildId,
  userId
) {
  return playerSessions.get(
    playerKey(
      guildId,
      userId
    )
  ) || null;
}

function isTournamentActive(
  guildId,
  userId
) {
  const session =
    getPlayerSession(
      guildId,
      userId
    );

  if (!session) {
    return false;
  }

  const tournament =
    getTournament(
      session.tournamentId
    );

  if (
    !tournament ||
    tournament.finished
  ) {
    playerSessions.delete(
      playerKey(
        guildId,
        userId
      )
    );

    return false;
  }

  return true;
}

function getPlayerAvailability(
  guildId,
  userId
) {
  if (
    isTournamentActive(
      guildId,
      userId
    )
  ) {
    return {
      available: false,
      reason:
        "You are already participating in a tournament."
    };
  }

  const surgery = require(
    "./surgery.js"
  );

  const examination = require(
    "./examination.js"
  );

  const emergency = require(
    "./emergency.js"
  );

  if (
    surgery.hasActiveSurgery?.(
      guildId,
      userId
    )
  ) {
    return {
      available: false,
      reason:
        "Complete your active surgery before joining."
    };
  }

  if (
    examination.isExamActive?.(
      guildId,
      userId
    )
  ) {
    return {
      available: false,
      reason:
        "Complete your medical examination before joining."
    };
  }

  if (
    emergency.isEmergencyActive?.(
      guildId,
      userId
    )
  ) {
    return {
      available: false,
      reason:
        "Complete your emergency before joining."
    };
  }
  if (
    require("./task.js").isTaskActive(
      guildId,
      userId
    )
  ) {
    return {
      available: false,
      reason:
        "Complete your active daily task surgery before joining."
    };
  }
  return {
    available: true,
    reason: null
  };
}

function getChannelTournament(
  guildId,
  channelId
) {
  return Array.from(
    tournaments.values()
  ).find(
    tournament =>
      tournament.guildId === guildId &&
      tournament.channelId === channelId &&
      !tournament.finished
  ) || null;
}

function createTournament(
  interaction,
  channel,
  capacity,
  difficulty
) {
  return {
    id: createId(),

    guildId:
      interaction.guildId,

    channelId:
      channel.id,

    channel,

    hostId:
      interaction.user.id,

    hostName:
      interaction.user.username,

    capacity,
    difficulty,

    status: "waiting",

    participants:
      new Map(),

    eliminated:
      new Set(),

    rounds: [],
    matches: new Map(),

    currentRound: 0,

    totalRounds:
      Math.log2(capacity),

    currentMatches: [],

    championId: null,
    runnerUpId: null,

    lobbyMessage: null,
    lobbyMessageId: null,

    bracketMessage: null,
    bracketMessageId: null,

    createdAt: Date.now(),
    startedAt: null,
    finishedAt: null,

    lobbyDeadline:
      Date.now() +
      CONFIG.lobbyTimeout,

    busy: false,
    finished: false,
    cancelled: false,

    cancellationReason: null,

    roundStarting: false,
    advancing: false
  };
}

function createParticipant(
  user
) {
  return {
    userId: user.id,

    username:
      user.globalName ||
      user.username,

    avatarURL:
      user.displayAvatarURL({
        extension: "png",
        size: 128
      }),

    joinedAt: Date.now(),

    wins: 0,
    losses: 0,
    points: 0,

    status: "waiting",

    eliminatedRound: null,

    matchId: null,

    placement: null
  };
}

function registerParticipant(
  tournament,
  user
) {
  const participant =
    createParticipant(user);

  tournament.participants.set(
    user.id,
    participant
  );

  playerSessions.set(
    playerKey(
      tournament.guildId,
      user.id
    ),
    {
      tournamentId:
        tournament.id,

      matchId: null,

      status: "waiting"
    }
  );

  return participant;
}

function releaseParticipant(
  tournament,
  userId
) {
  const key = playerKey(
    tournament.guildId,
    userId
  );

  const session =
    playerSessions.get(key);

  if (
    session?.tournamentId ===
    tournament.id
  ) {
    playerSessions.delete(key);
  }
}

function releaseAllParticipants(
  tournament
) {
  for (
    const userId of
    tournament.participants.keys()
  ) {
    releaseParticipant(
      tournament,
      userId
    );
  }
}

function getRoundName(
  tournament,
  round
) {
  const remaining =
    tournament.totalRounds -
    round;

  if (remaining === 0) {
    return "Grand Final";
  }

  if (remaining === 1) {
    return "Semi-Finals";
  }

  if (remaining === 2) {
    return "Quarter-Finals";
  }

  return `Round ${round}`;
}

function selectCase(
  tournament,
  round
) {
  const difficulty =
    tournament.difficulty;

  let minimum =
    difficulty.minimumDifficulty;

  let maximum =
    difficulty.maximumDifficulty;

  if (
    difficulty.id === "progressive"
  ) {
    const progress =
      (round - 1) /
      Math.max(
        1,
        tournament.totalRounds - 1
      );

    minimum = Math.floor(
      progress * 4
    );

    maximum = Math.min(
      5,
      minimum + 1
    );

    if (
      round ===
      tournament.totalRounds
    ) {
      minimum = 4;
      maximum = 5;
    }
  }

  const engine = getEngine();

  const diagnoses =
    engine.diagnoses ||
    engine.DIAGNOSES ||
    [];

  const available = CASES.filter(
    item =>
      item.difficulty >= minimum &&
      item.difficulty <= maximum &&
      (
        !diagnoses.length ||
        diagnoses.some(
          diagnosis =>
            diagnosis.name === item.name
        )
      )
  );

  if (!available.length) {
    throw new Error(
      "No compatible tournament diagnoses were found."
    );
  }

  return pick(available);
}

function getRoundDuration(
  tournament,
  round
) {
  if (
    tournament.difficulty.id ===
    "progressive"
  ) {
    return Math.max(
      120000,
      180000 -
        (round - 1) * 15000
    );
  }

  return tournament.difficulty.duration;
}

function createSharedPatient(
  tournament,
  diagnosis
) {
  const engine = getEngine();

  const patient =
    engine.createPatient(
      "tournament",
      "Tournament",
      tournament.guildId,
      null,
      null,
      diagnosis.name
    );

  patient.tournament = true;
  patient.examination = true;
  patient.practice = false;
  patient.training = false;
  patient.trainingExam = false;

  patient.targetId = null;
  patient.targetName =
    "Tournament Patient";

  patient.maladyId = null;
  patient.finished = false;
  patient.success = false;
  patient.busy = false;

  patient.heartRisk = 0;

  patient.feedback =
    "The tournament patient is ready for treatment.";

  return patient;
}

function createMatchPatient(
  tournament,
  participant,
  template
) {
  const patient =
    clone(template);

  patient.id = createId();

  patient.userId =
    participant.userId;

  patient.username =
    participant.username;

  patient.guildId =
    tournament.guildId;

  patient.tournament = true;
  patient.examination = true;

  patient.training = false;
  patient.trainingExam = false;
  patient.practice = false;

  patient.createdAt =
    Date.now();

  patient.updatedAt =
    Date.now();

  patient.finished = false;
  patient.success = false;
  patient.busy = false;

  patient.turns = 0;
  patient.skillFails = 0;

  return patient;
}

function createMatch(
  tournament,
  round,
  number,
  firstId,
  secondId,
  diagnosis,
  template
) {
  const first =
    tournament.participants.get(
      firstId
    );

  const second =
    tournament.participants.get(
      secondId
    );

  const firstPatient =
    createMatchPatient(
      tournament,
      first,
      template
    );

  const secondPatient =
    createMatchPatient(
      tournament,
      second,
      template
    );

  const match = {
    id: createId(),

    tournamentId:
      tournament.id,

    guildId:
      tournament.guildId,

    round,
    number,
    diagnosis,

    playerIds: [
      firstId,
      secondId
    ],

    status: "preparing",

    startedAt: null,
    deadline: null,
    finishedAt: null,

    duration:
      getRoundDuration(
        tournament,
        round
      ),

    winnerId: null,
    loserId: null,

    finishReason: null,

    finished: false,
    resolving: false,

    players: new Map([
      [
        firstId,
        {
          userId: firstId,
          username: first.username,

          patient: firstPatient,

          initialPatient:
            clone(firstPatient),

          message: null,
          messageId: null,

          revision: 0,
          busy: false,

          ready: false,
          finished: false,
          success: false,
          forfeited: false,

          score: 0,
          completedAt: null,

          toolsUsed: 0,
          invalidActions: 0
        }
      ],
      [
        secondId,
        {
          userId: secondId,
          username: second.username,

          patient: secondPatient,

          initialPatient:
            clone(secondPatient),

          message: null,
          messageId: null,

          revision: 0,
          busy: false,

          ready: false,
          finished: false,
          success: false,
          forfeited: false,

          score: 0,
          completedAt: null,

          toolsUsed: 0,
          invalidActions: 0
        }
      ]
    ])
  };

  tournament.matches.set(
    match.id,
    match
  );

  return match;
}

function getRemainingTime(match) {
  if (!match.deadline) {
    return match.duration;
  }

  return Math.max(
    0,
    match.deadline - Date.now()
  );
}

function formatTime(milliseconds) {
  const seconds = Math.max(
    0,
    Math.ceil(
      milliseconds / 1000
    )
  );

  const minutes =
    Math.floor(seconds / 60);

  return (
    String(minutes).padStart(2, "0") +
    ":" +
    String(seconds % 60).padStart(2, "0")
  );
}

function formatDuration(milliseconds) {
  if (
    milliseconds === null ||
    milliseconds === undefined
  ) {
    return "None";
  }

  const seconds =
    Math.max(
      0,
      milliseconds / 1000
    );

  if (seconds < 60) {
    return `${seconds.toFixed(1)}s`;
  }

  return (
    `${Math.floor(seconds / 60)}m ` +
    `${Math.floor(seconds % 60)}s`
  );
}

function getTreatmentProgress(player) {
  const patient =
    player.patient;

  const initial =
    player.initialPatient;

  if (
    player.success ||
    (
      patient.finished &&
      patient.success
    )
  ) {
    return 100;
  }

  let earned = 0;
  let possible = 0;

  function addProgress(
    weight,
    progress
  ) {
    possible += weight;

    earned +=
      weight *
      clamp(progress, 0, 1);
  }

  addProgress(
    10,
    patient.diagnosed ? 1 : 0
  );

  if (
    initial.type === "operation"
  ) {
    addProgress(
      15,
      patient.fixed
        ? 1
        : clamp(
            patient.incisions /
            Math.max(
              1,
              initial.requiredCuts
            ),
            0,
            1
          ) * 0.5
    );

    addProgress(
      25,
      patient.fixed ? 1 : 0
    );
  } else {
    addProgress(
      25,
      patient.fixed ? 1 : 0
    );
  }

  const initialBones =
    initial.broken +
    initial.shattered * 2;

  if (initialBones > 0) {
    const remainingBones =
      patient.broken +
      patient.shattered * 2;

    addProgress(
      15,
      1 -
      remainingBones /
      initialBones
    );
  }

  if (
    initial.temp > 100.4
  ) {
    addProgress(
      10,
      (
        initial.temp -
        patient.temp
      ) /
      (
        initial.temp -
        100.4
      )
    );
  }

  addProgress(
    10,
    1 -
      clamp(
        (
          patient.bleeding +
          (
            patient.incisionBleeding ||
            0
          )
        ) / 6,
        0,
        1
      )
  );

  addProgress(
    10,
    patient.blood / 100
  );

  addProgress(
    5,
    patient.visibility / 100
  );

  addProgress(
    5,
    1 -
      clamp(
        patient.dirt / 3,
        0,
        1
      )
  );

  addProgress(
    5,
    patient.heartStopped
      ? 0
      : 1
  );

  if (patient.fixed) {
    addProgress(
      10,
      patient.incisions === 0
        ? 1
        : 0
    );
  }

  if (
    initial.diagnosis ===
    "Mandarin’s Curse (Server Exclusive)"
  ) {
    addProgress(
      10,
      (
        patient.mandarinUses ||
        0
      ) / 2
    );
  }

  return clamp(
    Math.round(
      earned /
      Math.max(1, possible) *
      100
    ),
    0,
    99
  );
}

function calculateScore(
  match,
  player
) {
  if (player.forfeited) {
    return 0;
  }

  const progress =
    getTreatmentProgress(
      player
    );

  if (!player.success) {
    return Math.round(
      progress * 0.7
    );
  }

  const completedAt =
    player.completedAt ||
    Date.now();

  const elapsed =
    completedAt -
    match.startedAt;

  const timeBonus =
    clamp(
      1 -
      elapsed / match.duration,
      0,
      1
    ) * 15;

  const bloodBonus =
    player.patient.blood /
    100 * 10;

  const accuracyBonus =
    clamp(
      5 -
      player.invalidActions,
      0,
      5
    );

  return clamp(
    Math.round(
      70 +
      timeBonus +
      bloodBonus +
      accuracyBonus
    ),
    0,
    100
  );
}

function getGrade(
  score,
  success
) {
  if (!success) {
    return "F";
  }

  if (score >= 98) return "S+";
  if (score >= 90) return "S";
  if (score >= 85) return "A";
  if (score >= 80) return "B";
  if (score >= 75) return "C";

  return "D";
}

function escapeXML(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function wrapText(
  value,
  maximum = 55
) {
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
        current.length &&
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
    fs.existsSync(
      WEATHER_FILE
    )
  ) {
    weatherBase64 = fs
      .readFileSync(
        WEATHER_FILE
      )
      .toString("base64");
  }

  return weatherBase64;
}

function createCanvas(
  width = 960
) {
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
        font-size="${size}"
        font-family="GROBOLD, sans-serif"
        text-anchor="${anchor}"
      >${escapeXML(value)}</text>
    `);
  }

  function rectangle(
    x,
    top,
    w,
    h,
    fill,
    opacity = 1,
    radius = 6,
    stroke = "none"
  ) {
    elements.push(`
      <rect
        x="${x}"
        y="${top}"
        width="${w}"
        height="${h}"
        rx="${radius}"
        fill="${fill}"
        fill-opacity="${opacity}"
        stroke="${stroke}"
        stroke-width="2"
      />
    `);
  }

  function paragraph(
    value,
    color = COLORS.white,
    size = 27,
    maximum = 55
  ) {
    for (
      const line of
      wrapText(value, maximum)
    ) {
      text(
        line,
        32,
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
    size = 32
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
        COLORS.yellow,
        27
      );
    }

    line();
  }

  function line() {
    elements.push(`
      <line
        x1="32"
        y1="${y}"
        x2="${width - 32}"
        y2="${y}"
        stroke="${COLORS.border}"
        stroke-opacity="0.5"
        stroke-width="2"
      />
    `);

    y += 35;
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
    progress,
    color = COLORS.green
  ) {
    const available =
      width - 64;

    rectangle(
      32,
      y,
      available,
      22,
      COLORS.dark,
      0.9
    );

    rectangle(
      32,
      y,
      available *
        clamp(progress, 0, 1),
      22,
      color
    );

    y += 40;
  }

  function space(amount = 15) {
    y += amount;
  }

  function participantRow(
    name,
    statusText,
    color = COLORS.blue
  ) {
    rectangle(
      32,
      y - 29,
      width - 64,
      49,
      COLORS.dark,
      0.65,
      7
    );

    text(
      name.slice(0, 32),
      49,
      y + 2,
      COLORS.white,
      25
    );

    text(
      statusText,
      width - 49,
      y + 2,
      color,
      23,
      "end"
    );

    y += 62;
  }

  async function render() {
    const height =
      Math.ceil(y + 25);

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
          <linearGradient
            id="overlay"
            x1="0%"
            y1="0%"
            x2="0%"
            y2="100%"
          >
            <stop
              offset="0%"
              stop-color="#245F7B"
              stop-opacity="0.76"
            />
            <stop
              offset="100%"
              stop-color="#102F42"
              stop-opacity="0.9"
            />
          </linearGradient>
        </defs>

        <rect
          width="${width}"
          height="${height}"
          fill="${COLORS.background}"
        />

        ${
          weather
            ? `
              <image
                x="0"
                y="0"
                width="${width}"
                height="${height}"
                preserveAspectRatio="xMidYMid slice"
                xlink:href="data:image/jpeg;base64,${weather}"
              />
            `
            : ""
        }

        <rect
          width="${width}"
          height="${height}"
          fill="url(#overlay)"
        />

        <rect
          x="3"
          y="3"
          width="${width - 6}"
          height="${height - 6}"
          rx="7"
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
    rectangle,
    paragraph,
    centered,
    heading,
    line,
    status,
    progressBar,
    participantRow,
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
  filename = "tournament.png",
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
          name: filename
        }
      )
    ],

    components,

    allowedMentions: {
      parse: []
    }
  };
}

function getLobbyButtons(
  tournament
) {
  const count =
    tournament.participants.size;

  const validSize =
    CONFIG.allowedSizes.includes(
      count
    );

  const waiting =
    tournament.status ===
    "waiting";

  return [
    new ActionRowBuilder()
      .addComponents(
        createButton(
          `tour:lobby:${tournament.id}:join`,
          `Join (${count}/${tournament.capacity})`,
          ButtonStyle.Success,
          !waiting ||
            count >= tournament.capacity
        ),

        createButton(
          `tour:lobby:${tournament.id}:leave`,
          "Leave Tournament",
          ButtonStyle.Secondary,
          !waiting
        )
      ),

    new ActionRowBuilder()
      .addComponents(
        createButton(
          `tour:lobby:${tournament.id}:start`,
          "Start Tournament",
          ButtonStyle.Primary,
          !waiting || !validSize
        ),

        createButton(
          `tour:lobby:${tournament.id}:cancel`,
          "Cancel Tournament",
          ButtonStyle.Danger,
          tournament.finished
        )
      ),

    new ActionRowBuilder()
      .addComponents(
        createButton(
          `tour:lobby:${tournament.id}:guide`,
          "How to Play"
        ),

        createButton(
          `tour:lobby:${tournament.id}:stats`,
          "My Statistics"
        )
      )
  ];
}

function getBracketButtons(
  tournament
) {
  return [
    new ActionRowBuilder()
      .addComponents(
        createButton(
          `tour:bracket:${tournament.id}:refresh`,
          "Refresh Bracket"
        ),

        createButton(
          `tour:bracket:${tournament.id}:stats`,
          "My Statistics"
        ),

        createButton(
          `tour:bracket:${tournament.id}:cancel`,
          "Cancel Tournament",
          ButtonStyle.Danger,
          tournament.finished
        )
      )
  ];
}

function getMatchButtons(
  tournament,
  match,
  player
) {
  if (
    match.finished ||
    player.finished ||
    tournament.finished
  ) {
    return [];
  }

  const engine = getEngine();

  const rows =
    engine.buildButtons(
      player.patient
    );

  return rows.map(row => {
    const buttons =
      row.components.map(
        component => {
          const data =
            component.toJSON();

          const tool =
            String(
              data.custom_id || ""
            )
              .split(":")
              .pop();

          if (
            tool === "cancel"
          ) {
            return createButton(
              `tour:tool:${match.id}:${player.revision}:forfeit`,
              "Forfeit",
              ButtonStyle.Danger,
              match.status !== "active"
            );
          }

          const button =
            ButtonBuilder.from(data);

          button.setCustomId(
            `tour:tool:${match.id}:${player.revision}:${tool}`
          );

          button.setDisabled(
            match.status !== "active" ||
            !engine.canUse(
              player.patient,
              tool
            )
          );

          return button;
        }
      );

    return new ActionRowBuilder()
      .addComponents(buttons);
  });
}

async function renderLobby(
  tournament
) {
  const canvas =
    createCanvas();

  canvas.heading(
    "Surg-E Tournament",
    "Competitive Surgery Championship"
  );

  canvas.status(
    "Hosted By",
    tournament.hostName.slice(0, 28)
  );

  canvas.status(
    "Difficulty",
    tournament.difficulty.name,
    COLORS.yellow
  );

  canvas.status(
    "Game Mode",
    "Single Elimination"
  );

  canvas.status(
    "Participants",
    `${tournament.participants.size}/${tournament.capacity}`,
    COLORS.green
  );

  canvas.progressBar(
    tournament.participants.size /
    tournament.capacity
  );

  canvas.status(
    "Registration Closes",
    formatTime(
      tournament.lobbyDeadline -
      Date.now()
    ),
    COLORS.yellow
  );

  canvas.line();

  canvas.paragraph(
    "Registered Surgeons",
    COLORS.yellow,
    31
  );

  let index = 0;

  for (
    const participant of
    tournament.participants.values()
  ) {
    index++;

    canvas.participantRow(
      `${index}. ${participant.username}`,
      "Registered",
      COLORS.green
    );
  }

  if (
    tournament.participants.size === 0
  ) {
    canvas.centered(
      "Waiting for surgeons...",
      COLORS.muted,
      25
    );
  }

  canvas.line();

  canvas.paragraph(
    "Tournament Rules",
    COLORS.yellow,
    30
  );

  canvas.paragraph(
    "Compete against other surgeons in elimination matches.",
    COLORS.white,
    24
  );

  canvas.paragraph(
    "Both opponents receive identical starting patient conditions.",
    COLORS.white,
    24
  );

  canvas.paragraph(
    "Win your match to advance to the next round.",
    COLORS.white,
    24
  );

  canvas.paragraph(
    "The tournament automatically begins when all participant slots are filled.",
    COLORS.green,
    24
  );

  return canvas.render();
}

async function renderGuide() {
  const canvas =
    createCanvas();

  canvas.heading(
    "Tournament Guide",
    "How to Participate"
  );

  const sections = [
    [
      "1. Join Tournament",
      "Select Join Tournament in the registration lobby. You cannot join while performing another surgery, examination or emergency."
    ],
    [
      "2. Match Preparation",
      "Participants are randomly paired. Each surgeon receives a separate surgical panel with identical starting patient conditions."
    ],
    [
      "3. Perform Surgery",
      "Use the existing Growtopia surgical tools to diagnose, stabilize and successfully treat your patient."
    ],
    [
      "4. Win Your Match",
      "The first surgeon to successfully complete their surgery advances. If neither succeeds, the surgeon with greater treatment progress advances."
    ],
    [
      "5. Advance Through Rounds",
      "Win consecutive matches to reach the Grand Final. Losing a match eliminates you from the tournament."
    ],
    [
      "6. Become Champion",
      "The winner of the Grand Final becomes the tournament champion and receives championship points."
    ],
    [
      "7. Tournament Statistics",
      "Your match wins, losses, championships, streaks and fastest successful surgery are saved separately."
    ]
  ];

  for (
    const [title, description]
    of sections
  ) {
    canvas.paragraph(
      title,
      COLORS.yellow,
      30
    );

    canvas.paragraph(
      description,
      COLORS.white,
      25
    );

    canvas.space(10);
  }

  canvas.line();

  canvas.paragraph(
    "Important Rules",
    COLORS.red,
    30
  );

  canvas.paragraph(
    "Only the assigned surgeon can interact with their surgical panel.",
    COLORS.white,
    25
  );

  canvas.paragraph(
    "Forfeiting a match automatically awards victory to your opponent.",
    COLORS.white,
    25
  );

  canvas.paragraph(
    "Tournament surgeries do not contribute to normal surgery statistics or medical license requirements.",
    COLORS.white,
    25
  );

  return canvas.render();
}

async function renderStatistics(
  guildId,
  user
) {
  const stats =
    getStatistics(
      guildId,
      user.id
    );

  const canvas =
    createCanvas();

  canvas.heading(
    "Tournament Statistics",
    user.username
  );

  canvas.centered(
    getTournamentRank(
      guildId,
      user.id
    ),
    COLORS.gold,
    36
  );

  canvas.line();

  canvas.status(
    "Tournaments Played",
    String(
      stats.tournamentsPlayed
    )
  );

  canvas.status(
    "Championships",
    String(
      stats.championships
    ),
    COLORS.gold
  );

  canvas.status(
    "Runner-Up Finishes",
    String(
      stats.runnerUps
    ),
    COLORS.yellow
  );

  canvas.status(
    "Total Matches",
    String(
      stats.matchesPlayed
    )
  );

  canvas.status(
    "Matches Won",
    String(
      stats.matchesWon
    ),
    COLORS.green
  );

  canvas.status(
    "Matches Lost",
    String(
      stats.matchesLost
    ),
    COLORS.red
  );

  canvas.status(
    "Win Rate",
    `${stats.winRate}%`,
    COLORS.green
  );

  canvas.progressBar(
    stats.winRate / 100
  );

  canvas.status(
    "Current Win Streak",
    String(
      stats.currentStreak
    )
  );

  canvas.status(
    "Best Win Streak",
    String(
      stats.bestStreak
    ),
    COLORS.yellow
  );

  canvas.status(
    "Fastest Surgery",
    formatDuration(
      stats.fastestTime
    ),
    COLORS.green
  );

  canvas.status(
    "Highest Match Score",
    `${stats.highestScore}%`
  );

  canvas.status(
    "Tournament Points",
    String(
      stats.totalPoints
    ),
    COLORS.gold
  );

  canvas.line();

  canvas.paragraph(
    "Recent Tournament Matches",
    COLORS.yellow,
    30
  );

  const history =
    stats.history.slice(0, 5);

  if (!history.length) {
    canvas.paragraph(
      "No tournament matches completed.",
      COLORS.muted,
      25
    );
  }

  for (const entry of history) {
    canvas.participantRow(
      entry.opponentName ||
        "Unknown Opponent",
      entry.won
        ? "Victory"
        : "Defeat",
      entry.won
        ? COLORS.green
        : COLORS.red
    );

    canvas.paragraph(
      `${entry.diagnosis} | Score: ${entry.score}%`,
      COLORS.blue,
      22
    );
  }

  return canvas.render();
}

async function renderBracket(
  tournament
) {
  const canvas =
    createCanvas();

  canvas.heading(
    "Tournament Bracket",
    tournament.difficulty.name +
      " Championship"
  );

  canvas.status(
    "Participants",
    String(
      tournament.participants.size
    )
  );

  canvas.status(
    "Remaining Surgeons",
    String(
      tournament.participants.size -
      tournament.eliminated.size
    ),
    COLORS.green
  );

  canvas.status(
    "Current Round",
    tournament.finished
      ? "Completed"
      : getRoundName(
          tournament,
          Math.max(
            1,
            tournament.currentRound
          )
        ),
    COLORS.yellow
  );

  canvas.line();

  for (
    const round of
    tournament.rounds
  ) {
    canvas.centered(
      getRoundName(
        tournament,
        round.number
      ),
      COLORS.yellow,
      33
    );

    for (
      const matchId of
      round.matchIds
    ) {
      const match =
        tournament.matches.get(
          matchId
        );

      if (!match) {
        continue;
      }

      canvas.paragraph(
        `Match ${match.number}`,
        COLORS.blue,
        24
      );

      for (
        const userId of
        match.playerIds
      ) {
        const participant =
          tournament.participants.get(
            userId
          );

        const player =
          match.players.get(
            userId
          );

        let statusText =
          "Waiting";

        let color =
          COLORS.muted;

        if (match.finished) {
          if (
            match.winnerId === userId
          ) {
            statusText =
              "Winner";

            color =
              COLORS.green;
          } else {
            statusText =
              "Eliminated";

            color =
              COLORS.red;
          }
        } else if (
          match.status === "active"
        ) {
          statusText =
            `${getTreatmentProgress(player)}%`;

          color =
            COLORS.yellow;
        } else {
          statusText =
            "Preparing";

          color =
            COLORS.blue;
        }

        canvas.participantRow(
          participant?.username ||
            "Unknown Surgeon",
          statusText,
          color
        );
      }

      canvas.space(8);
    }

    canvas.line();
  }

  if (
    tournament.championId
  ) {
    const champion =
      tournament.participants.get(
        tournament.championId
      );

    canvas.centered(
      "TOURNAMENT CHAMPION",
      COLORS.gold,
      39
    );

    canvas.centered(
      champion?.username ||
        "Unknown",
      COLORS.white,
      42
    );

    canvas.centered(
      `${champion?.wins || 0} Consecutive Victories`,
      COLORS.green,
      26
    );
  }

  if (tournament.cancelled) {
    canvas.centered(
      "TOURNAMENT CANCELLED",
      COLORS.red,
      35
    );

    canvas.paragraph(
      tournament.cancellationReason ||
        "The tournament has been cancelled.",
      COLORS.white,
      25
    );
  }

  return canvas.render();
}

async function renderMatch(
  tournament,
  match,
  player
) {
  const opponentId =
    match.playerIds.find(
      id => id !== player.userId
    );

  const opponent =
    match.players.get(
      opponentId
    );

  const canvas =
    createCanvas();

  canvas.heading(
    "Surg-E Tournament",
    getRoundName(
      tournament,
      match.round
    ) +
      ` | Match ${match.number}`
  );

  canvas.centered(
    player.username.slice(0, 24) +
      " VS " +
      opponent.username.slice(0, 24),
    COLORS.white,
    31
  );

  canvas.centered(
    match.status === "preparing"
      ? "GET READY"
      : formatTime(
          getRemainingTime(match)
        ),
    getRemainingTime(match) <= 15000
      ? COLORS.red
      : COLORS.yellow,
    52
  );

  canvas.progressBar(
    getRemainingTime(match) /
      match.duration,
    COLORS.yellow
  );

  canvas.status(
    "Your Treatment Progress",
    `${getTreatmentProgress(player)}%`,
    COLORS.green
  );

  canvas.progressBar(
    getTreatmentProgress(player) /
      100,
    COLORS.green
  );

  canvas.status(
    "Opponent Progress",
    `${getTreatmentProgress(opponent)}%`,
    COLORS.orange
  );

  canvas.progressBar(
    getTreatmentProgress(opponent) /
      100,
    COLORS.orange
  );

  canvas.status(
    "Tools Used",
    String(player.toolsUsed)
  );

  canvas.status(
    "Blood Level",
    `${player.patient.blood.toFixed(1)}%`,
    player.patient.blood <= 30
      ? COLORS.red
      : COLORS.green
  );

  if (player.finished) {
    canvas.centered(
      player.success
        ? "PATIENT SAVED"
        : "PATIENT LOST",
      player.success
        ? COLORS.green
        : COLORS.red,
      35
    );
  }

  const header =
    await canvas.render();

  const surgeryImage =
    await getEngine()
      .renderSurgeryImage(
        player.patient
      );

  const headerMetadata =
    await sharp(header)
      .metadata();

  const resizedSurgery =
    await sharp(surgeryImage)
      .resize({
        width:
          headerMetadata.width
      })
      .png()
      .toBuffer();

  const surgeryMetadata =
    await sharp(
      resizedSurgery
    ).metadata();

  return sharp({
    create: {
      width:
        headerMetadata.width,

      height:
        headerMetadata.height +
        surgeryMetadata.height,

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
        input: resizedSurgery,
        top: headerMetadata.height,
        left: 0
      }
    ])
    .png()
    .toBuffer();
}

async function renderMatchResult(
  tournament,
  match,
  player
) {
  const canvas =
    createCanvas();

  const won =
    match.winnerId ===
    player.userId;

  const opponentId =
    match.playerIds.find(
      id => id !== player.userId
    );

  const opponent =
    match.players.get(
      opponentId
    );

  canvas.heading(
    "Tournament Match Results",
    getRoundName(
      tournament,
      match.round
    )
  );

  canvas.centered(
    won
      ? "VICTORY"
      : "DEFEAT",
    won
      ? COLORS.green
      : COLORS.red,
    57
  );

  canvas.centered(
    player.username,
    COLORS.white,
    34
  );

  canvas.status(
    "Opponent",
    opponent.username
  );

  canvas.status(
    "Diagnosis",
    match.diagnosis.name.length > 28
      ? match.diagnosis.name.slice(0, 25) + "..."
      : match.diagnosis.name
  );

  canvas.status(
    "Patient Result",
    player.success
      ? "Saved"
      : "Not Saved",
    player.success
      ? COLORS.green
      : COLORS.red
  );

  canvas.status(
    "Treatment Progress",
    `${getTreatmentProgress(player)}%`
  );

  canvas.status(
    "Match Score",
    `${player.score}%`,
    COLORS.yellow
  );

  canvas.status(
    "Grade",
    getGrade(
      player.score,
      player.success
    ),
    player.success
      ? COLORS.gold
      : COLORS.red
  );

  canvas.status(
    "Tools Used",
    String(
      player.toolsUsed
    )
  );

  canvas.status(
    "Time Taken",
    formatDuration(
      (
        player.completedAt ||
        match.finishedAt ||
        Date.now()
      ) -
      match.startedAt
    )
  );

  canvas.line();

  canvas.paragraph(
    match.finishReason ||
      "The match has ended.",
    COLORS.blue,
    26
  );


  canvas.paragraph(
    won
      ? match.round === tournament.totalRounds
        ? "Congratulations! You are the tournament champion."
        : "You have advanced to the next round."
      : "You have been eliminated from the tournament.",
    won
      ? COLORS.green
      : COLORS.red,
    28
  );

  return canvas.render();
}

function clearTimer(key) {
  const timer = timers.get(key);

  if (timer) {
    clearTimeout(timer);
    timers.delete(key);
  }
}

function setTimer(key, callback, delay) {
  clearTimer(key);

  const timer = setTimeout(async () => {
    timers.delete(key);

    try {
      await callback();
    } catch (error) {
      console.error("[TOURNAMENT TIMER]", error);
    }
  }, delay);

  timers.set(key, timer);
  return timer;
}

function clearTournamentTimers(tournament) {
  for (const key of timers.keys()) {
    if (key.startsWith(`${tournament.id}:`)) {
      clearTimer(key);
    }
  }
}

function isHost(interaction, tournament) {
  return (
    interaction.user.id === tournament.hostId ||
    interaction.memberPermissions?.has(
      PermissionFlagsBits.Administrator
    ) ||
    interaction.memberPermissions?.has(
      PermissionFlagsBits.ManageGuild
    )
  );
}

async function replyPrivate(interaction, content) {
  const payload = {
    content,
    ephemeral: true
  };

  if (interaction.deferred || interaction.replied) {
    return interaction.followUp(payload).catch(() => {});
  }

  return interaction.reply(payload).catch(() => {});
}

async function updateLobby(tournament) {
  if (!tournament.lobbyMessage) {
    return;
  }

  const buffer = await renderLobby(tournament);

  if (tournament.status !== "waiting") {
    return;
  }

  await tournament.lobbyMessage.edit(
    createImagePayload(
      buffer,
      getLobbyButtons(tournament),
      "tournament-lobby.png"
    )
  );
}

async function updateBracket(tournament) {
  const buffer = await renderBracket(tournament);

  const payload = createImagePayload(
    buffer,
    getBracketButtons(tournament),
    "tournament-bracket.png"
  );

  if (tournament.bracketMessage) {
    try {
      await tournament.bracketMessage.edit(payload);
      return;
    } catch (error) {
      if (error.code !== 10008) {
        throw error;
      }

      tournament.bracketMessage = null;
      tournament.bracketMessageId = null;
    }
  }

  const message = await tournament.channel.send(payload);

  tournament.bracketMessage = message;
  tournament.bracketMessageId = message.id;
}

async function updateMatchPanel(
  tournament,
  match,
  player
) {
  if (
    tournament.finished ||
    match.finished ||
    !player.message
  ) {
    return;
  }

  const buffer = await renderMatch(
    tournament,
    match,
    player
  );

  if (
    tournament.finished ||
    match.finished
  ) {
    return;
  }

  await player.message.edit(
    createImagePayload(
      buffer,
      getMatchButtons(
        tournament,
        match,
        player
      ),
      `tournament-${player.userId}.png`,
      `<@${player.userId}>`
    )
  );
}

async function showGuide(interaction) {
  await interaction.deferReply({
    ephemeral: true
  });

  const buffer = await renderGuide();

  return interaction.editReply(
    createImagePayload(
      buffer,
      [],
      "tournament-guide.png"
    )
  );
}

async function showStatistics(interaction) {
  await interaction.deferReply({
    ephemeral: true
  });

  const buffer = await renderStatistics(
    interaction.guildId,
    interaction.user
  );

  return interaction.editReply(
    createImagePayload(
      buffer,
      [],
      "tournament-statistics.png"
    )
  );
}

function recordTournamentEntry(tournament) {
  const previous = clone(database);

  try {
    for (
      const participant of
      tournament.participants.values()
    ) {
      const record = getRecord(
        tournament.guildId,
        participant.userId
      );

      if (
        record.processedTournaments.includes(
          `entry:${tournament.id}`
        )
      ) {
        continue;
      }

      record.tournamentsPlayed++;

      record.processedTournaments.push(
        `entry:${tournament.id}`
      );
    }

    saveDatabase();
  } catch (error) {
    database = previous;
    throw error;
  }
}

function recordMatchResult(
  tournament,
  match
) {
  const previous = clone(database);

  try {
    for (
      const userId of
      match.playerIds
    ) {
      const player =
        match.players.get(userId);

      const participant =
        tournament.participants.get(userId);

      const opponentId =
        match.playerIds.find(
          id => id !== userId
        );

      const opponent =
        tournament.participants.get(
          opponentId
        );

      const record = getRecord(
        tournament.guildId,
        userId
      );

      if (
        record.processedMatches.includes(
          match.id
        )
      ) {
        continue;
      }

      const won =
        match.winnerId === userId;

      const elapsed = Math.max(
        0,
        (
          player.completedAt ||
          match.finishedAt
        ) - match.startedAt
      );

      const points =
        won
          ? 25 + player.score
          : Math.floor(player.score / 5);

      record.matchesPlayed++;

      if (won) {
        record.matchesWon++;
        record.currentStreak++;

        record.bestStreak = Math.max(
          record.bestStreak,
          record.currentStreak
        );
      } else {
        record.matchesLost++;
        record.currentStreak = 0;
      }

      if (player.success) {
        record.successfulSurgeries++;

        if (
          record.fastestTime === null ||
          elapsed < record.fastestTime
        ) {
          record.fastestTime = elapsed;
        }
      } else {
        record.failedSurgeries++;
      }

      record.highestScore = Math.max(
        record.highestScore,
        player.score
      );

      record.totalPoints += points;

      record.history.unshift({
        tournamentId: tournament.id,
        matchId: match.id,
        round: match.round,
        opponentId,
        opponentName: opponent.username,
        diagnosis: match.diagnosis.name,
        difficulty: tournament.difficulty.id,
        won,
        successfulSurgery: player.success,
        score: player.score,
        grade: getGrade(
          player.score,
          player.success
        ),
        duration: elapsed,
        points,
        timestamp: Date.now()
      });

      record.history = record.history.slice(
        0,
        CONFIG.historyLimit
      );

      record.processedMatches.push(
        match.id
      );
    }

    saveDatabase();
  } catch (error) {
    database = previous;
    throw error;
  }

  for (
    const userId of
    match.playerIds
  ) {
    const participant =
      tournament.participants.get(userId);

    const player =
      match.players.get(userId);

    if (match.winnerId === userId) {
      participant.wins++;

      participant.points +=
        25 + player.score;
    } else {
      participant.losses++;

      participant.points +=
        Math.floor(player.score / 5);
    }
  }
}

function recordChampionship(tournament) {
  const previous = clone(database);

  try {
    const champion = getRecord(
      tournament.guildId,
      tournament.championId
    );

    const runnerUp = getRecord(
      tournament.guildId,
      tournament.runnerUpId
    );

    const resultId =
      `championship:${tournament.id}`;

    if (
      !champion.processedTournaments.includes(
        resultId
      )
    ) {
      champion.championships++;
      champion.totalPoints += 250;

      champion.processedTournaments.push(
        resultId
      );
    }

    if (
      !runnerUp.processedTournaments.includes(
        resultId
      )
    ) {
      runnerUp.runnerUps++;
      runnerUp.totalPoints += 100;

      runnerUp.processedTournaments.push(
        resultId
      );
    }

    saveDatabase();
  } catch (error) {
    database = previous;
    throw error;
  }
}

async function renderChampion(tournament) {
  const canvas = createCanvas();

  const champion =
    tournament.participants.get(
      tournament.championId
    );

  const runnerUp =
    tournament.participants.get(
      tournament.runnerUpId
    );

  canvas.heading(
    "SURG-E CHAMPIONSHIP",
    "Official Tournament Results"
  );

  canvas.space(15);

  canvas.centered(
    "TOURNAMENT CHAMPION",
    COLORS.gold,
    40
  );

  canvas.centered(
    champion.username.slice(0, 32),
    COLORS.white,
    48
  );

  canvas.centered(
    `${champion.wins} Consecutive Victories`,
    COLORS.green,
    28
  );

  canvas.space(15);
  canvas.line();

  canvas.status(
    "Champion",
    champion.username.slice(0, 26),
    COLORS.gold
  );

  canvas.status(
    "Runner-Up",
    runnerUp.username.slice(0, 26),
    COLORS.yellow
  );

  canvas.status(
    "Participants",
    String(tournament.participants.size)
  );

  canvas.status(
    "Difficulty",
    tournament.difficulty.name
  );

  canvas.status(
    "Total Rounds",
    String(tournament.totalRounds)
  );

  canvas.status(
    "Tournament Duration",
    formatDuration(
      tournament.finishedAt -
      tournament.startedAt
    )
  );

  canvas.line();

  canvas.paragraph(
    "Championship Rewards",
    COLORS.gold,
    32
  );

  canvas.status(
    "Champion Bonus",
    "+250 Points",
    COLORS.green
  );

  canvas.status(
    "Runner-Up Bonus",
    "+100 Points",
    COLORS.green
  );

  canvas.line();

  canvas.paragraph(
    "Final Standings",
    COLORS.yellow,
    32
  );

  const standings = [
    ...tournament.participants.values()
  ].sort((a, b) => {
    if (a.userId === tournament.championId) {
      return -1;
    }

    if (b.userId === tournament.championId) {
      return 1;
    }

    if (a.userId === tournament.runnerUpId) {
      return -1;
    }

    if (b.userId === tournament.runnerUpId) {
      return 1;
    }

    return (
      b.wins - a.wins ||
      b.points - a.points
    );
  });

  for (
    let i = 0;
    i < standings.length;
    i++
  ) {
    const participant = standings[i];

    canvas.participantRow(
      `${i + 1}. ${participant.username}`,
      `${participant.wins} Wins`,
      i === 0
        ? COLORS.gold
        : i === 1
          ? COLORS.yellow
          : COLORS.blue
    );
  }

  return canvas.render();
}

function scheduleRemoval(tournament) {
  setTimer(
    `${tournament.id}:cleanup`,
    async () => {
      releaseAllParticipants(tournament);
      clearTournamentTimers(tournament);
      tournaments.delete(tournament.id);
    },
    60 * 60 * 1000
  );
}

async function finishTournament(
  tournament,
  championId,
  runnerUpId
) {
  if (tournament.finished) {
    return;
  }

  tournament.championId = championId;
  tournament.runnerUpId = runnerUpId;

  tournament.status = "completed";
  tournament.finished = true;
  tournament.finishedAt = Date.now();

  clearTournamentTimers(tournament);
  releaseAllParticipants(tournament);

  const champion =
    tournament.participants.get(
      championId
    );

  const runnerUp =
    tournament.participants.get(
      runnerUpId
    );

  champion.status = "champion";
  champion.placement = 1;

  runnerUp.status = "runnerup";
  runnerUp.placement = 2;

  try {
    recordChampionship(tournament);
  } catch (error) {
    console.error(
      "[TOURNAMENT CHAMPIONSHIP SAVE]",
      error
    );

    await tournament.channel.send({
      content:
        "The tournament has ended, but championship statistics could not be saved."
    }).catch(() => {});
  }

  try {
    await updateBracket(tournament);

    const buffer =
      await renderChampion(tournament);

    const payload = createImagePayload(
      buffer,
      [
        new ActionRowBuilder()
          .addComponents(
            createButton(
              `tour:bracket:${tournament.id}:stats`,
              "My Statistics"
            )
          )
      ],
      "tournament-champion.png",
      `Congratulations <@${championId}>! You are the Surg-E Tournament Champion.`
    );

    payload.allowedMentions = {
      users: [championId]
    };

    await tournament.channel.send(payload);
  } catch (error) {
    console.error(
      "[TOURNAMENT CHAMPION DISPLAY]",
      error
    );

    await tournament.channel.send({
      content:
        `Tournament Champion: <@${championId}>\nRunner-Up: <@${runnerUpId}>`,
      allowedMentions: {
        users: [championId, runnerUpId]
      }
    }).catch(() => {});
  }

  scheduleRemoval(tournament);
}

async function cancelTournament(
  tournament,
  reason
) {
  if (tournament.finished) {
    return;
  }

  tournament.finished = true;
  tournament.cancelled = true;
  tournament.status = "cancelled";
  tournament.finishedAt = Date.now();

  tournament.cancellationReason = reason;

  clearTournamentTimers(tournament);
  releaseAllParticipants(tournament);

  const edits = [];

  for (
    const match of
    tournament.matches.values()
  ) {
    if (match.finished) {
      continue;
    }

    match.finished = true;
    match.status = "cancelled";

    for (
      const player of
      match.players.values()
    ) {
      player.finished = true;

      if (player.message) {
        edits.push(
          player.message.edit({
            content:
              `Tournament cancelled: ${reason}`,
            components: []
          }).catch(() => {})
        );
      }
    }
  }

  if (tournament.lobbyMessage) {
    edits.push(
      tournament.lobbyMessage.edit({
        content:
          `Tournament cancelled: ${reason}`,
        components: []
      }).catch(() => {})
    );
  }

  await Promise.allSettled(edits);

  await updateBracket(tournament)
    .catch(() => {});

  scheduleRemoval(tournament);
}

function determineWinner(match) {
  const [firstId, secondId] =
    match.playerIds;

  const first =
    match.players.get(firstId);

  const second =
    match.players.get(secondId);

  if (
    first.forfeited &&
    !second.forfeited
  ) {
    return secondId;
  }

  if (
    second.forfeited &&
    !first.forfeited
  ) {
    return firstId;
  }

  if (
    first.success &&
    !second.success
  ) {
    return firstId;
  }

  if (
    second.success &&
    !first.success
  ) {
    return secondId;
  }

  if (
    first.success &&
    second.success
  ) {
    if (
      first.completedAt !==
      second.completedAt
    ) {
      return first.completedAt <
        second.completedAt
          ? firstId
          : secondId;
    }
  }

  const firstProgress =
    getTreatmentProgress(first);

  const secondProgress =
    getTreatmentProgress(second);

  if (
    firstProgress !== secondProgress
  ) {
    return firstProgress >
      secondProgress
        ? firstId
        : secondId;
  }

  if (
    first.patient.blood !==
    second.patient.blood
  ) {
    return first.patient.blood >
      second.patient.blood
        ? firstId
        : secondId;
  }

  if (
    first.invalidActions !==
    second.invalidActions
  ) {
    return first.invalidActions <
      second.invalidActions
        ? firstId
        : secondId;
  }

  if (
    first.toolsUsed !==
    second.toolsUsed
  ) {
    return first.toolsUsed <
      second.toolsUsed
        ? firstId
        : secondId;
  }

  return null;
}

async function prepareRematch(
  tournament,
  match
) {
  if (
    tournament.finished ||
    match.finished
  ) {
    return;
  }

  match.rematches =
    (match.rematches || 0) + 1;

  if (match.rematches > 3) {
    await cancelTournament(
      tournament,
      "The match remained tied after three rematches."
    );

    return;
  }

  match.status = "preparing";
  match.startedAt = null;
  match.deadline = null;
  match.resolving = false;

  const diagnosis = selectCase(
    tournament,
    match.round
  );

  const template = createSharedPatient(
    tournament,
    diagnosis
  );

  match.diagnosis = diagnosis;

  for (
    const player of
    match.players.values()
  ) {
    const participant =
      tournament.participants.get(
        player.userId
      );

    player.patient =
      createMatchPatient(
        tournament,
        participant,
        template
      );

    player.initialPatient =
      clone(player.patient);

    player.revision++;
    player.finished = false;
    player.success = false;
    player.forfeited = false;
    player.score = 0;
    player.completedAt = null;
    player.toolsUsed = 0;
    player.invalidActions = 0;
    player.busy = false;
  }

  await tournament.channel.send({
    content:
      `Match ${match.number} ended in a complete tie. A rematch will begin in 10 seconds.`
  });

  await Promise.all(
    [...match.players.values()].map(
      player =>
        updateMatchPanel(
          tournament,
          match,
          player
        )
    )
  );

  setTimer(
    `${tournament.id}:match:${match.id}:start`,
    () => activateMatch(tournament, match),
    CONFIG.preparationTime
  );
}

async function resolveMatch(
  tournament,
  match,
  reason
) {
  if (
    tournament.finished ||
    match.finished ||
    match.resolving
  ) {
    return;
  }

  match.resolving = true;

  clearTimer(
    `${tournament.id}:match:${match.id}:tick`
  );

  clearTimer(
    `${tournament.id}:match:${match.id}:start`
  );

  try {
    const winnerId =
      determineWinner(match);

    if (!winnerId) {
      await prepareRematch(
        tournament,
        match
      );

      return;
    }

    const loserId =
      match.playerIds.find(
        id => id !== winnerId
      );

    match.winnerId = winnerId;
    match.loserId = loserId;
    match.finishReason = reason;

    match.finishedAt = Date.now();

    for (
      const player of
      match.players.values()
    ) {
      player.score =
        calculateScore(match, player);
    }

    recordMatchResult(
      tournament,
      match
    );

    match.finished = true;
    match.status = "completed";

    const winner =
      tournament.participants.get(
        winnerId
      );

    const loser =
      tournament.participants.get(
        loserId
      );

    winner.status = "advanced";
    winner.matchId = null;

    loser.status = "eliminated";
    loser.eliminatedRound = match.round;
    loser.matchId = null;

    tournament.eliminated.add(loserId);

    releaseParticipant(
      tournament,
      loserId
    );

    playerSessions.set(
      playerKey(
        tournament.guildId,
        winnerId
      ),
      {
        tournamentId: tournament.id,
        matchId: null,
        status: "advanced"
      }
    );

    await Promise.allSettled(
      [...match.players.values()].map(
        async player => {
          player.finished = true;
          player.revision++;

          if (!player.message) {
            return;
          }

          try {
            const buffer =
              await renderMatchResult(
                tournament,
                match,
                player
              );

            await player.message.edit(
              createImagePayload(
                buffer,
                [],
                "tournament-match-result.png"
              )
            );
          } catch (error) {
            await player.message.edit({
              content:
                player.userId === winnerId
                  ? "Victory! You won this match."
                  : "Defeat. You have been eliminated.",
              components: []
            }).catch(() => {});
          }
        }
      )
    );

    await updateBracket(tournament)
      .catch(console.error);

    if (
      match.round ===
      tournament.totalRounds
    ) {
      await finishTournament(
        tournament,
        winnerId,
        loserId
      );

      return;
    }

    await checkRoundCompletion(tournament);
  } catch (error) {
    console.error(
      "[TOURNAMENT RESOLVE]",
      error
    );

    await cancelTournament(
      tournament,
      "An internal error occurred while processing a match."
    );
  } finally {
    match.resolving = false;
  }
}

async function checkMatchResult(
  tournament,
  match
) {
  if (
    tournament.finished ||
    match.finished ||
    match.resolving
  ) {
    return true;
  }

  const players = [
    ...match.players.values()
  ];

  if (
    players.some(
      player => player.forfeited
    )
  ) {
    await resolveMatch(
      tournament,
      match,
      "A surgeon forfeited the match."
    );

    return true;
  }

  if (
    players.some(
      player => player.success
    )
  ) {
    await resolveMatch(
      tournament,
      match,
      "A surgeon successfully completed treatment."
    );

    return true;
  }

  if (
    players.every(
      player => player.finished
    )
  ) {
    await resolveMatch(
      tournament,
      match,
      "Both surgeries ended. The winner was determined by treatment progress."
    );

    return true;
  }

  if (
    match.deadline &&
    Date.now() >= match.deadline
  ) {
    await resolveMatch(
      tournament,
      match,
      "Time expired. The winner was determined by treatment progress."
    );

    return true;
  }

  return false;
}

function scheduleMatchTick(
  tournament,
  match
) {
  if (
    tournament.finished ||
    match.finished ||
    match.status !== "active"
  ) {
    return;
  }

  setTimer(
    `${tournament.id}:match:${match.id}:tick`,
    async () => {
      if (
        tournament.finished ||
        match.finished ||
        match.status !== "active"
      ) {
        return;
      }

      if (match.actionBusy) {
        scheduleMatchTick(
          tournament,
          match
        );

        return;
      }

      match.actionBusy = true;

      try {
        if (
          await checkMatchResult(
            tournament,
            match
          )
        ) {
          return;
        }

        await Promise.all(
          [...match.players.values()].map(
            player =>
              updateMatchPanel(
                tournament,
                match,
                player
              )
          )
        );
      } catch (error) {
        console.error(
          "[TOURNAMENT MATCH TICK]",
          error
        );

        await cancelTournament(
          tournament,
          "A tournament panel could not be updated."
        );
      } finally {
        match.actionBusy = false;

        if (
          !tournament.finished &&
          !match.finished &&
          match.status === "active"
        ) {
          scheduleMatchTick(
            tournament,
            match
          );
        }
      }
    },
    Math.min(
      CONFIG.updateInterval,
      Math.max(
        100,
        getRemainingTime(match)
      )
    )
  );
}

async function activateMatch(
  tournament,
  match
) {
  if (
    tournament.finished ||
    match.finished ||
    match.status !== "preparing"
  ) {
    return;
  }

  match.status = "active";
  match.actionBusy = true;

  match.startedAt = Date.now();

  match.deadline =
    match.startedAt +
    match.duration;

  try {
    await Promise.all(
      [...match.players.values()].map(
        player =>
          updateMatchPanel(
            tournament,
            match,
            player
          )
      )
    );

    if (tournament.finished) {
      return;
    }

    match.startedAt = Date.now();

    match.deadline =
      match.startedAt +
      match.duration;

    for (
      const userId of
      match.playerIds
    ) {
      const participant =
        tournament.participants.get(
          userId
        );

      participant.status = "competing";

      playerSessions.set(
        playerKey(
          tournament.guildId,
          userId
        ),
        {
          tournamentId: tournament.id,
          matchId: match.id,
          status: "competing"
        }
      );
    }

    scheduleMatchTick(
      tournament,
      match
    );
  } catch (error) {
    console.error(
      "[TOURNAMENT ACTIVATE MATCH]",
      error
    );

    await cancelTournament(
      tournament,
      "Unable to activate the surgical panels."
    );
  } finally {
    match.actionBusy = false;
  }
}

async function prepareMatch(
  tournament,
  match
) {
  for (
    const player of
    match.players.values()
  ) {
    if (tournament.finished) {
      return;
    }

    const buffer = await renderMatch(
      tournament,
      match,
      player
    );

    if (tournament.finished) {
      return;
    }

    const payload = createImagePayload(
      buffer,
      getMatchButtons(
        tournament,
        match,
        player
      ),
      `tournament-${player.userId}.png`,
      `<@${player.userId}> Your tournament match is ready.`
    );

    payload.allowedMentions = {
      users: [player.userId]
    };

    const message =
      await tournament.channel.send(
        payload
      );

    player.message = message;
    player.messageId = message.id;
    player.ready = true;

    if (tournament.finished) {
      await message.edit({
        content: "Tournament cancelled.",
        components: []
      }).catch(() => {});

      return;
    }

    const participant =
      tournament.participants.get(
        player.userId
      );

    participant.matchId = match.id;
    participant.status = "preparing";

    playerSessions.set(
      playerKey(
        tournament.guildId,
        player.userId
      ),
      {
        tournamentId: tournament.id,
        matchId: match.id,
        status: "preparing"
      }
    );
  }
}

async function beginRound(
  tournament,
  playerIds
) {
  if (
    tournament.finished ||
    tournament.roundStarting
  ) {
    return;
  }

  tournament.roundStarting = true;

  try {
    if (
      playerIds.length < 2 ||
      playerIds.length % 2 !== 0
    ) {
      throw new Error(
        "Invalid number of round participants."
      );
    }

    tournament.currentRound++;

    const roundNumber =
      tournament.currentRound;

    const diagnosis = selectCase(
      tournament,
      roundNumber
    );

    const template =
      createSharedPatient(
        tournament,
        diagnosis
      );

    const round = {
      number: roundNumber,
      diagnosis: diagnosis.name,
      matchIds: [],
      startedAt: Date.now(),
      finishedAt: null
    };

    tournament.rounds.push(round);
    tournament.currentMatches = [];
    tournament.status = "active";

    for (
      let i = 0;
      i < playerIds.length;
      i += 2
    ) {
      const match = createMatch(
        tournament,
        roundNumber,
        i / 2 + 1,
        playerIds[i],
        playerIds[i + 1],
        diagnosis,
        template
      );

      round.matchIds.push(match.id);

      tournament.currentMatches.push(
        match.id
      );
    }

    await tournament.channel.send({
      content:
        `**${getRoundName(tournament, roundNumber)}**\n` +
        `${playerIds.length} surgeons remain in the tournament.\n` +
        "Prepare for your next surgery.",
      allowedMentions: {
        parse: []
      }
    });

    await updateBracket(tournament);

    for (
      const matchId of
      tournament.currentMatches
    ) {
      if (tournament.finished) {
        return;
      }

      const match =
        tournament.matches.get(matchId);

      await prepareMatch(
        tournament,
        match
      );
    }

    if (tournament.finished) {
      return;
    }

    for (
      const matchId of
      tournament.currentMatches
    ) {
      const match =
        tournament.matches.get(matchId);

      setTimer(
        `${tournament.id}:match:${match.id}:start`,
        () =>
          activateMatch(
            tournament,
            match
          ),
        CONFIG.preparationTime
      );
    }
  } catch (error) {
    console.error(
      "[TOURNAMENT BEGIN ROUND]",
      error
    );

    await cancelTournament(
      tournament,
      "The next tournament round could not be prepared."
    );
  } finally {
    tournament.roundStarting = false;
  }
}

async function checkRoundCompletion(
  tournament
) {
  if (
    tournament.finished ||
    tournament.advancing
  ) {
    return;
  }

  const matches =
    tournament.currentMatches.map(
      id => tournament.matches.get(id)
    );

  if (
    !matches.length ||
    matches.some(
      match => !match?.finished
    )
  ) {
    return;
  }

  tournament.advancing = true;

  const round =
    tournament.rounds[
      tournament.rounds.length - 1
    ];

  round.finishedAt = Date.now();

  const winners =
    matches.map(
      match => match.winnerId
    );

  tournament.status = "intermission";

  try {
    await tournament.channel.send({
      content:
        `**${getRoundName(tournament, tournament.currentRound)} Completed**\n\n` +
        "Qualified Surgeons:\n" +
        winners.map(
          id => `<@${id}>`
        ).join("\n") +
        "\n\nThe next round begins in 15 seconds.",
      allowedMentions: {
        users: winners
      }
    });

    setTimer(
      `${tournament.id}:next-round`,
      async () => {
        tournament.advancing = false;

        await beginRound(
          tournament,
          winners
        );
      },
      CONFIG.roundBreak
    );
  } catch (error) {
    await cancelTournament(
      tournament,
      "The tournament could not advance to the next round."
    );
  }
}

async function startTournament(
  tournament
) {
  if (
    tournament.finished ||
    tournament.status !== "waiting"
  ) {
    return;
  }

  const count =
    tournament.participants.size;

  if (
    !CONFIG.allowedSizes.includes(count)
  ) {
    return;
  }

  tournament.status = "starting";

  clearTimer(
    `${tournament.id}:lobby`
  );

  tournament.capacity = count;

  tournament.totalRounds =
    Math.log2(count);

  tournament.startedAt = Date.now();

  try {
    recordTournamentEntry(tournament);

    if (tournament.lobbyMessage) {
      await tournament.lobbyMessage.edit({
        content:
          "Tournament registration has closed. The tournament is starting.",
        components: []
      });
    }

    const playerIds = shuffle(
      [...tournament.participants.keys()]
    );

    await beginRound(
      tournament,
      playerIds
    );
  } catch (error) {
    console.error(
      "[TOURNAMENT START]",
      error
    );

    await cancelTournament(
      tournament,
      "The tournament could not be started."
    );
  }
}

function scheduleLobbyExpiry(
  tournament
) {
  setTimer(
    `${tournament.id}:lobby`,
    async () => {
      if (
        tournament.finished ||
        tournament.status !== "waiting"
      ) {
        return;
      }

      await cancelTournament(
        tournament,
        "Tournament registration expired before the event started."
      );
    },
    Math.max(
      100,
      tournament.lobbyDeadline -
      Date.now()
    )
  );
}

async function execute(interaction) {
  if (!interaction.guildId) {
    return replyPrivate(
      interaction,
      "This command can only be used in a server."
    );
  }

  const authorized =
    interaction.memberPermissions?.has(
      PermissionFlagsBits.Administrator
    ) ||
    interaction.memberPermissions?.has(
      PermissionFlagsBits.ManageGuild
    );

  if (!authorized) {
    return replyPrivate(
      interaction,
      "You need the Manage Server permission to host a tournament."
    );
  }

  const channel =
    interaction.options.getChannel(
      "channel",
      true
    );

  const capacity =
    interaction.options.getInteger(
      "players"
    ) || 8;

  const difficulty = getDifficulty(
    interaction.options.getString(
      "difficulty"
    ) || "progressive"
  );

  if (
    channel.guildId !==
    interaction.guildId
  ) {
    return replyPrivate(
      interaction,
      "Select a channel in this server."
    );
  }

  if (
    ![
      ChannelType.GuildText,
      ChannelType.GuildAnnouncement
    ].includes(channel.type)
  ) {
    return replyPrivate(
      interaction,
      "Select a valid text channel."
    );
  }

  if (
    !CONFIG.allowedSizes.includes(
      capacity
    )
  ) {
    return replyPrivate(
      interaction,
      "Tournament capacity must be 4, 8 or 16 players."
    );
  }

  const permissions =
    channel.permissionsFor(
      interaction.client.user
    );

  if (
    !permissions?.has([
      PermissionFlagsBits.ViewChannel,
      PermissionFlagsBits.SendMessages,
      PermissionFlagsBits.AttachFiles,
      PermissionFlagsBits.ReadMessageHistory
    ])
  ) {
    return replyPrivate(
      interaction,
      "I need View Channel, Send Messages, Attach Files and Read Message History permissions in the selected channel."
    );
  }

  if (
    getChannelTournament(
      interaction.guildId,
      channel.id
    )
  ) {
    return replyPrivate(
      interaction,
      "There is already an active tournament in that channel."
    );
  }

  const tournament = createTournament(
    interaction,
    channel,
    capacity,
    difficulty
  );

  tournaments.set(
    tournament.id,
    tournament
  );

  try {
    await interaction.deferReply({
      ephemeral: true
    });

    const buffer =
      await renderLobby(tournament);

    const message = await channel.send(
      createImagePayload(
        buffer,
        getLobbyButtons(tournament),
        "tournament-lobby.png"
      )
    );

    tournament.lobbyMessage = message;
    tournament.lobbyMessageId = message.id;

    scheduleLobbyExpiry(tournament);

    await interaction.editReply({
      content:
        `Tournament successfully created in <#${channel.id}>.\n\n` +
        `Players: ${capacity}\n` +
        `Difficulty: ${difficulty.name}\n` +
        `Registration: 15 minutes\n\n` +
        `[View Tournament Lobby](${message.url})`
    });
  } catch (error) {
    console.error(
      "[TOURNAMENT EXECUTE]",
      error
    );

    clearTournamentTimers(tournament);
    releaseAllParticipants(tournament);

    tournaments.delete(
      tournament.id
    );

    if (tournament.lobbyMessage) {
      await tournament.lobbyMessage.delete()
        .catch(() => {});
    }

    if (interaction.deferred) {
      await interaction.editReply({
        content:
          "The tournament could not be created. Check my channel permissions."
      }).catch(() => {});
    } else {
      await replyPrivate(
        interaction,
        "The tournament could not be created."
      );
    }
  }
}

async function handleLobbyButton(
  interaction,
  tournamentId,
  action
) {
  const tournament =
    getTournament(tournamentId);

  if (!tournament) {
    return replyPrivate(
      interaction,
      "This tournament has expired."
    );
  }

  if (
    tournament.guildId !==
      interaction.guildId ||
    tournament.channelId !==
      interaction.channelId ||
    tournament.lobbyMessageId !==
      interaction.message.id
  ) {
    return replyPrivate(
      interaction,
      "This tournament lobby is invalid."
    );
  }

  if (action === "guide") {
    return showGuide(interaction);
  }

  if (action === "stats") {
    return showStatistics(interaction);
  }

  if (tournament.finished) {
    return replyPrivate(
      interaction,
      "This tournament has already ended."
    );
  }

  if (tournament.busy) {
    return replyPrivate(
      interaction,
      "The tournament lobby is updating. Try again."
    );
  }

  if (
    ["start", "cancel"].includes(action) &&
    !isHost(interaction, tournament)
  ) {
    return replyPrivate(
      interaction,
      "Only the tournament host or server management can use this button."
    );
  }

  tournament.busy = true;

  try {
    if (action === "join") {
      if (
        tournament.status !== "waiting"
      ) {
        return replyPrivate(
          interaction,
          "Tournament registration has closed."
        );
      }

      if (
        tournament.participants.has(
          interaction.user.id
        )
      ) {
        return replyPrivate(
          interaction,
          "You have already joined this tournament."
        );
      }

      if (
        tournament.participants.size >=
        tournament.capacity
      ) {
        return replyPrivate(
          interaction,
          "The tournament is full."
        );
      }

      const availability =
        getPlayerAvailability(
          tournament.guildId,
          interaction.user.id
        );

      if (!availability.available) {
        return replyPrivate(
          interaction,
          availability.reason
        );
      }

      registerParticipant(
        tournament,
        interaction.user
      );

      await interaction.deferUpdate();

      await updateLobby(tournament);

      if (
        tournament.participants.size ===
        tournament.capacity
      ) {
        await startTournament(tournament);
      }

      return;
    }

    if (action === "leave") {
      if (
        tournament.status !== "waiting"
      ) {
        return replyPrivate(
          interaction,
          "You cannot leave after the tournament has started. Use Forfeit during your match."
        );
      }

      if (
        !tournament.participants.has(
          interaction.user.id
        )
      ) {
        return replyPrivate(
          interaction,
          "You are not registered in this tournament."
        );
      }

      tournament.participants.delete(
        interaction.user.id
      );

      releaseParticipant(
        tournament,
        interaction.user.id
      );

      await interaction.deferUpdate();

      await updateLobby(tournament);

      return;
    }

    if (action === "start") {
      if (
        tournament.status !== "waiting"
      ) {
        return replyPrivate(
          interaction,
          "The tournament has already started."
        );
      }

      if (
        !CONFIG.allowedSizes.includes(
          tournament.participants.size
        )
      ) {
        return replyPrivate(
          interaction,
          "You need exactly 4, 8 or 16 registered surgeons to start."
        );
      }

      await interaction.deferUpdate();

      await startTournament(tournament);

      return;
    }

    if (action === "cancel") {
      await interaction.deferUpdate();

      await cancelTournament(
        tournament,
        `Cancelled by ${interaction.user.username}.`
      );

      return;
    }

    return replyPrivate(
      interaction,
      "Invalid tournament action."
    );
  } catch (error) {
    console.error(
      "[TOURNAMENT LOBBY BUTTON]",
      error
    );

    await cancelTournament(
      tournament,
      "An error occurred while updating the tournament lobby."
    );

    await replyPrivate(
      interaction,
      "The tournament encountered an internal error."
    );
  } finally {
    tournament.busy = false;
  }
}

async function handleBracketButton(
  interaction,
  tournamentId,
  action
) {
  const tournament =
    getTournament(tournamentId);

  if (
    !tournament ||
    tournament.guildId !==
      interaction.guildId ||
    tournament.channelId !==
      interaction.channelId
  ) {
    return replyPrivate(
      interaction,
      "This tournament has expired."
    );
  }

  if (action === "stats") {
    return showStatistics(interaction);
  }

  if (
    tournament.bracketMessageId !==
    interaction.message.id
  ) {
    return replyPrivate(
      interaction,
      "This tournament bracket is no longer active."
    );
  }

  if (action === "refresh") {
    await interaction.deferUpdate();

    try {
      await updateBracket(tournament);
    } catch (error) {
      console.error(
        "[TOURNAMENT BRACKET]",
        error
      );

      await replyPrivate(
        interaction,
        "The tournament bracket could not be refreshed."
      );
    }

    return;
  }

  if (action === "cancel") {
    if (
      !isHost(
        interaction,
        tournament
      )
    ) {
      return replyPrivate(
        interaction,
        "Only the tournament host or server management can cancel the event."
      );
    }

    if (tournament.finished) {
      return replyPrivate(
        interaction,
        "This tournament has already ended."
      );
    }

    await interaction.deferUpdate();

    await cancelTournament(
      tournament,
      `Cancelled by ${interaction.user.username}.`
    );

    return;
  }

  return replyPrivate(
    interaction,
    "Invalid bracket action."
  );
}

function findMatch(matchId) {
  for (
    const tournament of
    tournaments.values()
  ) {
    const match =
      tournament.matches.get(matchId);

    if (match) {
      return {
        tournament,
        match
      };
    }
  }

  return null;
}

async function handleToolButton(
  interaction,
  matchId,
  revision,
  tool
) {
  const result = findMatch(matchId);

  if (!result) {
    return replyPrivate(
      interaction,
      "This tournament match has expired."
    );
  }

  const {
    tournament,
    match
  } = result;

  if (
    tournament.guildId !==
      interaction.guildId ||
    tournament.channelId !==
      interaction.channelId
  ) {
    return replyPrivate(
      interaction,
      "Invalid tournament match."
    );
  }

  if (
    tournament.finished ||
    match.finished
  ) {
    return replyPrivate(
      interaction,
      "This match has already ended."
    );
  }

  const player =
    match.players.get(
      interaction.user.id
    );

  if (
    !player ||
    player.messageId !==
      interaction.message.id
  ) {
    return replyPrivate(
      interaction,
      "This surgical panel belongs to another surgeon."
    );
  }

  if (match.status !== "active") {
    return replyPrivate(
      interaction,
      "Your match has not started yet."
    );
  }

  if (player.finished) {
    return replyPrivate(
      interaction,
      "Your surgery has already ended."
    );
  }

  if (
    player.revision !==
    Number(revision)
  ) {
    return replyPrivate(
      interaction,
      "This surgical panel has been updated."
    );
  }

  if (
    player.busy ||
    match.actionBusy ||
    match.resolving
  ) {
    return replyPrivate(
      interaction,
      "The surgical panel is updating. Try again."
    );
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
    "forfeit"
  ];

  if (!allowedTools.includes(tool)) {
    return replyPrivate(
      interaction,
      "Invalid surgical tool."
    );
  }

  const clickedAt = Date.now();

  player.busy = true;
  match.actionBusy = true;

  try {
    await interaction.deferUpdate();

    if (
      tournament.finished ||
      match.finished
    ) {
      return;
    }

    if (clickedAt >= match.deadline) {
      await resolveMatch(
        tournament,
        match,
        "The match timer expired."
      );

      return;
    }

    if (tool === "forfeit") {
      player.forfeited = true;
      player.finished = true;
      player.success = false;

      player.completedAt = Date.now();

      player.patient.finished = true;
      player.patient.success = false;

      await resolveMatch(
        tournament,
        match,
        `${player.username} forfeited the match.`
      );

      return;
    }

    const engine = getEngine();

    if (
      !engine.canUse(
        player.patient,
        tool
      )
    ) {
      player.invalidActions++;
      player.revision++;

      await updateMatchPanel(
        tournament,
        match,
        player
      );

      return;
    }

    const previousPatient =
      clone(player.patient);

    player.toolsUsed++;

    try {
      await engine.applyTool(
        player.patient,
        tool
      );
    } catch (error) {
      player.patient =
        previousPatient;

      player.toolsUsed--;

      throw error;
    }

    if (tournament.finished) {
      return;
    }

    player.revision++;

    if (player.patient.finished) {
      player.finished = true;

      player.success =
        Boolean(player.patient.success);

      player.completedAt = clickedAt;
    }

    if (
      await checkMatchResult(
        tournament,
        match
      )
    ) {
      return;
    }

    await updateMatchPanel(
      tournament,
      match,
      player
    );
  } catch (error) {
    console.error(
      "[TOURNAMENT TOOL]",
      error
    );

    await cancelTournament(
      tournament,
      "An internal surgical engine error occurred."
    );

    await replyPrivate(
      interaction,
      "The tournament encountered an internal error."
    );
  } finally {
    player.busy = false;
    match.actionBusy = false;
  }
}

async function handleButton(interaction) {
  if (
    !interaction.isButton() ||
    !interaction.customId.startsWith(
      "tour:"
    )
  ) {
    return false;
  }

  if (!interaction.guildId) {
    await replyPrivate(
      interaction,
      "Tournament buttons can only be used in a server."
    );

    return true;
  }

  const parts =
    interaction.customId.split(":");

  const type = parts[1];

  if (
    type === "lobby" &&
    parts.length === 4
  ) {
    await handleLobbyButton(
      interaction,
      parts[2],
      parts[3]
    );

    return true;
  }

  if (
    type === "bracket" &&
    parts.length === 4
  ) {
    await handleBracketButton(
      interaction,
      parts[2],
      parts[3]
    );

    return true;
  }

  if (
    type === "tool" &&
    parts.length === 5
  ) {
    await handleToolButton(
      interaction,
      parts[2],
      parts[3],
      parts[4]
    );

    return true;
  }

  await replyPrivate(
    interaction,
    "Invalid tournament interaction."
  );

  return true;
}

async function handleMessageDelete(message) {
  if (!message?.id) {
    return;
  }

  for (
    const tournament of
    tournaments.values()
  ) {
    if (tournament.finished) {
      continue;
    }

    if (
      tournament.lobbyMessageId ===
      message.id
    ) {
      tournament.lobbyMessage = null;
      tournament.lobbyMessageId = null;

      if (
        tournament.status === "waiting" ||
        tournament.status === "starting"
      ) {
        await cancelTournament(
          tournament,
          "The tournament registration message was deleted."
        );
      }

      continue;
    }

    if (
      tournament.bracketMessageId ===
      message.id
    ) {
      tournament.bracketMessage = null;
      tournament.bracketMessageId = null;

      try {
        await updateBracket(tournament);
      } catch (error) {
        await cancelTournament(
          tournament,
          "The tournament bracket could not be restored."
        );
      }

      continue;
    }

    for (
      const match of
      tournament.matches.values()
    ) {
      if (match.finished) {
        continue;
      }

      for (
        const player of
        match.players.values()
      ) {
        if (
          player.messageId !==
          message.id
        ) {
          continue;
        }

        player.message = null;
        player.messageId = null;

        await cancelTournament(
          tournament,
          "An active surgical panel was deleted. The interrupted match will not count as a defeat."
        );

        return;
      }
    }
  }
}

async function handleMessageDeleteBulk(
  messages
) {
  for (
    const message of
    messages.values()
  ) {
    await handleMessageDelete(message);
  }
}

function getActiveTournaments(guildId) {
  return [
    ...tournaments.values()
  ].filter(
    tournament =>
      tournament.guildId === guildId &&
      !tournament.finished
  ).map(
    tournament => ({
      id: tournament.id,
      channelId: tournament.channelId,
      hostId: tournament.hostId,
      status: tournament.status,
      difficulty: tournament.difficulty.id,
      participants:
        tournament.participants.size,
      capacity: tournament.capacity,
      currentRound:
        tournament.currentRound,
      totalRounds:
        tournament.totalRounds
    })
  );
}

function getTournamentLeaderboard(
  guildId,
  limit = 10
) {
  const prefix = `${guildId}:`;

  return Object.entries(database)
    .filter(
      ([key]) =>
        key.startsWith(prefix)
    )
    .map(
      ([key, record]) => ({
        userId:
          key.slice(prefix.length),

        championships:
          record.championships,

        runnerUps:
          record.runnerUps,

        matchesPlayed:
          record.matchesPlayed,

        matchesWon:
          record.matchesWon,

        matchesLost:
          record.matchesLost,

        winRate:
          record.matchesPlayed
            ? Math.round(
                record.matchesWon /
                record.matchesPlayed *
                1000
              ) / 10
            : 0,

        totalPoints:
          record.totalPoints,

        bestStreak:
          record.bestStreak
      })
    )
    .sort(
      (a, b) =>
        b.championships -
          a.championships ||
        b.totalPoints -
          a.totalPoints ||
        b.matchesWon -
          a.matchesWon
    )
    .slice(
      0,
      Math.max(
        1,
        Math.min(100, limit)
      )
    );
}

const cleanupTimer = setInterval(
  async () => {
    for (
      const tournament of
      tournaments.values()
    ) {
      if (tournament.finished) {
        continue;
      }

      try {
        if (
          tournament.status === "waiting" &&
          Date.now() >=
            tournament.lobbyDeadline
        ) {
          await cancelTournament(
            tournament,
            "Tournament registration expired."
          );

          continue;
        }

        for (
          const match of
          tournament.matches.values()
        ) {
          if (
            match.finished ||
            match.resolving ||
            match.actionBusy ||
            match.status !== "active"
          ) {
            continue;
          }

          if (
            match.deadline &&
            Date.now() >
              match.deadline + 10000
          ) {
            await resolveMatch(
              tournament,
              match,
              "The match timer expired."
            );
          }
        }
      } catch (error) {
        console.error(
          "[TOURNAMENT CLEANUP]",
          error
        );

        await cancelTournament(
          tournament,
          "An unexpected tournament error occurred."
        ).catch(() => {});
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
  isTournamentActive,
  getStatistics,
  getTournamentRank,
  getActiveTournaments,
  getTournamentLeaderboard
};
