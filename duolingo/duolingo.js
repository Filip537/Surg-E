const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder
} = require("discord.js");

const fs = require("fs");
const path = require("path");
const { randomUUID } = require("crypto");

const DATA_FILE = path.join(__dirname, "duolingo_profiles.json");
const activeSessions = new Map();

const COURSES = {
  english: {
    key: "english",
    emoji: "🇬🇧",
    name: "English",
    native: "English",
    words: [
      ["hello", "hello", ""],
      ["thank you", "thank you", ""],
      ["goodbye", "goodbye", ""],
      ["water", "water", ""],
      ["food", "food", ""],
      ["friend", "friend", ""],
      ["house", "house", ""],
      ["book", "book", ""]
    ]
  },
  thai: {
    key: "thai",
    emoji: "🇹🇭",
    name: "Thai",
    native: "ไทย",
    words: [
      ["สวัสดี", "hello", "sawatdee"],
      ["ขอบคุณ", "thank you", "khob khun"],
      ["ลาก่อน", "goodbye", "la gon"],
      ["น้ำ", "water", "nam"],
      ["ข้าว", "rice", "khao"],
      ["เพื่อน", "friend", "phuean"],
      ["บ้าน", "house", "ban"],
      ["หนังสือ", "book", "nang sue"]
    ]
  },
  lao: {
    key: "lao",
    emoji: "🇱🇦",
    name: "Lao",
    native: "ລາວ",
    words: [
      ["ສະບາຍດີ", "hello", "sabaidee"],
      ["ຂອບໃຈ", "thank you", "khop chai"],
      ["ລາກ່ອນ", "goodbye", "la kon"],
      ["ນ້ຳ", "water", "nam"],
      ["ເຂົ້າ", "rice", "khao"],
      ["ໝູ່", "friend", "mu"],
      ["ເຮືອນ", "house", "heuan"],
      ["ປຶ້ມ", "book", "peum"]
    ]
  },
  vietnamese: {
    key: "vietnamese",
    emoji: "🇻🇳",
    name: "Vietnamese",
    native: "Tiếng Việt",
    words: [
      ["xin chào", "hello", ""],
      ["cảm ơn", "thank you", ""],
      ["tạm biệt", "goodbye", ""],
      ["nước", "water", ""],
      ["cơm", "rice", ""],
      ["bạn", "friend", ""],
      ["nhà", "house", ""],
      ["sách", "book", ""]
    ]
  },
  japanese: {
    key: "japanese",
    emoji: "🇯🇵",
    name: "Japanese",
    native: "日本語",
    words: [
      ["こんにちは", "hello", "konnichiwa"],
      ["ありがとう", "thank you", "arigatou"],
      ["さようなら", "goodbye", "sayounara"],
      ["みず", "water", "mizu"],
      ["ごはん", "rice", "gohan"],
      ["ともだち", "friend", "tomodachi"],
      ["いえ", "house", "ie"],
      ["ほん", "book", "hon"]
    ]
  },
  korean: {
    key: "korean",
    emoji: "🇰🇷",
    name: "Korean",
    native: "한국어",
    words: [
      ["안녕하세요", "hello", "annyeonghaseyo"],
      ["감사합니다", "thank you", "gamsahamnida"],
      ["안녕히 가세요", "goodbye", "annyeonghi gaseyo"],
      ["물", "water", "mul"],
      ["밥", "rice", "bap"],
      ["친구", "friend", "chingu"],
      ["집", "house", "jip"],
      ["책", "book", "chaek"]
    ]
  },
  chinese: {
    key: "chinese",
    emoji: "🇨🇳",
    name: "Chinese",
    native: "中文",
    words: [
      ["你好", "hello", "ni hao"],
      ["谢谢", "thank you", "xie xie"],
      ["再见", "goodbye", "zai jian"],
      ["水", "water", "shui"],
      ["米饭", "rice", "mi fan"],
      ["朋友", "friend", "peng you"],
      ["房子", "house", "fang zi"],
      ["书", "book", "shu"]
    ]
  },
  french: {
    key: "french",
    emoji: "🇫🇷",
    name: "French",
    native: "Français",
    words: [
      ["bonjour", "hello", ""],
      ["merci", "thank you", ""],
      ["au revoir", "goodbye", ""],
      ["eau", "water", ""],
      ["riz", "rice", ""],
      ["ami", "friend", ""],
      ["maison", "house", ""],
      ["livre", "book", ""]
    ]
  },
  spanish: {
    key: "spanish",
    emoji: "🇪🇸",
    name: "Spanish",
    native: "Español",
    words: [
      ["hola", "hello", ""],
      ["gracias", "thank you", ""],
      ["adiós", "goodbye", ""],
      ["agua", "water", ""],
      ["arroz", "rice", ""],
      ["amigo", "friend", ""],
      ["casa", "house", ""],
      ["libro", "book", ""]
    ]
  },
  german: {
    key: "german",
    emoji: "🇩🇪",
    name: "German",
    native: "Deutsch",
    words: [
      ["hallo", "hello", ""],
      ["danke", "thank you", ""],
      ["tschüss", "goodbye", ""],
      ["wasser", "water", ""],
      ["reis", "rice", ""],
      ["freund", "friend", ""],
      ["haus", "house", ""],
      ["buch", "book", ""]
    ]
  },
  italian: {
    key: "italian",
    emoji: "🇮🇹",
    name: "Italian",
    native: "Italiano",
    words: [
      ["ciao", "hello", ""],
      ["grazie", "thank you", ""],
      ["arrivederci", "goodbye", ""],
      ["acqua", "water", ""],
      ["riso", "rice", ""],
      ["amico", "friend", ""],
      ["casa", "house", ""],
      ["libro", "book", ""]
    ]
  },
  portuguese: {
    key: "portuguese",
    emoji: "🇵🇹",
    name: "Portuguese",
    native: "Português",
    words: [
      ["olá", "hello", ""],
      ["obrigado", "thank you", ""],
      ["adeus", "goodbye", ""],
      ["água", "water", ""],
      ["arroz", "rice", ""],
      ["amigo", "friend", ""],
      ["casa", "house", ""],
      ["livro", "book", ""]
    ]
  },
  indonesian: {
    key: "indonesian",
    emoji: "🇮🇩",
    name: "Indonesian",
    native: "Bahasa Indonesia",
    words: [
      ["halo", "hello", ""],
      ["terima kasih", "thank you", ""],
      ["selamat tinggal", "goodbye", ""],
      ["air", "water", ""],
      ["nasi", "rice", ""],
      ["teman", "friend", ""],
      ["rumah", "house", ""],
      ["buku", "book", ""]
    ]
  },
  malay: {
    key: "malay",
    emoji: "🇲🇾",
    name: "Malay",
    native: "Bahasa Melayu",
    words: [
      ["helo", "hello", ""],
      ["terima kasih", "thank you", ""],
      ["selamat tinggal", "goodbye", ""],
      ["air", "water", ""],
      ["nasi", "rice", ""],
      ["kawan", "friend", ""],
      ["rumah", "house", ""],
      ["buku", "book", ""]
    ]
  },
  tagalog: {
    key: "tagalog",
    emoji: "🇵🇭",
    name: "Tagalog",
    native: "Filipino",
    words: [
      ["kumusta", "hello", ""],
      ["salamat", "thank you", ""],
      ["paalam", "goodbye", ""],
      ["tubig", "water", ""],
      ["kanin", "rice", ""],
      ["kaibigan", "friend", ""],
      ["bahay", "house", ""],
      ["aklat", "book", ""]
    ]
  },
  arabic: {
    key: "arabic",
    emoji: "🇸🇦",
    name: "Arabic",
    native: "العربية",
    words: [
      ["مرحبا", "hello", "marhaban"],
      ["شكرا", "thank you", "shukran"],
      ["مع السلامة", "goodbye", "ma'a salama"],
      ["ماء", "water", "maa"],
      ["أرز", "rice", "aruzz"],
      ["صديق", "friend", "sadiq"],
      ["بيت", "house", "bayt"],
      ["كتاب", "book", "kitab"]
    ]
  },
  hindi: {
    key: "hindi",
    emoji: "🇮🇳",
    name: "Hindi",
    native: "हिन्दी",
    words: [
      ["नमस्ते", "hello", "namaste"],
      ["धन्यवाद", "thank you", "dhanyavaad"],
      ["अलविदा", "goodbye", "alvida"],
      ["पानी", "water", "pani"],
      ["चावल", "rice", "chawal"],
      ["दोस्त", "friend", "dost"],
      ["घर", "house", "ghar"],
      ["किताब", "book", "kitaab"]
    ]
  },
  russian: {
    key: "russian",
    emoji: "🇷🇺",
    name: "Russian",
    native: "Русский",
    words: [
      ["привет", "hello", "privet"],
      ["спасибо", "thank you", "spasibo"],
      ["пока", "goodbye", "poka"],
      ["вода", "water", "voda"],
      ["рис", "rice", "ris"],
      ["друг", "friend", "drug"],
      ["дом", "house", "dom"],
      ["книга", "book", "kniga"]
    ]
  },
  turkish: {
    key: "turkish",
    emoji: "🇹🇷",
    name: "Turkish",
    native: "Türkçe",
    words: [
      ["merhaba", "hello", ""],
      ["teşekkürler", "thank you", ""],
      ["güle güle", "goodbye", ""],
      ["su", "water", ""],
      ["pirinç", "rice", ""],
      ["arkadaş", "friend", ""],
      ["ev", "house", ""],
      ["kitap", "book", ""]
    ]
  },
  dutch: {
    key: "dutch",
    emoji: "🇳🇱",
    name: "Dutch",
    native: "Nederlands",
    words: [
      ["hallo", "hello", ""],
      ["dank je", "thank you", ""],
      ["doei", "goodbye", ""],
      ["water", "water", ""],
      ["rijst", "rice", ""],
      ["vriend", "friend", ""],
      ["huis", "house", ""],
      ["boek", "book", ""]
    ]
  }
};

