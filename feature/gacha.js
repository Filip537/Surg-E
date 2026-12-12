const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require("discord.js");

const { randomInt } = require("crypto");
const farm = require("./farm.js");

const GACHAS = Object.create(null);

function addGacha(key, name, event, color, rolls, rewards) {
  GACHAS[key] = {
    name,
    event,
    color,
    rolls,
    rewards: rewards.map(reward =>
      typeof reward === "string"
        ? [reward, 1, 100]
        : [
            reward[0],
            reward[1] ?? 1,
            reward[2] ?? 100
          ]
    )
  };
}

addGacha(
  "summer",
  "Summer Surprise",
  "SummerFest",
  0xF39C12,
  3,
  [
    "Banana Caution Cone",
    "Beach Ball",
    "Beach Umbrella",
    "Blue Flip Flops",
    "Chinos - Pastel Blue",
    "Chinos - Pastel Orange",
    ["Coconut Capsule", 1, 50],
    ["Coconut Crown", 1, 50],
    "Coconut Mocktail",
    ["Coral", 5, 150],
    "Cow Skull",
    "Crab Wall Mount",
    "Deck Chair",
    ["Fireworks", 5, 200],
    "Flamingo",
    "Floppy Straw Sun Hat",
    "Floral Lei",
    "Flying Disc",
    "Fruity Trousers",
    "Green Flip Flops",
    "Hammock",
    "Hula Bobblehead",
    "Life Ring",
    ["Lobster Onesie Claws", 1, 50],
    ["Lobster Onesie Hood", 1, 50],
    ["Lobster Onesie Suit", 1, 50],
    "Men's Swimsuit",
    ["Ocean Rock", 5, 150],
    "Paper Airplane",
    "Polo Shirt - Blue",
    "Polo Shirt - Pink",
    "Red Flip Flops",
    ["Resting Goggles", 1, 50],
    "Root Beer",
    ["Sand", 10, 200],
    ["Sand Palace", 3, 100],
    ["Seaweed", 10, 150],
    "Silk Bolt - Floral",
    "Slippers in Sand",
    "Spray Tan",
    "Straw Fedora",
    "Sun Block",
    ["Super Fireworks", 1, 10],
    "Swim Fins",
    "Swimming Cap",
    "Swimming Goggles",
    "Thermometer",
    "Tied-Up Towel",
    "Tiki Torch",
    ["Ultra Red Phoenix Fragment", 1, 1],
    ["Water Bucket", 5, 150],
    "Women's Swimsuit",
    "Zinc"
  ]
);

addGacha(
  "super_summer",
  "Super Summer Surprise",
  "SummerFest",
  0xFF9800,
  1,
  [
    "Atomic Fireball",
    "Bek and Cal",
    "Blender Bop",
    "Blue Flip Flops",
    "Clownfish Shirt",
    "Crab Claws",
    "Crab Hood",
    "Drowned Dreads",
    "Flamingo Hat",
    "Friendly Coconut",
    "Green Flip Flops",
    "Hula Bobblehead",
    "Inflatable Dolphin",
    "Leaf Propeller",
    ["Leaf Wings", 1, 20],
    ["Oceanic Crown", 1, 10],
    "Pet Turtle",
    "Picnic Table",
    "Red Flip Flops",
    "Summer Kite",
    ["Super Fireworks", 1, 30],
    "Surfboard"
  ]
);

addGacha(
  "artifact",
  "Summer Artifact Chest",
  "SummerFest",
  0xE67E22,
  1,
  [
    ["Super Summer Surprise", 1, 500],
    ["Super Fireworks", 1, 500],
    ["Ultra Blue Neptune Fragment", 1, 1],
    ["Ultra Red Phoenix Fragment", 1, 1]
  ]
);

