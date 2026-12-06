const {
  EmbedBuilder,
  AttachmentBuilder
} = require("discord.js");

const SOURCES = [
  world =>
    `https://s3.amazonaws.com/world.growtopiagame.com/${world}.png`,

  world =>
    `https://world.growtopiagame.com/${world}.png`,

  world =>
    `https://www.growtopiagame.com/worlds/${world}.png`
];

const MAX_SIZE = 8 * 1024 * 1024;

async function fetchWorld(world) {
  for (const source of SOURCES) {
    const url = source(world);

    try {
      const response = await fetch(url, {
        method: "GET",
        signal: AbortSignal.timeout(8000),
        headers: {
          "User-Agent": "GrowBuddy/1.0",
          "Accept": "image/png,image/*"
        }
      });

      if (!response.ok) {
        await response.body?.cancel();
        continue;
      }

      const type =
        response.headers.get("content-type") || "";

      if (
        !type.startsWith("image/") &&
        !type.includes("octet-stream")
      ) {
        await response.body?.cancel();
        continue;
      }

      const length = Number(
        response.headers.get("content-length") || 0
      );

      if (length > MAX_SIZE) {
        await response.body?.cancel();
        continue;
      }

      const reader = response.body.getReader();
      const chunks = [];
      let size = 0;

      while (true) {
        const { done, value } = await reader.read();

        if (done) break;

        size += value.byteLength;

        if (size > MAX_SIZE) {
          await reader.cancel();
          throw new Error("World image is too large.");
        }

        chunks.push(Buffer.from(value));
      }

      const buffer = Buffer.concat(chunks);

      const pngSignature = Buffer.from([
        137, 80, 78, 71, 13, 10, 26, 10
      ]);

      if (
        buffer.length < 8 ||
        !buffer.subarray(0, 8).equals(pngSignature)
      ) {
        continue;
      }

      const modified =
        response.headers.get("last-modified");

      const date = modified
        ? new Date(modified)
        : null;

      return {
        buffer,
        url,
        lastModified:
          date && !Number.isNaN(date.getTime())
            ? date
            : null
      };

    } catch (error) {
      console.error(
        "[RENDERWORLD]",
        url,
        error.message
      );
    }
  }

  return null;
}

function formatDate(date) {
  if (!date) return "Unavailable";

  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC"
  }) + " at " + date.toLocaleTimeString("en-GB", {
    hour12: false,
    timeZone: "UTC"
  }) + " (GMT)";
}

async function execute(interaction) {
  const input = interaction.options
    .getString("world", true)
    .trim();

  if (!/^[a-zA-Z0-9]{1,24}$/.test(input)) {
    return interaction.reply({
      content:
        "Please enter a valid Growtopia world name.",
      ephemeral: true
    });
  }

  const world = input.toLowerCase();

  await interaction.deferReply();

  try {
    const result = await fetchWorld(world);

    if (!result) {
      const embed = new EmbedBuilder()
        .setColor(0xFF5555)
        .setTitle("World Render Unavailable")
        .setDescription(
          `Unable to retrieve a render of **${world.toUpperCase()}**.\n\n` +
          "The world may not have been rendered yet, " +
          "or the render service may be unavailable."
        );

      return interaction.editReply({
        embeds: [embed]
      });
    }

    const filename = `${world}.png`;

    const attachment = new AttachmentBuilder(
      result.buffer,
      { name: filename }
    );

    const embed = new EmbedBuilder()
      .setColor(0x3498DB)
      .setTitle(`World: ${world.toUpperCase()}`)
      .setDescription(
        `Render file last modified: \`${formatDate(result.lastModified)}\``
      )
      .setImage(`attachment://${filename}`)
      .setFooter({
        text: interaction.user.username,
        iconURL: interaction.user.displayAvatarURL()
      })
      .setTimestamp();

    return interaction.editReply({
      embeds: [embed],
      files: [attachment]
    });

  } catch (error) {
    console.error("[RENDERWORLD]", error);

    return interaction.editReply({
      content:
        "An error occurred while retrieving the world render."
    });
  }
}

module.exports = {
  execute
};
