const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require("discord.js");

const { randomInt } = require("crypto");
const farm = require("./farm.js");

const GACHAS = {
  summer: {
    name: "Summer Surprise",
    event: "SummerFest",
    color: 0xF39C12,
    rolls: 3,
    rewards: [
      ["Banana Caution Cone", 1, 100],
      ["Beach Ball", 1, 100],
      ["Beach Umbrella", 1, 100],
      ["Blue Flip Flops", 1, 100],
      ["Chinos - Pastel Blue", 1, 100],
      ["Chinos - Pastel Orange", 1, 100],
      ["Coconut Capsule", 1, 50],
      ["Coconut Crown", 1, 50],
      ["Coconut Mocktail", 1, 100],
      ["Coral", 5, 150],
      ["Cow Skull", 1, 100],
      ["Crab Wall Mount", 1, 100],
      ["Deck Chair", 1, 100],
      ["Fireworks", 5, 200],
      ["Flamingo", 1, 100],
      ["Floppy Straw Sun Hat", 1, 100],
      ["Floral Lei", 1, 100],
      ["Flying Disc", 1, 100],
      ["Fruity Trousers", 1, 100],
      ["Green Flip Flops", 1, 100],
      ["Hammock", 1, 100],
      ["Hula Bobblehead", 1, 100],
      ["Life Ring", 1, 100],
      ["Lobster Onesie Claws", 1, 50],
      ["Lobster Onesie Hood", 1, 50],
      ["Lobster Onesie Suit", 1, 50],
      ["Men's Swimsuit", 1, 100],
      ["Ocean Rock", 5, 150],
      ["Paper Airplane", 1, 100],
      ["Polo Shirt - Blue", 1, 100],
      ["Polo Shirt - Pink", 1, 100],
      ["Red Flip Flops", 1, 100],
      ["Resting Goggles", 1, 50],
      ["Root Beer", 1, 100],
      ["Sand", 10, 200],
      ["Sand Palace", 3, 100],
      ["Seaweed", 10, 150],
      ["Silk Bolt - Floral", 1, 100],
      ["Slippers in Sand", 1, 100],
      ["Spray Tan", 1, 100],
      ["Straw Fedora", 1, 100],
      ["Sun Block", 1, 100],
      ["Super Fireworks", 1, 10],
      ["Swim Fins", 1, 100],
      ["Swimming Cap", 1, 100],
      ["Swimming Goggles", 1, 100],
      ["Thermometer", 1, 100],
      ["Tied-Up Towel", 1, 100],
      ["Tiki Torch", 1, 100],
      ["Ultra Red Phoenix Fragment", 1, 1],
      ["Water Bucket", 5, 150],
      ["Women's Swimsuit", 1, 100],
      ["Zinc", 1, 100]
    ]
  },

  artifact: {
    name: "Summer Artifact Chest",
    event: "SummerFest",
    color: 0xE67E22,
    rolls: 1,
    rewards: [
      ["Super Summer Surprise", 1, 500],
      ["Super Fireworks", 1, 500],
      ["Ultra Blue Neptune Fragment", 1, 1],
      ["Ultra Red Phoenix Fragment", 1, 1]
    ]
  },

  gbc: {
    name: "Golden Booty Chest",
    event: "Valentine's Week",
    color: 0xE91E63,
    rolls: 1,
    rewards: [
      ["Angel Wings", 1, 20],
      ["Bear That Cares", 1, 100],
      ["Booty Chest", 1, 100],
      ["Bridal Dress with Train", 1, 100],
      ["Candy Heart", 1, 200],
      ["Chocolate Heart", 1, 200],
      ["Cotton Candy Swirl", 1, 100],
      ["Cotton Candy Swirl Background", 1, 100],
      ["Dancing Candle", 1, 100],
      ["Datemaster's Bling", 1, 100],
      ["Datemaster's Rose", 1, 100],
      ["Dating Dandy's Hair", 1, 100],
      ["Dating Dandy's Suit", 1, 100],
      ["Lovebird Pendant", 1, 50],
      ["Love Bug", 1, 50],
      ["Love Charged Hands", 1, 50],
      ["Love Curtain", 2, 100],
      ["Love Portal", 1, 50],
      ["Love Potion #8", 1, 100],
      ["Loveseat", 2, 100],
      ["Pegasus", 1, 10],
      ["Perfume", 1, 150],
      ["Pink Marble Arch", 10, 150],
      ["Rink of Love", 1, 100],
      ["Romantic Pic-Nic Basket", 1, 100],
      ["Rose Cape", 1, 50],
      ["Rose Rifle", 1, 50],
      ["Ruby Necklace", 1, 100],
      ["Silk Scarf", 1, 100],
      ["Sour Lollipop", 10, 200],
      ["Strawberry Dress", 1, 100],
      ["Strawberry Hair", 1, 100],
      ["Sweet Lollipop", 1, 200],
      ["Tattooed Muscles", 1, 100],
      ["Teeny Angel Wings", 1, 20],
      ["Teddy Bear Block", 1, 100],
      ["USMom's Talaria", 1, 10],
      ["Valensign", 1, 100],
      ["Valentine", 1, 150],
      ["Valentine's Card", 1, 200],
      ["Valentine Dress", 1, 100]
    ]
  }
};

