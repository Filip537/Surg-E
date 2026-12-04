require("dotenv").config();

const {
  REST,
  Routes,
  SlashCommandBuilder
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
        .setDescription("Select a malady to practice")
        .setRequired(false)
        .addChoices(
          ...maladies.map(name => ({
            name,
            value: name
          }))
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

const rest = new REST({
  version: "10"
}).setToken(process.env.TOKEN);

async function deploy() {
  try {
    if (
      !process.env.TOKEN ||
      !process.env.CLIENT_ID ||
      !process.env.GUILD_ID
    ) {
      throw new Error("Missing required .env variables.");
    }

    await rest.put(
      Routes.applicationGuildCommands(
        process.env.CLIENT_ID,
        process.env.GUILD_ID
      ),
      { body: commands }
    );

    console.log(
      `Successfully registered ${commands.length} commands.`
    );

  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  }
}

deploy();
