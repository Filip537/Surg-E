const {
  EmbedBuilder,
  AttachmentBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  ChannelSelectMenuBuilder,
  ChannelType,
  PermissionFlagsBits
} = require("discord.js");

const fs = require("fs");
const path = require("path");
const { randomUUID } = require("crypto");

const DATABASE_FILE = path.join(
  __dirname,
  "events.json"
);

const CONFIG = {
  setupTimeout: 10 * 60 * 1000,
  sessionTimeout: 15 * 60 * 1000,
  cleanupInterval: 30 * 1000,
  taskCount: 3
};

const COLORS = {
  green: 0x80EF48,
  blue: 0x245F7B,
  red: 0xFF7777,
  yellow: 0xF2D58B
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
  "Fatty-Liver"
];

const EVENT_TYPES = {
  surg: {
    name: "Surgery Event",
    description: "Complete three sequential surgery challenges."
  }
};

const setups = new Map();
const sessions = new Map();
const pending = new Set();

let client = null;
let cleanupTimer = null;
let database = {
  events: {}
};

function getEngine() {
  return require("./surgery.js").examEngine;
}

function makeId() {
  return randomUUID().replace(/-/g, "").slice(0, 16);
}

function normalize(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function pick(items) {
  if (!items.length) return null;

  return items[
    Math.floor(Math.random() * items.length)
  ];
}

function sessionKey(guildId, userId) {
  return `${guildId}:${userId}`;
}

function isAdministrator(member) {
  return Boolean(
    member?.permissions?.has(
      PermissionFlagsBits.Administrator
    )
  );
}

function loadDatabase() {
  if (!fs.existsSync(DATABASE_FILE)) {
    database = {
      events: {}
    };

    return;
  }

  const data = JSON.parse(
    fs.readFileSync(DATABASE_FILE, "utf8")
  );

  if (
    !data ||
    typeof data !== "object" ||
    !data.events ||
    typeof data.events !== "object"
  ) {
    throw new Error("Invalid event database.");
  }

  database = data;
}

function saveDatabase() {
  const temporaryFile =
    DATABASE_FILE + ".tmp";

  fs.writeFileSync(
    temporaryFile,
    JSON.stringify(database, null, 2),
    "utf8"
  );

  fs.renameSync(
    temporaryFile,
    DATABASE_FILE
  );
}

function getEvent(guildId) {
  return database.events[guildId] || null;
}

function getActiveEvent(guildId) {
  const event = getEvent(guildId);

  return event?.active
    ? event
    : null;
}

function getProgress(guildId, userId) {
  const event = getActiveEvent(guildId);

  if (!event) return null;

  if (!event.participants[userId]) {
    event.participants[userId] = {
      userId,
      currentTask: 0,
      completed: false,
      joinedAt: Date.now(),
      completedAt: null,
      tasks: event.tasks.map(task => ({
        id: task.id,
        diagnosis: task.diagnosis,
        completed: false,
        attempts: 0,
        completedAt: null
      }))
    };

    saveDatabase();
  }

  return event.participants[userId];
}

function getExistingProgress(
  guildId,
  userId
) {
  return getActiveEvent(guildId)
    ?.participants?.[userId] || null;
}

function getDiagnosisPool(names) {
  const engine = getEngine();

  const allowed = new Set(
    names.map(normalize)
  );

  return engine.diagnoses.filter(
    diagnosis =>
      allowed.has(
        normalize(diagnosis.name)
      )
  );
}

function getCustomPool() {
  const engine = getEngine();

  const standard = new Set(
    [
      ...NORMAL_DIAGNOSES,
      ...HARD_DIAGNOSES
    ].map(normalize)
  );

  return engine.diagnoses.filter(
    diagnosis =>
      !standard.has(
        normalize(diagnosis.name)
      ) &&
      (
        diagnosis.custom === true ||
        diagnosis.isCustom === true ||
        diagnosis.difficulty >= 3
      )
  );
}

function generateTasks() {
  const engine = getEngine();

  const normalPool =
    getDiagnosisPool(NORMAL_DIAGNOSES);

  const hardPool =
    getDiagnosisPool(HARD_DIAGNOSES);

  const customPool =
    getCustomPool();

  const fallback =
    engine.diagnoses.filter(
      diagnosis => diagnosis.name
    );

  const first =
    pick(normalPool) ||
    pick(fallback);

  const second =
    pick(
      hardPool.filter(
        diagnosis =>
          diagnosis.name !== first?.name
      )
    ) ||
    pick(
      fallback.filter(
        diagnosis =>
          diagnosis.name !== first?.name
      )
    );

  const third =
    pick(
      customPool.filter(
        diagnosis =>
          diagnosis.name !== first?.name &&
          diagnosis.name !== second?.name
      )
    ) ||
    pick(
      fallback.filter(
        diagnosis =>
          diagnosis.name !== first?.name &&
          diagnosis.name !== second?.name
      )
    );

  if (!first || !second || !third) {
    throw new Error(
      "Not enough surgery diagnoses available."
    );
  }

  return [
    {
      id: 1,
      title: "Task 1",
      difficulty: "Normal",
      diagnosis: first.name
    },
    {
      id: 2,
      title: "Task 2",
      difficulty: "Hard",
      diagnosis: second.name
    },
    {
      id: 3,
      title: "Task 3",
      difficulty: "Custom",
      diagnosis: third.name
    }
  ];
}

function createButton(
  customId,
  label,
  style = ButtonStyle.Secondary,
  disabled = false
) {
  return new ButtonBuilder()
    .setCustomId(customId)
    .setLabel(label)
    .setStyle(style)
    .setDisabled(disabled);
}

function createEmbed(
  title,
  description,
  color = COLORS.green
) {
  const embed = new EmbedBuilder()
    .setColor(color)
    .setTitle(title)
    .setDescription(description)
    .setFooter({
      text: "GrowBuddy • For entertainment purposes only"
    })
    .setTimestamp();

  if (client?.user) {
    embed.setThumbnail(
      client.user.displayAvatarURL({
        size: 256
      })
    );
  }

  return embed;
}

function buildSetupPayload(setup) {
  const embed = createEmbed(
    "Event Setup",
    "Configure your event using the selectors below.\n\n" +
    `**Event Type:** ${
      setup.type
        ? EVENT_TYPES[setup.type].name
        : "Not selected"
    }\n` +
    `**Hosting Channel:** ${
      setup.channelId
        ? `<#${setup.channelId}>`
        : "Not selected"
    }\n\n` +
    "**Host:** " +
    `<@${setup.ownerId}>\n\n` +
    "Once configured, press **Start Event**.",
    COLORS.blue
  );

  const typeSelector =
    new StringSelectMenuBuilder()
      .setCustomId(
        `task:setup:type:${setup.id}`
      )
      .setPlaceholder("Select event type")
      .addOptions(
        Object.entries(EVENT_TYPES).map(
          ([value, data]) => ({
            label: data.name,
            description: data.description,
            value,
            default: setup.type === value
          })
        )
      );

  const channelSelector =
    new ChannelSelectMenuBuilder()
      .setCustomId(
        `task:setup:channel:${setup.id}`
      )
      .setPlaceholder("Select hosting channel")
      .setChannelTypes(
        ChannelType.GuildText,
        ChannelType.GuildAnnouncement
      )
      .setMinValues(1)
      .setMaxValues(1);

  if (setup.channelId) {
    channelSelector.setDefaultChannels(
      setup.channelId
    );
  }

  const controls =
    new ActionRowBuilder()
      .addComponents(
        createButton(
          `task:setup:start:${setup.id}`,
          "Start Event",
          ButtonStyle.Success,
          !setup.type ||
          !setup.channelId ||
          setup.busy
        ),
        createButton(
          `task:setup:cancel:${setup.id}`,
          "Cancel",
          ButtonStyle.Danger,
          setup.busy
        )
      );

  return {
    embeds: [embed],
    components: [
      new ActionRowBuilder()
        .addComponents(typeSelector),

      new ActionRowBuilder()
        .addComponents(channelSelector),

      controls
    ],
    allowedMentions: {
      parse: []
    }
  };
}

async function openSetup(message) {
  if (!message.guild) return;

  if (!isAdministrator(message.member)) {
    return message.reply({
      content:
        "Only administrators can host events.",
      allowedMentions: {
        repliedUser: false
      }
    });
  }

  if (getActiveEvent(message.guild.id)) {
    return message.reply({
      content:
        "An event is already active in this server. " +
        "Use `!endevent` before hosting another event.",
      allowedMentions: {
        repliedUser: false
      }
    });
  }

  for (const [id, setup] of setups) {
    if (
      setup.guildId === message.guild.id &&
      setup.ownerId === message.author.id
    ) {
      setups.delete(id);

      if (setup.message) {
        await setup.message.edit({
          components: []
        }).catch(() => {});
      }
    }
  }

  const setup = {
    id: makeId(),
    guildId: message.guild.id,
    ownerId: message.author.id,
    type: null,
    channelId: null,
    createdAt: Date.now(),
    busy: false,
    message: null
  };

  setups.set(setup.id, setup);

  try {
    setup.message = await message.reply(
      buildSetupPayload(setup)
    );
  } catch (error) {
    setups.delete(setup.id);
    throw error;
  }
}

function buildEventPanel(event) {
  const description = [
    "Welcome to the Surgery Event!",
    "",
    "Complete all three surgery challenges in order.",
    "",
    ...event.tasks.map(task =>
      `**${task.title} — ${task.difficulty}**\n` +
      `${task.diagnosis}\n`
    ),
    "**Event Information**",
    `Hosted by: <@${event.hostId}>`,
    `Participants: ${Object.keys(event.participants).length}`,
    `Completed: ${
      Object.values(event.participants)
        .filter(progress => progress.completed)
        .length
    }`,
    "",
    "You may retry failed surgeries as many times as needed.",
    "",
    "Press **Start Event** to begin."
  ].join("\n");

  const embed = createEmbed(
    "Surgery Event",
    description,
    COLORS.green
  );

  const row =
    new ActionRowBuilder()
      .addComponents(
        createButton(
          `task:event:join:${event.id}`,
          "Start Event",
          ButtonStyle.Success,
          !event.active
        ),
        createButton(
          `task:event:progress:${event.id}`,
          "My Progress",
          ButtonStyle.Secondary,
          !event.active
        )
      );

  return {
    embeds: [embed],
    components: [row],
    allowedMentions: {
      parse: []
    }
  };
}

async function refreshEventPanel(event) {
  if (!client || !event?.messageId) {
    return;
  }

  try {
    const channel =
      await client.channels.fetch(
        event.channelId
      );

    if (!channel?.isTextBased()) return;

    const message =
      await channel.messages.fetch(
        event.messageId
      );

    await message.edit(
      buildEventPanel(event)
    );
  } catch (error) {
    console.error(
      "[EVENT PANEL]",
      error.message
    );
  }
}

async function replyPrivate(
  interaction,
  content
) {
  const payload =
    typeof content === "string"
      ? {
          content,
          ephemeral: true
        }
      : {
          ...content,
          ephemeral: true
        };

  if (
    interaction.replied ||
    interaction.deferred
  ) {
    return interaction.followUp(payload);
  }

  return interaction.reply(payload);
}

async function startEvent(
  interaction,
  setup
) {
  if (setup.busy) {
    return replyPrivate(
      interaction,
      "This event is already being created."
    );
  }

  if (!setup.type || !setup.channelId) {
    return replyPrivate(
      interaction,
      "Select an event type and hosting channel first."
    );
  }

  if (
    getActiveEvent(setup.guildId) ||
    pending.has(setup.guildId)
  ) {
    return replyPrivate(
      interaction,
      "An event is already active or being created."
    );
  }

  setup.busy = true;
  pending.add(setup.guildId);

  let event = null;
  let panel = null;

  try {
    await interaction.deferUpdate();

    const channel =
      await interaction.guild.channels.fetch(
        setup.channelId
      );

    if (
      !channel ||
      !channel.isTextBased() ||
      channel.guildId !== setup.guildId
    ) {
      throw new Error(
        "Invalid hosting channel."
      );
    }

    const botMember =
      interaction.guild.members.me ||
      await interaction.guild.members.fetchMe();

    const permissions =
      channel.permissionsFor(botMember);

    const requiredPermissions = [
      PermissionFlagsBits.ViewChannel,
      PermissionFlagsBits.SendMessages,
      PermissionFlagsBits.EmbedLinks,
      PermissionFlagsBits.AttachFiles,
      PermissionFlagsBits.ReadMessageHistory
    ];

    if (
      !permissions ||
      !permissions.has(requiredPermissions)
    ) {
      throw new Error(
        "GrowBuddy does not have the required permissions in the selected channel."
      );
    }

    event = {
      id: makeId(),
      guildId: setup.guildId,
      hostId: setup.ownerId,
      channelId: setup.channelId,
      messageId: null,
      type: setup.type,
      active: true,
      createdAt: Date.now(),
      endedAt: null,
      tasks: generateTasks(),
      participants: {}
    };

    panel = await channel.send(
      buildEventPanel(event)
    );

    event.messageId = panel.id;

    const previous =
      database.events[event.guildId];

    database.events[event.guildId] =
      event;

    try {
      saveDatabase();
    } catch (error) {
      if (previous) {
        database.events[event.guildId] =
          previous;
      } else {
        delete database.events[event.guildId];
      }

      await panel.delete().catch(() => {});

      throw error;
    }

    setups.delete(setup.id);

    await interaction.editReply({
      embeds: [
        createEmbed(
          "Event Started",
          "The Surgery Event has been successfully created.\n\n" +
          `**Hosting Channel:** <#${event.channelId}>\n` +
          `**Host:** <@${event.hostId}>\n` +
          "**Total Tasks:** 3\n\n" +
          "Participants can now start their challenges."
        )
      ],
      components: []
    }).catch(console.error);

  } catch (error) {
    setup.busy = false;

    console.error(
      "[START EVENT]",
      error
    );

    await replyPrivate(
      interaction,
      `Unable to start the event: ${error.message}`
    ).catch(() => {});

  } finally {
    pending.delete(setup.guildId);
  }
}