addGacha(
  "gbc",
  "Golden Booty Chest",
  "Valentine's Week",
  0xE91E63,
  1,
  [
    ["Angel Wings", 1, 20],
    "Bear That Cares",
    "Booty Chest",
    "Bridal Dress with Train",
    ["Candy Heart", 1, 200],
    ["Chocolate Heart", 1, 200],
    "Cotton Candy Swirl",
    "Cotton Candy Swirl Background",
    "Dancing Candle",
    "Datemaster's Bling",
    "Datemaster's Rose",
    "Dating Dandy's Hair",
    "Dating Dandy's Suit",
    ["Lovebird Pendant", 1, 50],
    ["Love Bug", 1, 50],
    ["Love Charged Hands", 1, 50],
    ["Love Curtain", 2, 100],
    ["Love Portal", 1, 50],
    "Love Potion #8",
    ["Loveseat", 2, 100],
    ["Pegasus", 1, 10],
    ["Perfume", 1, 150],
    ["Pink Marble Arch", 10, 150],
    "Rink of Love",
    "Romantic Pic-Nic Basket",
    ["Rose Cape", 1, 50],
    ["Rose Rifle", 1, 50],
    "Ruby Necklace",
    "Silk Scarf",
    ["Sour Lollipop", 10, 200],
    "Strawberry Dress",
    "Strawberry Hair",
    ["Sweet Lollipop", 1, 200],
    "Tattooed Muscles",
    ["Teeny Angel Wings", 1, 20],
    "Teddy Bear Block",
    ["USMom's Talaria", 1, 10],
    "Valensign",
    ["Valentine", 1, 150],
    ["Valentine's Card", 1, 200],
    "Valentine Dress",
    ["Golden Heart Crystal", 1, 1]
  ]
);

addGacha(
  "super_gbc",
  "Super Golden Booty Chest",
  "Valentine's Week",
  0xFF4081,
  1,
  [
    ...GACHAS.gbc.rewards
      .filter(r => r[0] !== "Golden Heart Crystal")
      .map(r => [...r]),
    ["Angelic Circlet", 1, 25],
    ["Crimson Thief Coat", 1, 50],
    ["Crimson Thief Hair", 1, 50],
    ["Crimson Thief Mask", 1, 50],
    ["Crimson Thief Pants", 1, 50],
    ["Heart Balloons", 1, 50],
    ["Heartbreak Wings", 1, 10],
    ["Formal Rose Necktie", 1, 50],
    ["Formal Rose Shoulders", 1, 50],
    ["Lace Parasol", 1, 30],
    ["Mobile Suit Wings", 1, 10],
    ["Sparkling Mallet", 1, 20],
    ["Stained Glass Scepter", 1, 20]
  ]
);

addGacha(
  "winter_gift",
  "Winter Gift",
  "WinterFest",
  0x90CAF9,
  1,
  [
    "Pointy Sign",
    "Red Block",
    "Stinky Socks",
    "Tan Shirt",
    "Wooden Background",
    "Wooden Platform",
    "Aqua Block",
    "Boots",
    "Brown Hair",
    "Brown Shoes",
    "Danger Sign",
    "Evil Bricks",
    "Green Block",
    "Hot Head",
    "Messy Brown Hair",
    "Rock Platform",
    "Santa Pants",
    "Shallot Mustache",
    "Stone Wall",
    "Worthless Rags",
    "Axolotl Hoodie",
    "Biker Stache",
    "Black Pants",
    "Jeans",
    "Poppy",
    "Red Hair"
  ]
);

addGacha(
  "winter_cracker",
  "Winterfest Cracker",
  "WinterFest",
  0x42A5F5,
  1,
  [
    ["A Row of Winterfest Socks", 5, 100],
    "Armored WinterBot - Greaves",
    "Aurora Lantern",
    "Big Bauble",
    "Bodacious Blue Dancefloor",
    "Cherry Jelly Block",
    "Creme Crown",
    ["Dark Snowy Cave Background", 5, 100],
    "Deluxe Grow Spray",
    ["Deluxe Winterfest Cracker", 1, 10]
  ]
);

addGacha(
  "deluxe_cracker",
  "Deluxe Winterfest Cracker",
  "WinterFest",
  0x00BCD4,
  1,
  [
    ["Hammer Of Winter", 1, 10],
    "Ice Queen Winter Makeup",
    "Ice Serpent Scarf",
    "Icicle Lance",
    ["Mantle of Deepest Winter", 1, 5],
    ["Me11e's Snowshine", 1, 15],
    "Mountain Boots",
    "Mountain Cap",
    "Mountain Coat",
    "Parka Hood - Blue",
    "Penguin Beanie",
    "Rugged Winter Beard",
    ["Silverstar Bow", 1, 10],
    ["Sleigh of Winter", 1, 10],
    ["Super Snowball Launcher", 1, 10],
    "Snowflake Eyes",
    "Snowshoes",
    ["Staff of Deepest Winter", 1, 5],
    "Ursal Hood",
    "Windup Musical Box",
    "Winter Frost Bow",
    "Winterfest Dancefloor",
    "Winterfest Lantern"
  ]
);

