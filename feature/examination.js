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

const DATABASE_FILE = path.join(
  __dirname,
  "examinations.json"
);

const WEATHER_FILE = path.join(
  __dirname,
  "..",
  "images",
  "snowy.jpeg"
);

const COLORS = {
  white: "#F5F5ED",
  green: "#80EF48",
  yellow: "#F2D58B",
  red: "#FF7777",
  blue: "#BDE5F5",
  background: "#245F7B",
  border: "#9DCAD8",
  dark: "#102F42"
};

const CONFIG = {
  theoryTime: 20 * 1000,
  diagnosisTime: 30 * 1000,
  practicalTime: 5 * 60 * 1000,
  sessionTimeout: 15 * 60 * 1000,
  theoryWeight: 0.25,
  diagnosisWeight: 0.25,
  practicalWeight: 0.50,
  historyLimit: 100
};

const LICENSES = [
  {
    id: "intern",
    name: "Medical Intern",
    theory: 10,
    diagnosis: 2,
    practical: 2,
    pass: 70,
    cooldown: 30 * 60 * 1000,
    requirements: {
      successful: 25,
      unique: 5,
      rate: 50,
      streak: 3,
      custom: 0,
      membership: 1
    }
  },
  {
    id: "licensed",
    name: "Licensed Surgeon",
    theory: 15,
    diagnosis: 3,
    practical: 3,
    pass: 75,
    cooldown: 2 * 60 * 60 * 1000,
    requirements: {
      successful: 100,
      unique: 10,
      rate: 65,
      streak: 5,
      custom: 1,
      membership: 3
    }
  },
  {
    id: "specialist",
    name: "Specialist Surgeon",
    theory: 20,
    diagnosis: 5,
    practical: 5,
    pass: 80,
    cooldown: 4 * 60 * 60 * 1000,
    requirements: {
      successful: 300,
      unique: 15,
      rate: 75,
      streak: 10,
      custom: 3,
      membership: 7
    }
  },
  {
    id: "chief",
    name: "Chief Surgeon",
    theory: 25,
    diagnosis: 7,
    practical: 7,
    pass: 90,
    cooldown: 12 * 60 * 60 * 1000,
    requirements: {
      successful: 750,
      unique: 25,
      rate: 85,
      streak: 15,
      custom: 4,
      membership: 14
    }
  },
  {
    id: "master",
    name: "Master Surgeon",
    theory: 30,
    diagnosis: 10,
    practical: 10,
    pass: 95,
    cooldown: 24 * 60 * 60 * 1000,
    requirements: {
      successful: 1500,
      unique: 30,
      rate: 90,
      streak: 25,
      custom: 5,
      membership: 30
    }
  }
];

let database = {};
let weatherBase64 = null;
let initialized = false;

const sessions = new Map();
const timers = new Map();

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
        "Invalid examination database."
      );
    }

    database = data;
  }

  let changed = false;

  for (const record of Object.values(database)) {
    if (!record.activeExam) continue;

    const exam = record.activeExam;

    const license = LICENSES.find(
      item => item.id === exam.licenseId
    );

    if (license) {
      record.cooldownUntil = Math.max(
        record.cooldownUntil || 0,
        Date.now() + license.cooldown
      );

      record.currentStreak = 0;

      record.history = [
        {
          id: exam.id,
          license: license.name,
          passed: false,
          score: 0,
          reason: "Examination interrupted",
          completedAt: Date.now()
        },
        ...(record.history || [])
      ].slice(0, CONFIG.historyLimit);
    }

    record.activeExam = null;
    changed = true;
  }

  initialized = true;

  if (
    changed ||
    !fs.existsSync(DATABASE_FILE)
  ) {
    saveDatabase();
  }

  console.log(
    "[EXAMINATION] Examination system loaded."
  );
}

function userKey(guildId, userId) {
  return `${guildId}:${userId}`;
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
      currentStreak: 0,
      bestStreak: 0,
      diagnoses: {},
      customDiagnoses: {},
      licenses: [],
      history: [],
      cooldownUntil: 0,
      activeExam: null,
      processedSurgeries: [],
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
      ? (record.successful / total) * 100
      : 0,
    currentStreak: record.currentStreak,
    bestStreak: record.bestStreak,
    unique: Object.keys(
      record.diagnoses
    ).length,
    custom: Object.keys(
      record.customDiagnoses
    ).length,
    licenses: record.licenses,
    history: record.history,
    cooldownUntil: record.cooldownUntil
  };
}

function recordSurgery(patient) {
  if (
    !patient ||
    !patient.finished ||
    !patient.guildId ||
    !patient.userId ||
    patient.training ||
    patient.trainingExam ||
    patient.examination ||
    patient.practice
  ) {
    return false;
  }

  if (
    patient.selectedMalady &&
    !patient.officialAdvanced
  ) {
    return false;
  }

  const record = getRecord(
    patient.guildId,
    patient.userId
  );

  if (
    record.processedSurgeries.includes(
      patient.id
    )
  ) {
    return false;
  }

  const previous = JSON.parse(
    JSON.stringify(record)
  );

  record.processedSurgeries.push(
    patient.id
  );

  record.processedSurgeries =
    record.processedSurgeries.slice(-2000);

  if (patient.success) {
    record.successful++;
    record.currentStreak++;

    record.bestStreak = Math.max(
      record.bestStreak,
      record.currentStreak
    );

    const diagnosis = String(
      patient.diagnosis || "Unknown"
    );

    record.diagnoses[diagnosis] =
      (record.diagnoses[diagnosis] || 0) + 1;

    if (
      diagnosis.includes("(Customs)") ||
      diagnosis.includes("(Server Exclusive)")
    ) {
      record.customDiagnoses[diagnosis] =
        (record.customDiagnoses[diagnosis] || 0) + 1;
    }
  } else {
    record.failed++;
    record.currentStreak = 0;
  }

  try {
    saveDatabase();
  } catch (error) {
    database[
      userKey(
        patient.guildId,
        patient.userId
      )
    ] = previous;

    throw error;
  }

  return true;
}

function getCurrentLicense(record) {
  const obtained = LICENSES.filter(
    license =>
      record.licenses.some(
        item => item.id === license.id
      )
  );

  return obtained.length
    ? obtained[obtained.length - 1]
    : null;
}

function getNextLicense(record) {
  return LICENSES.find(
    license =>
      !record.licenses.some(
        item => item.id === license.id
      )
  ) || null;
}

function getMembershipDays(member) {
  if (!member?.joinedTimestamp) {
    return 0;
  }

  return Math.max(
    0,
    Math.floor(
      (
        Date.now() -
        member.joinedTimestamp
      ) / 86400000
    )
  );
}