function ensureDataFile() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify({}, null, 2));
  }
}

function loadProfiles() {
  ensureDataFile();

  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  } catch {
    return {};
  }
}

function saveProfiles(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function dayDiff(a, b) {
  const first = new Date(`${a}T00:00:00Z`);
  const second = new Date(`${b}T00:00:00Z`);
  return Math.round((second - first) / 86400000);
}

function getDisplayName(interaction) {
  return (
    interaction.member?.displayName ||
    interaction.user.globalName ||
    interaction.user.username
  );
}

function getProfile(userId) {
  const all = loadProfiles();

  if (!all[userId]) {
    all[userId] = {
      userId,
      createdAt: Date.now(),
      selectedLanguage: "english",
      xp: 0,
      gems: 0,
      hearts: 5,
      maxHearts: 5,
      totalLessons: 0,
      perfectLessons: 0,
      totalCorrect: 0,
      totalQuestions: 0,
      practiceSessions: 0,
      rewards: {
        streakFreezes: 1,
        chests: 0,
        badges: []
      },
      streak: {
        enabled: false,
        current: 0,
        best: 0,
        lastStudy: null
      },
      languages: {}
    };

    saveProfiles(all);
  }

  const profile = all[userId];

  if (!profile.languages[profile.selectedLanguage]) {
    profile.languages[profile.selectedLanguage] = {
      completedLessons: 0,
      xp: 0,
      level: 1
    };
    saveProfiles(all);
  }

  return profile;
}

function updateProfile(userId, updater) {
  const all = loadProfiles();
  const base = all[userId] || getProfile(userId);
  updater(base);
  all[userId] = base;
  saveProfiles(all);
  return base;
}

function ensureLanguageProgress(profile, key) {
  if (!profile.languages[key]) {
    profile.languages[key] = {
      completedLessons: 0,
      xp: 0,
      level: 1
    };
  }
}

function sample(array, count) {
  const copy = [...array];
  const picked = [];

  while (copy.length && picked.length < count) {
    const index = Math.floor(Math.random() * copy.length);
    picked.push(copy.splice(index, 1)[0]);
  }

  return picked;
}

function shuffle(array) {
  const copy = [...array];

  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }

  return copy;
}