async function handleSetup(interaction) {
  const [
    prefix,
    category,
    action,
    setupId
  ] = interaction.customId.split(":");

  const setup = setups.get(setupId);

  if (
    !setup ||
    setup.guildId !== interaction.guildId ||
    Date.now() - setup.createdAt >
      CONFIG.setupTimeout
  ) {
    return replyPrivate(
      interaction,
      "This setup has expired. Use `!startevent` again."
    );
  }

  if (
    setup.ownerId !== interaction.user.id
  ) {
    return replyPrivate(
      interaction,
      "Only the event host can configure this panel."
    );
  }

  if (
    !interaction.memberPermissions?.has(
      PermissionFlagsBits.Administrator
    )
  ) {
    return replyPrivate(
      interaction,
      "Administrator permission is required."
    );
  }

  if (setup.busy) {
    return replyPrivate(
      interaction,
      "Please wait while the event is being created."
    );
  }

  if (action === "type") {
    const selected =
      interaction.values?.[0];

    if (!EVENT_TYPES[selected]) {
      return replyPrivate(
        interaction,
        "Invalid event type."
      );
    }

    setup.type = selected;

    return interaction.update(
      buildSetupPayload(setup)
    );
  }

  if (action === "channel") {
    setup.channelId =
      interaction.values?.[0] || null;

    return interaction.update(
      buildSetupPayload(setup)
    );
  }

  if (action === "start") {
    return startEvent(
      interaction,
      setup
    );
  }

  if (action === "cancel") {
    setups.delete(setup.id);

    return interaction.update({
      embeds: [
        createEmbed(
          "Event Setup Cancelled",
          "No event has been created.",
          COLORS.red
        )
      ],
      components: []
    });
  }
}