function getEligibility(
  guildId,
  userId,
  member,
  license
) {
  const record = getRecord(
    guildId,
    userId
  );

  const stats = getStatistics(
    guildId,
    userId
  );

  const required = license.requirements;

  const membership =
    getMembershipDays(member);

  const licenseIndex = LICENSES.findIndex(
    item => item.id === license.id
  );

  const previousLicense =
    LICENSES[licenseIndex - 1] || null;

  const hasPrevious =
    !previousLicense ||
    record.licenses.some(
      item => item.id === previousLicense.id
    );

  const requirements = [
    {
      label: "Successful Surgeries",
      current: stats.successful,
      required: required.successful
    },
    {
      label: "Unique Diagnoses Cured",
      current: stats.unique,
      required: required.unique
    },
    {
      label: "Surgery Success Rate",
      current: stats.rate,
      required: required.rate,
      suffix: "%"
    },
    {
      label: "Best Surgery Streak",
      current: stats.bestStreak,
      required: required.streak
    },
    {
      label: "Custom Diagnoses Cured",
      current: stats.custom,
      required: required.custom
    },
    {
      label: "Server Membership",
      current: membership,
      required: required.membership,
      suffix: " days"
    }
  ];

  if (previousLicense) {
    requirements.push({
      label: previousLicense.name + " License",
      current: hasPrevious ? 1 : 0,
      required: 1,
      license: true
    });
  }

  for (const requirement of requirements) {
    requirement.completed =
      requirement.current >=
      requirement.required;

    requirement.progress =
      requirement.required === 0
        ? 1
        : Math.min(
            1,
            requirement.current /
              requirement.required
          );
  }

  const completed = requirements.filter(
    requirement => requirement.completed
  ).length;

  const cooldown =
    Math.max(
      0,
      record.cooldownUntil - Date.now()
    );

  return {
    requirements,
    completed,
    total: requirements.length,
    eligible:
      completed === requirements.length &&
      cooldown === 0 &&
      !record.activeExam,
    cooldown,
    active: Boolean(record.activeExam)
  };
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

function pick(array) {
  return array[
    Math.floor(
      Math.random() * array.length
    )
  ];
}

function escapeXML(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function wrapText(text, maxLength = 52) {
  const lines = [];

  for (
    const paragraph of String(text).split("\n")
  ) {
    let current = "";

    for (
      const word of paragraph.split(/\s+/)
    ) {
      if (
        current &&
        current.length + word.length + 1 >
          maxLength
      ) {
        lines.push(current);
        current = word;
      } else {
        current +=
          (current ? " " : "") + word;
      }
    }

    if (current) {
      lines.push(current);
    }
  }

  return lines;
}

function formatTime(milliseconds) {
  const seconds = Math.max(
    0,
    Math.ceil(milliseconds / 1000)
  );

  const hours = Math.floor(
    seconds / 3600
  );

  const minutes = Math.floor(
    (seconds % 3600) / 60
  );

  const remaining = seconds % 60;

  if (hours) {
    return `${hours}h ${minutes}m`;
  }

  if (minutes) {
    return `${minutes}m ${remaining}s`;
  }

  return `${remaining}s`;
}

function question(
  text,
  correct,
  incorrect,
  difficulty = 1
) {
  return {
    text,
    correct,
    incorrect,
    difficulty
  };
}

const THEORY_QUESTIONS = [
  question(
    "Which tool restores visibility?",
    "Sponge",
    [
      "Antiseptic",
      "Clamp",
      "Ultrasound"
    ]
  ),
  question(
    "Which tool unlocks Antibiotics?",
    "Lab Kit",
    [
      "Ultrasound",
      "Scalpel",
      "Antiseptic"
    ]
  ),
  question(
    "Which tool restores the patient's blood supply?",
    "Transfusion",
    [
      "Clamp",
      "Stitches",
      "Defibrillator"
    ]
  ),
  question(
    "Which tool restarts a stopped heart?",
    "Defibrillator",
    [
      "Transfusion",
      "Antibiotics",
      "Anesthetic"
    ]
  ),
  question(
    "Which tool puts the patient to sleep?",
    "Anesthetic",
    [
      "Antiseptic",
      "Sponge",
      "Lab Kit"
    ]
  ),
  question(
    "Which tool repairs broken bones?",
    "Splint",
    [
      "Pins",
      "Stitches",
      "Clamp"
    ]
  ),
  question(
    "Which tool repairs shattered bones?",
    "Pins",
    [
      "Splint",
      "Scalpel",
      "Transfusion"
    ]
  ),
  question(
    "Which tool disinfects the operation site?",
    "Antiseptic",
    [
      "Sponge",
      "Antibiotics",
      "Lab Kit"
    ]
  ),
  question(
    "Which tool closes surgical incisions?",
    "Stitches",
    [
      "Clamp",
      "Splint",
      "Pins"
    ]
  ),
  question(
    "Which tool creates an incision?",
    "Scalpel",
    [
      "Stitches",
      "Ultrasound",
      "Fix It"
    ]
  ),
  question(
    "Which tool directly reduces fever?",
    "Antibiotics",
    [
      "Antiseptic",
      "Anesthetic",
      "Transfusion"
    ]
  ),
  question(
    "Which tool normally reveals an operation diagnosis?",
    "Ultrasound",
    [
      "Sponge",
      "Clamp",
      "Stitches"
    ]
  ),
  question(
    "What happens when you use a Scalpel on an awake patient?",
    "The surgery immediately fails",
    [
      "The patient falls asleep",
      "Visibility increases",
      "Nothing happens"
    ]
  ),
  question(
    "Which tool reduces bleeding through an open incision?",
    "Clamp",
    [
      "Sponge",
      "Lab Kit",
      "Antiseptic"
    ]
  ),
  question(
    "What must be repaired after using Pins on a shattered bone?",
    "The resulting broken bone",
    [
      "The patient's heart",
      "The patient's fever",
      "The operation site"
    ],
    2
  ),
  question(
    "Which tool becomes available after locating the underlying problem?",
    "Fix It",
    [
      "Lab Kit",
      "Defibrillator",
      "Transfusion"
    ]
  ),
  question(
    "Which tool diagnoses flu patients?",
    "Lab Kit",
    [
      "Ultrasound",
      "Antiseptic",
      "Sponge"
    ]
  ),
  question(
    "What happens when blood reaches zero?",
    "The patient bleeds out",
    [
      "The patient wakes up",
      "The patient develops a fever",
      "The surgery restarts"
    ]
  ),
  question(
    "What happens when temperature exceeds 110 in Surg-E?",
    "The patient succumbs to infection",
    [
      "The temperature resets",
      "The surgery succeeds",
      "The patient becomes immune"
    ],
    2
  ),
  question(
    "What does a Hyperactive condition affect?",
    "The patient's response to Anesthetic",
    [
      "The patient's broken bones",
      "The patient's blood type",
      "The patient's diagnosis name"
    ],
    2
  ),
  question(
    "Which condition increases blood loss?",
    "Hemophiliac",
    [
      "Tough Skin",
      "Hyperactive",
      "Absolutely Filthy"
    ],
    2
  ),
  question(
    "Which condition reduces the effectiveness of Antibiotics?",
    "Antibiotic Resistant",
    [
      "Tough Skin",
      "Hemophiliac",
      "Hyperactive"
    ],
    2
  ),
  question(
    "Which condition causes the operation site to become dirty faster?",
    "Absolutely Filthy",
    [
      "Tough Skin",
      "Hyperactive",
      "Hemophiliac"
    ],
    2
  ),
  question(
    "Which condition may require additional incisions?",
    "Tough Skin",
    [
      "Hemophiliac",
      "Hyperactive",
      "Antibiotic Resistant"
    ],
    2
  ),
  question(
    "What happens when an awake patient has open incisions?",
    "Bleeding and visibility worsen",
    [
      "The incisions automatically close",
      "Blood increases",
      "The fever disappears"
    ],
    2
  ),
  question(
    "Which diagnosis can cause brainworms to escape during Fix It?",
    "Brainworms",
    [
      "Moldy Guts",
      "Lupus",
      "Fatty-Liver"
    ],
    2
  ),
  question(
    "Which malady can cause sudden loss of visibility?",
    "Moldy Guts",
    [
      "Gem Cuts",
      "Torn Punching Muscle",
      "Broken Arm"
    ],
    2
  ),
  question(
    "Which malady can reopen an incision?",
    "Lupus",
    [
      "Bird Flu",
      "Broken Arm",
      "Nose Job"
    ],
    2
  ),
  question(
    "Which custom diagnosis can cause sudden blood loss from toxins?",
    "Toxic Blood",
    [
      "Frozen Bones",
      "Dizzy Brain",
      "Nose Job"
    ],
    3
  ),
  question(
    "Which custom diagnosis can cause additional bone fractures?",
    "Frozen Bones",
    [
      "Dizzy Brain",
      "Toxic Blood",
      "Gem Cuts"
    ],
    3
  ),
  question(
    "Which custom diagnosis causes dizziness that obscures the operation site?",
    "Dizzy Brain",
    [
      "Frozen Bones",
      "Toxic Blood",
      "Broken Arm"
    ],
    3
  ),
  question(
    "Which exclusive tool is required to neutralize Mandarin's Curse?",
    "Mandarin",
    [
      "Antibiotics",
      "Antiseptic",
      "Defibrillator"
    ],
    3
  ),
  question(
    "How many successful Mandarin uses are required to neutralize the curse?",
    "2",
    [
      "1",
      "3",
      "5"
    ],
    3
  ),
  question(
    "Which malady can randomly alter fever, consciousness or heart status?",
    "Chaos Infection",
    [
      "Gem Cuts",
      "Torn Punching Muscle",
      "Broken Arm"
    ],
    3
  ),
  question(
    "What must happen before a Splint becomes available?",
    "Ultrasound must be completed",
    [
      "Antibiotics must be used",
      "Lab Kit must be completed",
      "Fix It must be used"
    ],
    2
  ),
  question(
    "What happens to a shattered bone after successful use of Pins?",
    "It becomes a broken bone",
    [
      "It becomes an incision",
      "It disappears immediately",
      "It increases fever"
    ],
    2
  ),
  question(
    "What temperature must be reached or lowered for successful surgery?",
    "100.4 or below",
    [
      "105 or below",
      "108 or below",
      "110 or below"
    ],
    2
  ),
  question(
    "Which tool is available when visibility reaches zero, apart from emergency resuscitation and cancellation?",
    "Sponge",
    [
      "Scalpel",
      "Splint",
      "Antibiotics"
    ],
    2
  ),
  question(
    "How much blood does a successful Transfusion restore before the maximum limit?",
    "35",
    [
      "10",
      "20",
      "50"
    ],
    3
  ),
  question(
    "How much sleep does Anesthetic normally add in Surg-E?",
    "9 turns",
    [
      "3 turns",
      "4 turns",
      "15 turns"
    ],
    3
  ),
  question(
    "How much sleep does Anesthetic add to a Hyperactive patient?",
    "4 turns",
    [
      "2 turns",
      "9 turns",
      "15 turns"
    ],
    3
  ),
  question(
    "What is the maximum normal blood value?",
    "100",
    [
      "50",
      "75",
      "150"
    ]
  ),
  question(
    "Which tool is unavailable until the underlying problem is located?",
    "Fix It",
    [
      "Sponge",
      "Anesthetic",
      "Antiseptic"
    ]
  ),
  question(
    "Can a patient with remaining shattered bones complete surgery successfully?",
    "No",
    [
      "Yes, always",
      "Only with high visibility",
      "Only with full blood"
    ]
  ),
  question(
    "Can surgery succeed while the patient's heart is stopped?",
    "No",
    [
      "Yes, always",
      "Only after Lab Kit",
      "Only with full blood"
    ]
  ),
  question(
    "What happens when a patient receives excessive Anesthetic?",
    "The patient may die",
    [
      "The patient gains blood",
      "All bones are repaired",
      "The surgery automatically succeeds"
    ]
  ),
  question(
    "Which tool is used to investigate a patient's damaged bones?",
    "Ultrasound",
    [
      "Lab Kit",
      "Antibiotics",
      "Clamp"
    ]
  ),
  question(
    "Which tool restores operation site visibility to 100?",
    "Sponge",
    [
      "Antiseptic",
      "Stitches",
      "Fix It"
    ],
    2
  ),
  question(
    "Which tool is required before making an incision on an awake patient?",
    "Anesthetic",
    [
      "Antibiotics",
      "Transfusion",
      "Splint"
    ]
  ),
  question(
    "Which diagnosis has a chance to reopen incisions and increase bleeding through its curse?",
    "Cursed Soul",
    [
      "Dizzy Brain",
      "Frozen Bones",
      "Torn Punching Muscle"
    ],
    3
  ),
  question(
    "Which challenging diagnosis may worsen bleeding, infection or visibility?",
    "Systemic Collapse",
    [
      "Broken Arm",
      "Nose Job",
      "Bird Flu"
    ],
    3
  ),
  question(
    "Which tool is required to treat the underlying problem of Mandarin's Curse after neutralizing the curse?",
    "Fix It",
    [
      "Sponge",
      "Lab Kit",
      "Defibrillator"
    ],
    3
  )
];

function prepareQuestion(item) {
  const options = shuffle([
    item.correct,
    ...item.incorrect
  ]);

  return {
    text: item.text,
    options,
    answer: options.indexOf(
      item.correct
    )
  };
}

function generateTheory(license) {
  const tier = LICENSES.findIndex(
    item => item.id === license.id
  );

  const maximumDifficulty =
    tier === 0
      ? 1
      : tier === 1
        ? 2
        : 3;

  const available = THEORY_QUESTIONS.filter(
    item =>
      item.difficulty <= maximumDifficulty
  );

  if (available.length < license.theory) {
    throw new Error(
      "Not enough theory questions."
    );
  }

  return shuffle(available)
    .slice(0, license.theory)
    .map(prepareQuestion);
}

function getEngine() {
  const surgery = require("./surgery.js");

  if (!surgery.examEngine) {
    throw new Error(
      "Surgery examination engine has not been connected."
    );
  }

  return surgery.examEngine;
}

function getDiagnosisPool(license) {
  const engine = getEngine();

  const tier = LICENSES.findIndex(
    item => item.id === license.id
  );

  return engine.diagnoses.filter(diagnosis => {
    if (tier === 0) {
      return (
        !diagnosis.custom &&
        !diagnosis.challenging &&
        (
          diagnosis.cuts <= 2 ||
          diagnosis.type === "flu"
        )
      );
    }

    if (tier === 1) {
      return (
        !diagnosis.custom &&
        !diagnosis.challenging
      );
    }

    if (tier === 2) {
      return !diagnosis.challenging;
    }

    return true;
  });
}

function diagnosisSignature(diagnosis) {
  return JSON.stringify([
    diagnosis.blood ?? 100,
    diagnosis.temp ?? 98.6,
    diagnosis.broken || 0,
    diagnosis.shattered || 0,
    diagnosis.bleeding || 0,
    diagnosis.dirt || 0,
    diagnosis.visibility ?? 100,
    diagnosis.cuts || 0,
    diagnosis.fever || 0
  ]);
}

function generateDiagnosis(license) {
  const pool = getDiagnosisPool(
    license
  );

  const allDiagnoses =
    getEngine().diagnoses;

  const available = shuffle(pool).filter(
    diagnosis =>
      allDiagnoses.filter(
        other =>
          diagnosisSignature(other) ===
          diagnosisSignature(diagnosis)
      ).length === 1
  );

  if (
    available.length < license.diagnosis
  ) {
    throw new Error(
      "Not enough distinct diagnosis questions."
    );
  }

  return available
    .slice(0, license.diagnosis)
    .map(diagnosis => {
      const incorrect = shuffle(
        allDiagnoses.filter(
          item =>
            item.name !== diagnosis.name &&
            diagnosisSignature(item) !==
              diagnosisSignature(diagnosis)
        )
      )
        .slice(0, 3)
        .map(item => item.name);

      const options = shuffle([
        diagnosis.name,
        ...incorrect
      ]);

      return {
        text: "Identify the patient's diagnosis using the initial case report.",
        options,
        answer: options.indexOf(
          diagnosis.name
        ),
        symptoms: [
          [
            "Initial Blood",
            `${diagnosis.blood ?? 100}%`
          ],
          [
            "Temperature",
            `${diagnosis.temp ?? 98.6}`
          ],
          [
            "Broken Bones",
            String(diagnosis.broken || 0)
          ],
          [
            "Shattered Bones",
            String(diagnosis.shattered || 0)
          ],
          [
            "Bleeding Level",
            String(diagnosis.bleeding || 0)
          ],
          [
            "Sanitation Level",
            String(diagnosis.dirt || 0)
          ],
          [
            "Visibility",
            `${diagnosis.visibility ?? 100}%`
          ],
          [
            "Required Incisions",
            String(diagnosis.cuts || 0)
          ],
          [
            "Fever Growth",
            String(diagnosis.fever || 0)
          ]
        ]
      };
    });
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
        font-size="${size}"
        font-family="GROBOLD, sans-serif"
        font-weight="normal"
        text-anchor="${anchor}"
      >${escapeXML(value)}</text>
    `);
  }

  function paragraph(
    value,
    color = COLORS.white,
    size = 27,
    maxLength = 52,
    x = 30
  ) {
    for (
      const line of wrapText(
        value,
        maxLength
      )
    ) {
      text(
        line,
        x,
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

  function progressBar(
    progress,
    color = COLORS.green
  ) {
    const ratio = Math.max(
      0,
      Math.min(1, progress)
    );

    rectangle(
      30,
      y,
      width - 60,
      15,
      COLORS.dark,
      0.85
    );

    rectangle(
      30,
      y,
      (width - 60) * ratio,
      15,
      color
    );

    y += 38;
  }

  function heading(
    title,
    subtitle
  ) {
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

    y += 3;
    line();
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

  function space(amount = 15) {
    y += amount;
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
    line,
    rectangle,
    progressBar,
    heading,
    centered,
    space,
    status,
    render,
    get y() {
      return y;
    }
  };
}

async function renderEligibility(
  username,
  license,
  eligibility
) {
  const canvas = createCanvas();

  canvas.heading(
    "Surg-E Medical Academy",
    license.name + " Examination"
  );

  canvas.paragraph(
    `Applicant: ${username.slice(0, 30)}`,
    COLORS.blue,
    26
  );

  canvas.space(8);

  canvas.paragraph(
    "Eligibility Requirements",
    COLORS.yellow,
    32
  );

  for (
    const requirement of
    eligibility.requirements
  ) {
    let value;

    if (requirement.license) {
      value = requirement.completed
        ? "Obtained"
        : "Not Obtained";
    } else {
      const current =
        Number.isInteger(requirement.current)
          ? requirement.current
          : requirement.current.toFixed(1);

      const suffix =
        requirement.suffix || "";

      value =
        `${current}${suffix} / ` +
        `${requirement.required}${suffix}`;
    }

    canvas.status(
      requirement.label,
      value,
      requirement.completed
        ? COLORS.green
        : COLORS.red
    );

    canvas.progressBar(
      requirement.progress,
      requirement.completed
        ? COLORS.green
        : COLORS.yellow
    );
  }

  canvas.line();

  canvas.status(
    "Requirements Completed",
    `${eligibility.completed}/${eligibility.total}`
  );

  if (eligibility.cooldown > 0) {
    canvas.centered(
      "EXAMINATION COOLDOWN",
      COLORS.red,
      34
    );

    canvas.centered(
      formatTime(eligibility.cooldown),
      COLORS.yellow,
      27
    );
  } else if (eligibility.active) {
    canvas.centered(
      "EXAMINATION IN PROGRESS",
      COLORS.yellow,
      32
    );
  } else if (eligibility.eligible) {
    canvas.centered(
      "ELIGIBLE FOR EXAMINATION",
      COLORS.green,
      34
    );

    canvas.centered(
      "You may now begin your examination.",
      COLORS.blue,
      23
    );
  } else {
    canvas.centered(
      "NOT ELIGIBLE",
      COLORS.red,
      34
    );

    canvas.centered(
      "Complete all requirements to proceed.",
      COLORS.blue,
      23
    );
  }

  return canvas.render();
}

async function renderQuestion(session) {
  const canvas = createCanvas();

  const isTheory =
    session.stage === "theory";

  const questions = isTheory
    ? session.theoryQuestions
    : session.diagnosisQuestions;

  const current =
    questions[session.questionIndex];

  const stageName = isTheory
    ? "Stage 1: Theory"
    : "Stage 2: Diagnosis";

  canvas.heading(
    "Surg-E Examination",
    session.license.name
  );

  canvas.status(
    stageName,
    `Question ${session.questionIndex + 1}/${questions.length}`,
    COLORS.blue
  );

  canvas.status(
    "Time Limit",
    isTheory ? "20 seconds" : "30 seconds",
    COLORS.yellow
  );

  canvas.progressBar(
    session.questionIndex /
      questions.length
  );

  canvas.paragraph(
    current.text,
    COLORS.white,
    31,
    48
  );

  canvas.space(12);

  if (current.symptoms) {
    canvas.paragraph(
      "Initial Case Report",
      COLORS.yellow,
      29
    );

    for (
      const [label, value] of
      current.symptoms
    ) {
      canvas.status(
        label,
        value,
        COLORS.blue
      );
    }

    canvas.line();
  }

  const letters = [
    "A",
    "B",
    "C",
    "D"
  ];

  current.options.forEach(
    (option, index) => {
      const lines = wrapText(
        `${letters[index]}. ${option}`,
        48
      );

      const height =
        lines.length * 35 + 18;

      canvas.rectangle(
        28,
        canvas.y - 27,
        904,
        height,
        COLORS.dark,
        0.65,
        6
      );

      canvas.paragraph(
        `${letters[index]}. ${option}`,
        COLORS.white,
        26,
        48,
        45
      );

      canvas.space(12);
    }
  );

  canvas.line();

  canvas.centered(
    "Select your answer using the buttons below.",
    COLORS.blue,
    23
  );

  if (session.practice) {
    canvas.centered(
      "PRACTICE EXAMINATION",
      COLORS.yellow,
      22
    );
  }

  return canvas.render();
}

async function renderResults(session) {
  const canvas = createCanvas();

  const theoryScore =
    session.theoryCorrect /
      session.theoryQuestions.length * 100;

  const diagnosisScore =
    session.diagnosisCorrect /
      session.diagnosisQuestions.length * 100;

  const practicalScore =
    session.practicalSuccessful /
      session.license.practical * 100;

  const finalScore =
    theoryScore * CONFIG.theoryWeight +
    diagnosisScore * CONFIG.diagnosisWeight +
    practicalScore * CONFIG.practicalWeight;

  const passed =
    !session.aborted &&
    finalScore >= session.license.pass;

  canvas.heading(
    "Examination Results",
    session.license.name
  );

  canvas.paragraph(
    `Applicant: ${session.username.slice(0, 30)}`,
    COLORS.blue,
    26
  );

  canvas.status(
    "Theory Examination",
    `${session.theoryCorrect}/${session.theoryQuestions.length}`
  );

  canvas.progressBar(
    theoryScore / 100
  );

  canvas.status(
    "Diagnosis Examination",
    `${session.diagnosisCorrect}/${session.diagnosisQuestions.length}`
  );

  canvas.progressBar(
    diagnosisScore / 100
  );

  canvas.status(
    "Practical Examination",
    `${session.practicalSuccessful}/${session.license.practical}`
  );

  canvas.progressBar(
    practicalScore / 100
  );

  canvas.line();

  canvas.status(
    "Required Score",
    `${session.license.pass}%`,
    COLORS.yellow
  );

  canvas.centered(
    `${finalScore.toFixed(1)}%`,
    passed
      ? COLORS.green
      : COLORS.red,
    65
  );

  canvas.centered(
    passed
      ? "EXAMINATION PASSED"
      : "EXAMINATION FAILED",
    passed
      ? COLORS.green
      : COLORS.red,
    38
  );

  if (session.practice) {
    canvas.centered(
      "Practice Only - No License Awarded",
      COLORS.yellow,
      24
    );
  } else if (passed) {
    canvas.centered(
      "Medical License Awarded",
      COLORS.green,
      28
    );

    canvas.centered(
      session.license.name,
      COLORS.white,
      30
    );
  } else {
    canvas.centered(
      "Retry available after:",
      COLORS.blue,
      24
    );

    canvas.centered(
      formatTime(
        session.license.cooldown
      ),
      COLORS.yellow,
      28
    );
  }

  if (session.abortReason) {
    canvas.paragraph(
      session.abortReason,
      COLORS.red,
      24
    );
  }

  return {
    buffer: await canvas.render(),
    theoryScore,
    diagnosisScore,
    practicalScore,
    finalScore,
    passed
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

function sessionKey(guildId, userId) {
  return `${guildId}:${userId}`;
}

function getSession(guildId, userId) {
  return sessions.get(
    sessionKey(guildId, userId)
  );
}

function clearTimer(session) {
  const timer = timers.get(session.id);

  if (timer) {
    clearTimeout(timer);
    timers.delete(session.id);
  }
}

function removeSession(session) {
  clearTimer(session);

  sessions.delete(
    sessionKey(
      session.guildId,
      session.userId
    )
  );
}

function getMenuButtons(
  userId,
  license,
  eligibility
) {
  return [
    new ActionRowBuilder()
      .addComponents(
        createButton(
          `exam:menu:${userId}:${license.id}:start`,
          "Start Examination",
          ButtonStyle.Success,
          !eligibility.eligible
        ),
        createButton(
          `exam:menu:${userId}:${license.id}:practice`,
          "Practice Examination",
          ButtonStyle.Primary,
          eligibility.active
        )
      ),
    new ActionRowBuilder()
      .addComponents(
        createButton(
          `exam:menu:${userId}:${license.id}:licenses`,
          "View Medical Licenses"
        ),
        createButton(
          `exam:menu:${userId}:${license.id}:refresh`,
          "Refresh"
        )
      )
  ];
}

function getQuestionButtons(session) {
  const letters = [
    "A",
    "B",
    "C",
    "D"
  ];

  return [
    new ActionRowBuilder()
      .addComponents(
        letters.map(
          (letter, index) =>
            createButton(
              `exam:answer:${session.id}:${session.revision}:${index}`,
              letter,
              ButtonStyle.Primary
            )
        )
      ),
    new ActionRowBuilder()
      .addComponents(
        createButton(
          `exam:withdraw:${session.id}:${session.revision}`,
          "Withdraw Examination",
          ButtonStyle.Danger
        )
      )
  ];
}

function getResultButtons(session) {
  return [
    new ActionRowBuilder()
      .addComponents(
        createButton(
          `exam:menu:${session.userId}:${session.license.id}:refresh`,
          "Return to Academy",
          ButtonStyle.Primary
        ),
        createButton(
          `exam:menu:${session.userId}:${session.license.id}:licenses`,
          "Medical Licenses"
        )
      )
  ];
}

async function createImagePayload(
  buffer,
  components = [],
  filename = "examination.png",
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
    components
  };
}

async function renderLicenses(
  username,
  record
) {
  const canvas = createCanvas();

  canvas.heading(
    "Surg-E Medical Academy",
    "Medical License Progression"
  );

  canvas.paragraph(
    `Surgeon: ${username.slice(0, 30)}`,
    COLORS.blue,
    26
  );

  canvas.space(10);

  for (
    let i = 0;
    i < LICENSES.length;
    i++
  ) {
    const license = LICENSES[i];

    const obtained = record.licenses.find(
      item => item.id === license.id
    );

    canvas.paragraph(
      `Tier ${i + 1}: ${license.name}`,
      obtained
        ? COLORS.green
        : COLORS.white,
      31
    );

    canvas.status(
      "Status",
      obtained
        ? "Obtained"
        : "Locked",
      obtained
        ? COLORS.green
        : COLORS.red
    );

    canvas.status(
      "Required Examination Score",
      `${license.pass}%`,
      COLORS.yellow
    );

    canvas.status(
      "Successful Surgeries Required",
      String(
        license.requirements.successful
      )
    );

    if (obtained) {
      canvas.status(
        "Examination Score",
        `${obtained.score.toFixed(1)}%`,
        COLORS.green
      );

      canvas.status(
        "Date Issued",
        new Date(
          obtained.issuedAt
        ).toLocaleDateString("en-GB")
      );
    }

    canvas.space(10);
    canvas.line();
  }

  const current = getCurrentLicense(
    record
  );

  canvas.centered(
    current
      ? current.name
      : "Unlicensed Surgeon",
    current
      ? COLORS.green
      : COLORS.yellow,
    35
  );

  return canvas.render();
}

async function renderSurgeon(
  username,
  guildId,
  userId
) {
  const record = getRecord(
    guildId,
    userId
  );

  const stats = getStatistics(
    guildId,
    userId
  );

  const license = getCurrentLicense(
    record
  );

  const canvas = createCanvas();

  canvas.heading(
    "Surgeon Profile",
    username.slice(0, 30)
  );

  canvas.centered(
    license
      ? license.name
      : "Unlicensed Surgeon",
    license
      ? COLORS.green
      : COLORS.yellow,
    35
  );

  canvas.line();

  canvas.paragraph(
    "Surgical Performance",
    COLORS.yellow,
    32
  );

  canvas.status(
    "Total Surgeries",
    String(stats.total)
  );

  canvas.status(
    "Successful Surgeries",
    String(stats.successful),
    COLORS.green
  );

  canvas.status(
    "Failed Surgeries",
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
    stats.rate / 100,
    stats.rate >= 75
      ? COLORS.green
      : COLORS.yellow
  );

  canvas.status(
    "Current Surgery Streak",
    String(stats.currentStreak)
  );

  canvas.status(
    "Best Surgery Streak",
    String(stats.bestStreak),
    COLORS.green
  );

  canvas.status(
    "Unique Diagnoses Cured",
    String(stats.unique)
  );

  canvas.status(
    "Custom Diagnoses Cured",
    String(stats.custom)
  );

  canvas.line();

  canvas.paragraph(
    "Medical Examination Records",
    COLORS.yellow,
    32
  );

  canvas.status(
    "Medical Licenses",
    `${record.licenses.length}/${LICENSES.length}`
  );

  canvas.status(
    "Examinations Passed",
    String(
      record.history.filter(
        item => item.passed
      ).length
    ),
    COLORS.green
  );

  canvas.status(
    "Examinations Failed",
    String(
      record.history.filter(
        item => !item.passed
      ).length
    ),
    COLORS.red
  );

  const next = getNextLicense(record);

  canvas.line();

  canvas.centered(
    next
      ? `Next License: ${next.name}`
      : "All Medical Licenses Obtained",
    COLORS.yellow,
    27
  );

  return canvas.render();
}

async function renderCertificate(
  username,
  record
) {
  const license = getCurrentLicense(
    record
  );

  const canvas = createCanvas();

  canvas.heading(
    "Surg-E Medical Academy",
    "Official Medical Certification"
  );

  if (!license) {
    canvas.centered(
      "NO MEDICAL LICENSE",
      COLORS.red,
      40
    );

    canvas.centered(
      username.slice(0, 30),
      COLORS.white,
      30
    );

    canvas.centered(
      "This surgeon has not passed an official examination.",
      COLORS.blue,
      20
    );

    return canvas.render();
  }

  const certificate = record.licenses.find(
    item => item.id === license.id
  );

  canvas.space(25);

  canvas.centered(
    "CERTIFICATE OF MEDICAL COMPETENCE",
    COLORS.yellow,
    29
  );

  canvas.space(20);

  canvas.centered(
    "This certificate is awarded to",
    COLORS.blue,
    26
  );

  canvas.centered(
    username.slice(0, 30),
    COLORS.white,
    47
  );

  canvas.centered(
    "For successfully completing the examination of",
    COLORS.blue,
    24
  );

  canvas.space(12);

  canvas.centered(
    license.name,
    COLORS.yellow,
    46
  );

  canvas.space(15);

  canvas.line();

  canvas.status(
    "Examination Grade",
    `${certificate.score.toFixed(1)}%`,
    COLORS.green
  );

  canvas.status(
    "Required Passing Grade",
    `${license.pass}%`
  );

  canvas.status(
    "Date Issued",
    new Date(
      certificate.issuedAt
    ).toLocaleDateString("en-GB")
  );

  canvas.status(
    "Certificate ID",
    certificate.certificateId
  );

  canvas.line();

  canvas.centered(
    "VERIFIED MEDICAL LICENSE",
    COLORS.green,
    31
  );

  canvas.centered(
    "Issued by Surg-E Medical Academy",
    COLORS.blue,
    24
  );

  return canvas.render();
}

async function renderHistory(
  username,
  record
) {
  const canvas = createCanvas();

  canvas.heading(
    "Examination History",
    username.slice(0, 30)
  );

  const history =
    record.history.slice(0, 10);

  if (!history.length) {
    canvas.centered(
      "No examination records found.",
      COLORS.blue,
      29
    );

    return canvas.render();
  }

  for (const item of history) {
    canvas.paragraph(
      item.license,
      COLORS.white,
      31
    );

    canvas.status(
      "Result",
      item.passed
        ? "Passed"
        : "Failed",
      item.passed
        ? COLORS.green
        : COLORS.red
    );

    canvas.status(
      "Final Score",
      `${Number(item.score || 0).toFixed(1)}%`
    );

    canvas.status(
      "Date",
      new Date(
        item.completedAt
      ).toLocaleDateString("en-GB")
    );

    if (item.reason) {
      canvas.paragraph(
        item.reason,
        COLORS.yellow,
        24
      );
    }

    canvas.line();
  }

  canvas.centered(
    `Showing ${history.length} most recent examinations`,
    COLORS.blue,
    23
  );

  return canvas.render();
}

async function getMember(interaction) {
  if (!interaction.guild) {
    return null;
  }

  return interaction.guild.members
    .fetch(interaction.user.id)
    .catch(() => interaction.member);
}

async function getMenuPayload(
  interaction
) {
  const guildId = interaction.guildId;
  const userId = interaction.user.id;

  const record = getRecord(
    guildId,
    userId
  );

  const license = getNextLicense(
    record
  );

  if (!license) {
    const buffer = await renderLicenses(
      interaction.user.username,
      record
    );

    return createImagePayload(
      buffer,
      [
        new ActionRowBuilder()
          .addComponents(
            createButton(
              `exam:menu:${userId}:master:practice`,
              "Practice Master Examination",
              ButtonStyle.Primary,
              Boolean(
                getSession(guildId, userId)
              )
            ),
            createButton(
              `exam:menu:${userId}:master:licenses`,
              "Medical Licenses"
            )
          )
      ],
      "medical-licenses.png"
    );
  }

  const member = await getMember(
    interaction
  );

  const eligibility = getEligibility(
    guildId,
    userId,
    member,
    license
  );

  if (getSession(guildId, userId)) {
    eligibility.active = true;
    eligibility.eligible = false;
  }

  const buffer = await renderEligibility(
    interaction.user.username,
    license,
    eligibility
  );

  return createImagePayload(
    buffer,
    getMenuButtons(
      userId,
      license,
      eligibility
    ),
    "examination-eligibility.png"
  );
}

function generatePracticalCases(license) {
  const pool = getDiagnosisPool(
    license
  );

  if (pool.length < license.practical) {
    throw new Error(
      "Not enough practical surgery cases."
    );
  }

  return shuffle(pool)
    .slice(0, license.practical)
    .map(item => item.name);
}

function createSession(
  interaction,
  license,
  practice = false
) {
  return {
    id: randomUUID()
      .replace(/-/g, "")
      .slice(0, 16),

    guildId: interaction.guildId,
    channelId: interaction.channelId,
    userId: interaction.user.id,
    username: interaction.user.username,

    license,
    practice,

    stage: "theory",
    revision: 0,
    questionIndex: 0,

    theoryQuestions:
      generateTheory(license),

    diagnosisQuestions:
      generateDiagnosis(license),

    practicalCases:
      generatePracticalCases(license),

    theoryCorrect: 0,
    diagnosisCorrect: 0,

    practicalIndex: 0,
    practicalSuccessful: 0,
    practicalFailed: 0,

    patient: null,
    deadline: 0,

    startedAt: Date.now(),
    updatedAt: Date.now(),

    message: null,
    messageId: null,

    busy: true,
    finished: false,
    aborted: false,
    abortReason: null,

    answers: [],
    practicalResults: []
  };
}

function saveActiveExamination(session) {
  if (session.practice) return;

  const record = getRecord(
    session.guildId,
    session.userId
  );

  record.activeExam = {
    id: session.id,
    licenseId: session.license.id,
    startedAt: session.startedAt,
    channelId: session.channelId,
    messageId: session.messageId
  };

  saveDatabase();
}

function createPracticalPatient(session) {
  const engine = getEngine();

  const diagnosis =
    session.practicalCases[
      session.practicalIndex
    ];

  const patient = engine.createPatient(
    session.userId,
    session.username,
    session.guildId,
    null,
    null,
    diagnosis
  );

  patient.examination = true;
  patient.trainingExam = true;
  patient.training = false;
  patient.practice = session.practice;
  patient.targetName = "Examination Patient";

  if (patient.diagnosis !== diagnosis) {
    throw new Error(
      "The examination engine did not create the requested diagnosis."
    );
  }

  session.patient = patient;

  session.updatedAt = Date.now();
}

function getPracticalButtons(session) {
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

        const button =
          ButtonBuilder.from(data);

if (tool === "cancel") {
  return new ButtonBuilder()
    .setCustomId(
      `exam:skip:${session.id}:${session.revision}`
    )
    .setLabel("Skip Patient")
    .setStyle(ButtonStyle.Danger);
}

        return button.setCustomId(
          `exam:tool:${session.id}:${session.revision}:${tool}`
        );
      }
    );

    return new ActionRowBuilder()
      .addComponents(components);
  });
}

async function renderPractical(session) {
  const engine = getEngine();

  const surgeryBuffer =
    await engine.renderSurgeryImage(
      session.patient
    );

  const metadata = await sharp(
    surgeryBuffer
  ).metadata();

  const width = metadata.width || 960;

  const titleHeight = 132;

  const title = `
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="${width}"
      height="${titleHeight}"
    >
      <defs>
        <linearGradient
          id="background"
          x1="0%"
          y1="0%"
          x2="0%"
          y2="100%"
        >
          <stop
            offset="0%"
            stop-color="#245F7B"
          />
          <stop
            offset="100%"
            stop-color="#123E58"
          />
        </linearGradient>
      </defs>

      <rect
        width="${width}"
        height="${titleHeight}"
        fill="url(#background)"
      />

      <rect
        x="2"
        y="2"
        width="${width - 4}"
        height="${titleHeight - 4}"
        fill="none"
        stroke="#9DCAD8"
        stroke-width="4"
      />

      <g font-family="GROBOLD, sans-serif">
        <text
          x="25"
          y="40"
          fill="#F5F5ED"
          font-size="32"
        >Stage 3: Practical Examination</text>

        <text
          x="25"
          y="77"
          fill="#BDE5F5"
          font-size="25"
        >${escapeXML(session.license.name)}</text>

        <text
          x="25"
          y="111"
          fill="#F2D58B"
          font-size="24"
        >Patient ${session.practicalIndex + 1}/${session.license.practical}</text>

        <text
          x="${width - 25}"
          y="77"
          text-anchor="end"
          fill="#80EF48"
          font-size="24"
        >Successful: ${session.practicalSuccessful}</text>

        <text
          x="${width - 25}"
          y="111"
          text-anchor="end"
          fill="#FF7777"
          font-size="24"
        >Failed: ${session.practicalFailed}</text>
      </g>
    </svg>
  `;

  return sharp({
    create: {
      width,
      height:
        titleHeight +
        metadata.height,
      channels: 4,
      background: "#123E58"
    }
  })
    .composite([
      {
        input: Buffer.from(title),
        top: 0,
        left: 0
      },
      {
        input: surgeryBuffer,
        top: titleHeight,
        left: 0
      }
    ])
    .png({
      compressionLevel: 6
    })
    .toBuffer();
}

function getStageDuration(session) {
  if (session.stage === "theory") {
    return CONFIG.theoryTime;
  }

  if (session.stage === "diagnosis") {
    return CONFIG.diagnosisTime;
  }

  return CONFIG.practicalTime;
}

function scheduleTimeout(session) {
  clearTimer(session);

  if (
    session.finished ||
    !session.deadline
  ) {
    return;
  }

  const revision = session.revision;

  const delay = Math.max(
    0,
    session.deadline - Date.now()
  );

  const timer = setTimeout(
    async () => {
      try {
        if (
          session.finished ||
          session.revision !== revision
        ) {
          return;
        }

        if (session.busy) {
          scheduleTimeoutRetry(
            session,
            revision
          );

          return;
        }

        session.busy = true;

        try {
          await processTimeout(session);
        } finally {
          session.busy = false;
        }
      } catch (error) {
        console.error(
          "[EXAMINATION TIMEOUT]",
          error
        );

        await handleSessionError(
          session,
          error
        );
      }
    },
    delay
  );

  timers.set(
    session.id,
    timer
  );
}

function scheduleTimeoutRetry(
  session,
  revision
) {
  clearTimer(session);

  const timer = setTimeout(
    () => {
      if (
        session.finished ||
        session.revision !== revision
      ) {
        return;
      }

      scheduleTimeout(session);
    },
    250
  );

  timers.set(
    session.id,
    timer
  );
}

async function updateSessionMessage(
  session,
  payload
) {
  if (!session.message) {
    throw new Error(
      "Examination message is unavailable."
    );
  }

  const updated =
    await session.message.edit(
      payload
    );

  session.message = updated;
  session.messageId = updated.id;
  session.updatedAt = Date.now();

  return updated;
}

async function showCurrentStage(
  session,
  resetDeadline = true
) {
  if (session.finished) return;

  clearTimer(session);

  session.revision++;

  let payload;

  if (
    session.stage === "theory" ||
    session.stage === "diagnosis"
  ) {
    const buffer = await renderQuestion(
      session
    );

    payload = await createImagePayload(
      buffer,
      getQuestionButtons(session),
      "examination-question.png"
    );
  } else if (
    session.stage === "practical"
  ) {
    const buffer = await renderPractical(
      session
    );

    payload = await createImagePayload(
      buffer,
      getPracticalButtons(session),
      "examination-practical.png",
      session.practice
        ? "Practice Examination"
        : "Official Practical Examination"
    );
  } else {
    throw new Error(
      "Invalid examination stage."
    );
  }

  await updateSessionMessage(
    session,
    payload
  );

  if (resetDeadline) {
    session.deadline =
      Date.now() +
      getStageDuration(session);
  }

  scheduleTimeout(session);
}

async function advanceQuestion(
  session,
  selectedAnswer = null
) {
  clearTimer(session);

  const isTheory =
    session.stage === "theory";

  const questions = isTheory
    ? session.theoryQuestions
    : session.diagnosisQuestions;

  const current =
    questions[session.questionIndex];

  if (!current) {
    throw new Error(
      "Invalid examination question."
    );
  }

  const correct =
    selectedAnswer === current.answer;

  session.answers.push({
    stage: session.stage,
    question: current.text,
    selected: selectedAnswer,
    correct,
    timedOut: selectedAnswer === null
  });

  if (correct) {
    if (isTheory) {
      session.theoryCorrect++;
    } else {
      session.diagnosisCorrect++;
    }
  }

  session.questionIndex++;

  if (
    session.questionIndex <
    questions.length
  ) {
    await showCurrentStage(
      session,
      true
    );

    return;
  }

  session.questionIndex = 0;

  if (isTheory) {
    session.stage = "diagnosis";

    await showCurrentStage(
      session,
      true
    );

    return;
  }

  session.stage = "practical";

  createPracticalPatient(
    session
  );

  await showCurrentStage(
    session,
    true
  );
}

async function completePracticalPatient(
  session,
  success,
  reason = null
) {
  clearTimer(session);

  const patient = session.patient;

  if (success) {
    session.practicalSuccessful++;
  } else {
    session.practicalFailed++;
  }

  session.practicalResults.push({
    diagnosis: patient.diagnosis,
    success,
    turns: patient.turns || 0,
    reason: reason || (
      success
        ? "Successfully treated"
        : "Treatment failed"
    )
  });

  session.practicalIndex++;

  if (
    session.practicalIndex >=
    session.license.practical
  ) {
    await finishExamination(
      session
    );

    return;
  }

  createPracticalPatient(
    session
  );

  await showCurrentStage(
    session,
    true
  );
}

async function processTimeout(session) {
  if (session.finished) return;

  if (
    session.stage === "theory" ||
    session.stage === "diagnosis"
  ) {
    await advanceQuestion(
      session,
      null
    );

    return;
  }

  if (
    session.stage === "practical"
  ) {
    await completePracticalPatient(
      session,
      false,
      "Practical examination time expired."
    );
  }
}

function calculateResults(session) {
  const theoryScore =
    session.theoryCorrect /
      session.theoryQuestions.length * 100;

  const diagnosisScore =
    session.diagnosisCorrect /
      session.diagnosisQuestions.length * 100;

  const practicalScore =
    session.practicalSuccessful /
      session.license.practical * 100;

  const finalScore =
    theoryScore * CONFIG.theoryWeight +
    diagnosisScore * CONFIG.diagnosisWeight +
    practicalScore * CONFIG.practicalWeight;

  return {
    theoryScore,
    diagnosisScore,
    practicalScore,
    finalScore,
    passed:
      !session.aborted &&
      finalScore >= session.license.pass
  };
}

function persistExaminationResult(
  session,
  result
) {
  if (session.practice) return;

  const record = getRecord(
    session.guildId,
    session.userId
  );

  if (
    record.history.some(
      item => item.id === session.id
    )
  ) {
    return;
  }

  const previous = JSON.parse(
    JSON.stringify(record)
  );

  const completedAt = Date.now();

  record.activeExam = null;

  record.history.unshift({
    id: session.id,
    license: session.license.name,
    licenseId: session.license.id,
    passed: result.passed,
    score: result.finalScore,
    theoryScore: result.theoryScore,
    diagnosisScore: result.diagnosisScore,
    practicalScore: result.practicalScore,
    theoryCorrect: session.theoryCorrect,
    diagnosisCorrect: session.diagnosisCorrect,
    practicalSuccessful:
      session.practicalSuccessful,
    practicalFailed:
      session.practicalFailed,
    reason: session.abortReason,
    startedAt: session.startedAt,
    completedAt,
    duration:
      completedAt -
      session.startedAt
  });

  record.history =
    record.history.slice(
      0,
      CONFIG.historyLimit
    );

  if (result.passed) {
    record.cooldownUntil = 0;

    if (
      !record.licenses.some(
        item =>
          item.id === session.license.id
      )
    ) {
      record.licenses.push({
        id: session.license.id,
        name: session.license.name,
        score: result.finalScore,
        issuedAt: completedAt,
        certificateId:
          "SURG-" +
          randomUUID()
            .replace(/-/g, "")
            .slice(0, 10)
            .toUpperCase()
      });
    }
  } else {
    record.cooldownUntil =
      completedAt +
      session.license.cooldown;

    record.currentStreak = 0;
  }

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

async function finishExamination(
  session,
  reason = null
) {
  if (session.finished) return;

  clearTimer(session);

  if (reason) {
    session.aborted = true;
    session.abortReason = reason;
  }

  const result = calculateResults(
    session
  );

  persistExaminationResult(
    session,
    result
  );

session.finished = true;
session.stage = "finished";

removeSession(session);

if (!session.aborted) {
  try {
    const task = require("./task.js");

    if (typeof task.recordExamination === "function") {
      await task.recordExamination({
        id: session.id,
        guildId: session.guildId,
        userId: session.userId,
        licenseId: session.license.id,
        licenseName: session.license.name,
        practice: session.practice,
        passed: result.passed,
        score: result.finalScore,
        theoryScore: result.theoryScore,
        diagnosisScore: result.diagnosisScore,
        practicalScore: result.practicalScore,
        startedAt: session.startedAt,
        completedAt: Date.now()
      });
    }
  } catch (error) {
    console.error("[DAILY CHALLENGE EXAMINATION]", error);
  }
}

  try {
    const rendered =
      await renderResults(session);

    const payload =
      await createImagePayload(
        rendered.buffer,
        getResultButtons(session),
        "examination-results.png"
      );

    await updateSessionMessage(
      session,
      payload
    );
  } catch (error) {
    console.error(
      "[EXAMINATION RESULT RENDER]",
      error
    );

    if (session.message) {
      await session.message.edit({
        content:
          `${session.license.name} Examination\n` +
          `Result: ${result.passed ? "Passed" : "Failed"}\n` +
          `Final Score: ${result.finalScore.toFixed(1)}%`,
        embeds: [],
        attachments: [],
        components:
          getResultButtons(session)
      }).catch(() => {});
    }
  }
}

async function handleSessionError(
  session,
  error
) {
  console.error(
    "[EXAMINATION SESSION]",
    error
  );

  if (session.finished) return;

  clearTimer(session);

  session.finished = true;

  removeSession(session);

  if (!session.practice) {
    const record = getRecord(
      session.guildId,
      session.userId
    );

    if (
      record.activeExam?.id ===
      session.id
    ) {
      record.activeExam = null;

      try {
        saveDatabase();
      } catch (databaseError) {
        console.error(
          "[EXAMINATION DATABASE]",
          databaseError
        );
      }
    }
  }

  if (session.message) {
    await session.message.edit({
      content:
        "The examination encountered a technical issue. No examination penalty has been applied. Please try again.",
      embeds: [],
      attachments: [],
      components: []
    }).catch(() => {});
  }
}

async function beginExamination(
  interaction,
  license,
  practice = false,
  existingMessage = false
) {
  const guildId = interaction.guildId;
  const userId = interaction.user.id;
  if (
  require("./task.js").isTaskActive(
    guildId,
    userId
  )
) {
  return interaction.reply({
    content: "You cannot start an examination during an active daily surgery task.",
    ephemeral: true
  });
}
if (
  require("./tournament.js").isTournamentActive(
    guildId,
    userId
  )
) {
  return interaction.reply({
    content: "You cannot start an examination during an active tournament.",
    ephemeral: true
  });
}

if (
  require("./emergency.js").isEmergencyActive(
    guildId,
    userId
  )
) {
  return interaction.reply({
    content: "You cannot start an examination during an active emergency.",
    ephemeral: true
  });
}

if (
  require("./surgery.js").hasActiveSurgery(
    guildId,
    userId
  )
) {
  return interaction.reply({
    content: "You cannot start an examination during an active surgery.",
    ephemeral: true
  });
}
  if (
    getSession(guildId, userId)
  ) {
    return interaction.reply({
      content:
        "You already have an active examination.",
      ephemeral: true
    });
  }

  const record = getRecord(
    guildId,
    userId
  );

  if (!practice) {
    const next = getNextLicense(
      record
    );

    if (
      !next ||
      next.id !== license.id
    ) {
      return interaction.reply({
        content:
          "You must complete your medical licenses in order.",
        ephemeral: true
      });
    }

    const member = await getMember(
      interaction
    );

    const eligibility = getEligibility(
      guildId,
      userId,
      member,
      license
    );

    if (!eligibility.eligible) {
      return interaction.reply({
        content:
          eligibility.cooldown > 0
            ? `Your examination cooldown expires in ${formatTime(eligibility.cooldown)}.`
            : "You have not completed all examination requirements.",
        ephemeral: true
      });
    }
  }

  if (
    getSession(guildId, userId)
  ) {
    return interaction.reply({
      content:
        "You already have an active examination.",
      ephemeral: true
    });
  }
if (
  require("./task.js").isTaskActive(
    guildId,
    userId
  )
) {
  return interaction.reply({
    content: "Complete your active daily surgery task before starting an examination.",
    ephemeral: true
  });
}
  let session;

  try {
    session = createSession(
      interaction,
      license,
      practice
    );

    sessions.set(
      sessionKey(guildId, userId),
      session
    );

    saveActiveExamination(
      session
    );

    if (existingMessage) {
      await interaction.deferUpdate();

      session.message =
        interaction.message;
    } else {
      await interaction.deferReply();

      session.message =
        await interaction.editReply({
          content:
            "Preparing your examination..."
        });
    }

    session.messageId =
      session.message.id;

    saveActiveExamination(
      session
    );

    await showCurrentStage(
      session,
      true
    );
  } catch (error) {
    console.error(
      "[EXAMINATION START]",
      error
    );

    if (session) {
      await handleSessionError(
        session,
        error
      );
    }

    const message =
      "Unable to start the examination. Please contact an administrator if the issue continues.";

    if (
      interaction.deferred ||
      interaction.replied
    ) {
      await interaction.editReply({
        content: message,
        components: []
      }).catch(() => {});
    } else {
      await interaction.reply({
        content: message,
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
    content: "You are currently participating in a tournament. Complete your tournament before starting an examination.",
    ephemeral: true
  });
}

if (
  require("./emergency.js").isEmergencyActive(
    interaction.guildId,
    interaction.user.id
  )
) {
  return interaction.reply({
    content: "Complete your active emergency before starting an examination.",
    ephemeral: true
  });
}

if (
  require("./surgery.js").hasActiveSurgery(
    interaction.guildId,
    interaction.user.id
  )
) {
  return interaction.reply({
    content: "Complete your active surgery before starting an examination.",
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
    content: "Complete your active daily surgery task before starting an examination.",
    ephemeral: true
  });
}
  const record = getRecord(
    interaction.guildId,
    interaction.user.id
  );

  const active = getSession(
    interaction.guildId,
    interaction.user.id
  );

  if (active) {
    const link = active.messageId
      ? `https://discord.com/channels/${active.guildId}/${active.channelId}/${active.messageId}`
      : null;

    return interaction.reply({
      content:
        "You already have an active examination." +
        (
          link
            ? `\nContinue here: ${link}`
            : ""
        ),
      ephemeral: true
    });
  }

  const practice =
    interaction.options.getBoolean("practice") ?? false;

  if (practice) {
    const license =
      getNextLicense(record) ||
      LICENSES[LICENSES.length - 1];

    return beginExamination(
      interaction,
      license,
      true,
      false
    );
  }

  await interaction.deferReply();

  const payload =
    await getMenuPayload(
      interaction
    );

  return interaction.editReply(
    payload
  );
}

async function surgeon(interaction) {
  if (!interaction.guildId) {
    return interaction.reply({
      content:
        "This command can only be used in a server.",
      ephemeral: true
    });
  }

  const user =
    interaction.options.getUser("user") ||
    interaction.user;

  await interaction.deferReply();

  const buffer = await renderSurgeon(
    user.username,
    interaction.guildId,
    user.id
  );

  return interaction.editReply(
    await createImagePayload(
      buffer,
      [],
      "surgeon-profile.png"
    )
  );
}

async function certificate(interaction) {
  try {
    if (!interaction.guildId) {
      return interaction.reply({
        content: "This command can only be used in a server.",
        ephemeral: true
      });
    }

    await interaction.deferReply();

    const user =
      interaction.options.getUser("user") ||
      interaction.user;

    const record = getRecord(
      interaction.guildId,
      user.id
    );

    const buffer = await renderCertificate(
      user.username,
      record
    );

    return await interaction.editReply({
      content: null,
      embeds: [],
      files: [
        new AttachmentBuilder(buffer, {
          name: "medical-certificate.png"
        })
      ]
    });

  } catch (error) {
    console.error("[CERTIFICATE ERROR]", error);

    const payload = {
      content: "Unable to display the medical certificate. Please try again."
    };

    if (interaction.deferred || interaction.replied) {
      return interaction.editReply(payload).catch(console.error);
    }

    return interaction.reply({
      ...payload,
      ephemeral: true
    }).catch(console.error);
  }
}

async function history(interaction) {
  if (!interaction.guildId) {
    return interaction.reply({
      content: "This command can only be used in a server.",
      ephemeral: true
    });
  }

  const user =
    interaction.options.getUser("user") ||
    interaction.user;

  const record = getRecord(
    interaction.guildId,
    user.id
  );

  await interaction.deferReply();

  const buffer = await renderHistory(
    user.username,
    record
  );

  return interaction.editReply(
    await createImagePayload(
      buffer,
      [],
      "examination-history.png"
    )
  );
}
async function leaderboard(interaction) {
  if (!interaction.guildId) {
    return interaction.reply({
      content:
        "This command can only be used in a server.",
      ephemeral: true
    });
  }

  if (!initialized) start();

  await interaction.deferReply();

  const prefix =
    `${interaction.guildId}:`;

  const records =
    Object.entries(database)
      .filter(
        ([key, record]) =>
          key.startsWith(prefix) &&
          record.successful > 0
      )
      .map(
        ([key, record]) => {
          const license =
            getCurrentLicense(record);

          return {
            userId: key.split(":")[1],
            record,
            license,
            rank: license
              ? LICENSES.findIndex(
                  item =>
                    item.id === license.id
                ) + 1
              : 0
          };
        }
      )
      .sort(
        (a, b) =>
          b.rank - a.rank ||
          b.record.successful -
            a.record.successful ||
          a.record.failed -
            b.record.failed
      )
      .slice(0, 10);

  const canvas = createCanvas();

  canvas.heading(
    "Surgeon Leaderboard",
    "Surg-E Medical Academy"
  );

  if (!records.length) {
    canvas.centered(
      "No surgeon records available.",
      COLORS.blue,
      28
    );
  }

  for (
    let i = 0;
    i < records.length;
    i++
  ) {
    const item = records[i];

    const member =
      await interaction.guild.members
        .fetch(item.userId)
        .catch(() => null);

    const username =
      member?.user.username ||
      "Unknown Surgeon";

    const total =
      item.record.successful +
      item.record.failed;

    const rate = total
      ? item.record.successful /
        total * 100
      : 0;

    canvas.paragraph(
      `#${i + 1} ${username.slice(0, 30)}`,
      i === 0
        ? COLORS.yellow
        : COLORS.white,
      32
    );

    canvas.status(
      "Medical License",
      item.license?.name ||
        "Unlicensed",
      item.license
        ? COLORS.green
        : COLORS.blue
    );

    canvas.status(
      "Successful Surgeries",
      String(
        item.record.successful
      ),
      COLORS.green
    );

    canvas.status(
      "Success Rate",
      `${rate.toFixed(1)}%`
    );

    canvas.line();
  }

  const buffer =
    await canvas.render();

  return interaction.editReply(
    await createImagePayload(
      buffer,
      [],
      "surgeon-leaderboard.png"
    )
  );
}

async function handleMenuButton(
  interaction,
  parts
) {
  const userId = parts[2];
  const licenseId = parts[3];
  const action = parts[4];

  if (
    interaction.user.id !== userId
  ) {
    return interaction.reply({
      content:
        "This examination menu belongs to another surgeon.",
      ephemeral: true
    });
  }

  const record = getRecord(
    interaction.guildId,
    userId
  );

  const license = LICENSES.find(
    item => item.id === licenseId
  );

  if (action === "refresh") {
    if (
      getSession(
        interaction.guildId,
        userId
      )
    ) {
      return interaction.reply({
        content:
          "You already have an active examination.",
        ephemeral: true
      });
    }

    await interaction.deferUpdate();

    const payload =
      await getMenuPayload(
        interaction
      );

    return interaction.editReply(
      payload
    );
  }

  if (action === "licenses") {
    await interaction.deferUpdate();

    const buffer =
      await renderLicenses(
        interaction.user.username,
        record
      );

    return interaction.editReply(
      await createImagePayload(
        buffer,
        [
          new ActionRowBuilder()
            .addComponents(
              createButton(
                `exam:menu:${userId}:${licenseId}:refresh`,
                "Return to Academy",
                ButtonStyle.Primary
              )
            )
        ],
        "medical-licenses.png"
      )
    );
  }

  if (!license) {
    return interaction.reply({
      content:
        "This examination is no longer available.",
      ephemeral: true
    });
  }

  if (action === "start") {
    return beginExamination(
      interaction,
      license,
      false,
      true
    );
  }

  if (action === "practice") {
    return beginExamination(
      interaction,
      license,
      true,
      true
    );
  }
}

async function handleAnswerButton(
  session,
  answer
) {
  if (
    session.stage !== "theory" &&
    session.stage !== "diagnosis"
  ) {
    return;
  }

  if (
    !Number.isInteger(answer) ||
    answer < 0 ||
    answer > 3
  ) {
    return;
  }

  await advanceQuestion(
    session,
    answer
  );
}

async function handleToolButton(
  session,
  tool
) {
  if (
    session.stage !== "practical" ||
    !session.patient
  ) {
    return;
  }

  const engine = getEngine();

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
    "mandarin"
  ];

  if (
    !allowedTools.includes(tool)
  ) {
    return;
  }

  if (
    !engine.canUse(
      session.patient,
      tool
    )
  ) {
    return;
  }

  await engine.applyTool(
    session.patient,
    tool
  );

  session.updatedAt = Date.now();

  if (session.patient.finished) {
    await completePracticalPatient(
      session,
      Boolean(
        session.patient.success
      ),
      session.patient.success
        ? "Patient successfully treated."
        : "Patient treatment failed."
    );

    return;
  }

  await showCurrentStage(
    session,
    false
  );
}