function makeQuestion(course, pool) {
  const picked = pool[Math.floor(Math.random() * pool.length)];
  const wrongChoices = sample(
    pool.filter(entry => entry[1] !== picked[1]),
    3
  ).map(entry => entry[1]);

  const choices = shuffle([picked[1], ...wrongChoices]);

  return {
    prompt: picked[0],
    answer: picked[1],
    romanized: picked[2] || "",
    choices
  };
}

function createSession(userId, langKey, practice = false) {
  const course = COURSES[langKey] || COURSES.english;
  const questions = Array.from({ length: 5 }, () =>
    makeQuestion(course, course.words)
  );

  const session = {
    id: randomUUID(),
    userId,
    langKey: course.key,
    practice,
    index: 0,
    questions,
    correct: 0,
    wrong: 0
  };

  activeSessions.set(session.id, session);
  return session;
}

function heartBar(profile) {
  return "❤️".repeat(Math.max(0, profile.hearts)) + "🤍".repeat(Math.max(0, profile.maxHearts - profile.hearts));
}

function levelFromXp(xp) {
  return Math.max(1, Math.floor(xp / 100) + 1);
}

function applyStudyStreak(profile) {
  if (!profile.streak.enabled) {
    return "Streak mode is off, so no pressure today 😌";
  }

  const today = todayKey();

  if (!profile.streak.lastStudy) {
    profile.streak.current = 1;
    profile.streak.best = Math.max(profile.streak.best, profile.streak.current);
    profile.streak.lastStudy = today;
    return "Nice, streak started 🔥";
  }

  if (profile.streak.lastStudy === today) {
    return `Streak safe — you're already checked in today 🔥`;
  }

  const diff = dayDiff(profile.streak.lastStudy, today);

  if (diff === 1) {
    profile.streak.current += 1;
    profile.streak.best = Math.max(profile.streak.best, profile.streak.current);
    profile.streak.lastStudy = today;
    return `Streak kept — ${profile.streak.current} day${profile.streak.current === 1 ? "" : "s"} 🔥`;
  }

  if (diff === 2 && profile.rewards.streakFreezes > 0) {
    profile.rewards.streakFreezes -= 1;
    profile.streak.current += 1;
    profile.streak.best = Math.max(profile.streak.best, profile.streak.current);
    profile.streak.lastStudy = today;
    return `A streak freeze saved you 🧊 Now you're at ${profile.streak.current} days`;
  }

  profile.streak.current = 1;
  profile.streak.best = Math.max(profile.streak.best, profile.streak.current);
  profile.streak.lastStudy = today;
  return "Fresh start — new streak begins today 🌱";
}