function buildProgressPayload(
  event,
  progress
) {
  const completed =
    progress.tasks.filter(
      task => task.completed
    ).length;

  const description = [
    `**Progress:** ${completed}/${event.tasks.length}`,
    "",
    ...event.tasks.map((task, index) => {
      const state = progress.tasks[index];

      let status = "Locked";

      if (state.completed) {
        status = "Completed";
      } else if (
        index === progress.currentTask
      ) {
        status = "Available";
      }

      return (
        `**${task.title} — ${task.difficulty}**\n` +
        `Malady: ${task.diagnosis}\n` +
        `Status: **${status}**\n` +
        `Attempts: ${state.attempts}\n`
      );
    }),
    progress.completed
      ? "**All surgery challenges completed!**"
      : "Complete the current task to unlock the next one."
  ].join("\n");

  const embed = createEmbed(
    "My Event Progress",
    description,
    progress.completed
      ? COLORS.green
      : COLORS.blue
  );

  const row =
    new ActionRowBuilder()
      .addComponents(
        createButton(
          `task:event:begin:${event.id}`,
          progress.completed
            ? "Event Completed"
            : `Start Task ${progress.currentTask + 1}`,
          ButtonStyle.Success,
          progress.completed ||
          !event.active
        ),
        createButton(
          `task:event:progress:${event.id}`,
          "Refresh",
          ButtonStyle.Secondary
        )
      );

  return {
    embeds: [embed],
    components: [row],
    allowedMentions: {
      parse: []
    }
  };
}

