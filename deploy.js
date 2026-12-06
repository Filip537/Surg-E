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
  .setName("crime")
  .setDescription("Fight Growtopia criminals using superpowers")
  .addStringOption(option =>
    option
      .setName("criminal")
      .setDescription("Select a criminal to fight")
      .setRequired(false)
      .setAutocomplete(true)
  ),
    new SlashCommandBuilder()
    .setName("balance")
    .setDescription("View your economy balance")
    .addUserOption(option =>
      option
        .setName("user")
        .setDescription("View another member's balance")
        .setRequired(false)
    ),

  new SlashCommandBuilder()
    .setName("inventory")
    .setDescription("View your items, equipment and consumables"),

  new SlashCommandBuilder()
    .setName("shop")
    .setDescription("Access the Gem Store, Caduceus Exchange and Marketplace"),

  new SlashCommandBuilder()
    .setName("trade")
    .setDescription("Trade items and World Locks with another member")
    .addUserOption(option =>
      option
        .setName("user")
        .setDescription("Select a member to trade with")
        .setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("pay")
    .setDescription("Transfer World Locks to another member")
    .addUserOption(option =>
      option
        .setName("user")
        .setDescription("Select the recipient")
        .setRequired(true)
    )
    .addIntegerOption(option =>
      option
        .setName("amount")
        .setDescription("Amount of World Locks to transfer")
        .setMinValue(1)
        .setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("economy")
    .setDescription("Manage a member's economy account")
    .setDefaultMemberPermissions(
      PermissionFlagsBits.Administrator
    )
    .addUserOption(option =>
      option
        .setName("user")
        .setDescription("Select a member")
        .setRequired(true)
    )
    .addStringOption(option =>
      option
        .setName("action")
        .setDescription("Select an economy action")
        .setRequired(true)
        .addChoices(
          { name: "View Account", value: "view" },
          { name: "Add", value: "add" },
          { name: "Remove", value: "remove" },
          { name: "Set", value: "set" }
        )
    )
    .addStringOption(option =>
      option
        .setName("currency")
        .setDescription("Select a currency")
        .setRequired(false)
        .addChoices(
          { name: "World Locks", value: "wls" },
          { name: "Gems", value: "gems" },
          { name: "Caduceus", value: "caduceus" }
        )
    )
    .addStringOption(option =>
      option
        .setName("item")
        .setDescription("Select an inventory item")
        .setAutocomplete(true)
        .setRequired(false)
    )
    .addIntegerOption(option =>
      option
        .setName("amount")
        .setDescription("Amount to add, remove or set")
        .setMinValue(0)
        .setRequired(false)
    ),
    new SlashCommandBuilder()
  .setName("surgery")
  .setDescription("Practice Growtopia surgery")
  .addUserOption(option =>
    option
      .setName("user")
      .setDescription("Select a member to treat")
      .setRequired(false)
  )
  .addStringOption(option =>
    option
      .setName("malady")
      .setDescription("Select a diagnosis to practice")
      .setRequired(false)
      .setAutocomplete(true)
  )
  .addStringOption(option =>
    option
      .setName("customs")
      .setDescription("Select a custom malady or random custom surgery")
      .setRequired(false)
      .setAutocomplete(true)
  )
  .addChannelOption(option =>
    option
      .setName("channel")
      .setDescription("Send a single-use surgery panel (Administrator only)")
      .addChannelTypes(0, 5)
      .setRequired(false)
  ),
new SlashCommandBuilder()
  .setName("certificate")
  .setDescription("Display an earned medical license certificate")
  .addUserOption(option =>
    option
      .setName("user")
      .setDescription("Select a surgeon")
      .setRequired(false)
  ),

new SlashCommandBuilder()
  .setName("examhistory")
  .setDescription("View previous medical examination results")
  .addUserOption(option =>
    option
      .setName("user")
      .setDescription("Select a surgeon")
      .setRequired(false)
  ),
new SlashCommandBuilder()
  .setName("cure")
  .setDescription("Instantly cure a member's active malady")
  .setDefaultMemberPermissions(8n)
  .setDMPermission(false)
  .addUserOption(option =>
    option
      .setName("user")
      .setDescription("Select the member you want to cure")
      .setRequired(true)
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
  .setName("displaymaladies")
  .setDescription("Display all members with active maladies")
  .setDMPermission(false),

new SlashCommandBuilder()
  .setName("surgguide")
  .setDescription("View a step-by-step Growtopia surgery guide")
  .addStringOption(option =>
    option
      .setName("malady")
      .setDescription("Select the malady you want to treat")
      .setRequired(true)
      .addChoices(
        {
          name: "Torn Punching Muscle",
          value: "Torn Punching Muscle"
        },
        {
          name: "Gem Cuts",
          value: "Gem Cuts"
        },
        {
          name: "Broken Heart",
          value: "Broken Heart"
        },
        {
          name: "Grumbleteeth",
          value: "Grumbleteeth"
        },
        {
          name: "Chicken Feet",
          value: "Chicken Feet"
        },
        {
          name: "Chaos Infection",
          value: "Chaos Infection"
        },
        {
          name: "Lupus",
          value: "Lupus"
        },
        {
          name: "Brainworms",
          value: "Brainworms"
        },
        {
          name: "Moldy Guts",
          value: "Moldy Guts"
        },
        {
          name: "Ecto-Bones",
          value: "Ecto-Bones"
        },
        {
          name: "Fatty-Liver",
          value: "Fatty-Liver"
        }
      )
  ),

  new SlashCommandBuilder()
  .setName("help")
  .setDescription("View all Surg-E commands and features"),

  new SlashCommandBuilder()
  .setName("setmalady")
  .setDescription("Infect a member with a malady")
  .setDMPermission(false)
  .addUserOption(option =>
    option
      .setName("user")
      .setDescription("Select a member to infect")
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
    .setName("malady")
    .setDescription("Scan a member for maladies")
    .addUserOption(option =>
      option
        .setName("user")
        .setDescription("Select a member to scan")
        .setRequired(true)
    )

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

    console.log("Registering global commands...");

    const data = await rest.put(
      Routes.applicationCommands(CLIENT_ID),
      { body: commands }
    );

    console.log(
      `Successfully registered ${data.length} global commands.`
    );

    if (GUILD_ID) {
      await rest.put(
        Routes.applicationGuildCommands(
          CLIENT_ID,
          GUILD_ID
        ),
        { body: [] }
      );

      console.log("Removed old server-specific commands.");
    }

    console.log("Surg-E deployment completed.");

  } catch (error) {
    console.error("Deployment failed:", error);
    process.exitCode = 1;
  }
}

deploy();