addGacha(
  "winter_wish",
  "Winter Wish",
  "WinterFest",
  0xB3E5FC,
  1,
  GACHAS.winter_cracker.rewards.map(
    r => [r[0], 1, r[2]]
  )
);

addGacha(
  "black_box",
  "Black Friday Black Box",
  "Black Friday",
  0x252525,
  1,
  [
    ["Black and White Balloons", 10, 100],
    "Bleached Hair",
    ["Derpy Black Box Pet", 1, 20],
    "Gradient Trenchcoat",
    ["Growtopian Bean", 1, 5],
    ["Matrix Aura", 1, 25],
    ["Matrix Dirt", 10, 100],
    "Matrix Visor",
    "Metal Band Shirt",
    "Punk Jacket",
    "Punk Mask",
    ["Shadow Crown", 1, 2],
    ["Shadow Cubes Aura", 1, 10],
    "Shady Shades",
    "Slouch Beanie",
    "Streak Hair",
    "Tie Dye Hoodie",
    "Varsity Jacket",
    "Vortex Block",
    "Vortex Shirt",
    "Vortex Skirt",
    "Vortex Sunglasses"
  ]
);

addGacha(
  "black_box_xtreme",
  "Black Friday Black Box Xtreme",
  "Black Friday",
  0x512DA8,
  1,
  [
    "Black Radical Rollers",
    "Black Ultraviolet Charm",
    ["Blackfire Crown", 1, 10],
    "Matrix Aura",
    "Matrix Trenchcoat",
    "Matrix Visor",
    "Neon LED Mask",
    ["Noir American Eagle Wings", 1, 10],
    ["Pet Stealth Mech Robot", 1, 15],
    ["Scepter of Shadows", 1, 5],
    ["Shadow Crown", 1, 5],
    "Shadow Cubes Aura",
    ["Shadow Soul", 1, 3],
    "Shirt Rack",
    ["Slayer7's Nevermore", 1, 10],
    "Weather Machine - Black Digital Rain"
  ]
);

addGacha(
  "pineapple_box",
  "Pineapple Gift Box",
  "Super Pineapple Party",
  0xFFEB3B,
  1,
  [
    "Fruity Hat",
    "Petite Pineapple Hair Pin",
    "Pineapple Air Freshener",
    ["Pineapple Aura", 1, 20],
    ["Pineapple Blump Pet", 1, 20],
    "Pineapple Boardshorts"
  ]
);

addGacha(
  "lunar_chest",
  "Lunar Chest",
  "Lunar New Year",
  0xD32F2F,
  1,
  [
    "Iron Fan's Hair",
    "Jade Pillar",
    "Lunar Drum",
    "Lunar Food Cart",
    "Maneki-neko",
    ["Mythic Azure Crown", 1, 5],
    ["Mythic Tiger Crown", 1, 5],
    ["Mythic Tortoise Charm", 1, 5],
    ["Mythic Vermillion Crown", 1, 5],
    "Nezha's Pauldrons",
    ["Nezha's Wheels", 1, 15],
    "Pipa Jing's Instrument",
    "Raijin's Taiko",
    ["Riding Nian", 1, 10],
    "Scaled Shirt",
    ["Stack of Lanterns", 5, 100],
    ["Terracotta Couch", 5, 100],
    "Vase of Souls",
    "Weather Machine - Nian's Mountains",
    "Zodiac Rabbit Onesie"
  ]
);

