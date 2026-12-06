require("dotenv").config();

const {
  Client,
  GatewayIntentBits,
  Events,
  ActivityType,
  Partials,
  EmbedBuilder
} = require("discord.js");

const surgery = require("./feature/surgery.js");
const surgguide = require("./feature/surgguide.js");
const examination = require("./feature/examination.js");
const task = require("./feature/task.js");
const economy = require("./feature/economy.js");
const crime = require("./feature/crime.js");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages
  ],
  partials: [Partials.Message]
});

client.once(Events.ClientReady, readyClient => {
  examination.start();
  surgery.start();
  task.start(client);
  economy.start(client);
  crime.start();

  console.log(`${readyClient.user.tag} is online.`);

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
      (
        (
          interaction.isChatInputCommand() ||
          interaction.isAutocomplete()
        ) &&
        [
          "balance",
          "inventory",
          "shop",
          "trade",
          "pay",
          "economy"
        ].includes(interaction.commandName)
      ) ||
      (
        (
          interaction.isButton() ||
          interaction.isStringSelectMenu() ||
          interaction.isModalSubmit()
        ) &&
        interaction.customId?.startsWith("eco:")
      )
    ) {
      return await economy.handleInteraction(interaction);
    }

    const SURGERY_CHANNEL = "1578281741343522826";

    const isAdmin =
      interaction.memberPermissions?.has("Administrator") ?? false;

    const isPublicCommand =
      interaction.isChatInputCommand() &&
      interaction.commandName === "displaymaladies";

    const isSurgeryButton =
      interaction.isButton() &&
      (
        interaction.customId.startsWith("surg:") ||
        interaction.customId.startsWith("exam:") ||
        interaction.customId.startsWith("task:") ||
        interaction.customId.startsWith("crime:")
      );

    if (
      interaction.channelId !== SURGERY_CHANNEL &&
      !isAdmin &&
      !isPublicCommand &&
      !isSurgeryButton
    ) {
      if (interaction.isAutocomplete()) {
        return await interaction.respond([]);
      }

      if (
        interaction.isChatInputCommand() ||
        interaction.isButton()
      ) {
        return await interaction.reply({
          content: `Please use Surg-E commands in <#${SURGERY_CHANNEL}>.`,
          ephemeral: true
        });
      }

      return;
    }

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

    if (interaction.isChatInputCommand()) {
      switch (interaction.commandName) {

        case "crime":
          return await crime.execute(interaction);

        case "train-e":
        case "surgery":
          return await surgery.execute(interaction);

        case "malady":
          return await surgery.scan(interaction);

        case "surgguide":
          return await surgguide.execute(interaction);

        case "setmalady":
          return await surgery.setMalady(interaction);

        case "cure":
          return await surgery.adminCure(interaction);

        case "displaymaladies":
          return await surgery.displayMaladies(interaction);

        case "examination":
          return await examination.execute(interaction);

        case "surgeon":
          return await examination.surgeon(interaction);

        case "certificate":
          return await examination.certificate(interaction);

        case "examhistory":
          return await examination.history(interaction);

        case "surgleaderboard":
          return await examination.leaderboard(interaction);

        case "help": {
          const embed = new EmbedBuilder()
            .setColor("#57F287")
            .setTitle("Surg-E | Command Guide")
            .setDescription(
              "Welcome to Surg-E, your Growtopia practice bot! Practice surgery, fight criminals, complete daily challenges and explore the economy."
            )
            .setThumbnail(
              client.user.displayAvatarURL({ size: 256 })
            )
            .addFields(
              {
                name: "/surgery",
                value: "Practice Growtopia surgery using interactive surgical tools and treat different medical conditions. Administrators can use the optional channel parameter to post single-use surgery challenges.",
                inline: false
              },
              {
                name: "/crime",
                value: "Fight Growtopia criminals using 26 different superpowers. Select five superpower cards and defeat one of 18 villains.",
                inline: false
              },
              {
                name: "/malady",
                value: "Scan a user to check their current maladies.",
                inline: false
              },
              {
                name: "/train-e",
                value: "Practice surgery with interactive step-by-step guidance.",
                inline: false
              },
              {
                name: "/surgguide",
                value: "View step-by-step treatment guides for all Growtopia maladies.",
                inline: false
              },
              {
                name: "/displaymaladies",
                value: "Display all currently infected members and their maladies.",
                inline: false
              },
              {
                name: "/examination",
                value: "Check examination requirements, take medical examinations and earn surgical licenses.",
                inline: false
              },
              {
                name: "/surgeon",
                value: "View surgery statistics, success rate, streaks and medical rank.",
                inline: false
              },
              {
                name: "/certificate",
                value: "Display your earned medical license certificate.",
                inline: false
              },
              {
                name: "/examhistory",
                value: "View your previous medical examination results.",
                inline: false
              },
              {
                name: "/surgleaderboard",
                value: "View the highest-ranked surgeons in the server.",
                inline: false
              },
              {
                name: "Daily Surgery Tasks",
                value: "Complete three daily surgery challenges, including exclusive diagnoses, in <#1578591201756708874>. New tasks are generated every 24 hours.",
                inline: false
              },
              {
                name: "/balance",
                value: "View your World Locks, Gems and Caduceus balance.",
                inline: false
              },
              {
                name: "/inventory",
                value: "View your items, equipment and consumables.",
                inline: false
              },
              {
                name: "/shop",
                value: "Purchase items, exchange Caduceus and access the player marketplace.",
                inline: false
              },
              {
                name: "/trade",
                value: "Securely trade items and World Locks with other members.",
                inline: false
              },
              {
                name: "/pay",
                value: "Transfer World Locks to another member.",
                inline: false
              },
              {
                name: "/help",
                value: "Display all available commands and their features.",
                inline: false
              }
            )
            .setFooter({
              text: "Surg-E • Growtopia Simulator",
              iconURL: client.user.displayAvatarURL()
            });

          return await interaction.reply({
            embeds: [embed]
          });
        }
      }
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

    if (
      interaction.isButton() &&
      interaction.customId.startsWith("exam:")
    ) {
      return await examination.handleButton(interaction);
    }

    if (
      interaction.isButton() &&
      interaction.customId.startsWith("task:")
    ) {
      return await task.handleButton(interaction);
    }

  } catch (error) {
    console.error(error);

    if (!interaction.isRepliable()) return;

    const payload = {
      content: "An error occurred. Please try again.",
      ephemeral: true
    };

    if (interaction.deferred || interaction.replied) {
      await interaction.followUp(payload).catch(() => {});
    } else {
      await interaction.reply(payload).catch(() => {});
    }
  }
});

client.on(Events.MessageCreate, async message => {
  try {
    await surgery.handleMaladyMessage(message);
  } catch (error) {
    console.error("[MALADY MESSAGE]", error);
  }
});

client.on("messageDelete", async message => {
  await crime.handleMessageDelete(message);
  await examination.handleMessageDelete(message);
  await task.handleMessageDelete(message);
  await economy.handleMessageDelete(message);
});

client.on("messageDeleteBulk", async messages => {
  await crime.handleMessageDeleteBulk(messages);
  await examination.handleMessageDeleteBulk(messages);
  await task.handleMessageDeleteBulk(messages);
  await economy.handleMessageDeleteBulk(messages);
});

client.on("error", console.error);

process.on("unhandledRejection", console.error);

if (!process.env.TOKEN) {
  console.error("Missing TOKEN in .env");
  process.exit(1);
}

client.login(process.env.TOKEN).catch(error => {
  console.error(error);
  process.exit(1);
});