function normalize(value) {
  return String(value || "")
    .normalize("NFKC")
    .trim()
    .toLowerCase();
}

function getGacha(value) {
  const search = normalize(value);

  return Object.entries(GACHAS).find(
    ([key, gacha]) =>
      normalize(key) === search ||
      normalize(gacha.name) === search
  ) || null;
}

function findItem(name) {
  try {
    return farm.findItem(name);
  } catch (error) {
    console.error("[GACHA DATABASE]", error.message);
    return null;
  }
}

function getIcon(item) {
  if (!item) return null;

  if (
    typeof item.image === "string" &&
    /^https?:\/\//i.test(item.image)
  ) {
    return item.image;
  }

  const id = Number(item.id);

  if (Number.isInteger(id) && id > 0) {
    return `https://cdn.growtopiawiki.com/sprites/${id}.png`;
  }

  return null;
}

function rollReward(rewards) {
  const totalWeight = rewards.reduce(
    (sum, reward) => sum + reward[2],
    0
  );

  let roll = randomInt(totalWeight);

  for (const reward of rewards) {
    roll -= reward[2];

    if (roll < 0) {
      return {
        name: reward[0],
        amount: reward[1],
        weight: reward[2]
      };
    }
  }

  throw new Error("Unable to roll gacha reward.");
}

function generateRewards(gacha) {
  return Array.from(
    { length: gacha.rolls },
    () => rollReward(gacha.rewards)
  );
}

function buildButtons(key, userId) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`gacha:open:${key}:${userId}`)
      .setLabel("Open Again")
      .setStyle(ButtonStyle.Success)
  );
}

function buildResult(interaction, key, gacha) {
  const rewards = generateRewards(gacha);
  const item = findItem(gacha.name);

  const mainEmbed = new EmbedBuilder()
    .setColor(gacha.color)
    .setAuthor({
      name: interaction.user.username,
      iconURL: interaction.user.displayAvatarURL()
    })
    .setTitle(gacha.name)
    .setDescription(
      `**${gacha.event}**\n\n` +
      `You opened a **${gacha.name}**!\n` +
      `You received the following rewards:`
    );

  const thumbnail = getIcon(item);

  if (thumbnail) {
    mainEmbed.setThumbnail(thumbnail);
  }

  const rewardEmbeds = rewards.map((reward, index) => {
    const rewardItem = findItem(reward.name);

    const embed = new EmbedBuilder()
      .setColor(gacha.color)
      .setAuthor({
        name: `Reward ${index + 1}`
      })
      .setDescription(
        `**${reward.amount} × ${reward.name}**`
      );

    const icon = getIcon(rewardItem);

    if (icon) {
      embed.setThumbnail(icon);
    }

    return embed;
  });

  rewardEmbeds[rewardEmbeds.length - 1]
    .setFooter({
      text: "GrowBuddy • Luck Simulator • Estimated drop rates"
    });

  return {
    embeds: [
      mainEmbed,
      ...rewardEmbeds
    ],
    components: [
      buildButtons(key, interaction.user.id)
    ],
    allowedMentions: {
      parse: []
    }
  };
}

async function autocomplete(interaction) {
  const focused = normalize(
    interaction.options.getFocused()
  );

  const choices = Object.entries(GACHAS)
    .filter(([key, gacha]) =>
      normalize(gacha.name).includes(focused) ||
      normalize(gacha.event).includes(focused) ||
      normalize(key).includes(focused)
    )
    .slice(0, 25)
    .map(([key, gacha]) => ({
      name: `${gacha.name} (${gacha.event})`,
      value: key
    }));

  return interaction.respond(choices);
}

async function execute(interaction) {
  const selected = interaction.options.getString(
    "item",
    true
  );

  const result = getGacha(selected);

  if (!result) {
    return interaction.reply({
      content: "Please select a supported gacha item.",
      ephemeral: true
    });
  }

  await interaction.deferReply();

  const [key, gacha] = result;

  return interaction.editReply(
    buildResult(interaction, key, gacha)
  );
}

async function handleButton(interaction) {
  const [prefix, action, key, ownerId] =
    interaction.customId.split(":");

  if (prefix !== "gacha" || action !== "open") {
    return;
  }

  if (interaction.user.id !== ownerId) {
    return interaction.reply({
      content: "Please use /gacha to open your own items.",
      ephemeral: true
    });
  }

  const gacha = GACHAS[key];

  if (!gacha) {
    return interaction.reply({
      content: "This gacha item is no longer available.",
      ephemeral: true
    });
  }

  await interaction.deferUpdate();

  return interaction.editReply(
    buildResult(interaction, key, gacha)
  );
}

module.exports = {
  execute,
  autocomplete,
  handleButton
};
