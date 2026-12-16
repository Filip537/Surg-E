require("dotenv").config();

const {
  REST,
  Routes,
  SlashCommandBuilder,
  PermissionFlagsBits
} = require("discord.js");

const maladies = [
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

const commands = [
  
  new SlashCommandBuilder()
    .setName("gacha")
    .setDescription("Simulate opening Growtopia gacha items")
    .setDMPermission(false)
    .addStringOption(option =>
      option
        .setName("item")
        .setDescription("Select a Growtopia gacha item")
        .setRequired(true)
        .setAutocomplete(true)
    ),


  new SlashCommandBuilder()

    .setName("duolingo")

    .setDescription("Learn languages through interactive lessons")

    .setDMPermission(false),
  new SlashCommandBuilder()
  .setName("price")
  .setDescription("Check Growtopia item prices and market history")
  .addStringOption(option =>
    option
      .setName("item")
      .setDescription("Search for a Growtopia item")
      .setRequired(true)
      .setAutocomplete(true)
  ),
    new SlashCommandBuilder()
    .setName("quest")
    .setDescription("View current Growtopia quests and events")
    .setDMPermission(false),
    new SlashCommandBuilder()
    .setName("randomset")
    .setDescription("Generate a random Growtopia clothing set")
    .setDMPermission(false),
new SlashCommandBuilder()
  .setName("status")
  .setDescription("View live Growtopia server statistics")
  .setDMPermission(false),
  new SlashCommandBuilder()
    .setName("surgery")
    .setDescription("Practice Growtopia surgery")
    .setDMPermission(false)
    .addUserOption(option =>
      option
        .setName("user")
        .setDescription("Select a member to treat")
        .setRequired(false)
    )
    .addStringOption(option =>
      option
        .setName("malady")
        .setDescription("Select an original Growtopia malady")
        .setRequired(false)
        .setAutocomplete(true)
    )
    .addStringOption(option =>
      option
        .setName("customs")
        .setDescription("Select a custom malady")
        .setRequired(false)
        .setAutocomplete(true)
    )
    .addChannelOption(option =>
      option
        .setName("channel")
        .setDescription("Send a surgery challenge panel (Administrator only)")
        .addChannelTypes(0, 5)
        .setRequired(false)
    ),

  new SlashCommandBuilder()
  .setName("break")
  .setDescription("Calculate rewards from breaking Growtopia blocks.")
  .setDMPermission(false)
  .addIntegerOption(option =>
    option
      .setName("amount")
      .setDescription("Number of blocks to break")
      .setRequired(true)
      .setMinValue(1)
      .setMaxValue(1000000)
  )
  .addStringOption(option =>
    option
      .setName("itemname")
      .setDescription("Select a Growtopia item")
      .setRequired(true)
      .setAutocomplete(true)
  ),

new SlashCommandBuilder()
  .setName("harvest")
  .setDescription("Calculate rewards from harvesting Growtopia trees.")
  .setDMPermission(false)
  .addIntegerOption(option =>
    option
      .setName("amount")
      .setDescription("Number of trees to harvest")
      .setRequired(true)
      .setMinValue(1)
      .setMaxValue(1000000)
  )
  .addStringOption(option =>
    option
      .setName("itemname")
      .setDescription("Select a Growtopia item")
      .setRequired(true)
      .setAutocomplete(true)
  ),

  new SlashCommandBuilder()
  .setName("renderworld")
  .setDescription("View a rendered Growtopia world")
  .addStringOption(option =>
    option
      .setName("world")
      .setDescription("Enter the Growtopia world name")
      .setRequired(true)
      .setMaxLength(24)
  )
  .setDMPermission(false),
  new SlashCommandBuilder()
    .setName("crime")
    .setDescription("Fight Growtopia criminals using superpowers")
    .setDMPermission(false)
    .addStringOption(option =>
      option
        .setName("criminal")
        .setDescription("Select a criminal to fight")
        .setRequired(false)
        .setAutocomplete(true)
    ),

  new SlashCommandBuilder()
    .setName("train-e")
    .setDescription("Practice surgery with step-by-step guidance")
    .setDMPermission(false)
    .addStringOption(option =>
      option
        .setName("malady")
        .setDescription("Select an original Growtopia malady")
        .setRequired(false)
        .setAutocomplete(true)
    )
    .addStringOption(option =>
      option
        .setName("customs")
        .setDescription("Select a custom malady")
        .setRequired(false)
        .setAutocomplete(true)
    ),

  new SlashCommandBuilder()
    .setName("surgguide")
    .setDescription("View a step-by-step Growtopia surgery guide")
    .setDMPermission(false)
    .addStringOption(option =>
      option
        .setName("malady")
        .setDescription("Select the malady you want to treat")
        .setRequired(true)
        .addChoices(
          ...maladies.map(malady => ({
            name: malady,
            value: malady
          }))
        )
    ),

  new SlashCommandBuilder()
    .setName("malady")
    .setDescription("Scan a member for active maladies")
    .setDMPermission(false)
    .addUserOption(option =>
      option
        .setName("user")
        .setDescription("Select a member to scan")
        .setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("setmalady")
    .setDescription("Assign a malady to a server member")
    .setDefaultMemberPermissions(
      PermissionFlagsBits.Administrator
    )
    .setDMPermission(false)
    .addUserOption(option =>
      option
        .setName("user")
        .setDescription("Select a member")
        .setRequired(true)
    )
    .addStringOption(option =>
      option
        .setName("malady")
        .setDescription("Select the malady")
        .setRequired(true)
        .addChoices(
          {
            name: "Grumbleteeth",
            value: "Grumbleteeth"
          },
          {
            name: "Torn Punching Muscle",
            value: "Torn Punching Muscle"
          },
          {
            name: "Broken Heart",
            value: "Broken Heart"
          }
        )
    ),

  new SlashCommandBuilder()
    .setName("cure")
    .setDescription("Instantly cure a member's active malady")
    .setDefaultMemberPermissions(
      PermissionFlagsBits.Administrator
    )
    .setDMPermission(false)
    .addUserOption(option =>
      option
        .setName("user")
        .setDescription("Select the member you want to cure")
        .setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("displaymaladies")
    .setDescription("Display all members with active maladies")
    .setDMPermission(false),

  new SlashCommandBuilder()
    .setName("help")
    .setDescription("View all GrowBuddy commands and features")

].map(command => command.toJSON());


async function deploy() {
  try {
    const { TOKEN, CLIENT_ID, GUILD_ID } = process.env;

    if (!TOKEN || !CLIENT_ID) {
      throw new Error("Missing TOKEN or CLIENT_ID in .env");
    }

    const rest = new REST({
      version: "10"
    }).setToken(TOKEN);

    console.log(`Registering ${commands.length} GrowBuddy commands...`);

    // Register global commands
    const globalCommands = await rest.put(
      Routes.applicationCommands(CLIENT_ID),
      { body: commands }
    );

    console.log(
      `[GLOBAL] Registered ${globalCommands.length} commands.`
    );

    // Register commands directly in the main server
    if (GUILD_ID) {
      const guildCommands = await rest.put(
        Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
        { body: commands }
      );

      console.log(
        `[GUILD] Registered ${guildCommands.length} commands.`
      );
    }

    console.log("\nRegistered commands:");

    for (const command of globalCommands) {
      console.log(`  ✓ /${command.name}`);
    }

    console.log("\nGrowBuddy deployment completed.");

  } catch (error) {
    console.error("[DEPLOYMENT FAILED]", error);
    process.exitCode = 1;
  }
}

deploy();