function buildDashboard(interaction, profile) {
  const course = COURSES[profile.selectedLanguage] || COURSES.english;
  ensureLanguageProgress(profile, course.key);

  const courseProgress = profile.languages[course.key];
  const xpForNext = courseProgress.level * 100;
  const inLevelXp = courseProgress.xp % 100;

  return {
    embeds: [
      new EmbedBuilder()
        .setColor(0x58CC02)
        .setTitle("GrowLingo")
        .setThumbnail(interaction.client.user.displayAvatarURL())
        .setDescription([
          `Hey **${getDisplayName(interaction)}** 👋`,
          "",
          `${course.emoji} **Current course:** ${course.name} (${course.native})`,
          `📚 **Lesson level:** ${courseProgress.level}`,
          `✨ **Course XP:** ${courseProgress.xp}`,
          `💎 **Gems:** ${profile.gems}`,
          `❤️ **Hearts:** ${heartBar(profile)}`,
          `🔥 **Streak:** ${profile.streak.enabled ? `${profile.streak.current} day${profile.streak.current === 1 ? "" : "s"}` : "Optional mode is off"}`,
          `🧊 **Streak freezes:** ${profile.rewards.streakFreezes}`,
          `🎁 **Chests:** ${profile.rewards.chests}`,
          "",
          `**This course**`,
          `• Completed lessons: ${courseProgress.completedLessons}`,
          `• Progress to next level: ${inLevelXp}/${xpForNext > 0 ? 100 : 100}`,
          "",
          `Little by little is fine. Just keep going 📖`
        ].join("\n"))
        .setFooter({
          text: "GrowBuddy • GrowLingo"
        })
    ],
    components: [
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId("duo:continue")
          .setLabel("Continue")
          .setEmoji("▶️")
          .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
          .setCustomId("duo:practice")
          .setLabel("Practice")
          .setEmoji("📝")
          .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
          .setCustomId("duo:languages")
          .setLabel("Languages")
          .setEmoji("🌍")
          .setStyle(ButtonStyle.Secondary)
      ),
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId("duo:streak")
          .setLabel(profile.streak.enabled ? "Streak: On" : "Streak: Off")
          .setEmoji(profile.streak.enabled ? "🔥" : "🌙")
          .setStyle(profile.streak.enabled ? ButtonStyle.Success : ButtonStyle.Secondary),
        new ButtonBuilder()
          .setCustomId("duo:claim")
          .setLabel("Claim Tiny Gift")
          .setEmoji("🎁")
          .setStyle(ButtonStyle.Secondary)
      )
    ]
  };
}