async function showProgress(
  interaction,
  event
) {
  const progress = getProgress(
    interaction.guildId,
    interaction.user.id
  );

  if (!progress) {
    return replyPrivate(
      interaction,
      "This event is no longer available."
    );
  }

  return replyPrivate(
    interaction,
    buildProgressPayload(
      event,
      progress
    )
  );
}

function getEventSession(guildId, userId) {
  return sessions.get(
    sessionKey(guildId, userId)
  ) || null;
}

function findSession(sessionId) {
  return [...sessions.values()].find(
    session => session.id === sessionId
  ) || null;
}

function removeSession(session) {
  const key = sessionKey(
    session.guildId,
    session.userId
  );

  if (sessions.get(key) === session) {
    sessions.delete(key);
  }
}

function isSessionActive(session) {
  return Boolean(
    session &&
    !session.patient.finished &&
    Date.now() - session.updatedAt <
      CONFIG.sessionTimeout
  );
}

function getTaskToolButtons(session) {
  const engine = getEngine();

  const originalRows =
    engine.buildButtons(session.patient);

  const rows = [];

  for (const originalRow of originalRows) {
    const rowData =
      typeof originalRow.toJSON === "function"
        ? originalRow.toJSON()
        : originalRow;

    const row = new ActionRowBuilder();

    for (const component of rowData.components || []) {
      const data =
        typeof component.toJSON === "function"
          ? component.toJSON()
          : component;

      const originalId =
        data.custom_id || data.customId;

      if (!originalId) continue;

      const tool = originalId.split(":").pop();

      if (
        tool === "restart" ||
        tool === "retry" ||
        tool === "cancel" ||
        tool === "practice" ||
        tool === "exam" ||
        tool === "surgery"
      ) {
        continue;
      }

      const button = ButtonBuilder.from(data)
        .setCustomId(
          `task:tool:${session.id}:${tool}`
        );

      row.addComponents(button);
    }

    if (row.components.length) {
      rows.push(row);
    }
  }

  return rows.slice(0, 5);
}