addGacha(
  "fortune_cookie",
  "Fortune Cookie",
  "Lunar New Year",
  0xFFC107,
  1,
  [
    "Bamboo Hat",
    "Big Lock",
    "Chinese Crackers",
    ["Chinese Fireworks", 3, 100],
    ["Chinese Prayer Wheel", 5, 100],
    ["Chinese Temple Awning", 5, 100],
    ["Chinese Temple Background", 5, 100],
    ["Chinese Temple Pillar", 5, 100],
    ["Decorative Paper Wall", 5, 100],
    "Dragon Warrior Cape",
    "Growmoji Lucky Token",
    "Guardian Lion Statue",
    "Hanging Fan",
    "Huge Lock",
    "Incense Urn",
    ["Lucky Fortune Cookie", 1, 10],
    "Maneki-neko",
    "Monkey Mask",
    ["Pagoda Tower Block", 3, 100],
    "Rebel Jacket",
    "Red Dragon Body",
    "Red Dragon Head",
    "Red Dragon Legs",
    "Red Dragon Tail"
  ]
);

addGacha(
  "pearl_chest",
  "Pearl Chest",
  "Beach Party",
  0x80DEEA,
  1,
  [
    "Bouncer Shoes",
    "Cucumber Eyes",
    "Pearl Arch",
    ["Pearl Butterfly Wings", 1, 10],
    ["Pearl Castle Stone", 5, 100],
    ["Pearl Castle Stone Background", 5, 100],
    ["Pearl Castle Turret", 5, 100],
    "Pearl Floral Lei",
    "Pearl Lamp",
    "Pearl Pants",
    "Pearl Pointdexters",
    "Pearl Polo",
    "Pearl Pumps",
    "Pearl Tiki Crown",
    ["Pearl Wallpaper", 5, 100],
    ["Pet Pearl", 1, 15],
    ["Mother of Pearl", 5, 100],
    "Towel Turban"
  ]
);

addGacha(
  "bronze_pearl",
  "Bronze Pearl Chest",
  "Beach Party",
  0xCD7F32,
  1,
  [
    ["Pearl Castle Stone", 2, 100],
    ["Pearl Castle Stone Background", 2, 100],
    ["Pearl Castle Turret", 2, 100],
    "Pearl Floral Lei",
    ["Pearl Wallpaper", 2, 100],
    ["Mother of Pearl", 2, 100],
    "Pearl Arch",
    "Pearl Lamp",
    "Pearl Polo",
    "Pearl Pants",
    "Pearl Pumps"
  ]
);

addGacha(
  "golden_pearl",
  "Golden Pearl Chest",
  "Beach Party",
  0xFFD700,
  1,
  [
    "Pearl Bracelet",
    ["Pearl Butterfly Wings", 1, 25],
    "Pearl Floral Lei",
    "Pearl Lamp",
    "Pearl Pants",
    "Pearl Pointdexters",
    "Pearl Polo",
    "Pearl Pumps",
    "Pearl Tiki Crown",
    ["Pet Pearl", 1, 25],
    "Towel Turban",
    ["Vacation Van", 1, 10]
  ]
);

addGacha(
  "garuda",
  "Garuda Chest",
  "Garuda Event",
  0xD84315,
  1,
  [
    ["Garuda Feathers Background", 5, 100],
    "Lembuswana Crown",
    "Lembuswana Feet",
    "Lembuswana Mask",
    "Lembuswana Statue",
    "Lembuswana Tunic",
    "Lightning Lord's Boots",
    "Lightning Lord's Cap",
    "Lightning Lord's Mask",
    "Lightning Lord's Suit",
    "Mask of Ahool",
    "Mighty Legend Armor",
    "Mighty Legend Boots",
    "Mighty Legend Helm",
    "Mighty Legend Pants",
    "Monkey Statue",
    "Pocong Clothes",
    "Pocong Mask",
    "Pocong Statue",
    ["Rice Terrace Block", 5, 100],
    ["Rumah Adat Asmat", 5, 100],
    ["Sacred Temple", 5, 100],
    "Scarlet Rider's Armor",
    "Scarlet Rider's Boots",
    "Scarlet Rider's Mask"
  ]
);

