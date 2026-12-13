require("dotenv").config();

const {
  Client,
  GatewayIntentBits,
  Events,
  ActivityType,
  Partials,
  EmbedBuilder,
  PermissionFlagsBits
} = require("discord.js");

const surgery = require("./feature/surgery.js");
const surgguide = require("./feature/surgguide.js");
const task = require("./feature/task.js");
const crime = require("./feature/crime.js");
const renderworld = require("./feature/renderworld.js");
const status = require("./feature/status.js");
const farm = require("./feature/farm.js");
const sets = require("./feature/sets.js");
const quest = require("./feature/quest.js");
const price = require("./feature/price.js");
const gacha = require("./feature/gacha.js");
const duolingo = require("./duolingo/duolingo.js");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ],
  partials: [
    Partials.Message,
    Partials.Channel
  ]
});

function buildHelpMenu() {
  const embed = new EmbedBuilder()
    .setColor("#57F287")
    .setAuthor({
      name: "GrowBuddy - Help Menu",
      iconURL: client.user.displayAvatarURL()
    })
    .setDescription([
      "Your free Growtopia simulator and utility companion.",
      "",
      "**__Command List__**",
      "",
      "**Information**",
      "`/help`: Display all available commands.",
      "",
      "**General**",
      "`/status`: View Growtopia server statistics.",
      "`/renderworld`: Render a Growtopia world.",
      "`/quest`: View current quests and events.",
      "`/price`: Check item prices and historical market trends.",
      "",
      "**Calculators**",
      "`/harvest`: Calculate tree harvesting drops.",
      "`/break`: Calculate block breaking drops.",
      "",
      "**Simulators**",
      "`/surgery`: Start the surgery simulator.",
      "`/crime`: Start the crimefighting simulator.",
      "`/gacha`: Test your luck with Growtopia gacha items.",
      "`/train-e`: Practice surgery with guidance.",
      "`/surgguide`: View surgery treatment guides.",
      "",
      "**Learning**",
      "`/duolingo`: Learn and practice a language.",
      "",
      "**Malady System**",
      "`/malady`: Scan a member for active maladies.",
      "`/displaymaladies`: View members with active maladies.",
      "",
      "**Administration**",
      "`/setmalady`: Assign a malady to a member.",
      "`/cure`: Cure a member's malady.",
      "`/surgery channel:`: Post a surgery challenge.",
      "`!startevent`: Start a community event.",
      "`!endevent`: End an active event.",
      "",
      "**Coming Soon**",
      "`/art`: Generate Growtopia pixel art.",
      "`/provider`: Calculate provider drops.",
      "`/xpcal`: Calculate XP required to reach a specific level."
    ].join("\n"))
    .setFooter({
      text: "GrowBuddy • Growtopia Simulator & Utilities",
      iconURL: client.user.displayAvatarURL()
    });

  return {
    embeds: [embed]
  };
}

client.once(Events.ClientReady, readyClient => {
  surgery.start();
  crime.start();
  task.start(client);
  status.start();
  farm.start();
  price.startTracking();

  console.log(`${readyClient.user.tag} is online.`);
  console.log("GrowBuddy is ready.");
  console.log(`Serving ${readyClient.guilds.cache.size} servers.`);

  readyClient.user.setActivity(
    "Growtopia Buddy - Use /help for commands",
    {
      type: ActivityType.Playing
    }
  );
});