function buildResultPayload(
  session,
  event,
  progress
) {
  const patient = session.patient;

  const task =
    event.tasks[session.taskIndex];

  const successful =
    Boolean(patient.success);

  const completed =
    progress.tasks.filter(
      task => task.completed
    ).length;

  const description = [
    `**Challenge:** ${task.title}`,
    `**Malady:** ${task.diagnosis}`,
    "",
    successful
      ? "**Surgery Successful!**"
      : "**Surgery Failed!**",
    "",
    patient.feedback ||
      (
        successful
          ? "The patient has recovered."
          : "The surgery was unsuccessful."
      ),
    "",
    `**Progress:** ${completed}/${event.tasks.length}`,
    "",
    successful
      ? progress.completed
        ? "You have completed all event challenges!"
        : "The next challenge has been unlocked."
      : "You can retry this challenge for free."
  ].join("\n");

  const embed = createEmbed(
    successful
      ? progress.completed
        ? "Event Completed"
        : "Task Completed"
      : "Task Failed",
    description,
    successful
      ? COLORS.green
      : COLORS.red
  );

  const row =
    new ActionRowBuilder();

  if (
    event.active &&
    !progress.completed
  ) {
    row.addComponents(
      createButton(
        `task:event:begin:${event.id}`,
        successful
          ? `Start Task ${progress.currentTask + 1}`
          : "Retry Surgery",
        ButtonStyle.Success
      )
    );
  }

  row.addComponents(
    createButton(
      `task:event:progress:${event.id}`,
      "My Progress",
      ButtonStyle.Secondary
    )
  );

  return {
    embeds: [embed],
    components: [row],
    attachments: [],
    allowedMentions: {
      parse: []
    }
  };
}

async function buildSessionPayload(session) {
  const engine = getEngine();

  const patient = session.patient;

  const event =
    getActiveEvent(session.guildId);

  if (
    !event ||
    event.id !== session.eventId
  ) {
    throw new Error(
      "This event is no longer active."
    );
  }

  const task =
    event.tasks[session.taskIndex];

  const embed = createEmbed(
    `${session.username} is performing a surgery`,
    `**Surgery Event — Task ${task.id}/${event.tasks.length}**\n` +
    `**Malady:** ${task.diagnosis}\n\n` +
    (patient.feedback || "Select a surgery tool."),
    COLORS.green
  );

  const components =
    getTaskToolButtons(session);

  const payload = {
    embeds: [embed],
    components,
    attachments: [],
    allowedMentions: {
      parse: []
    }
  };

  try {
    const image =
      await engine.renderSurgeryImage(patient);

    if (!Buffer.isBuffer(image)) {
      throw new Error(
        "Invalid surgery image buffer."
      );
    }

    const attachment =
      new AttachmentBuilder(
        image,
        {
          name: "event-surgery.png"
        }
      );

    embed.setImage(
      "attachment://event-surgery.png"
    );

    payload.files = [attachment];

  } catch (error) {
    console.error(
      "[EVENT CANVAS]",
      error
    );

    embed.addFields(
      {
        name: "Temperature",
        value: String(
          patient.temp ?? "Unknown"
        ),
        inline: true
      },
      {
        name: "Blood",
        value: String(
          patient.blood ?? "Unknown"
        ),
        inline: true
      },
      {
        name: "Turns",
        value: String(
          patient.turns || 0
        ),
        inline: true
      },
      {
        name: "Bleeding",
        value: String(
          engine.totalBleeding(patient)
        ),
        inline: true
      },
      {
        name: "Incisions",
        value: String(
          patient.incisions || 0
        ),
        inline: true
      },
      {
        name: "Broken Bones",
        value: String(
          patient.broken || 0
        ),
        inline: true
      }
    );

    embed.setFooter({
      text: "GrowBuddy • Image unavailable • Text mode"
    });
  }

  return payload;
}