addGacha(
  "golden_garuda",
  "Golden Garuda Chest",
  "Garuda Event",
  0xFFB300,
  1,
  [
    "Celestial Trousers",
    ["Divine Astras", 1, 10],
    "Ears of Ahool",
    "Feet of Ahool",
    "Garuda Armor",
    ["Garuda Battle Axe", 1, 10],
    "Garuda Boots",
    "Garuda Legs",
    "Garuda Mask",
    ["Garuda Mount", 1, 5],
    ["Garuda Wings", 1, 10],
    "Hear No Evil Sculpture",
    "Legs of Ahool",
    "Lembuswana Chestplate",
    "Lembuswana Crown",
    "Lembuswana Feet",
    "Lembuswana Mask",
    ["Lembuswana Trident", 1, 10],
    "Lembuswana Tunic",
    "Lightning Lord's Boots",
    "Lightning Lord's Mask",
    "Lightning Lord's Suit",
    "Lightning Lord's Trousers",
    "Mask of Ahool"
  ]
);

addGacha(
  "stuffins",
  "Stuffins' Support Package",
  "Thanksgiving Week",
  0x795548,
  1,
  [
    "Groovy Van Block",
    "Groovy Wallpaper",
    ["Organic Turkey Feather", 1, 25],
    ["Pvt. Stuffins' Pet", 1, 5],
    ["Riding Turkey", 1, 10],
    "Stuffins' Helmet",
    "Stuffins' Poster",
    ["Thanksgiving Frame", 5, 100],
    "Turkey Feather",
    ["Vintage Jukebox", 3, 100]
  ]
);

addGacha(
  "grow4good",
  "Grow4Good Gift Hamper",
  "Grow4Good Week",
  0x66BB6A,
  1,
  [
    "Angel Coat",
    "Angel Halo",
    "Backwards Ballcap",
    ["Bouncy Castle Block", 2, 100],
    "Cardboard Road Racer",
    "Cardboard Sea Surfer",
    "Care Pear",
    "Cheerful Skirt",
    "Cheerful Vest",
    "Cooking Supply Crate",
    "Donut Donation Box",
    "Field Medics Mecha Med Scarf",
    "Fishing Supply Crate",
    "Floating Hand",
    "Giving Growaxe",
    ["Grow4Good Special Gift Hamper", 1, 10],
    ["Gummy Bear Block - Green", 2, 100],
    ["Gummy Bear Block - Red", 2, 100],
    ["Gummy Bear Block - Yellow", 2, 100],
    "Hand Chair",
    "Healing Station Checkpoint",
    "Helping Hand",
    "Ice Cream Crown",
    "Peanutty Professor"
  ]
);

addGacha(
  "grow4good_special",
  "Grow4Good Special Gift Hamper",
  "Grow4Good Week",
  0x2E7D32,
  1,
  [
    "Angel and Devil",
    "Backwards Ballcap",
    "Buster Brush",
    "Cardboard Road Racer",
    "Care Pear",
    "Cheerful Pom-Poms",
    "Donut Donation Box",
    "Edison, The Lightbulb",
    "Field Medics Mecha Med Scarf",
    "Fish Tank Head",
    "Floating Hand",
    "Giving Growaxe",
    "Grow Voucher",
    ["Grow4Good Gift Hamper", 3, 100],
    "Growing Guardian Armor",
    "Growing Guardian Gauntlets",
    "Hand Chair",
    "Healing Beam",
    "Helping Hand",
    "Hype Train",
    "Ice Cream Crown",
    "Mechanical Assistance",
    "Muni's Caspiro",
    "One Winged Angel"
  ]
);

const guildRewards = [
  "Green Growsaber",
  "Blue Growsaber",
  "Red Growsaber",
  ["Black Growsaber", 1, 10],
  "Flamesaber",
  "Double Growsaber",
  "Wolf Whistle",
  "Skull Launcher",
  "Merlin Hat",
  "Dragon Hand",
  "Blacksmith's Apron",
  "Iron Mask",
  "Forge",
  "Anvil",
  ["Crystal Block", 1, 20],
  "Bear Spirit",
  "Rainbow Hair",
  "Intergalactic Warrior Hair",
  "Guild Banner - Normal (Horizontal)",
  "Guild Banner - Normal (Vertical)",
  "Guild Banner - Ornate (Horizontal)",
  "Guild Banner - Ornate (Vertical)",
  "Guild Entrance - Normal",
  "Guild Entrance - Ornate",
  "Guild Flag Pole - Spear"
];

addGacha(
  "bronze_guild",
  "Bronze Guild Chest",
  "Guild Events",
  0xCD7F32,
  1,
  guildRewards
);

