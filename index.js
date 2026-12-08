require("dotenv").config();

const {
  Client,
  GatewayIntentBits,
  Events,
  ActivityType,
  Partials,
  EmbedBuilder,
  PermissionFlagsBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require("discord.js");

const surgery = require("./feature/surgery.js");
const surgguide = require("./feature/surgguide.js");
const task = require("./feature/task.js");
const crime = require("./feature/crime.js");
const renderworld = require("./feature/renderworld.js");
const status = require("./feature/status.js");
const farm = require("./feature/farm.js");
const sets = require("./feature/sets.js");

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

function buildHelpPage(page, userId) {
  const embed = new EmbedBuilder()
    .setColor("#57F287")
    .setThumbnail(
      client.user.displayAvatarURL({ size: 256 })
    );

  if (page === "intro") {
    embed
      .setTitle("GrowBuddy | Introduction")
      .setDescription(
        "**Welcome to GrowBuddy!**\n\n" +
        "Your free and interactive Growtopia practice companion. Explore game mechanics, improve your skills and challenge yourself without wasting in-game resources."
      )
      .addFields(
        {
          name: "About GrowBuddy",
          value: "An interactive Growtopia simulator designed for beginners and experienced players."
        },
        {
          name: "Our Purpose",
          value: "Make practicing Growtopia mechanics easier, more accessible and entertaining."
        },
        {
          name: "Future Development",
          value: "More simulations, challenges and interactive features are coming in future updates."
        }
      );
  }

  if (page === "commands") {
    embed
      .setTitle("GrowBuddy | Commands")
      .setDescription("Explore all available commands.")
      .addFields(
        {
          name: "Surgery Commands",
          value:
            "**/surgery** — Perform surgery.\n" +
            "**/surgery malady:** — Practice original maladies.\n" +
            "**/surgery customs:** — Practice custom maladies.\n" +
            "**/train-e** — Guided surgery training.\n" +
            "**/surgguide** — View treatment guides."
        },
        {
          name: "Crime Commands",
          value:
            "**/crime** — Fight criminals.\n" +
            "**/crime criminal:** — Select a criminal."
        },
        {
          name: "Malady Commands",
          value:
            "**/malady** — Scan a member.\n" +
            "**/displaymaladies** — View active maladies."
        },
        {
          name: "Administrator Commands",
          value:
            "**/setmalady** — Assign a malady.\n" +
            "**/cure** — Cure a member.\n" +
            "**/surgery channel:** — Post a surgery challenge.\n" +
            "**!startevent** — Host a community event.\n" +
            "**!endevent** — End an active event."
        },
        {
          name: "Farming Commands",
          value:
            "**/break amount: itemname:** — Calculate block-breaking rewards.\n" +
            "**/harvest amount: itemname:** — Calculate tree-harvesting rewards."
        },
        {
          name: "General Commands",
          value:
            "**/renderworld** — View a rendered Growtopia world.\n" +
            "**/status** — View Growtopia server statistics.\n" +
            "**/randomset** — Generate a random Growtopia outfit.\n" +
            "**/help** — Display this menu."
        }
      );
  }

  if (page === "features") {
    embed
      .setTitle("GrowBuddy | Features")
      .setDescription("Discover everything GrowBuddy offers.")
      .addFields(
        {
          name: "Surgery Simulator",
          value: "Perform interactive surgeries using surgical tools and realistic game-inspired mechanics."
        },
        {
          name: "Guided Training",
          value: "Improve your surgery skills with step-by-step instructions."
        },
        {
          name: "Custom Maladies",
          value: "Explore unique diagnoses with challenging treatment procedures."
        },
        {
          name: "Crime Simulator",
          value: "Battle criminals using superpower cards and strategic decisions."
        },
        {
          name: "Community Events",
          value: "Participate in interactive surgery challenges hosted by server administrators."
        },
        {
          name: "Malady System",
          value: "Diagnose and treat server members with active maladies."
        },
        {
          name: "Unlimited Practice",
          value: "Practice freely without spending in-game resources."
        },
        {
          name: "Multi-Server Support",
          value: "Enjoy GrowBuddy across different Discord communities."
        },
        {
          name: "World Renderer",
          value: "View rendered Growtopia worlds directly in Discord."
        },
        {
          name: "Live Server Statistics",
          value: "Track online players, server status, World of the Day and Growtopia time."
        },
        {
          name: "Farming Calculator",
          value: "Calculate estimated block, seed, gem, essence and XP rewards from breaking blocks and harvesting trees."
        },
        {
          name: "Random Set Generator",
          value: "Discover random Growtopia outfits using clothing items from the item database."
        }
      );
  }

  const pages = [
    { id: "intro", label: "Introduction" },
    { id: "commands", label: "Commands" },
    { id: "features", label: "Features" }
  ];

  const pageNumber =
    pages.findIndex(item => item.id === page) + 1;

  embed.setFooter({
    text: `GrowBuddy • Page ${pageNumber}/3`,
    iconURL: client.user.displayAvatarURL()
  });

  const row = new ActionRowBuilder()
    .addComponents(
      pages.map(item =>
        new ButtonBuilder()
          .setCustomId(`help:${userId}:${item.id}`)
          .setLabel(item.label)
          .setStyle(
            page === item.id
              ? ButtonStyle.Primary
              : ButtonStyle.Secondary
          )
          .setDisabled(page === item.id)
      )
    );

  return {
    embeds: [embed],
    components: [row]
  };
}

client.once(Events.ClientReady, readyClient => {
  surgery.start();
  crime.start();
  task.start(client);
  status.start();
  farm.start();

  console.log(`${readyClient.user.tag} is online.`);
  console.log("GrowBuddy is ready.");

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
      interaction.isButton() &&
      interaction.customId.startsWith("help:")
    ) {
      const [, ownerId, page] =
        interaction.customId.split(":");

      if (interaction.user.id !== ownerId) {
        return await interaction.reply({
          content: "Use /help to open your own menu.",
          ephemeral: true
        });
      }

      if (!["intro", "commands", "features"].includes(page)) {
        return await interaction.reply({
          content: "Invalid help page.",
          ephemeral: true
        });
      }

      return await interaction.update(
        buildHelpPage(page, ownerId)
      );
    }

    if (interaction.isAutocomplete()) {
      if (
        interaction.commandName === "break" ||
        interaction.commandName === "harvest"
      ) {
        return await farm.autocomplete(interaction);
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
      if (interaction.customId.startsWith("task:")) {
        return await task.handleButton(interaction);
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

      case "help":
        return await interaction.reply(
          buildHelpPage(
            "intro",
            interaction.user.id
          )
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