async function beginTask(
  interaction,
  event
) {
  if (
    !event.active ||
    event.guildId !== interaction.guildId
  ) {
    return replyPrivate(
      interaction,
      "This event is no longer available."
    );
  }

  const progress = getProgress(
    interaction.guildId,
    interaction.user.id
  );

  if (!progress) {
    return replyPrivate(
      interaction,
      "Unable to load your event progress."
    );
  }

  if (progress.completed) {
    return replyPrivate(
      interaction,
      buildProgressPayload(
        event,
        progress
      )
    );
  }

  const key = sessionKey(
    interaction.guildId,
    interaction.user.id
  );

  const existing = sessions.get(key);

  if (existing?.busy) {
    return replyPrivate(
      interaction,
      "Your surgery is currently processing."
    );
  }

  if (isSessionActive(existing)) {
    let messageExists = false;

    if (
      existing.channelId &&
      existing.messageId
    ) {
      try {
        const channel =
          await client.channels.fetch(
            existing.channelId
          );

        if (channel?.isTextBased()) {
          await channel.messages.fetch(
            existing.messageId
          );

          messageExists = true;
        }
      } catch {
        messageExists = false;
      }
    }

    if (messageExists) {
      return replyPrivate(
        interaction,
        "You already have an active event surgery.\n" +
        `https://discord.com/channels/${existing.guildId}/${existing.channelId}/${existing.messageId}`
      );
    }
  }

  if (existing) {
    removeSession(existing);
  }

  const surgery =
    require("./surgery.js");

  if (
    typeof surgery.hasActiveSurgery === "function" &&
    surgery.hasActiveSurgery(
      interaction.guildId,
      interaction.user.id
    )
  ) {
    return replyPrivate(
      interaction,
      "Complete your current regular surgery before starting an event task."
    );
  }

  const taskIndex =
    progress.currentTask;

  const task =
    event.tasks[taskIndex];

  if (!task) {
    return replyPrivate(
      interaction,
      "No available task was found."
    );
  }

  const engine = getEngine();

  const session = {
    id: makeId(),
    eventId: event.id,
    guildId: interaction.guildId,
    userId: interaction.user.id,
    username:
      interaction.user.globalName ||
      interaction.user.username,
    taskIndex,
    channelId: event.channelId,
    messageId: null,
    patient: null,
    busy: true,
    createdAt: Date.now(),
    updatedAt: Date.now()
  };

  if (sessions.has(key)) {
    return replyPrivate(
      interaction,
      "A surgery session already exists."
    );
  }

  sessions.set(key, session);

  let surgeryMessage = null;
  let attemptRecorded = false;

  try {
    await interaction.deferReply({
      ephemeral: true
    });

    const channel =
      await interaction.guild.channels.fetch(
        event.channelId
      );

    if (!channel?.isTextBased()) {
      throw new Error(
        "The event hosting channel is unavailable."
      );
    }

    if (
      getActiveEvent(event.guildId)?.id !== event.id
    ) {
      throw new Error(
        "This event has ended."
      );
    }

    const patient =
      engine.createPatient(
        interaction.user.id,
        session.username,
        interaction.guildId,
        null,
        null,
        task.diagnosis
      );

    patient.id = session.id;
    patient.task = true;
    patient.training = false;
    patient.trainingExam = false;
    patient.trainingRetry = false;
    patient.examination = false;
    patient.practice = true;
    patient.targetId = null;
    patient.targetName = "Event Patient";
    patient.maladyId = null;

    session.patient = patient;

    const payload =
      await buildSessionPayload(session);

    if (
      getActiveEvent(event.guildId)?.id !== event.id
    ) {
      throw new Error(
        "This event has ended."
      );
    }

    surgeryMessage =
      await channel.send(payload);

    session.messageId =
      surgeryMessage.id;

    progress.tasks[taskIndex].attempts += 1;

    attemptRecorded = true;

    saveDatabase();

    session.updatedAt = Date.now();
    session.busy = false;

    await interaction.editReply({
      content:
        `Your Task ${task.id} surgery has started!\n` +
        `https://discord.com/channels/${session.guildId}/${session.channelId}/${session.messageId}`
    }).catch(console.error);

    await refreshEventPanel(event);

  } catch (error) {
    removeSession(session);

    if (attemptRecorded) {
      progress.tasks[taskIndex].attempts =
        Math.max(
          0,
          progress.tasks[taskIndex].attempts - 1
        );
    }

    if (surgeryMessage) {
      await surgeryMessage.delete()
        .catch(() => {});
    }

    console.error(
      "[EVENT START TASK]",
      error
    );

    const content =
      `Unable to start the surgery: ${error.message}`;

    if (interaction.deferred) {
      await interaction.editReply({
        content
      }).catch(() => {});
    } else {
      await replyPrivate(
        interaction,
        content
      ).catch(() => {});
    }
  }
}

function completeTask(
  session,
  event
) {
  const progress =
    event.participants[session.userId];

  if (!progress) {
    throw new Error(
      "Participant progress is unavailable."
    );
  }

  const state =
    progress.tasks[session.taskIndex];

  if (!state) {
    throw new Error(
      "Task progress is unavailable."
    );
  }

  if (
    session.patient.success &&
    !state.completed &&
    progress.currentTask === session.taskIndex
  ) {
    const previous =
      JSON.parse(
        JSON.stringify(progress)
      );

    state.completed = true;
    state.completedAt = Date.now();

    progress.currentTask += 1;

    if (
      progress.currentTask >= event.tasks.length
    ) {
      progress.completed = true;
      progress.completedAt = Date.now();
    }

    try {
      saveDatabase();
    } catch (error) {
      event.participants[session.userId] =
        previous;

      throw error;
    }
  }

  return progress;
}