function buildLanguagePicker(profile) {
  const options = Object.values(COURSES).slice(0, 20).map(course => ({
    label: course.name,
    description: `${course.native} course`,
    value: course.key,
    emoji: course.emoji
  }));

  return {
    embeds: [
      new EmbedBuilder()
        .setColor(0x1CB0F6)
        .setTitle("Pick a language")
        .setDescription("Choose the course you want to focus on right now 🌍")
    ],
    components: [
      new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId("duo:langselect")
          .setPlaceholder("Choose a language")
          .addOptions(options)
      ),
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId("duo:back")
          .setLabel("Back")
          .setEmoji("⬅️")
          .setStyle(ButtonStyle.Secondary)
      )
    ]
  };
}

function buildQuestion(interaction, profile, session) {
  const course = COURSES[session.langKey] || COURSES.english;
  const question = session.questions[session.index];

  const buttons = question.choices.map((choice, index) =>
    new ButtonBuilder()
      .setCustomId(`duo:answer:${session.id}:${index}`)
      .setLabel(choice)
      .setStyle(ButtonStyle.Secondary)
  );

  return {
    embeds: [
      new EmbedBuilder()
        .setColor(session.practice ? 0x1CB0F6 : 0x58CC02)
        .setTitle(`${course.emoji} ${course.name}`)
        .setThumbnail(interaction.client.user.displayAvatarURL())
        .setDescription([
          `**Question ${session.index + 1}/5** ${session.practice ? "• Practice mode" : ""}`,
          "",
          `What does this mean?`,
          "",
          `## ${question.prompt}`,
          question.romanized ? `*${question.romanized}*` : "",
          "",
          `❤️ ${heartBar(profile)}`
        ].filter(Boolean).join("\n"))
        .setFooter({
          text: "Pick the best answer"
        })
    ],
    components: [
      new ActionRowBuilder().addComponents(buttons.slice(0, 2)),
      new ActionRowBuilder().addComponents(buttons.slice(2, 4)),
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId("duo:back")
          .setLabel("Dashboard")
          .setEmoji("🏠")
          .setStyle(ButtonStyle.Secondary)
      )
    ]
  };
}