addGacha(
  "silver_guild",
  "Silver Guild Chest",
  "Guild Events",
  0xC0C0C0,
  1,
  guildRewards
);

addGacha(
  "gold_guild",
  "Gold Guild Chest",
  "Guild Events",
  0xFFD700,
  1,
  guildRewards
);

addGacha(
  "growganoth",
  "Gift of Growganoth",
  "Halloween Week",
  0x6A1B9A,
  1,
  [
    "Spooky Gift",
    "Spooky Rags",
    "Spooky Box",
    ["Mimic Chest", 1, 20],
    ["Dark King's Offering", 1, 2]
  ]
);

addGacha(
  "golden_party",
  "Golden Party-In-A-Box",
  "Anniversary Week",
  0xFFD54F,
  1,
  [
    ["Air Horn", 2, 100],
    ["Black Party Table", 3, 100],
    ["Balloon Decoration", 5, 100],
    "Digital Pet Block",
    "Retro Computer",
    ["Party Couch", 3, 100],
    ["Party Punch Bowl", 3, 100],
    "Shiny Mannequin",
    ["Aluminiwings", 1, 20],
    "Candle Cake Crown",
    "Confetti Jump Pack",
    "Disco Dude's Jacket",
    "Disco Dude's Mullet",
    "Disco Dude's Shades",
    ["Golden Moyaimorph Mask", 1, 10],
    "Golden Party-In-A-Box Head",
    "Grow Cake Suit",
    "Growby"
  ]
);

function normalize(value) {
  return String(value || "")
    .normalize("NFKC")
    .replace(/[’‘]/g, "'")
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
    return farm.findItem(name) || null;
  } catch (error) {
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

function resolveRewards(gacha) {
  const rewards = [];

  for (const reward of gacha.rewards) {
    if (
      !Number.isInteger(reward[1]) ||
      reward[1] < 1 ||
      !Number.isInteger(reward[2]) ||
      reward[2] < 1
    ) {
      continue;
    }

    const item = findItem(reward[0]);

    rewards.push({
      name: item?.name || reward[0],
      id: item ? Number(item.id) : null,
      item: item || null,
      amount: reward[1],
      weight: reward[2]
    });
  }

  return rewards;
}
function rollReward(rewards) {
  if (!rewards.length) {
    throw new Error("No valid rewards available.");
  }

  const totalWeight = rewards.reduce(
    (sum, reward) => sum + reward.weight,
    0
  );

  let roll = randomInt(totalWeight);

  for (const reward of rewards) {
    roll -= reward.weight;

    if (roll < 0) {
      return { ...reward };
    }
  }

  throw new Error("Unable to roll reward.");
}

function generateRewards(key, gacha, amount = 1) {
  const pool = resolveRewards(gacha);

  if (!pool.length) {
    throw new Error(
      `No valid reward data for ${gacha.name}.`
    );
  }

  const rewards = [];

  let crystal = null;
  let crystalChance = 0;

  if (key === "super_gbc") {
    const normalPool = resolveRewards(GACHAS.gbc);

    crystal = normalPool.find(
      reward =>
        normalize(reward.name) ===
        normalize("Golden Heart Crystal")
    );

    const normalWeight = normalPool.reduce(
      (sum, reward) => sum + reward.weight,
      0
    );

    if (crystal && normalWeight > 0) {
      crystalChance = Math.min(
        1,
        (crystal.weight / normalWeight) * 4
      );
    }
  }

  for (let opening = 0; opening < amount; opening++) {
    if (
      crystal &&
      randomInt(1000000) <
        Math.floor(crystalChance * 1000000)
    ) {
      rewards.push({
        ...crystal,
        opening: opening + 1
      });

      continue;
    }

    for (let roll = 0; roll < gacha.rolls; roll++) {
      rewards.push({
        ...rollReward(pool),
        opening: opening + 1
      });
    }
  }

  return rewards;
}

function aggregateRewards(rewards) {
  const grouped = new Map();

  for (const reward of rewards) {
const key = reward.id ?? normalize(reward.name);

    if (!grouped.has(key)) {
      grouped.set(key, {
        ...reward,
        total: reward.amount,
        drops: 1
      });

      continue;
    }

    const existing = grouped.get(key);

    existing.total += reward.amount;
    existing.drops += 1;
  }

  return Array.from(grouped.values()).sort(
    (a, b) =>
      a.weight - b.weight ||
      b.total - a.total ||
      a.name.localeCompare(b.name)
  );
}

function getAliases(key) {
  const aliases = {
    summer: ["ss"],
    super_summer: ["sss"],
    gbc: ["gbc"],
    super_gbc: ["sgbc"],
    artifact: ["sac"],
    black_box: ["bfbb"],
    black_box_xtreme: ["bfbbx"]
  };

  return aliases[key] || [];
}

function buildButtons(key, userId) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`gacha:open:${key}:${userId}`)
      .setLabel("Open Again")
      .setStyle(ButtonStyle.Success),

    new ButtonBuilder()
      .setCustomId(`gacha:open10:${key}:${userId}`)
      .setLabel("Open 10")
      .setStyle(ButtonStyle.Primary)
  );
}