async function handleTool(interaction) {
  const [
    prefix,
    category,
    sessionId,
    tool
  ] = interaction.customId.split(":");

  const session =
    findSession(sessionId);

  if (
    !session ||
    session.guildId !== interaction.guildId ||
    session.messageId !== interaction.message.id
  ) {
    return replyPrivate(
      interaction,
      "This surgery session has expired."
    );
  }

  if (
    session.userId !== interaction.user.id
  ) {
    return replyPrivate(
      interaction,
      "This surgery belongs to another participant."
    );
  }

  const event =
    getActiveEvent(session.guildId);

  if (
    !event ||
    event.id !== session.eventId
  ) {
    removeSession(session);

    return replyPrivate(
      interaction,
      "This event has ended."
    );
  }

  if (session.busy) {
    return replyPrivate(
      interaction,
      "Please wait for the current action to finish."
    );
  }

  if (!isSessionActive(session)) {
    removeSession(session);

    return replyPrivate(
      interaction,
      "This surgery has expired. Start the task again."
    );
  }

  const engine = getEngine();

  if (
    !engine.canUse(
      session.patient,
      tool
    )
  ) {
    return replyPrivate(
      interaction,
      "You cannot use this tool right now."
    );
  }

  session.busy = true;

  const previousPatient =
    JSON.parse(
      JSON.stringify(session.patient)
    );

  let committed = false;

  try {
    await interaction.deferUpdate();

    engine.applyTool(
      session.patient,
      tool
    );

    session.updatedAt = Date.now();

    session.patient.updatedAt =
      Date.now();

    if (
      getActiveEvent(session.guildId)?.id !== event.id
    ) {
      removeSession(session);

      return interaction.editReply({
        components: []
      });
    }

    if (session.patient.finished) {
      const progress =
        completeTask(
          session,
          event
        );

      committed = true;

      removeSession(session);

      await interaction.editReply(
        buildResultPayload(
          session,
          event,
          progress
        )
      );

      await refreshEventPanel(event);

      return;
    }

    const payload =
      await buildSessionPayload(session);

    await interaction.editReply(payload);

  } catch (error) {
    if (!committed) {
      session.patient =
        previousPatient;
    }

    console.error(
      "[EVENT SURGERY TOOL]",
      error
    );

    await replyPrivate(
      interaction,
      committed
        ? "Your result was saved. Check your progress from the event panel."
        : "Unable to process this tool. Please try again."
    ).catch(() => {});

  } finally {
    session.busy = false;
  }
}

async function handleEventButton(
  interaction
) {
  const [
    prefix,
    category,
    action,
    eventId
  ] = interaction.customId.split(":");

  const event =
    getActiveEvent(interaction.guildId);

  if (
    !event ||
    event.id !== eventId
  ) {
    return replyPrivate(
      interaction,
      "This event has ended or is no longer available."
    );
  }

  if (
    action === "join" ||
    action === "begin"
  ) {
    return beginTask(
      interaction,
      event
    );
  }

  if (action === "progress") {
    return showProgress(
      interaction,
      event
    );
  }

  return replyPrivate(
    interaction,
    "Unknown event action."
  );
}

async function endEvent(message) {
  if (!message.guild) return;

  if (!isAdministrator(message.member)) {
    return message.reply({
      content:
        "Only administrators can end events.",
      allowedMentions: {
        repliedUser: false
      }
    });
  }

  const event =
    getActiveEvent(message.guild.id);

  if (!event) {
    return message.reply({
      content:
        "There is no active event in this server.",
      allowedMentions: {
        repliedUser: false
      }
    });
  }

  event.active = false;
  event.endedAt = Date.now();
  event.endedBy = message.author.id;

  try {
    saveDatabase();
  } catch (error) {
    event.active = true;
    event.endedAt = null;
    delete event.endedBy;

    return message.reply({
      content:
        "Unable to save the event status. Please try again."
    });
  }

  const participants =
    Object.values(event.participants);

  const completed =
    participants.filter(
      progress => progress.completed
    ).length;

  const activeSessions =
    [...sessions.values()].filter(
      session =>
        session.guildId === event.guildId &&
        session.eventId === event.id
    );

  for (const session of activeSessions) {
    removeSession(session);

    try {
      const channel =
        await client.channels.fetch(
          session.channelId
        );

      if (!channel?.isTextBased()) {
        continue;
      }

      const surgeryMessage =
        await channel.messages.fetch(
          session.messageId
        );

      await surgeryMessage.edit({
        embeds: [
          createEmbed(
            "Event Ended",
            "The administrator has ended this event.",
            COLORS.red
          )
        ],
        components: [],
        attachments: []
      });

    } catch {
      continue;
    }
  }

  const embed = createEmbed(
    "Surgery Event Ended",
    [
      "The Surgery Event has officially ended.",
      "",
      `**Hosted by:** <@${event.hostId}>`,
      `**Participants:** ${participants.length}`,
      `**Completed all tasks:** ${completed}`,
      `**Ended by:** <@${message.author.id}>`,
      "",
      "Thank you to everyone who participated!"
    ].join("\n"),
    COLORS.green
  );

  let announced = false;

  try {
    const channel =
      await client.channels.fetch(
        event.channelId
      );

    if (channel?.isTextBased()) {
      if (event.messageId) {
        const panel =
          await channel.messages.fetch(
            event.messageId
          ).catch(() => null);

        if (panel) {
          await panel.edit({
            embeds: [embed],
            components: [],
            allowedMentions: {
              parse: []
            }
          }).catch(console.error);
        }
      }

      await channel.send({
        embeds: [embed],
        allowedMentions: {
          parse: []
        }
      });

      announced = true;
    }

  } catch (error) {
    console.error(
      "[END EVENT]",
      error
    );
  }

  return message.reply({
    content: announced
      ? `The event in <#${event.channelId}> has ended.`
      : "The event has ended, but the final announcement could not be sent.",
    allowedMentions: {
      repliedUser: false
    }
  });
}