function buildSummary(interaction, profile, course, session, rewards, streakText, lessonEndedEarly = false) {
  return {
    embeds: [
      new EmbedBuilder()
        .setColor(0xFFC800)
        .setTitle(lessonEndedEarly ? "Lesson ended" : "Lesson complete")
        .setThumbnail(interaction.client.user.displayAvatarURL())
        .setDescription([
          `${course.emoji} **${course.name}**`,
          "",
          `**${getDisplayName(interaction)}**, here's how you did:`,
          "",
          `✅ Correct: **${session.correct}/5**`,
          `❌ Wrong: **${session.wrong}**`,
          `✨ XP earned: **+${rewards.xp}**`,
          `💎 Gems earned: **+${rewards.gems}**`,
          rewards.chest ? `🎁 Chest earned: **+1**` : null,
          rewards.freeze ? `🧊 Streak Freeze earned: **+1**` : null,
          "",
          streakText,
          "",
          lessonEndedEarly
            ? "No worries, just come back stronger next round 💪"
            : session.correct === 5
              ? "Perfect run. That was clean 👏"
              : "Nice work. Bit by bit, you're getting there 📚"
        ].filter(Boolean).join("\n"))
        .setFooter({
          text: "GrowBuddy • GrowLingo"
        })
    ],
    components: [
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId("duo:continue")
          .setLabel("Another Lesson")
          .setEmoji("▶️")
          .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
          .setCustomId("duo:practice")
          .setLabel("Practice")
          .setEmoji("📝")
          .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
          .setCustomId("duo:back")
          .setLabel("Dashboard")
          .setEmoji("🏠")
          .setStyle(ButtonStyle.Secondary)
      )
    ]
  };
}

function calculateRewards(session) {
  const baseXp = session.practice ? 10 : 20;
  const baseGems = session.practice ? 3 : 8;

  const xp = baseXp + session.correct * (session.practice ? 2 : 5);
  const gems = baseGems + session.correct * 2;
  const chest = !session.practice && session.correct === 5;
  const freeze = !session.practice && session.correct === 5 && Math.random() < 0.15;

  return { xp, gems, chest, freeze };
}

async function execute(interaction) {
  const profile = getProfile(interaction.user.id);
  const payload = buildDashboard(interaction, profile);

  if (interaction.deferred || interaction.replied) {
    return interaction.editReply(payload);
  }

  return interaction.reply(payload);
}

