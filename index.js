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

client.once(Events.ClientReady, readyClient => {
  surgery.start();
  crime.start();
  task.start(client);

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
    if (interaction.isAutocomplete()) {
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

      case "help": {
        const embed = new EmbedBuilder()
          .setColor("#57F287")
          .setTitle("GrowBuddy | Command Guide")
          .setDescription(
            "Welcome to GrowBuddy, your free Growtopia practice companion!\n\n" +
            "Practice surgery, fight criminals and participate in community events without spending tools or World Locks in Growtopia."
          )
          .setThumbnail(
            client.user.displayAvatarURL({
              size: 256
            })
          )
          .addFields(
            {
              name: "Surgery Commands",
              value:
                "**/surgery** — Practice original and custom maladies.\n" +
                "**/train-e** — Learn surgery with step-by-step guidance.\n" +
                "**/surgguide** — View treatment guides.",
              inline: false
            },
            {
              name: "Crime Commands",
              value:
                "**/crime** — Fight Growtopia criminals using superpower cards.",
              inline: false
            },
            {
              name: "Malady Commands",
              value:
                "**/malady** — Scan a member for maladies.\n" +
                "**/displaymaladies** — View infected members.",
              inline: false
            },
            {
              name: "Event Commands",
              value:
                "**!startevent** — Configure and host a surgery event.\n" +
                "**!endevent** — End the active server event.\n\n" +
                "Event hosting requires Administrator permission.",
              inline: false
            },
            {
              name: "Administrator Commands",
              value:
                "**/setmalady** — Assign a malady to a member.\n" +
                "**/cure** — Cure a member's active malady.\n" +
                "**/surgery channel:** — Post a public surgery challenge.",
              inline: false
            },
            {
              name: "About GrowBuddy",
              value:
                "Free practice simulations with no economy, payments or tool costs. More simulations will be introduced in future updates.",
              inline: false
            }
          )
          .setFooter({
            text: "GrowBuddy • For entertainment purposes only",
            iconURL:
              client.user.displayAvatarURL()
          })
          .setTimestamp();

        return await interaction.reply({
          embeds: [embed]
        });
      }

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