function buildSingleResult(
  interaction,
  key,
  gacha,
  rewards
) {
  const gachaItem = findItem(gacha.name);

  const mainEmbed = new EmbedBuilder()
    .setColor(gacha.color)
    .setAuthor({
      name: interaction.user.username,
      iconURL: interaction.user.displayAvatarURL()
    })
    .setTitle(gacha.name)
    .setDescription(
      [
        `**${gacha.event}**`,
        "",
        `You opened a **${gacha.name}**!`,
        "",
        `You received **${rewards.length} reward${rewards.length === 1 ? "" : "s"}**.`
      ].join("\n")
    )
    .setTimestamp();

  const thumbnail = getIcon(gachaItem);

  if (thumbnail) {
    mainEmbed.setThumbnail(thumbnail);
  }

  const rewardEmbeds = rewards.map(
    (reward, index) => {
      const embed = new EmbedBuilder()
        .setColor(gacha.color)
        .setAuthor({
          name: `Reward ${index + 1}`
        })
        .setDescription(
          `**${reward.amount.toLocaleString()} × ${reward.name}**`
        );

      const icon = getIcon(reward.item);

      if (icon) {
        embed.setThumbnail(icon);
      }

      return embed;
    }
  );

  if (rewardEmbeds.length) {
    rewardEmbeds[
      rewardEmbeds.length - 1
    ].setFooter({
      text: "GrowBuddy • Luck Simulator • Estimated drop rates"
    });
  }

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

function buildBulkResult(
  interaction,
  key,
  gacha,
  rewards,
  amount
) {
  const gachaItem = findItem(gacha.name);
  const grouped = aggregateRewards(rewards);

  const totalItems = grouped.reduce(
    (sum, reward) => sum + reward.total,
    0
  );

  const lines = grouped.map(
    reward =>
      `**${reward.total.toLocaleString()} ×** ${reward.name}`
  );

  const embed = new EmbedBuilder()
    .setColor(gacha.color)
    .setAuthor({
      name: interaction.user.username,
      iconURL: interaction.user.displayAvatarURL()
    })
    .setTitle(
      `Opening ${amount} × ${gacha.name}`
    )
    .setDescription(
      [
        `**${gacha.event}**`,
        "",
        "**__Rewards__**",
        "",
        ...lines,
        "",
        `**Total drops:** ${rewards.length}`,
        `**Total items:** ${totalItems.toLocaleString()}`,
        `**Unique items:** ${grouped.length}`
      ].join("\n")
    )
    .setFooter({
      text: "GrowBuddy • Luck Simulator • Estimated drop rates"
    })
    .setTimestamp();

  const thumbnail = getIcon(gachaItem);

  if (thumbnail) {
    embed.setThumbnail(thumbnail);
  }

  const highlightEmbeds = grouped
    .slice(0, 3)
    .map(reward => {
      const highlight = new EmbedBuilder()
        .setColor(gacha.color)
        .setDescription(
          `**${reward.total.toLocaleString()} × ${reward.name}**`
        );

      const icon = getIcon(reward.item);

      if (icon) {
        highlight.setThumbnail(icon);
      }

      return highlight;
    });

  return {
    embeds: [
      embed,
      ...highlightEmbeds
    ],
    components: [
      buildButtons(key, interaction.user.id)
    ],
    allowedMentions: {
      parse: []
    }
  };
}

function buildResult(
  interaction,
  key,
  gacha,
  amount = 1
) {
  const rewards = generateRewards(
    key,
    gacha,
    amount
  );

  if (amount === 1) {
    return buildSingleResult(
      interaction,
      key,
      gacha,
      rewards
    );
  }

  return buildBulkResult(
    interaction,
    key,
    gacha,
    rewards,
    amount
  );
}

function buildError(message) {
  return {
    embeds: [
      new EmbedBuilder()
        .setColor(0xED4245)
        .setTitle("Gacha Simulator")
        .setDescription(message)
    ],
    components: [],
    allowedMentions: {
      parse: []
    }
  };
}

async function autocomplete(interaction) {
  try {
    const focused = normalize(
      interaction.options.getFocused()
    );

    const choices = Object.entries(GACHAS)
      .map(([key, gacha]) => {
        const name = normalize(gacha.name);
        const event = normalize(gacha.event);
        const aliases = getAliases(key);

        let score = 0;

        if (!focused) {
          score = 1;
        } else if (name === focused) {
          score = 100;
        } else if (aliases.includes(focused)) {
          score = 95;
        } else if (name.startsWith(focused)) {
          score = 80;
        } else if (name.includes(focused)) {
          score = 60;
        } else if (event.includes(focused)) {
          score = 40;
        } else if (key.includes(focused)) {
          score = 20;
        }

        return {
          name: `${gacha.name} (${gacha.event})`,
          value: key,
          score
        };
      })
      .filter(choice => choice.score > 0)
      .sort(
        (a, b) =>
          b.score - a.score ||
          a.name.localeCompare(b.name)
      )
      .slice(0, 25)
      .map(({ name, value }) => ({
        name: name.slice(0, 100),
        value
      }));

    return await interaction.respond(choices);

  } catch (error) {
    console.error(
      "[GACHA AUTOCOMPLETE]",
      error.message
    );

    if (!interaction.responded) {
      await interaction.respond([])
        .catch(() => {});
    }
  }
}

async function execute(interaction) {
  try {
    const selected = interaction.options.getString(
      "item",
      true
    );

    const result = getGacha(selected);

    if (!result) {
      return await interaction.reply({
        content:
          "Please select a supported gacha item from the list.",
        ephemeral: true
      });
    }

    await interaction.deferReply();

    const [key, gacha] = result;

    const payload = buildResult(
      interaction,
      key,
      gacha,
      1
    );

    return await interaction.editReply(payload);

  } catch (error) {
    console.error(
      "[GACHA EXECUTE]",
      error.message
    );

    const payload = buildError(
      "Unable to open this item. Its reward data or item database may be unavailable."
    );

    if (
      interaction.deferred ||
      interaction.replied
    ) {
      return interaction.editReply(payload)
        .catch(() => {});
    }

    return interaction.reply(payload)
      .catch(() => {});
  }
}

async function handleButton(interaction) {
  try {
    const [
      prefix,
      action,
      key,
      ownerId
    ] = interaction.customId.split(":");

    if (prefix !== "gacha") return;

    if (
      action !== "open" &&
      action !== "open10"
    ) {
      return;
    }

    if (interaction.user.id !== ownerId) {
      return await interaction.reply({
        content:
          "Use /gacha to start your own luck test.",
        ephemeral: true
      });
    }

    const gacha = GACHAS[key];

    if (!gacha) {
      return await interaction.reply({
        content:
          "This gacha item is no longer available.",
        ephemeral: true
      });
    }

    await interaction.deferUpdate();

    const amount =
      action === "open10" ? 10 : 1;

    const payload = buildResult(
      interaction,
      key,
      gacha,
      amount
    );

    return await interaction.editReply(payload);

  } catch (error) {
    console.error(
      "[GACHA BUTTON]",
      error.message
    );

    const payload = {
      content:
        "Unable to generate rewards. Please try again.",
      ephemeral: true
    };

    if (
      interaction.deferred ||
      interaction.replied
    ) {
      return interaction.followUp(payload)
        .catch(() => {});
    }

    return interaction.reply(payload)
      .catch(() => {});
  }
}

console.log(
  `[GACHA] Loaded ${Object.keys(GACHAS).length} gacha selections.`
);

module.exports = {
  execute,
  autocomplete,
  handleButton
};