client.on(Events.InteractionCreate, async interaction => {
  try {
    if (
      interaction.isModalSubmit() &&
      interaction.customId.startsWith("duo:")
    ) {
      return await duolingo.handleModal(interaction);
    }

    if (
      interaction.isButton() &&
      interaction.customId.startsWith("duo:")
    ) {
      return await duolingo.handleButton(interaction);
    }

    if (
      interaction.isStringSelectMenu() &&
      interaction.customId.startsWith("duo:")
    ) {
      return await duolingo.handleSelectMenu(interaction);
    }

    if (interaction.isAutocomplete()) {
      if (
        interaction.commandName === "break" ||
        interaction.commandName === "harvest"
      ) {
        return await farm.autocomplete(interaction);
      }

      if (interaction.commandName === "gacha") {
        return await gacha.autocomplete(interaction);
      }

      if (interaction.commandName === "price") {
        return await price.autocomplete(interaction);
      }

      if (interaction.commandName === "crime") {
        return await crime.autocomplete(interaction);
      }

      if (
        interaction.commandName === "surgery" ||
        interaction.commandName === "train-e"
      ) {
        return await surgery.autocomplete(interaction);
      }

      return await interaction.respond([]);
    }

    if (
      interaction.isButton() ||
      interaction.isStringSelectMenu() ||
      interaction.isChannelSelectMenu()
    ) {
      if (
        interaction.isButton() &&
        interaction.customId.startsWith("gacha:")
      ) {
        return await gacha.handleButton(interaction);
      }

      if (interaction.customId.startsWith("task:")) {
        return await task.handleButton(interaction);
      }

      if (
        interaction.isStringSelectMenu() &&
        interaction.customId.startsWith("price:")
      ) {
        return await price.handleButton(interaction);
      }

      if (
        (
          interaction.isButton() ||
          interaction.isStringSelectMenu()
        ) &&
        interaction.customId.startsWith("quest:")
      ) {
        return await quest.handleButton(interaction);
      }

      if (
        interaction.isButton() &&
        interaction.customId.startsWith("crime:")
      ) {
        return await crime.handleButton(interaction);
      }

      if (
        interaction.isButton() &&
        interaction.customId.startsWith("surg:")
      ) {
        return await surgery.handleButton(interaction);
      }
    }

    if (!interaction.isChatInputCommand()) {
      return;
    }

    if (!interaction.guildId) {
      return await interaction.reply({
        content: "Please use this command in a Discord server.",
        ephemeral: true
      });
    }

    const isAdmin =
      interaction.memberPermissions?.has(
        PermissionFlagsBits.Administrator
      ) ?? false;

    switch (interaction.commandName) {
      case "duolingo":
        return await duolingo.execute(interaction);

      case "gacha":
        return await gacha.execute(interaction);

      case "crime":
        return await crime.execute(interaction);

      case "train-e":
      case "surgery": {
        if (
          task.hasActiveEventSurgery(
            interaction.guildId,
            interaction.user.id
          )
        ) {
          return await interaction.reply({
            content:
              "Complete your active event surgery first.",
            ephemeral: true
          });
        }

        if (
          interaction.commandName === "surgery" &&
          interaction.options.getChannel("channel") &&
          !isAdmin
        ) {
          return await interaction.reply({
            content:
              "Only administrators can post public surgery challenges.",
            ephemeral: true
          });
        }

        return await surgery.execute(interaction);
      }

      case "renderworld":
        return await renderworld.execute(interaction);

      case "status":
        return await status.execute(interaction);

      case "price":
        return await price.execute(interaction);

      case "break":
      case "harvest":
        return await farm.execute(interaction);

      case "randomset":
        return await sets.execute(interaction);

      case "malady":
        return await surgery.scan(interaction);

      case "surgguide":
        return await surgguide.execute(interaction);

      case "setmalady":
        if (!isAdmin) {
          return await interaction.reply({
            content:
              "Only administrators can use this command.",
            ephemeral: true
          });
        }

        return await surgery.setMalady(interaction);

      case "cure":
        if (!isAdmin) {
          return await interaction.reply({
            content:
              "Only administrators can use this command.",
            ephemeral: true
          });
        }

        return await surgery.adminCure(interaction);

      case "displaymaladies":
        return await surgery.displayMaladies(interaction);

      case "quest":
        return await quest.execute(interaction);

      case "help":
        return await interaction.reply(
          buildHelpMenu()
        );

      default:
        return await interaction.reply({
          content:
            "This command is no longer available. Use /help.",
          ephemeral: true
        });
    }

  } catch (error) {
    console.error(
      "[INTERACTION ERROR]",
      error
    );

    if (interaction.isAutocomplete()) {
      if (!interaction.responded) {
        await interaction.respond([])
          .catch(() => {});
      }

      return;
    }

    if (!interaction.isRepliable()) {
      return;
    }

    const payload = {
      content:
        "An error occurred. Please try again.",
      ephemeral: true
    };

    if (
      interaction.deferred ||
      interaction.replied
    ) {
      await interaction.followUp(payload)
        .catch(() => {});
    } else {
      await interaction.reply(payload)
        .catch(() => {});
    }
  }
});

client.on(Events.MessageCreate, async message => {
  if (
    !message.guild ||
    message.author.bot
  ) {
    return;
  }

  try {
    await task.handleMessage(message);
  } catch (error) {
    console.error(
      "[EVENT MESSAGE]",
      error
    );

    await message.reply({
      content:
        "Unable to process the event command.",
      allowedMentions: {
        repliedUser: false
      }
    }).catch(() => {});
  }
});

client.on(Events.MessageDelete, async message => {
  const handlers = [
    crime.handleMessageDelete,
    task.handleMessageDelete,
    surgery.handleMessageDelete
  ];

  for (const handler of handlers) {
    if (typeof handler !== "function") {
      continue;
    }

    try {
      await handler(message);
    } catch (error) {
      console.error(
        "[MESSAGE DELETE]",
        error
      );
    }
  }
});

client.on(
  Events.MessageBulkDelete,
  async messages => {
    const handlers = [
      crime.handleMessageDeleteBulk,
      task.handleMessageDeleteBulk,
      surgery.handleMessageDeleteBulk
    ];

    for (const handler of handlers) {
      if (typeof handler !== "function") {
        continue;
      }

      try {
        await handler(messages);
      } catch (error) {
        console.error(
          "[BULK MESSAGE DELETE]",
          error
        );
      }
    }
  }
);

client.on(Events.Error, console.error);

process.on(
  "unhandledRejection",
  error => {
    console.error(
      "[UNHANDLED REJECTION]",
      error
    );
  }
);

if (!process.env.TOKEN) {
  console.error("Missing TOKEN in .env");
  process.exit(1);
}

client.login(process.env.TOKEN)
  .catch(error => {
    console.error(error);
    process.exit(1);
  });