async function handleMessage(message) {
  if (
    !message.guild ||
    message.author.bot
  ) {
    return false;
  }

  const content =
    message.content.trim().toLowerCase();

  if (content === "!startevent") {
    await openSetup(message);
    return true;
  }

  if (content === "!endevent") {
    await endEvent(message);
    return true;
  }

  return false;
}

async function handleButton(interaction) {
  if (
    !interaction.customId?.startsWith("task:")
  ) {
    return false;
  }

  if (!interaction.guildId) {
    await replyPrivate(
      interaction,
      "Events are only available in servers."
    );

    return true;
  }

  try {
    if (
      interaction.customId.startsWith(
        "task:setup:"
      )
    ) {
      await handleSetup(interaction);
      return true;
    }

    if (
      interaction.customId.startsWith(
        "task:event:"
      )
    ) {
      await handleEventButton(interaction);
      return true;
    }

    if (
      interaction.customId.startsWith(
        "task:tool:"
      )
    ) {
      await handleTool(interaction);
      return true;
    }

    await replyPrivate(
      interaction,
      "This event interaction is no longer supported."
    );

    return true;

  } catch (error) {
    console.error(
      "[EVENT INTERACTION]",
      error
    );

    await replyPrivate(
      interaction,
      "Something went wrong. Please try again."
    ).catch(() => {});

    return true;
  }
}

async function handleMessageDelete(message) {
  if (!message?.id) return;

  for (const session of sessions.values()) {
    if (
      session.messageId === message.id
    ) {
      removeSession(session);
    }
  }

  for (const [id, setup] of setups) {
    if (
      setup.message?.id === message.id
    ) {
      setups.delete(id);
    }
  }
}

async function handleMessageDeleteBulk(messages) {
  for (const message of messages.values()) {
    await handleMessageDelete(message);
  }
}

async function cleanup() {
  const now = Date.now();

  for (const [id, setup] of setups) {
    if (setup.busy) continue;

    if (
      now - setup.createdAt >
      CONFIG.setupTimeout
    ) {
      setups.delete(id);

      if (setup.message) {
        await setup.message.edit({
          embeds: [
            createEmbed(
              "Event Setup Expired",
              "Use `!startevent` to create a new event.",
              COLORS.red
            )
          ],
          components: []
        }).catch(() => {});
      }
    }
  }

  for (const session of sessions.values()) {
    if (session.busy) continue;

    const event =
      getActiveEvent(session.guildId);

    const expired =
      now - session.updatedAt >
      CONFIG.sessionTimeout;

    if (
      !expired &&
      event?.id === session.eventId
    ) {
      continue;
    }

    removeSession(session);

    try {
      const channel =
        await client.channels.fetch(
          session.channelId
        );

      if (!channel?.isTextBased()) {
        continue;
      }

      const message =
        await channel.messages.fetch(
          session.messageId
        );

      await message.edit({
        embeds: [
          createEmbed(
            "Surgery Session Expired",
            "This session is no longer active. " +
            "Return to the event panel to retry your task.",
            COLORS.red
          )
        ],
        components: [],
        attachments: []
      });

    } catch {
      continue;
    }
  }
}

function hasActiveEventSurgery(
  guildId,
  userId
) {
  const session =
    getEventSession(
      guildId,
      userId
    );

  return Boolean(
    session?.busy ||
    isSessionActive(session)
  );
}

function start(botClient) {
  if (cleanupTimer) return;

  client = botClient;

  loadDatabase();

  const engine = getEngine();

  const required = [
    "createPatient",
    "applyTool",
    "canUse",
    "buildButtons",
    "renderSurgeryImage",
    "totalBleeding"
  ];

  for (const method of required) {
    if (
      typeof engine?.[method] !== "function"
    ) {
      throw new Error(
        `Missing surgery engine method: ${method}`
      );
    }
  }

  if (!Array.isArray(engine.diagnoses)) {
    throw new Error(
      "Surgery diagnosis list is unavailable."
    );
  }

  cleanupTimer = setInterval(
    () => {
      cleanup().catch(console.error);
    },
    CONFIG.cleanupInterval
  );

  cleanupTimer.unref();

  console.log(
    "[GROWBUDDY] Event system started."
  );

  console.log(
    "[GROWBUDDY] Active events:",
    Object.values(database.events)
      .filter(event => event.active)
      .length
  );
}

function stop() {
  if (cleanupTimer) {
    clearInterval(cleanupTimer);
    cleanupTimer = null;
  }
}

module.exports = {
  start,
  stop,
  handleMessage,
  handleButton,
  handleMessageDelete,
  handleMessageDeleteBulk,
  hasActiveEventSurgery
};