async function handleButton(interaction) {
  if (!interaction.customId.startsWith("duo:")) return;

  const profile = getProfile(interaction.user.id);
  const [prefix, action, sessionId, answerIndex] = interaction.customId.split(":");

  if (prefix !== "duo") return;

  if (action === "back") {
    return interaction.update(buildDashboard(interaction, profile));
  }

  if (action === "languages") {
    return interaction.update(buildLanguagePicker(profile));
  }

  if (action === "streak") {
    const updated = updateProfile(interaction.user.id, user => {
      user.streak.enabled = !user.streak.enabled;
    });

    return interaction.update(buildDashboard(interaction, updated));
  }

  if (action === "claim") {
    const today = todayKey();
    const updated = updateProfile(interaction.user.id, user => {
      if (user.lastGiftClaim === today) return;
      user.lastGiftClaim = today;
      user.gems += 5;
      if (Math.random() < 0.2) {
        user.rewards.streakFreezes += 1;
      }
    });

    if (updated.lastGiftClaim !== today) {
      return interaction.reply({
        content: "You've already claimed today's tiny gift 🎁",
        ephemeral: true
      });
    }

    return interaction.update(buildDashboard(interaction, updated));
  }

  if (action === "continue" || action === "practice") {
    if (action === "continue" && profile.hearts <= 0) {
      return interaction.reply({
        content: "You're out of hearts right now. Try practice mode for a bit 🫶",
        ephemeral: true
      });
    }

    const session = createSession(
      interaction.user.id,
      profile.selectedLanguage,
      action === "practice"
    );

    return interaction.update(buildQuestion(interaction, profile, session));
  }

  if (action === "answer") {
    const session = activeSessions.get(sessionId);

    if (!session) {
      return interaction.reply({
        content: "That lesson expired. Start a fresh one.",
        ephemeral: true
      });
    }

    if (session.userId !== interaction.user.id) {
      return interaction.reply({
        content: "That lesson belongs to someone else 😅",
        ephemeral: true
      });
    }

    const question = session.questions[session.index];
    const choice = question.choices[Number(answerIndex)];
    const correct = choice === question.answer;

    let updatedProfile = updateProfile(interaction.user.id, user => {
      ensureLanguageProgress(user, session.langKey);

      user.totalQuestions += 1;

      if (correct) {
        session.correct += 1;
        user.totalCorrect += 1;
      } else {
        session.wrong += 1;

        if (!session.practice) {
          user.hearts = Math.max(0, user.hearts - 1);
        }
      }
    });

    if (!correct && !session.practice && updatedProfile.hearts <= 0) {
      const course = COURSES[session.langKey] || COURSES.english;
      activeSessions.delete(session.id);

      const rewards = calculateRewards(session);
      const streakText = "You ran out of hearts, but your progress still counts 💛";

      updatedProfile = updateProfile(interaction.user.id, user => {
        ensureLanguageProgress(user, session.langKey);

        user.xp += rewards.xp;
        user.gems += rewards.gems;
        user.totalLessons += 1;
        user.languages[session.langKey].completedLessons += 1;
        user.languages[session.langKey].xp += rewards.xp;
        user.languages[session.langKey].level = levelFromXp(user.languages[session.langKey].xp);
      });

      return interaction.update(
        buildSummary(interaction, updatedProfile, course, session, rewards, streakText, true)
      );
    }

    session.index += 1;

    if (session.index >= session.questions.length) {
      const course = COURSES[session.langKey] || COURSES.english;
      const rewards = calculateRewards(session);

      updatedProfile = updateProfile(interaction.user.id, user => {
        ensureLanguageProgress(user, session.langKey);

        user.xp += rewards.xp;
        user.gems += rewards.gems;
        user.totalLessons += 1;

        if (session.practice) {
          user.practiceSessions += 1;
          user.hearts = Math.min(user.maxHearts, user.hearts + 1);
        }

        if (session.correct === 5) {
          user.perfectLessons += 1;
        }

        if (rewards.chest) {
          user.rewards.chests += 1;
        }

        if (rewards.freeze) {
          user.rewards.streakFreezes += 1;
        }

        user.languages[session.langKey].completedLessons += 1;
        user.languages[session.langKey].xp += rewards.xp;
        user.languages[session.langKey].level = levelFromXp(user.languages[session.langKey].xp);

        if (!session.practice) {
          user.hearts = Math.min(user.maxHearts, user.hearts);
        }
      });

      const streakText = updateProfile(interaction.user.id, user => applyStudyStreak(user)).streak
        ? applyStudyStreak(getProfile(interaction.user.id))
        : "Nice work";

      activeSessions.delete(session.id);

      return interaction.update(
        buildSummary(interaction, getProfile(interaction.user.id), course, session, rewards, streakText, false)
      );
    }

    return interaction.update(buildQuestion(interaction, getProfile(interaction.user.id), session));
  }
}

async function handleSelectMenu(interaction) {
  if (interaction.customId !== "duo:langselect") return;

  const value = interaction.values[0];

  if (!COURSES[value]) {
    return interaction.reply({
      content: "That language isn't available yet.",
      ephemeral: true
    });
  }

  const profile = updateProfile(interaction.user.id, user => {
    user.selectedLanguage = value;
    ensureLanguageProgress(user, value);
  });

  return interaction.update(buildDashboard(interaction, profile));
}

module.exports = {
  execute,
  handleButton,
  handleSelectMenu
};