async function handleButton(interaction) {
  if (
    !interaction.customId
      .startsWith("exam:")
  ) {
    return false;
  }

  if (!interaction.guildId) {
    return interaction.reply({
      content:
        "Examinations are only available in servers.",
      ephemeral: true
    });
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

  const id = parts[2];

  const revision = Number(
    parts[3]
  );

  const session = Array.from(
    sessions.values()
  ).find(
    item => item.id === id
  );

  if (
    !session ||
    session.finished
  ) {
    await interaction.reply({
      content:
        "This examination has expired or already ended.",
      ephemeral: true
    });

    return true;
  }

  if (
    interaction.user.id !==
    session.userId
  ) {
    await interaction.reply({
      content:
        "Only the examination applicant can use these buttons.",
      ephemeral: true
    });

    return true;
  }

  if (
    interaction.guildId !==
      session.guildId ||
    interaction.message.id !==
      session.messageId
  ) {
    await interaction.reply({
      content:
        "This examination message is no longer valid.",
      ephemeral: true
    });

    return true;
  }

  if (
    revision !== session.revision
  ) {
    await interaction.reply({
      content:
        "This examination question has already been updated.",
      ephemeral: true
    });

    return true;
  }

  if (session.busy) {
    await interaction.reply({
      content:
        "Your previous action is still being processed.",
      ephemeral: true
    });

    return true;
  }

  session.busy = true;

  try {
    await interaction.deferUpdate();

    if (
      Date.now() >=
      session.deadline
    ) {
      await processTimeout(
        session
      );

      return true;
    }

    if (action === "answer") {
      await handleAnswerButton(
        session,
        Number(parts[4])
      );
    } else if (
      action === "tool"
    ) {
      await handleToolButton(
        session,
        parts[4]
      );
    } else if (
      action === "skip" &&
      session.stage === "practical"
    ) {
      await completePracticalPatient(
        session,
        false,
        "Patient skipped by applicant."
      );
    } else if (
      action === "withdraw"
    ) {
      await finishExamination(
        session,
        "Examination withdrawn by applicant."
      );
    }

    return true;
  } catch (error) {
    console.error(
      "[EXAMINATION BUTTON]",
      error
    );

    await handleSessionError(
      session,
      error
    );

    return true;
  } finally {
    session.busy = false;
  }
}

async function handleMessageDelete(message) {
  if (!message?.id) return;

  const session = Array.from(
    sessions.values()
  ).find(
    item =>
      item.messageId === message.id
  );

  if (
    !session ||
    session.finished
  ) {
    return;
  }

  clearTimer(session);

  session.aborted = true;
  session.abortReason =
    "Examination message deleted.";

  const result =
    calculateResults(session);

  try {
    persistExaminationResult(
      session,
      result
    );

    session.finished = true;

    removeSession(session);
  } catch (error) {
    console.error(
      "[EXAMINATION MESSAGE DELETE]",
      error
    );
  }
}

async function handleMessageDeleteBulk(
  messages
) {
  for (
    const message of messages.values()
  ) {
    await handleMessageDelete(
      message
    );
  }
}

function hasLicense(
  guildId,
  userId,
  licenseId
) {
  const record = getRecord(
    guildId,
    userId
  );

  return record.licenses.some(
    item => item.id === licenseId
  );
}

function getSurgeonRank(
  guildId,
  userId
) {
  const record = getRecord(
    guildId,
    userId
  );

  const license = getCurrentLicense(
    record
  );

  return license
    ? license.name
    : "Unlicensed Surgeon";
}

function isExamActive(
  guildId,
  userId
) {
  const session = getSession(
    guildId,
    userId
  );

  return Boolean(
    session &&
    !session.finished
  );
}

module.exports = {
  start,
  execute,
  surgeon,
  certificate,
  history,
  leaderboard,
  handleButton,
  handleMessageDelete,
  handleMessageDeleteBulk,
  recordSurgery,
  getStatistics,
  getSurgeonRank,
  hasLicense,
  isExamActive
};
