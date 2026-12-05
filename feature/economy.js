const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  AttachmentBuilder,
  PermissionFlagsBits
} = require("discord.js");

const Database = require("better-sqlite3");
const path = require("path");
const fs = require("fs");
const sharp = require("sharp");
const { randomUUID, randomInt } = require("crypto");

const EMOJIS = {
  gems: "<:dumbgem192x1922:1578618315230675064>",
  caduceus: "<:caduceus192x192:1578618310789042328>",
  wls: "<:worldlock192x192:1578618307282739310>"
};

const EMOJI_IDS = {
  gems: "1578618315230675064",
  caduceus: "1578618310789042328",
  wls: "1578618307282739310"
};

const CONFIG = {
  database: path.join(
    __dirname,
    "../economy.sqlite"
  ),

  background: path.join(
    __dirname,
    "../images/snowy.jpeg"
  ),

  color: 0x72d68c,

  maxBalance: 1000000000000,
  maxItemQuantity: 1000000,
  maxPurchaseQuantity: 100,
  maxTradeItems: 10,

  tradeTimeout: 120000,
  menuTimeout: 900000,

  marketTax: 0.02,
  maxMarketListings: 10,

  worldLockPrice: 2000,

  rareDropChannel: null,
  economyLogChannel: null,

  rewardPractice: false,
  rewardTraining: false,
  rewardExamination: false,
  rewardTournament: false,
  rewardDailyTask: true,
  rewardEmergency: false
};

const CURRENCIES = {
  wls: {
    name: "World Locks",
    singular: "World Lock",
    transferable: true,
    emoji: EMOJIS.wls
  },

  gems: {
    name: "Gems",
    singular: "Gem",
    transferable: false,
    emoji: EMOJIS.gems
  },

  caduceus: {
    name: "Caduceus",
    singular: "Caduceus",
    transferable: false,
    emoji: EMOJIS.caduceus
  }
};

const RARITIES = {
  common: {
    name: "Common",
    color: 0xb8b8b8
  },

  uncommon: {
    name: "Uncommon",
    color: 0x65d46e
  },

  rare: {
    name: "Rare",
    color: 0x459bff
  },

  epic: {
    name: "Epic",
    color: 0xb15cff
  },

  legendary: {
    name: "Legendary",
    color: 0xffcb45
  },

  mythic: {
    name: "Mythic",
    color: 0xff5577
  }
};

const ITEMS = {
  surgical_mask: {
    name: "Surgical Mask",
    description:
      "Reduces dirt accumulation by 5%.",
    rarity: "common",
    type: "equipment",
    slot: "face",
    tradeable: true,
    effects: {
      dirtReduction: 0.05
    }
  },

  surgical_cap: {
    name: "Surgical Cap",
    description:
      "Reduces skill failure chance by 3%.",
    rarity: "common",
    type: "equipment",
    slot: "head",
    tradeable: true,
    effects: {
      skillReduction: 0.03
    }
  },

  surgical_gown: {
    name: "Surgical Gown",
    description:
      "Reduces dirt accumulation by 10%.",
    rarity: "common",
    type: "equipment",
    slot: "shirt",
    tradeable: true,
    effects: {
      dirtReduction: 0.10
    }
  },

  surgical_gloves: {
    name: "Surgical Gloves",
    description:
      "Reduces skill failure chance by 5%.",
    rarity: "uncommon",
    type: "equipment",
    slot: "hand",
    tradeable: true,
    effects: {
      skillReduction: 0.05
    }
  },

  stethoscope: {
    name: "Stethoscope",
    description:
      "Reduces skill failure chance by 5%.",
    rarity: "uncommon",
    type: "equipment",
    slot: "accessory",
    tradeable: true,
    effects: {
      skillReduction: 0.05
    }
  },

  hospital_bed: {
    name: "Hospital Bed",
    description:
      "A collectible medical furniture item.",
    rarity: "rare",
    type: "collectible",
    tradeable: true
  },

  surgical_wings: {
    name: "Surgical Wings",
    description:
      "Increases surgery gem rewards by 10%.",
    rarity: "epic",
    type: "equipment",
    slot: "back",
    tradeable: true,
    effects: {
      gemBonus: 0.10
    }
  },

  golden_stethoscope: {
    name: "Golden Stethoscope",
    description:
      "Reduces skill failure chance by 15%.",
    rarity: "legendary",
    type: "equipment",
    slot: "accessory",
    tradeable: true,
    effects: {
      skillReduction: 0.15
    }
  },

  golden_surgical_wings: {
    name: "Golden Surgical Wings",
    description:
      "Increases gem rewards by 25%.",
    rarity: "legendary",
    type: "equipment",
    slot: "back",
    tradeable: true,
    effects: {
      gemBonus: 0.25
    }
  },

  thingamabob: {
    name: "Thingamabob",
    description:
      "Increases gem rewards by 20% and item drop chance by 25%.",
    rarity: "legendary",
    type: "equipment",
    slot: "hand",
    tradeable: true,
    effects: {
      gemBonus: 0.20,
      luckBonus: 0.25
    }
  },

  legendary_surgeon_set: {
    name: "Legendary Surgeon Set",
    description:
      "Reduces skill failures and increases gem rewards.",
    rarity: "mythic",
    type: "equipment",
    slot: "shirt",
    tradeable: false,
    effects: {
      skillReduction: 0.20,
      gemBonus: 0.25,
      dirtReduction: 0.15
    }
  },

  gem_potion: {
    name: "Gem Potion",
    description:
      "Doubles surgery gem rewards for 30 minutes.",
    rarity: "uncommon",
    type: "consumable",
    tradeable: true,
    duration: 30 * 60 * 1000,
    effects: {
      gemBonus: 1
    }
  },

  skill_potion: {
    name: "Skill Potion",
    description:
      "Reduces skill failure chance by 25% for 15 minutes.",
    rarity: "uncommon",
    type: "consumable",
    tradeable: true,
    duration: 15 * 60 * 1000,
    effects: {
      skillReduction: 0.25
    }
  },

  lucky_potion: {
    name: "Lucky Potion",
    description:
      "Doubles item drop chance for 30 minutes.",
    rarity: "rare",
    type: "consumable",
    tradeable: true,
    duration: 30 * 60 * 1000,
    effects: {
      luckBonus: 1
    }
  },

  surgeons_blessing: {
    name: "Surgeon's Blessing",
    description:
      "Reduces skill failure chance by 50% for 30 minutes.",
    rarity: "rare",
    type: "consumable",
    tradeable: false,
    duration: 30 * 60 * 1000,
    effects: {
      skillReduction: 0.50
    }
  },

  fortune_of_medicine: {
    name: "Fortune of Medicine",
    description:
      "Triples item drop chance for 30 minutes.",
    rarity: "epic",
    type: "consumable",
    tradeable: false,
    duration: 30 * 60 * 1000,
    effects: {
      luckBonus: 2
    }
  },

  master_surgeon_potion: {
    name: "Master Surgeon's Potion",
    description:
      "Improves surgical skill, gem rewards and item luck for 1 hour.",
    rarity: "legendary",
    type: "consumable",
    tradeable: false,
    duration: 60 * 60 * 1000,
    effects: {
      skillReduction: 0.40,
      gemBonus: 0.50,
      luckBonus: 0.50,
      dirtReduction: 0.25
    }
  },

  medical_insurance: {
    name: "Medical Insurance",
    description:
      "Protects against one eligible surgery failure cooldown.",
    rarity: "rare",
    type: "insurance",
    tradeable: true
  },

  mystery_surgery_box: {
    name: "Mystery Surgery Box",
    description:
      "Contains a random surgery-related item.",
    rarity: "rare",
    type: "container",
    tradeable: true
  }
};

const GEM_STORE = {
  world_lock: {
    name: "World Lock",
    currency: "gems",
    price: 2000,
    rewardCurrency: "wls",
    rewardAmount: 1
  },

  skill_potion: {
    currency: "gems",
    price: 5000,
    item: "skill_potion"
  },

  gem_potion: {
    currency: "gems",
    price: 7500,
    item: "gem_potion"
  },

  lucky_potion: {
    currency: "gems",
    price: 10000,
    item: "lucky_potion"
  },

  medical_insurance: {
    currency: "gems",
    price: 15000,
    item: "medical_insurance"
  },

  mystery_surgery_box: {
    currency: "gems",
    price: 20000,
    item: "mystery_surgery_box"
  }
};

const CADUCEUS_STORE = {
  surgeons_blessing: {
    currency: "caduceus",
    price: 10,
    item: "surgeons_blessing"
  },

  fortune_of_medicine: {
    currency: "caduceus",
    price: 25,
    item: "fortune_of_medicine"
  },

  master_surgeon_potion: {
    currency: "caduceus",
    price: 50,
    item: "master_surgeon_potion"
  },

  golden_stethoscope: {
    currency: "caduceus",
    price: 100,
    item: "golden_stethoscope"
  },

  golden_surgical_wings: {
    currency: "caduceus",
    price: 250,
    item: "golden_surgical_wings"
  },

  legendary_surgeon_set: {
    currency: "caduceus",
    price: 1000,
    item: "legendary_surgeon_set"
  }
};

const SURGERY_DROPS = [
  {
    item: "surgical_mask",
    chance: 15
  },
  {
    item: "surgical_cap",
    chance: 12
  },
  {
    item: "surgical_gown",
    chance: 10
  },
  {
    item: "surgical_gloves",
    chance: 5
  },
  {
    currency: "wls",
    amount: 1,
    chance: 5
  },
  {
    item: "stethoscope",
    chance: 3
  },
  {
    item: "hospital_bed",
    chance: 2
  },
  {
    item: "surgical_wings",
    chance: 0.5
  },
  {
    currency: "wls",
    amount: 100,
    chance: 0.1
  },
  {
    item: "thingamabob",
    chance: 0.01
  }
];

const GEM_REWARDS = {
  easy: [50, 150],
  normal: [150, 300],
  hard: [300, 600],
  challenging: [600, 1200],
  exclusive: [1000, 2000]
};

const MYSTERY_BOX_DROPS = [
  {
    item: "surgical_mask",
    weight: 25
  },
  {
    item: "surgical_cap",
    weight: 20
  },
  {
    item: "surgical_gown",
    weight: 20
  },
  {
    item: "surgical_gloves",
    weight: 15
  },
  {
    item: "stethoscope",
    weight: 10
  },
  {
    item: "hospital_bed",
    weight: 7
  },
  {
    item: "surgical_wings",
    weight: 2.9
  },
  {
    item: "thingamabob",
    weight: 0.1
  }
];

const menus = new Map();
const trades = new Map();

let db = null;
let clientInstance = null;
let cleanupTimer = null;

function createId() {
  return randomUUID()
    .replace(/-/g, "")
    .slice(0, 16);
}

function formatNumber(value) {
  return Number(value || 0)
    .toLocaleString("en-US");
}

function clamp(value, min, max) {
  return Math.max(
    min,
    Math.min(max, value)
  );
}

function fail(message) {
  const error = new Error(message);

  error.economyError = true;

  throw error;
}

function validateAmount(
  amount,
  max = CONFIG.maxBalance
) {
  amount = Number(amount);

  if (
    !Number.isSafeInteger(amount) ||
    amount <= 0 ||
    amount > max
  ) {
    fail("Please enter a valid amount.");
  }

  return amount;
}

function validateCurrency(currency) {
  if (
    !Object.prototype.hasOwnProperty.call(
      CURRENCIES,
      currency
    )
  ) {
    fail("Invalid currency.");
  }

  return currency;
}

function validateItem(itemId) {
  const item = ITEMS[itemId];

  if (!item) {
    fail("This item does not exist.");
  }

  return item;
}

function formatLocks(amount) {
  amount = Math.max(
    0,
    Math.floor(Number(amount) || 0)
  );

  const bgl = Math.floor(amount / 10000);

  const dl = Math.floor(
    (amount % 10000) / 100
  );

  const wl = amount % 100;

  const parts = [];

  if (bgl) {
    parts.push(`${formatNumber(bgl)} BGL`);
  }

  if (dl) {
    parts.push(`${dl} DL`);
  }

  if (wl || !parts.length) {
    parts.push(`${wl} WL`);
  }

  return parts.join(" ");
}

function currencyText(currency, amount) {
  validateCurrency(currency);

  if (currency === "wls") {
    return (
      `${EMOJIS.wls} ` +
      formatNumber(amount)
    );
  }

  return (
    `${CURRENCIES[currency].emoji} ` +
    formatNumber(amount)
  );
}

function initDatabase() {
  if (db) {
    return db;
  }

  db = new Database(CONFIG.database);

  db.pragma("journal_mode = WAL");
  db.pragma("synchronous = FULL");
  db.pragma("foreign_keys = ON");
  db.pragma("busy_timeout = 5000");

  db.exec(`
    CREATE TABLE IF NOT EXISTS accounts (
      guild_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      wls INTEGER NOT NULL DEFAULT 0
        CHECK(wls >= 0),
      gems INTEGER NOT NULL DEFAULT 0
        CHECK(gems >= 0),
      caduceus INTEGER NOT NULL DEFAULT 0
        CHECK(caduceus >= 0),
      total_gems INTEGER NOT NULL DEFAULT 0,
      total_caduceus INTEGER NOT NULL DEFAULT 0,
      total_rewards INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (guild_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS inventory (
      guild_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      item_id TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 0
        CHECK(quantity >= 0),
      PRIMARY KEY (
        guild_id,
        user_id,
        item_id
      )
    );

    CREATE TABLE IF NOT EXISTS equipment (
      guild_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      slot TEXT NOT NULL,
      item_id TEXT NOT NULL,
      PRIMARY KEY (
        guild_id,
        user_id,
        slot
      )
    );

    CREATE TABLE IF NOT EXISTS buffs (
      guild_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      item_id TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      PRIMARY KEY (
        guild_id,
        user_id,
        item_id
      )
    );

    CREATE TABLE IF NOT EXISTS rewards (
      guild_id TEXT NOT NULL,
      surgery_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      reward_json TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY (
        guild_id,
        surgery_id
      )
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      guild_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      type TEXT NOT NULL,
      currency TEXT,
      amount INTEGER,
      item_id TEXT,
      quantity INTEGER,
      reference TEXT,
      details TEXT,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS marketplace (
      id TEXT PRIMARY KEY,
      guild_id TEXT NOT NULL,
      seller_id TEXT NOT NULL,
      buyer_id TEXT,
      item_id TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      price INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      created_at INTEGER NOT NULL,
      completed_at INTEGER
    );

    CREATE INDEX IF NOT EXISTS idx_inventory_user
    ON inventory(guild_id, user_id);

    CREATE INDEX IF NOT EXISTS idx_buffs_user
    ON buffs(guild_id, user_id);

    CREATE INDEX IF NOT EXISTS idx_market_active
    ON marketplace(guild_id, status);

    CREATE INDEX IF NOT EXISTS idx_transactions_user
    ON transactions(guild_id, user_id);

    CREATE INDEX IF NOT EXISTS idx_rewards_user
    ON rewards(guild_id, user_id);
  `);

  return db;
}

function atomic(callback) {
  const database = initDatabase();

  return database
    .transaction(callback)
    .immediate();
}

function ensureAccount(guildId, userId) {
  const database = initDatabase();
  const now = Date.now();

  database.prepare(`
    INSERT OR IGNORE INTO accounts (
      guild_id,
      user_id,
      created_at,
      updated_at
    )
    VALUES (?, ?, ?, ?)
  `).run(
    String(guildId),
    String(userId),
    now,
    now
  );
}

function getBalance(guildId, userId) {
  ensureAccount(guildId, userId);

  const account = initDatabase()
    .prepare(`
      SELECT *
      FROM accounts
      WHERE guild_id = ?
      AND user_id = ?
    `)
    .get(guildId, userId);

  return {
    ...account,

    denominations: {
      bgl: Math.floor(
        account.wls / 10000
      ),

      dl: Math.floor(
        (account.wls % 10000) / 100
      ),

      wl: account.wls % 100
    }
  };
}

function logTransaction(
  guildId,
  userId,
  type,
  data = {}
) {
  initDatabase().prepare(`
    INSERT INTO transactions (
      id,
      guild_id,
      user_id,
      type,
      currency,
      amount,
      item_id,
      quantity,
      reference,
      details,
      created_at
    )
    VALUES (
      ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
    )
  `).run(
    createId(),
    guildId,
    userId,
    type,
    data.currency ?? null,
    data.amount ?? null,
    data.itemId ?? null,
    data.quantity ?? null,
    data.reference ?? null,

    data.details
      ? JSON.stringify(data.details)
      : null,

    Date.now()
  );
}

function changeCurrency(
  guildId,
  userId,
  currency,
  amount,
  reason = "adjustment",
  reference = null
) {
  validateCurrency(currency);

  if (
    !Number.isSafeInteger(amount) ||
    Math.abs(amount) > CONFIG.maxBalance
  ) {
    fail("Invalid currency adjustment.");
  }

  return atomic(() => {
    const account = getBalance(
      guildId,
      userId
    );

    const next = account[currency] + amount;

    if (next < 0) {
      fail(
        `You do not have enough ${CURRENCIES[currency].name}.`
      );
    }

    if (next > CONFIG.maxBalance) {
      fail("Currency balance limit reached.");
    }

    if (amount === 0) {
      return next;
    }

    initDatabase().prepare(`
      UPDATE accounts
      SET ${currency} = ?,
      updated_at = ?
      WHERE guild_id = ?
      AND user_id = ?
    `).run(
      next,
      Date.now(),
      guildId,
      userId
    );

    logTransaction(
      guildId,
      userId,
      reason,
      {
        currency,
        amount,
        reference
      }
    );

    return next;
  });
}

function addCurrency(
  guildId,
  userId,
  currency,
  amount,
  reason = "reward",
  reference = null
) {
  amount = validateAmount(amount);

  return changeCurrency(
    guildId,
    userId,
    currency,
    amount,
    reason,
    reference
  );
}

function removeCurrency(
  guildId,
  userId,
  currency,
  amount,
  reason = "purchase",
  reference = null
) {
  amount = validateAmount(amount);

  return changeCurrency(
    guildId,
    userId,
    currency,
    -amount,
    reason,
    reference
  );
}

function getItemQuantity(
  guildId,
  userId,
  itemId
) {
  validateItem(itemId);

  const row = initDatabase()
    .prepare(`
      SELECT quantity
      FROM inventory
      WHERE guild_id = ?
      AND user_id = ?
      AND item_id = ?
    `)
    .get(
      guildId,
      userId,
      itemId
    );

  return row?.quantity || 0;
}

function getEquippedItems(
  guildId,
  userId
) {
  return initDatabase()
    .prepare(`
      SELECT slot, item_id
      FROM equipment
      WHERE guild_id = ?
      AND user_id = ?
    `)
    .all(guildId, userId)
    .map(row => ({
      slot: row.slot,
      itemId: row.item_id,
      item: ITEMS[row.item_id]
    }))
    .filter(row => row.item);
}

function getAvailableItemQuantity(
  guildId,
  userId,
  itemId
) {
  const quantity = getItemQuantity(
    guildId,
    userId,
    itemId
  );

  const equipped = initDatabase()
    .prepare(`
      SELECT COUNT(*) AS total
      FROM equipment
      WHERE guild_id = ?
      AND user_id = ?
      AND item_id = ?
    `)
    .get(
      guildId,
      userId,
      itemId
    );

  return Math.max(
    0,
    quantity - equipped.total
  );
}

function getInventory(
  guildId,
  userId
) {
  const rows = initDatabase()
    .prepare(`
      SELECT item_id, quantity
      FROM inventory
      WHERE guild_id = ?
      AND user_id = ?
      AND quantity > 0
      ORDER BY item_id ASC
    `)
    .all(guildId, userId);

  return rows
    .filter(row => ITEMS[row.item_id])
    .map(row => ({
      id: row.item_id,
      quantity: row.quantity,
      ...ITEMS[row.item_id],

      available:
        getAvailableItemQuantity(
          guildId,
          userId,
          row.item_id
        )
    }));
}

function changeItem(
  guildId,
  userId,
  itemId,
  amount,
  reason = "item_adjustment",
  reference = null
) {
  validateItem(itemId);

  if (
    !Number.isSafeInteger(amount) ||
    amount === 0 ||
    Math.abs(amount) >
      CONFIG.maxItemQuantity
  ) {
    fail("Invalid item quantity.");
  }

  return atomic(() => {
    ensureAccount(guildId, userId);

    const current = getItemQuantity(
      guildId,
      userId,
      itemId
    );

    if (
      amount < 0 &&
      getAvailableItemQuantity(
        guildId,
        userId,
        itemId
      ) < Math.abs(amount)
    ) {
      fail(
        "You do not have enough available items. Unequip the item first."
      );
    }

    const next = current + amount;

    if (
      next < 0 ||
      next > CONFIG.maxItemQuantity
    ) {
      fail("Invalid inventory quantity.");
    }

    initDatabase().prepare(`
      INSERT INTO inventory (
        guild_id,
        user_id,
        item_id,
        quantity
      )
      VALUES (?, ?, ?, ?)

      ON CONFLICT (
        guild_id,
        user_id,
        item_id
      )
      DO UPDATE SET
        quantity = excluded.quantity
    `).run(
      guildId,
      userId,
      itemId,
      next
    );

    if (next === 0) {
      initDatabase().prepare(`
        DELETE FROM inventory
        WHERE guild_id = ?
        AND user_id = ?
        AND item_id = ?
      `).run(
        guildId,
        userId,
        itemId
      );
    }

    logTransaction(
      guildId,
      userId,
      reason,
      {
        itemId,
        quantity: amount,
        reference
      }
    );

    return next;
  });
}

function addItem(
  guildId,
  userId,
  itemId,
  quantity = 1,
  reason = "item_reward",
  reference = null
) {
  quantity = validateAmount(
    quantity,
    CONFIG.maxItemQuantity
  );

  return changeItem(
    guildId,
    userId,
    itemId,
    quantity,
    reason,
    reference
  );
}

function removeItem(
  guildId,
  userId,
  itemId,
  quantity = 1,
  reason = "item_removed",
  reference = null
) {
  quantity = validateAmount(
    quantity,
    CONFIG.maxItemQuantity
  );

  return changeItem(
    guildId,
    userId,
    itemId,
    -quantity,
    reason,
    reference
  );
}

function equipItem(
  guildId,
  userId,
  itemId
) {
  const item = validateItem(itemId);

  if (
    item.type !== "equipment" ||
    !item.slot
  ) {
    fail("This item cannot be equipped.");
  }

  return atomic(() => {
    if (
      getItemQuantity(
        guildId,
        userId,
        itemId
      ) < 1
    ) {
      fail("You do not own this item.");
    }

    initDatabase().prepare(`
      INSERT INTO equipment (
        guild_id,
        user_id,
        slot,
        item_id
      )
      VALUES (?, ?, ?, ?)

      ON CONFLICT (
        guild_id,
        user_id,
        slot
      )
      DO UPDATE SET
        item_id = excluded.item_id
    `).run(
      guildId,
      userId,
      item.slot,
      itemId
    );

    logTransaction(
      guildId,
      userId,
      "equip",
      {
        itemId,
        details: {
          slot: item.slot
        }
      }
    );

    return item;
  });
}

function unequipItem(
  guildId,
  userId,
  slot
) {
  return atomic(() => {
    const equipped = initDatabase()
      .prepare(`
        SELECT item_id
        FROM equipment
        WHERE guild_id = ?
        AND user_id = ?
        AND slot = ?
      `)
      .get(
        guildId,
        userId,
        slot
      );

    if (!equipped) {
      fail("Nothing is equipped in this slot.");
    }

    initDatabase().prepare(`
      DELETE FROM equipment
      WHERE guild_id = ?
      AND user_id = ?
      AND slot = ?
    `).run(
      guildId,
      userId,
      slot
    );

    logTransaction(
      guildId,
      userId,
      "unequip",
      {
        itemId: equipped.item_id
      }
    );

    return ITEMS[equipped.item_id];
  });
}

function getActiveBuffs(
  guildId,
  userId
) {
  const now = Date.now();

  return initDatabase()
    .prepare(`
      SELECT item_id, expires_at
      FROM buffs
      WHERE guild_id = ?
      AND user_id = ?
      AND expires_at > ?
      ORDER BY expires_at ASC
    `)
    .all(
      guildId,
      userId,
      now
    )
    .filter(row => ITEMS[row.item_id])
    .map(row => ({
      id: row.item_id,
      ...ITEMS[row.item_id],
      expiresAt: row.expires_at,
      remaining: row.expires_at - now
    }));
}

function activateBuff(
  guildId,
  userId,
  itemId
) {
  const item = validateItem(itemId);

  if (
    item.type !== "consumable" ||
    !item.duration
  ) {
    fail("This item is not a potion.");
  }

  return atomic(() => {
    const existing = initDatabase()
      .prepare(`
        SELECT expires_at
        FROM buffs
        WHERE guild_id = ?
        AND user_id = ?
        AND item_id = ?
      `)
      .get(
        guildId,
        userId,
        itemId
      );

    const now = Date.now();

    if (
      existing &&
      existing.expires_at > now
    ) {
      fail(
        "This buff is already active. Wait until it expires."
      );
    }

    removeItem(
      guildId,
      userId,
      itemId,
      1,
      "activate_buff"
    );

    const expiresAt =
      now + item.duration;

    initDatabase().prepare(`
      INSERT INTO buffs (
        guild_id,
        user_id,
        item_id,
        expires_at
      )
      VALUES (?, ?, ?, ?)

      ON CONFLICT (
        guild_id,
        user_id,
        item_id
      )
      DO UPDATE SET
        expires_at = excluded.expires_at
    `).run(
      guildId,
      userId,
      itemId,
      expiresAt
    );

    return {
      itemId,
      name: item.name,
      expiresAt
    };
  });
}

function getEmptyEffects() {
  return {
    skillReduction: 0,
    dirtReduction: 0,
    gemBonus: 0,
    luckBonus: 0,

    gemMultiplier: 1,
    luckMultiplier: 1,
    skillMultiplier: 1,
    dirtMultiplier: 1
  };
}

function getSurgeryEffects(
  guildId,
  userId,
  patient = null
) {
  if (
    patient &&
    (
      patient.training ||
      patient.trainingExam ||
      patient.practice ||
      patient.examination ||
      patient.tournament
    )
  ) {
    return getEmptyEffects();
  }

  const effects = getEmptyEffects();

  const equipment = getEquippedItems(
    guildId,
    userId
  );

  const buffs = getActiveBuffs(
    guildId,
    userId
  );

  const sources = [
    ...equipment.map(
      row => row.item.effects || {}
    ),

    ...buffs.map(
      row => row.effects || {}
    )
  ];

  for (const source of sources) {
    effects.skillReduction +=
      source.skillReduction || 0;

    effects.dirtReduction +=
      source.dirtReduction || 0;

    effects.gemBonus +=
      source.gemBonus || 0;

    effects.luckBonus +=
      source.luckBonus || 0;
  }

  effects.skillReduction = clamp(
    effects.skillReduction,
    0,
    0.75
  );

  effects.dirtReduction = clamp(
    effects.dirtReduction,
    0,
    0.50
  );

  effects.gemBonus = clamp(
    effects.gemBonus,
    0,
    2
  );

  effects.luckBonus = clamp(
    effects.luckBonus,
    0,
    3
  );

  effects.gemMultiplier =
    1 + effects.gemBonus;

  effects.luckMultiplier =
    1 + effects.luckBonus;

  effects.skillMultiplier =
    1 - effects.skillReduction;

  effects.dirtMultiplier =
    1 - effects.dirtReduction;

  return effects;
}

function consumeInsurance(
  guildId,
  userId,
  surgeryId
) {
  if (!surgeryId) {
    return false;
  }

  return atomic(() => {
    const previous = initDatabase()
      .prepare(`
        SELECT id
        FROM transactions
        WHERE guild_id = ?
        AND user_id = ?
        AND type = 'insurance_used'
        AND reference = ?
        LIMIT 1
      `)
      .get(
        guildId,
        userId,
        surgeryId
      );

    if (previous) {
      return true;
    }

    if (
      getItemQuantity(
        guildId,
        userId,
        "medical_insurance"
      ) < 1
    ) {
      return false;
    }

    removeItem(
      guildId,
      userId,
      "medical_insurance",
      1,
      "insurance_used",
      surgeryId
    );

    return true;
  });
}

function getDiagnosisName(patient) {
  if (
    typeof patient.diagnosis === "string"
  ) {
    return patient.diagnosis;
  }

  return (
    patient.diagnosis?.name ||
    patient.taskDisplayDiagnosis ||
    patient.selectedMalady ||
    "Unknown Diagnosis"
  );
}

function getSurgeryDifficulty(patient) {
  const name = String(
    getDiagnosisName(patient)
  ).toLowerCase();

  const difficulty = String(
    patient.diagnosis?.difficulty ||
    patient.difficulty ||
    ""
  ).toLowerCase();

  if (
    patient.taskExclusive ||
    name.includes("server exclusive") ||
    name.includes("mandarin") ||
    difficulty.includes("exclusive")
  ) {
    return "exclusive";
  }

  if (
    difficulty.includes("challenging") ||
    name.includes("systemic collapse")
  ) {
    return "challenging";
  }

  if (
    difficulty.includes("hard") ||
    [
      "broken everything",
      "serious head injury",
      "serious trauma",
      "massive trauma",
      "torn punching muscle",
      "gem cuts",
      "broken heart",
      "grumbleteeth",
      "chicken feet",
      "chaos infection",
      "lupus",
      "brainworms",
      "moldy guts",
      "ecto-bones",
      "fatty-liver"
    ].some(value =>
      name.includes(value)
    )
  ) {
    return "hard";
  }

  if (
    difficulty.includes("easy") ||
    [
      "broken arm",
      "broken leg",
      "bird flu",
      "turtle flu",
      "monkey flu",
      "nose job"
    ].some(value =>
      name.includes(value)
    )
  ) {
    return "easy";
  }

  return "normal";
}

function isEligibleSurgery(patient) {
  if (
    !patient ||
    !patient.id ||
    !patient.guildId ||
    !patient.userId ||
    !patient.finished ||
    !patient.success
  ) {
    return false;
  }

  if (
    patient.practice &&
    !CONFIG.rewardPractice
  ) {
    return false;
  }

  if (
    (
      patient.training ||
      patient.trainingExam
    ) &&
    !CONFIG.rewardTraining
  ) {
    return false;
  }

  if (
    patient.tournament &&
    !CONFIG.rewardTournament
  ) {
    return false;
  }

  if (
    patient.emergency &&
    !CONFIG.rewardEmergency
  ) {
    return false;
  }

  if (
    patient.examination &&
    !patient.task &&
    !CONFIG.rewardExamination
  ) {
    return false;
  }

  if (
    patient.task &&
    !CONFIG.rewardDailyTask
  ) {
    return false;
  }

  if (patient.draft) {
    return false;
  }

  return true;
}

function rollChance(chance) {
  const maximum = 1000000;

  const threshold = Math.floor(
    clamp(chance, 0, 100) *
    maximum / 100
  );

  return randomInt(
    0,
    maximum
  ) < threshold;
}

function rollSurgeryDrop(multiplier = 1) {
  const drops = [...SURGERY_DROPS]
    .sort((a, b) =>
      a.chance - b.chance
    );

  const totalChance = drops.reduce(
    (total, drop) =>
      total + drop.chance,
    0
  );

  const scale = Math.min(
    Math.max(0, multiplier),
    100 / totalChance
  );

  const roll = randomInt(
    0,
    1000000
  ) / 10000;

  let cumulative = 0;

  for (const drop of drops) {
    cumulative += drop.chance * scale;

    if (roll < cumulative) {
      return {
        ...drop,
        quantity: drop.amount || 1
      };
    }
  }

  return null;
}

function getRecordedReward(
  guildId,
  surgeryId
) {
  const row = initDatabase()
    .prepare(`
      SELECT reward_json
      FROM rewards
      WHERE guild_id = ?
      AND surgery_id = ?
    `)
    .get(
      guildId,
      surgeryId
    );

  if (!row) {
    return null;
  }

  return JSON.parse(row.reward_json);
}

function recordSurgery(patient) {
  if (!isEligibleSurgery(patient)) {
    return {
      rewarded: false,
      reason: "ineligible"
    };
  }

  const guildId = String(
    patient.guildId
  );

  const userId = String(
    patient.userId
  );

  const surgeryId = String(
    patient.id
  );

  return atomic(() => {
    const previous = getRecordedReward(
      guildId,
      surgeryId
    );

    if (previous) {
      if (previous.userId !== userId) {
        fail("Surgery reward ownership mismatch.");
      }

      return {
        ...previous,
        duplicate: true
      };
    }

    const difficulty =
      getSurgeryDifficulty(patient);

    const effects = getSurgeryEffects(
      guildId,
      userId,
      patient
    );

    const range =
      GEM_REWARDS[difficulty] ||
      GEM_REWARDS.normal;

    const baseGems = randomInt(
      range[0],
      range[1] + 1
    );

    const gems = Math.floor(
      baseGems *
      effects.gemMultiplier
    );

    const reward = {
      rewarded: true,
      duplicate: false,
      surgeryId,
      guildId,
      userId,
      difficulty,
      diagnosis: getDiagnosisName(patient),
      gems,
      caduceus: 1,
      wls: 0,
      items: [],
      createdAt: Date.now()
    };

    addCurrency(
      guildId,
      userId,
      "gems",
      gems,
      "surgery_reward",
      surgeryId
    );

    addCurrency(
      guildId,
      userId,
      "caduceus",
      1,
      "surgery_reward",
      surgeryId
    );

    const drop = rollSurgeryDrop(
      effects.luckMultiplier
    );

    if (drop?.currency) {
      addCurrency(
        guildId,
        userId,
        drop.currency,
        drop.amount,
        "surgery_drop",
        surgeryId
      );

      if (drop.currency === "wls") {
        reward.wls += drop.amount;
      }
    }

    if (drop?.item) {
      addItem(
        guildId,
        userId,
        drop.item,
        1,
        "surgery_drop",
        surgeryId
      );

      reward.items.push({
        id: drop.item,
        name: ITEMS[drop.item].name,
        rarity: ITEMS[drop.item].rarity,
        quantity: 1
      });
    }

    initDatabase().prepare(`
      UPDATE accounts
      SET total_gems = total_gems + ?,
      total_caduceus = total_caduceus + 1,
      total_rewards = total_rewards + 1,
      updated_at = ?
      WHERE guild_id = ?
      AND user_id = ?
    `).run(
      gems,
      Date.now(),
      guildId,
      userId
    );

    initDatabase().prepare(`
      INSERT INTO rewards (
        guild_id,
        surgery_id,
        user_id,
        reward_json,
        created_at
      )
      VALUES (?, ?, ?, ?, ?)
    `).run(
      guildId,
      surgeryId,
      userId,
      JSON.stringify(reward),
      Date.now()
    );

    return reward;
  });
}

function formatSurgeryReward(reward) {
  if (!reward?.rewarded) {
    return "";
  }

  const lines = [
    "**Surgery Rewards**",

    `${EMOJIS.gems} +${formatNumber(reward.gems)} Gems`,

    `${EMOJIS.caduceus} +${reward.caduceus} Caduceus`
  ];

  if (reward.wls > 0) {
    lines.push(
      `${EMOJIS.wls} +${formatNumber(reward.wls)} World Locks`
    );
  }

  for (const item of reward.items || []) {
    const rarity =
      RARITIES[item.rarity]?.name ||
      "Item";

    lines.push(
      `**${rarity} Drop:** ${item.name} ×${item.quantity}`
    );
  }

  return lines.join("\n");
}

async function announceRareReward(reward) {
  if (
    !clientInstance ||
    !CONFIG.rareDropChannel ||
    !reward?.rewarded ||
    reward.duplicate
  ) {
    return;
  }

  const rareItems = (
    reward.items || []
  ).filter(item =>
    [
      "epic",
      "legendary",
      "mythic"
    ].includes(item.rarity)
  );

  if (
    !rareItems.length &&
    reward.wls < 100
  ) {
    return;
  }

  const channel =
    await clientInstance.channels
      .fetch(CONFIG.rareDropChannel)
      .catch(() => null);

  if (
    !channel?.isTextBased() ||
    channel.guildId !== reward.guildId ||
    typeof channel.send !== "function"
  ) {
    return;
  }

  const lines = rareItems.map(
    item => `**${item.name}**`
  );

  if (reward.wls >= 100) {
    lines.push(
      `${EMOJIS.wls} ${formatLocks(reward.wls)}`
    );
  }

  const embed = new EmbedBuilder()
    .setColor(0xffcb45)
    .setTitle("Rare Surgery Reward")
    .setDescription(
      `<@${reward.userId}> received:\n\n` +
      lines.join("\n")
    )
    .addFields({
      name: "Diagnosis",
      value: String(
        reward.diagnosis
      ).slice(0, 1024)
    })
    .setTimestamp();

  await channel.send({
    embeds: [embed],
    allowedMentions: {
      parse: []
    }
  }).catch(error => {
    console.error(
      "[ECONOMY] Rare reward:",
      error.message
    );
  });
}

function purchaseShopItem(
  guildId,
  userId,
  shopType,
  productId,
  quantity = 1
) {
  quantity = validateAmount(
    quantity,
    CONFIG.maxPurchaseQuantity
  );

  const store =
    shopType === "gems"
      ? GEM_STORE
      : shopType === "caduceus"
        ? CADUCEUS_STORE
        : null;

  if (!store) {
    fail("Invalid shop.");
  }

  const product = store[productId];

  if (!product) {
    fail("This product is unavailable.");
  }

  const totalPrice = validateAmount(
    product.price * quantity
  );

  return atomic(() => {
    const reference = createId();

    removeCurrency(
      guildId,
      userId,
      product.currency,
      totalPrice,
      "shop_purchase",
      reference
    );

    if (product.rewardCurrency) {
      addCurrency(
        guildId,
        userId,
        product.rewardCurrency,
        product.rewardAmount * quantity,
        "shop_reward",
        reference
      );
    }

    if (product.item) {
      addItem(
        guildId,
        userId,
        product.item,
        quantity,
        "shop_reward",
        reference
      );
    }

    return {
      reference,
      productId,
      quantity,
      currency: product.currency,
      price: totalPrice,

      name:
        product.name ||
        ITEMS[product.item]?.name ||
        productId
    };
  });
}

function openMysteryBox(
  guildId,
  userId
) {
  return atomic(() => {
    removeItem(
      guildId,
      userId,
      "mystery_surgery_box",
      1,
      "open_mystery_box"
    );

    const total =
      MYSTERY_BOX_DROPS.reduce(
        (sum, drop) =>
          sum + drop.weight,
        0
      );

    let roll =
      randomInt(0, 1000000) /
      1000000 * total;

    let selected =
      MYSTERY_BOX_DROPS[
        MYSTERY_BOX_DROPS.length - 1
      ];

    for (
      const drop of MYSTERY_BOX_DROPS
    ) {
      roll -= drop.weight;

      if (roll < 0) {
        selected = drop;
        break;
      }
    }

    addItem(
      guildId,
      userId,
      selected.item,
      1,
      "mystery_box_reward"
    );

    return {
      id: selected.item,
      ...ITEMS[selected.item]
    };
  });
}

function transferWorldLocks(
  guildId,
  senderId,
  receiverId,
  amount
) {
  amount = validateAmount(amount);

  if (senderId === receiverId) {
    fail(
      "You cannot transfer World Locks to yourself."
    );
  }

  return atomic(() => {
    const reference = createId();

    removeCurrency(
      guildId,
      senderId,
      "wls",
      amount,
      "payment_sent",
      reference
    );

    addCurrency(
      guildId,
      receiverId,
      "wls",
      amount,
      "payment_received",
      reference
    );

    return {
      reference,
      senderId,
      receiverId,
      amount
    };
  });
}

function createMarketListing(
  guildId,
  sellerId,
  itemId,
  quantity,
  price
) {
  const item = validateItem(itemId);

  quantity = validateAmount(
    quantity,
    CONFIG.maxItemQuantity
  );

  price = validateAmount(price);

  if (!item.tradeable) {
    fail("This item cannot be sold.");
  }

  return atomic(() => {
    const active = initDatabase()
      .prepare(`
        SELECT COUNT(*) AS total
        FROM marketplace
        WHERE guild_id = ?
        AND seller_id = ?
        AND status = 'active'
      `)
      .get(
        guildId,
        sellerId
      );

    if (
      active.total >=
      CONFIG.maxMarketListings
    ) {
      fail(
        "You have reached the maximum number of market listings."
      );
    }

    const listingId = createId();

    removeItem(
      guildId,
      sellerId,
      itemId,
      quantity,
      "market_escrow",
      listingId
    );

    initDatabase().prepare(`
      INSERT INTO marketplace (
        id,
        guild_id,
        seller_id,
        item_id,
        quantity,
        price,
        status,
        created_at
      )
      VALUES (
        ?, ?, ?, ?, ?, ?,
        'active', ?
      )
    `).run(
      listingId,
      guildId,
      sellerId,
      itemId,
      quantity,
      price,
      Date.now()
    );

    return {
      id: listingId,
      guildId,
      sellerId,
      itemId,
      quantity,
      price
    };
  });
}

function getMarketListing(
  guildId,
  listingId
) {
  return initDatabase()
    .prepare(`
      SELECT *
      FROM marketplace
      WHERE guild_id = ?
      AND id = ?
    `)
    .get(
      guildId,
      listingId
    ) || null;
}

function getMarketListings(
  guildId,
  sellerId = null,
  page = 0,
  limit = 10
) {
  limit = clamp(
    Math.floor(Number(limit) || 10),
    1,
    25
  );

  page = clamp(
    Math.floor(Number(page) || 0),
    0,
    100000
  );

  const offset = page * limit;

  let rows;

  if (sellerId) {
    rows = initDatabase()
      .prepare(`
        SELECT *
        FROM marketplace
        WHERE guild_id = ?
        AND seller_id = ?
        AND status = 'active'
        ORDER BY created_at DESC
        LIMIT ? OFFSET ?
      `)
      .all(
        guildId,
        sellerId,
        limit,
        offset
      );
  } else {
    rows = initDatabase()
      .prepare(`
        SELECT *
        FROM marketplace
        WHERE guild_id = ?
        AND status = 'active'
        ORDER BY created_at DESC
        LIMIT ? OFFSET ?
      `)
      .all(
        guildId,
        limit,
        offset
      );
  }

  return rows.map(row => ({
    ...row,
    item: ITEMS[row.item_id]
  }));
}

function purchaseMarketListing(
  guildId,
  buyerId,
  listingId
) {
  return atomic(() => {
    const listing = getMarketListing(
      guildId,
      listingId
    );

    if (
      !listing ||
      listing.status !== "active"
    ) {
      fail(
        "This listing is no longer available."
      );
    }

    if (listing.seller_id === buyerId) {
      fail(
        "You cannot purchase your own listing."
      );
    }

    const tax = Math.floor(
      listing.price * CONFIG.marketTax
    );

    const sellerReceives =
      listing.price - tax;

    removeCurrency(
      guildId,
      buyerId,
      "wls",
      listing.price,
      "market_purchase",
      listingId
    );

    addCurrency(
      guildId,
      listing.seller_id,
      "wls",
      sellerReceives,
      "market_sale",
      listingId
    );

    addItem(
      guildId,
      buyerId,
      listing.item_id,
      listing.quantity,
      "market_received",
      listingId
    );

    const updated = initDatabase()
      .prepare(`
        UPDATE marketplace
        SET status = 'sold',
        buyer_id = ?,
        completed_at = ?
        WHERE guild_id = ?
        AND id = ?
        AND status = 'active'
      `)
      .run(
        buyerId,
        Date.now(),
        guildId,
        listingId
      );

    if (updated.changes !== 1) {
      fail(
        "This listing has already been purchased."
      );
    }

    if (tax > 0) {
      logTransaction(
        guildId,
        listing.seller_id,
        "market_tax",
        {
          currency: "wls",
          amount: -tax,
          reference: listingId
        }
      );
    }

    return {
      ...listing,
      buyerId,
      tax,
      sellerReceives,
      item: ITEMS[listing.item_id]
    };
  });
}

function cancelMarketListing(
  guildId,
  sellerId,
  listingId
) {
  return atomic(() => {
    const listing = getMarketListing(
      guildId,
      listingId
    );

    if (
      !listing ||
      listing.status !== "active"
    ) {
      fail(
        "This listing is no longer active."
      );
    }

    if (listing.seller_id !== sellerId) {
      fail(
        "You do not own this listing."
      );
    }

    addItem(
      guildId,
      sellerId,
      listing.item_id,
      listing.quantity,
      "market_return",
      listingId
    );

    const updated = initDatabase()
      .prepare(`
        UPDATE marketplace
        SET status = 'cancelled',
        completed_at = ?
        WHERE guild_id = ?
        AND id = ?
        AND status = 'active'
      `)
      .run(
        Date.now(),
        guildId,
        listingId
      );

    if (updated.changes !== 1) {
      fail("Unable to cancel listing.");
    }

    return listing;
  });
}

function normalizeTradeOffer(offer = {}) {
  const wls = Number(
    offer.wls || 0
  );

  if (
    !Number.isSafeInteger(wls) ||
    wls < 0 ||
    wls > CONFIG.maxBalance
  ) {
    fail("Invalid World Lock offer.");
  }

  const combined = new Map();

  for (const entry of offer.items || []) {
    const item = validateItem(entry.id);

    if (!item.tradeable) {
      fail(
        `${item.name} cannot be traded.`
      );
    }

    const quantity = validateAmount(
      entry.quantity,
      CONFIG.maxItemQuantity
    );

    const total =
      (combined.get(entry.id) || 0) +
      quantity;

    if (total > CONFIG.maxItemQuantity) {
      fail("Invalid trade quantity.");
    }

    combined.set(entry.id, total);
  }

  if (
    combined.size >
    CONFIG.maxTradeItems
  ) {
    fail("Too many items in this trade.");
  }

  return {
    wls,

    items: [...combined.entries()]
      .map(([id, quantity]) => ({
        id,
        quantity
      }))
  };
}

function validateTradeOffer(
  guildId,
  userId,
  offer
) {
  offer = normalizeTradeOffer(offer);

  const balance = getBalance(
    guildId,
    userId
  );

  if (balance.wls < offer.wls) {
    fail(
      "A participant does not have enough World Locks."
    );
  }

  for (const entry of offer.items) {
    const available =
      getAvailableItemQuantity(
        guildId,
        userId,
        entry.id
      );

    if (available < entry.quantity) {
      fail(
        `A participant does not have enough ${ITEMS[entry.id].name}.`
      );
    }
  }

  return offer;
}

function createTrade(
  guildId,
  channelId,
  senderId,
  receiverId
) {
  if (senderId === receiverId) {
    fail("You cannot trade with yourself.");
  }

  for (const trade of trades.values()) {
    if (
      trade.guildId === guildId &&
      trade.expiresAt > Date.now() &&
      !trade.finished &&
      (
        trade.users.includes(senderId) ||
        trade.users.includes(receiverId)
      )
    ) {
      fail(
        "One of the participants already has an active trade."
      );
    }
  }

  const trade = {
    id: createId(),
    guildId,
    channelId,

    users: [
      senderId,
      receiverId
    ],

    offers: {
      [senderId]: {
        wls: 0,
        items: []
      },

      [receiverId]: {
        wls: 0,
        items: []
      }
    },

    confirmed: {
      [senderId]: false,
      [receiverId]: false
    },

    accepted: false,
    finished: false,
    busy: false,
    revision: 0,

    message: null,
    messageId: null,

    createdAt: Date.now(),

    expiresAt:
      Date.now() +
      CONFIG.tradeTimeout
  };

  trades.set(trade.id, trade);

  return trade;
}

function getTrade(tradeId) {
  const trade = trades.get(tradeId);

  if (
    !trade ||
    trade.finished ||
    trade.expiresAt <= Date.now()
  ) {
    fail("This trade has expired.");
  }

  return trade;
}

function acceptTrade(tradeId, userId) {
  const trade = getTrade(tradeId);

  if (trade.users[1] !== userId) {
    fail(
      "Only the invited player can accept this trade."
    );
  }

  if (trade.busy) {
    fail("This trade is being processed.");
  }

  if (trade.accepted) {
    return trade;
  }

  trade.accepted = true;
  trade.revision++;

  trade.expiresAt =
    Date.now() +
    CONFIG.tradeTimeout;

  return trade;
}

function updateTradeOffer(
  tradeId,
  userId,
  offer,
  expectedRevision
) {
  const trade = getTrade(tradeId);

  if (!trade.users.includes(userId)) {
    fail("This is not your trade.");
  }

  if (
    !trade.accepted ||
    trade.busy
  ) {
    fail(
      "This trade is not ready."
    );
  }

  if (
    expectedRevision !== trade.revision
  ) {
    fail(
      "The trade has changed. Please reopen the offer."
    );
  }

  trade.offers[userId] =
    validateTradeOffer(
      trade.guildId,
      userId,
      offer
    );

  for (const participant of trade.users) {
    trade.confirmed[participant] = false;
  }

  trade.revision++;

  trade.expiresAt =
    Date.now() +
    CONFIG.tradeTimeout;

  return trade;
}

function executeTrade(trade) {
  if (
    trade.finished ||
    trade.busy ||
    !trade.accepted ||
    trade.expiresAt <= Date.now()
  ) {
    fail("This trade is no longer valid.");
  }

  const [first, second] = trade.users;

  if (
    !trade.confirmed[first] ||
    !trade.confirmed[second]
  ) {
    fail(
      "Both participants must confirm the trade."
    );
  }

  trade.busy = true;

  try {
    const result = atomic(() => {
      const firstOffer =
        validateTradeOffer(
          trade.guildId,
          first,
          trade.offers[first]
        );

      const secondOffer =
        validateTradeOffer(
          trade.guildId,
          second,
          trade.offers[second]
        );

      if (
        firstOffer.wls === 0 &&
        secondOffer.wls === 0 &&
        !firstOffer.items.length &&
        !secondOffer.items.length
      ) {
        fail("This trade is empty.");
      }

      const participants = [
        {
          from: first,
          to: second,
          offer: firstOffer
        },
        {
          from: second,
          to: first,
          offer: secondOffer
        }
      ];

      for (const entry of participants) {
        if (entry.offer.wls > 0) {
          removeCurrency(
            trade.guildId,
            entry.from,
            "wls",
            entry.offer.wls,
            "trade_sent",
            trade.id
          );
        }

        for (
          const item of entry.offer.items
        ) {
          removeItem(
            trade.guildId,
            entry.from,
            item.id,
            item.quantity,
            "trade_sent",
            trade.id
          );
        }
      }

      for (const entry of participants) {
        if (entry.offer.wls > 0) {
          addCurrency(
            trade.guildId,
            entry.to,
            "wls",
            entry.offer.wls,
            "trade_received",
            trade.id
          );
        }

        for (
          const item of entry.offer.items
        ) {
          addItem(
            trade.guildId,
            entry.to,
            item.id,
            item.quantity,
            "trade_received",
            trade.id
          );
        }
      }

      return {
        success: true,
        tradeId: trade.id,
        users: [...trade.users]
      };
    });

    trade.finished = true;
    trades.delete(trade.id);

    return result;
  } catch (error) {
    for (const userId of trade.users) {
      trade.confirmed[userId] = false;
    }

    trade.revision++;

    throw error;
  } finally {
    trade.busy = false;
  }
}

function confirmTrade(
  tradeId,
  userId,
  expectedRevision
) {
  const trade = getTrade(tradeId);

  if (!trade.users.includes(userId)) {
    fail("This is not your trade.");
  }

  if (
    !trade.accepted ||
    trade.busy
  ) {
    fail("This trade is not ready.");
  }

  if (
    expectedRevision !== trade.revision
  ) {
    fail(
      "The trade offer has changed. Review it again."
    );
  }

  trade.confirmed[userId] = true;

  if (
    trade.users.every(
      id => trade.confirmed[id]
    )
  ) {
    return executeTrade(trade);
  }

  return {
    success: false,
    waiting: true,
    trade
  };
}

function cancelTrade(
  tradeId,
  userId
) {
  const trade = getTrade(tradeId);

  if (!trade.users.includes(userId)) {
    fail("This is not your trade.");
  }

  if (trade.busy) {
    fail(
      "This trade is currently being processed."
    );
  }

  trade.finished = true;
  trades.delete(trade.id);

  return trade;
}

function getTransactionHistory(
  guildId,
  userId,
  limit = 20
) {
  limit = clamp(
    Math.floor(Number(limit) || 20),
    1,
    100
  );

  return initDatabase()
    .prepare(`
      SELECT *
      FROM transactions
      WHERE guild_id = ?
      AND user_id = ?
      ORDER BY created_at DESC
      LIMIT ?
    `)
    .all(
      guildId,
      userId,
      limit
    );
}

function adminAdjustCurrency(
  guildId,
  adminId,
  userId,
  action,
  currency,
  amount
) {
  validateCurrency(currency);

  if (
    !["add", "remove", "set"]
      .includes(action)
  ) {
    fail("Invalid administrator action.");
  }

  amount = Number(amount);

  if (
    !Number.isSafeInteger(amount) ||
    amount < 0 ||
    amount > CONFIG.maxBalance
  ) {
    fail("Invalid currency amount.");
  }

  return atomic(() => {
    const account = getBalance(
      guildId,
      userId
    );

    let adjustment = 0;

    if (action === "add") {
      adjustment = amount;
    }

    if (action === "remove") {
      adjustment = -amount;
    }

    if (action === "set") {
      adjustment =
        amount - account[currency];
    }

    return changeCurrency(
      guildId,
      userId,
      currency,
      adjustment,
      `admin_${action}`,
      adminId
    );
  });
}

function adminAdjustItem(
  guildId,
  adminId,
  userId,
  action,
  itemId,
  quantity
) {
  validateItem(itemId);

  if (
    !["add", "remove", "set"]
      .includes(action)
  ) {
    fail("Invalid administrator action.");
  }

  quantity = Number(quantity);

  if (
    !Number.isSafeInteger(quantity) ||
    quantity < 0 ||
    quantity > CONFIG.maxItemQuantity
  ) {
    fail("Invalid item quantity.");
  }

  return atomic(() => {
    const current = getItemQuantity(
      guildId,
      userId,
      itemId
    );

    let adjustment = 0;

    if (action === "add") {
      adjustment = quantity;
    }

    if (action === "remove") {
      adjustment = -quantity;
    }

    if (action === "set") {
      adjustment = quantity - current;
    }

    if (adjustment === 0) {
      return current;
    }

    return changeItem(
      guildId,
      userId,
      itemId,
      adjustment,
      `admin_item_${action}`,
      adminId
    );
  });
}

function formatDuration(milliseconds) {
  const seconds = Math.max(
    0,
    Math.ceil(milliseconds / 1000)
  );

  const hours = Math.floor(
    seconds / 3600
  );

  const minutes = Math.floor(
    (seconds % 3600) / 60
  );

  const remainingSeconds =
    seconds % 60;

  const parts = [];

  if (hours) {
    parts.push(`${hours}h`);
  }

  if (minutes) {
    parts.push(`${minutes}m`);
  }

  if (remainingSeconds || !parts.length) {
    parts.push(`${remainingSeconds}s`);
  }

  return parts.join(" ");
}

function escapeXML(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function createMenu(
  guildId,
  userId,
  type,
  data = {}
) {
  const menu = {
    id: createId(),
    guildId,
    userId,
    type,
    data,
    revision: 0,
    busy: false,

    expiresAt:
      Date.now() +
      CONFIG.menuTimeout
  };

  menus.set(menu.id, menu);

  return menu;
}

function getMenu(
  menuId,
  guildId,
  userId
) {
  const menu = menus.get(menuId);

  if (
    !menu ||
    menu.expiresAt <= Date.now()
  ) {
    menus.delete(menuId);

    fail(
      "This menu has expired. Please use the command again."
    );
  }

  if (
    menu.guildId !== guildId ||
    menu.userId !== userId
  ) {
    fail("This menu belongs to another user.");
  }

  menu.expiresAt =
    Date.now() +
    CONFIG.menuTimeout;

  return menu;
}

function createEmbed(
  title,
  description = null,
  color = CONFIG.color
) {
  const embed = new EmbedBuilder()
    .setTitle(title)
    .setColor(color);

  if (description) {
    embed.setDescription(description);
  }

  if (clientInstance?.user) {
    embed.setThumbnail(
      clientInstance.user.displayAvatarURL()
    );
  }

  return embed;
}

function createButton(
  customId,
  label,
  style = ButtonStyle.Secondary,
  disabled = false,
  emoji = null
) {
  const button = new ButtonBuilder()
    .setCustomId(customId)
    .setLabel(label)
    .setStyle(style)
    .setDisabled(disabled);

  if (emoji) {
    button.setEmoji(emoji);
  }

  return button;
}

async function privateReply(
  interaction,
  content
) {
  const payload =
    typeof content === "string"
      ? { content }
      : content;

  if (interaction.deferred) {
    return interaction.editReply(
      payload
    );
  }

  if (interaction.replied) {
    return interaction.followUp({
      ...payload,
      ephemeral: true
    });
  }

  return interaction.reply({
    ...payload,
    ephemeral: true
  });
}

async function cleanupExpiredSessions() {
  const now = Date.now();

  for (const [id, menu] of menus) {
    if (
      menu.expiresAt <= now &&
      !menu.busy
    ) {
      menus.delete(id);
    }
  }

  for (const [id, trade] of trades) {
    if (
      trade.expiresAt <= now &&
      !trade.busy
    ) {
      trade.finished = true;

      trades.delete(id);

      if (trade.message) {
        await trade.message.edit({
          embeds: [
            createEmbed(
              "Trade Expired",
              "The trade expired. No items or World Locks were transferred.",
              0x999999
            )
          ],

          components: []
        }).catch(() => {});
      }
    }
  }

  initDatabase().prepare(`
    DELETE FROM buffs
    WHERE expires_at <= ?
  `).run(now);
}

function start(client) {
  clientInstance = client;

  initDatabase();

  if (cleanupTimer) {
    clearInterval(cleanupTimer);
  }

  cleanupTimer = setInterval(() => {
    cleanupExpiredSessions()
      .catch(error => {
        console.error(
          "[ECONOMY] Cleanup:",
          error.message
        );
      });
  }, 30000);

  cleanupTimer.unref?.();

  
  console.log(
    "[ECONOMY] Economy system initialized."
  );
}

function stop() {
  if (cleanupTimer) {
    clearInterval(cleanupTimer);
    cleanupTimer = null;
  }

  menus.clear();
  trades.clear();
}

const CANVAS_COLORS = {
  white: "#F4F8FF",
  blue: "#B7E5FF",
  green: "#94EF45",
  yellow: "#FFD878",
  red: "#FF7777",
  purple: "#D3A5FF",
  border: "#83B9CF",
  background: "#19465D"
};

const EQUIPMENT_SLOTS = [
  "head",
  "face",
  "shirt",
  "hand",
  "back",
  "accessory"
];

const currencyImages = new Map();

let economyBackground = null;

async function getCurrencyImage(currency) {
  if (currencyImages.has(currency)) {
    return currencyImages.get(currency);
  }

  try {
    const response = await fetch(
      `https://cdn.discordapp.com/emojis/${EMOJI_IDS[currency]}.png?size=128`,
      {
        signal: AbortSignal.timeout(5000)
      }
    );

    if (!response.ok) {
      return null;
    }

    const buffer = Buffer.from(
      await response.arrayBuffer()
    );

    const image = await sharp(buffer)
      .resize(64, 64, {
        fit: "contain",
        background: {
          r: 0,
          g: 0,
          b: 0,
          alpha: 0
        }
      })
      .png()
      .toBuffer();

    currencyImages.set(currency, image);

    return image;
  } catch {
    return null;
  }
}

async function getEconomyBackground() {
  if (economyBackground) {
    return economyBackground;
  }

  try {
    economyBackground =
      await fs.promises.readFile(
        CONFIG.background
      );

    return economyBackground;
  } catch {
    return null;
  }
}

function canvasText(
  text,
  x,
  y,
  size = 28,
  color = CANVAS_COLORS.white,
  anchor = "start"
) {
  return `
    <text
      x="${x}"
      y="${y}"
      font-family="Arial, sans-serif"
      font-size="${size}"
      font-weight="bold"
      text-anchor="${anchor}"
      fill="${color}"
    >${escapeXML(text)}</text>
  `;
}

function canvasLine(
  y,
  width = 1000
) {
  return `
    <line
      x1="30"
      y1="${y}"
      x2="${width - 30}"
      y2="${y}"
      stroke="${CANVAS_COLORS.border}"
      stroke-opacity="0.55"
      stroke-width="2"
    />
  `;
}

function truncateText(value, max = 45) {
  value = String(value ?? "");

  return value.length > max
    ? value.slice(0, max - 3) + "..."
    : value;
}

async function renderEconomyCanvas(
  title,
  subtitle,
  height,
  body,
  images = []
) {
  const width = 1000;

  height = Math.max(
    300,
    Math.floor(height)
  );

  const background =
    await getEconomyBackground();

  let base;

  if (background) {
    base = await sharp(background)
      .resize(width, height, {
        fit: "cover"
      })
      .png()
      .toBuffer();
  } else {
    base = await sharp({
      create: {
        width,
        height,
        channels: 4,
        background:
          CANVAS_COLORS.background
      }
    })
      .png()
      .toBuffer();
  }

  const overlay = Buffer.from(`
    <svg
      width="${width}"
      height="${height}"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect
        width="${width}"
        height="${height}"
        fill="#153F60"
        opacity="0.42"
      />

      <rect
        x="3"
        y="3"
        width="${width - 6}"
        height="${height - 6}"
        rx="15"
        fill="none"
        stroke="${CANVAS_COLORS.border}"
        stroke-width="5"
      />

      ${canvasText(
        title,
        width / 2,
        55,
        42,
        CANVAS_COLORS.white,
        "middle"
      )}

      ${canvasText(
        truncateText(subtitle, 65),
        width / 2,
        93,
        24,
        CANVAS_COLORS.blue,
        "middle"
      )}

      ${canvasLine(115)}

      ${body}

      ${canvasLine(height - 55)}

      ${canvasText(
        "Surg-E Economy",
        width / 2,
        height - 20,
        20,
        CANVAS_COLORS.blue,
        "middle"
      )}
    </svg>
  `);

  const layers = [
    {
      input: overlay,
      top: 0,
      left: 0
    }
  ];

  for (const image of images) {
    if (
      image.input &&
      image.top >= 0 &&
      image.left >= 0
    ) {
      layers.push(image);
    }
  }

  return sharp(base)
    .composite(layers)
    .png()
    .toBuffer();
}

async function renderBalance(
  guildId,
  userId,
  username
) {
  const balance = getBalance(
    guildId,
    userId
  );

  const rows = [
    {
      currency: "wls",
      label: "World Locks",
      value: formatNumber(balance.wls),
      color: CANVAS_COLORS.yellow
    },
    {
      currency: "gems",
      label: "Gems",
      value: formatNumber(balance.gems),
      color: CANVAS_COLORS.red
    },
    {
      currency: "caduceus",
      label: "Caduceus",
      value: formatNumber(
        balance.caduceus
      ),
      color: CANVAS_COLORS.blue
    }
  ];

  let body = "";
  const images = [];

  for (
    let index = 0;
    index < rows.length;
    index++
  ) {
    const row = rows[index];
    const y = 175 + index * 105;

    body += canvasText(
      row.label,
      125,
      y,
      32
    );

    body += canvasText(
      row.value,
      950,
      y,
      36,
      row.color,
      "end"
    );

    const image =
      await getCurrencyImage(
        row.currency
      );

    if (image) {
      images.push({
        input: image,
        left: 35,
        top: y - 43
      });
    }

    if (index === 0) {
      body += canvasText(
        formatLocks(balance.wls),
        950,
        y + 34,
        22,
        CANVAS_COLORS.blue,
        "end"
      );
    }
  }

  body += canvasLine(435);

  body += canvasText(
    "Lifetime Surgery Rewards",
    35,
    475,
    29,
    CANVAS_COLORS.green
  );

  body += canvasText(
    `Successful Rewarded Surgeries: ${formatNumber(balance.total_rewards)}`,
    35,
    515,
    25
  );

  body += canvasText(
    `Total Gems Earned: ${formatNumber(balance.total_gems)}`,
    35,
    555,
    25
  );

  body += canvasText(
    `Total Caduceus Earned: ${formatNumber(balance.total_caduceus)}`,
    35,
    595,
    25
  );

  return renderEconomyCanvas(
    "Currency Balance",
    username,
    680,
    body,
    images
  );
}

async function renderInventory(
  guildId,
  userId,
  username,
  page = 0
) {
  const inventory = getInventory(
    guildId,
    userId
  );

  const pageSize = 8;

  const totalPages = Math.max(
    1,
    Math.ceil(
      inventory.length / pageSize
    )
  );

  page = clamp(
    page,
    0,
    totalPages - 1
  );

  const items = inventory.slice(
    page * pageSize,
    (page + 1) * pageSize
  );

  const equipped = getEquippedItems(
    guildId,
    userId
  );

  let body = canvasText(
    `Items: ${formatNumber(inventory.reduce(
      (sum, item) =>
        sum + item.quantity,
      0
    ))}`,
    35,
    155,
    27,
    CANVAS_COLORS.green
  );

  body += canvasText(
    `Page ${page + 1}/${totalPages}`,
    965,
    155,
    24,
    CANVAS_COLORS.blue,
    "end"
  );

  if (!items.length) {
    body += canvasText(
      "Your inventory is empty.",
      500,
      240,
      32,
      CANVAS_COLORS.blue,
      "middle"
    );

    body += canvasText(
      "Complete surgeries to collect rewards.",
      500,
      285,
      24,
      CANVAS_COLORS.white,
      "middle"
    );
  }

  for (
    let index = 0;
    index < items.length;
    index++
  ) {
    const item = items[index];

    const y = 205 + index * 75;

    const rarity =
      RARITIES[item.rarity] ||
      RARITIES.common;

    const color =
      "#" +
      rarity.color
        .toString(16)
        .padStart(6, "0");

    const isEquipped = equipped.some(
      row => row.itemId === item.id
    );

    body += canvasText(
      item.name,
      35,
      y,
      28,
      color
    );

    body += canvasText(
      `×${formatNumber(item.quantity)}`,
      960,
      y,
      30,
      CANVAS_COLORS.white,
      "end"
    );

    body += canvasText(
      `${rarity.name} | ${isEquipped ? "Equipped" : item.type}`,
      35,
      y + 30,
      20,
      CANVAS_COLORS.blue
    );

    body += canvasLine(y + 43);
  }

  const height = Math.max(
    370,
    230 + items.length * 75
  );

  const buffer =
    await renderEconomyCanvas(
      "Inventory",
      username,
      height,
      body
    );

  return {
    buffer,
    items,
    page,
    totalPages
  };
}

async function renderEquipment(
  guildId,
  userId,
  username
) {
  const equipped = getEquippedItems(
    guildId,
    userId
  );

  let body = "";

  for (
    let index = 0;
    index < EQUIPMENT_SLOTS.length;
    index++
  ) {
    const slot = EQUIPMENT_SLOTS[index];

    const item = equipped.find(
      row => row.slot === slot
    );

    const y = 165 + index * 65;

    body += canvasText(
      slot.charAt(0).toUpperCase() +
      slot.slice(1),
      35,
      y,
      27,
      CANVAS_COLORS.blue
    );

    body += canvasText(
      item
        ? item.item.name
        : "Empty",
      960,
      y,
      27,
      item
        ? CANVAS_COLORS.green
        : "#A5B7C5",
      "end"
    );

    body += canvasLine(y + 20);
  }

  const effects = getSurgeryEffects(
    guildId,
    userId
  );

  body += canvasText(
    "Combined Active Effects",
    35,
    580,
    29,
    CANVAS_COLORS.green
  );

  body += canvasText(
    `Skill Failure Reduction: ${Math.round(effects.skillReduction * 100)}%`,
    35,
    625,
    24
  );

  body += canvasText(
    `Dirt Reduction: ${Math.round(effects.dirtReduction * 100)}%`,
    35,
    665,
    24
  );

  body += canvasText(
    `Gem Bonus: +${Math.round(effects.gemBonus * 100)}%`,
    35,
    705,
    24
  );

  body += canvasText(
    `Item Luck Bonus: +${Math.round(effects.luckBonus * 100)}%`,
    35,
    745,
    24
  );

  return renderEconomyCanvas(
    "Surgical Equipment",
    username,
    825,
    body
  );
}

async function renderBuffs(
  guildId,
  userId,
  username
) {
  const buffs = getActiveBuffs(
    guildId,
    userId
  );

  let body = "";

  if (!buffs.length) {
    body += canvasText(
      "No active buffs.",
      500,
      205,
      32,
      CANVAS_COLORS.blue,
      "middle"
    );

    body += canvasText(
      "Activate potions from your inventory.",
      500,
      250,
      24,
      CANVAS_COLORS.white,
      "middle"
    );
  }

  for (
    let index = 0;
    index < buffs.length;
    index++
  ) {
    const buff = buffs[index];

    const y = 165 + index * 90;

    body += canvasText(
      buff.name,
      35,
      y,
      30,
      CANVAS_COLORS.green
    );

    body += canvasText(
      formatDuration(buff.remaining),
      960,
      y,
      26,
      CANVAS_COLORS.yellow,
      "end"
    );

    body += canvasText(
      truncateText(
        buff.description,
        72
      ),
      35,
      y + 35,
      20,
      CANVAS_COLORS.blue
    );

    body += canvasLine(y + 50);
  }

  return renderEconomyCanvas(
    "Active Buffs",
    username,
    Math.max(
      350,
      205 + buffs.length * 90
    ),
    body
  );
}

function getStore(shopType) {
  if (shopType === "gems") {
    return GEM_STORE;
  }

  if (shopType === "caduceus") {
    return CADUCEUS_STORE;
  }

  fail("Invalid shop.");
}

function getProductName(
  productId,
  product
) {
  return (
    product.name ||
    ITEMS[product.item]?.name ||
    productId
  );
}

function getProductDescription(product) {
  if (product.rewardCurrency === "wls") {
    return "Main trading currency.";
  }

  return (
    ITEMS[product.item]?.description ||
    "Surgical reward."
  );
}

async function renderShop(
  guildId,
  userId,
  shopType
) {
  const store = getStore(shopType);

  const balance = getBalance(
    guildId,
    userId
  );

  const products = Object.entries(store);

  let body = canvasText(
    `Available: ${formatNumber(balance[shopType])}`,
    960,
    155,
    28,
    CANVAS_COLORS.green,
    "end"
  );

  const images = [];

  const currencyImage =
    await getCurrencyImage(shopType);

  for (
    let index = 0;
    index < products.length;
    index++
  ) {
    const [
      productId,
      product
    ] = products[index];

    const y = 215 + index * 85;

    body += canvasText(
      getProductName(
        productId,
        product
      ),
      35,
      y,
      28
    );

    body += canvasText(
      formatNumber(product.price),
      900,
      y,
      28,
      CANVAS_COLORS.yellow,
      "end"
    );

    body += canvasText(
      truncateText(
        getProductDescription(product),
        75
      ),
      35,
      y + 32,
      20,
      CANVAS_COLORS.blue
    );

    if (currencyImage) {
      const smallIcon =
        await sharp(currencyImage)
          .resize(35, 35)
          .png()
          .toBuffer();

      images.push({
        input: smallIcon,
        left: 915,
        top: y - 27
      });
    }

    body += canvasLine(y + 47);
  }

  return renderEconomyCanvas(
    shopType === "gems"
      ? "Gem Store"
      : "Caduceus Exchange",

    "Select an item to purchase",

    225 + products.length * 85,

    body,

    images
  );
}

function economyPayload(
  title,
  description,
  buffer = null,
  components = []
) {
  const embed = createEmbed(
    title,
    description
  );

  const files = [];

  if (buffer) {
    files.push(
      new AttachmentBuilder(
        buffer,
        {
          name: "economy.png"
        }
      )
    );

    embed.setImage(
      "attachment://economy.png"
    );
  }

  return {
    content: null,
    embeds: [embed],
    attachments: [],
    files,
    components,
    allowedMentions: {
      parse: []
    }
  };
}

function menuCustomId(
  menu,
  action,
  extra = ""
) {
  return [
    "eco",
    "menu",
    menu.id,
    menu.revision,
    action,
    extra
  ].join(":");
}

function menuButton(
  menu,
  action,
  label,
  style = ButtonStyle.Secondary,
  disabled = false,
  emoji = null
) {
  return createButton(
    menuCustomId(menu, action),
    label,
    style,
    disabled,
    emoji
  );
}

function createSelect(
  customId,
  placeholder,
  options
) {
  if (!options.length) {
    return null;
  }

  return new ActionRowBuilder()
    .addComponents(
      new StringSelectMenuBuilder()
        .setCustomId(customId)
        .setPlaceholder(placeholder)
        .setMinValues(1)
        .setMaxValues(1)
        .addOptions(
          options.slice(0, 25)
        )
    );
}

function inventoryNavigation(menu) {
  return new ActionRowBuilder()
    .addComponents(
      menuButton(
        menu,
        "items",
        "Items",
        ButtonStyle.Primary
      ),

      menuButton(
        menu,
        "equipment",
        "Equipment"
      ),

      menuButton(
        menu,
        "buffs",
        "Buffs"
      ),

      menuButton(
        menu,
        "listings",
        "My Listings"
      ),

      menuButton(
        menu,
        "shop",
        "Shop"
      )
    );
}

function shopNavigation(menu) {
  return new ActionRowBuilder()
    .addComponents(
      menuButton(
        menu,
        "gems",
        "Gem Store",
        ButtonStyle.Primary,
        false,
        EMOJI_IDS.gems
      ),

      menuButton(
        menu,
        "caduceus",
        "Exchange",
        ButtonStyle.Success,
        false,
        EMOJI_IDS.caduceus
      ),

      menuButton(
        menu,
        "market",
        "Market",
        ButtonStyle.Secondary,
        false,
        EMOJI_IDS.wls
      ),

      menuButton(
        menu,
        "items",
        "Inventory"
      )
    );
}

function paginationRow(
  menu,
  page,
  totalPages
) {
  return new ActionRowBuilder()
    .addComponents(
      menuButton(
        menu,
        "previous",
        "Previous",
        ButtonStyle.Secondary,
        page <= 0
      ),

      menuButton(
        menu,
        "refresh",
        `${page + 1}/${totalPages}`,
        ButtonStyle.Secondary
      ),

      menuButton(
        menu,
        "next",
        "Next",
        ButtonStyle.Secondary,
        page >= totalPages - 1
      )
    );
}

async function buildShopHome(menu) {
  const balance = getBalance(
    menu.guildId,
    menu.userId
  );

  const description = [
    "**Your Balance**",

    currencyText(
      "wls",
      balance.wls
    ),

    currencyText(
      "gems",
      balance.gems
    ),

    currencyText(
      "caduceus",
      balance.caduceus
    ),

    "",

    "**Gem Store**",
    "Purchase World Locks, potions and consumables.",

    "",

    "**Caduceus Exchange**",
    "Exchange Caduceus for exclusive surgical rewards.",

    "",

    "**Player Market**",
    "Purchase items from other surgeons using World Locks."
  ].join("\n");

  return economyPayload(
    "Surg-E Shop",
    description,
    null,
    [
      shopNavigation(menu)
    ]
  );
}

async function buildStoreMenu(menu) {
  const shopType = menu.type;

  const store = getStore(shopType);

  const options = Object.entries(store)
    .map(([id, product]) => ({
      label: getProductName(
        id,
        product
      ),

      value: id,

      description:
        `${formatNumber(product.price)} ${CURRENCIES[shopType].name}`,

      emoji: {
        id: EMOJI_IDS[shopType]
      }
    }));

  const select = createSelect(
    menuCustomId(
      menu,
      "product"
    ),

    "Select an item",

    options
  );

  const components = [
    shopNavigation(menu)
  ];

  if (select) {
    components.push(select);
  }

  const balance = getBalance(
    menu.guildId,
    menu.userId
  );

  const buffer = await renderShop(
    menu.guildId,
    menu.userId,
    shopType
  );

  return economyPayload(
    shopType === "gems"
      ? "Gem Store"
      : "Caduceus Exchange",

    `Available Balance: ${currencyText(
      shopType,
      balance[shopType]
    )}`,

    buffer,

    components
  );
}

async function buildInventoryMenu(menu) {
  const result = await renderInventory(
    menu.guildId,
    menu.userId,
    menu.data.username || "Surgeon",
    menu.data.page || 0
  );

  menu.data.page = result.page;

  const components = [
    inventoryNavigation(menu)
  ];

  const select = createSelect(
    menuCustomId(
      menu,
      "item"
    ),

    "Select an item to manage",

    result.items.map(item => ({
      label: item.name,

      value: item.id,

      description:
        `${RARITIES[item.rarity]?.name || "Item"} | Quantity: ${item.quantity}`
    }))
  );

  if (select) {
    components.push(select);
  }

  if (result.totalPages > 1) {
    components.push(
      paginationRow(
        menu,
        result.page,
        result.totalPages
      )
    );
  }

  return economyPayload(
    "Your Inventory",

    "Select an item to view its details, equip, use or sell it.",

    result.buffer,

    components
  );
}

async function buildEquipmentMenu(menu) {
  const equipped = getEquippedItems(
    menu.guildId,
    menu.userId
  );

  const components = [
    inventoryNavigation(menu)
  ];

  const select = createSelect(
    menuCustomId(
      menu,
      "unequip"
    ),

    "Select equipment to unequip",

    equipped.map(row => ({
      label: row.item.name,
      value: row.slot,
      description:
        `Equipped in ${row.slot}`
    }))
  );

  if (select) {
    components.push(select);
  }

  const buffer =
    await renderEquipment(
      menu.guildId,
      menu.userId,
      menu.data.username || "Surgeon"
    );

  return economyPayload(
    "Surgical Equipment",

    "Equip items from your inventory to receive passive benefits.",

    buffer,

    components
  );
}

async function buildBuffMenu(menu) {
  const buffs = getActiveBuffs(
    menu.guildId,
    menu.userId
  );

  const description = buffs.length
    ? buffs.map(buff =>
        `**${buff.name}**\nExpires <t:${Math.floor(buff.expiresAt / 1000)}:R>`
      ).join("\n\n")

    : "You currently have no active buffs.";

  const buffer = await renderBuffs(
    menu.guildId,
    menu.userId,
    menu.data.username || "Surgeon"
  );

  return economyPayload(
    "Active Buffs",
    description,
    buffer,
    [
      inventoryNavigation(menu)
    ]
  );
}

async function buildItemMenu(menu) {
  const itemId = menu.data.itemId;

  const item = validateItem(itemId);

  const quantity = getItemQuantity(
    menu.guildId,
    menu.userId,
    itemId
  );

  const available =
    getAvailableItemQuantity(
      menu.guildId,
      menu.userId,
      itemId
    );

  const equipped = getEquippedItems(
    menu.guildId,
    menu.userId
  ).some(row =>
    row.itemId === itemId
  );

  const rarity =
    RARITIES[item.rarity] ||
    RARITIES.common;

  const embed = createEmbed(
    item.name,
    [
      item.description,
      "",
      `**Rarity:** ${rarity.name}`,
      `**Owned:** ${formatNumber(quantity)}`,
      `**Available:** ${formatNumber(available)}`,
      `**Tradeable:** ${item.tradeable ? "Yes" : "No"}`,
      `**Type:** ${item.type}`
    ].join("\n"),

    rarity.color
  );

  const buttons = [];

  if (item.type === "equipment") {
    buttons.push(
      menuButton(
        menu,
        equipped
          ? "unequip_item"
          : "equip",

        equipped
          ? "Unequip"
          : "Equip",

        ButtonStyle.Success,

        quantity <= 0
      )
    );
  }

  if (item.type === "consumable") {
    buttons.push(
      menuButton(
        menu,
        "activate",
        "Activate",
        ButtonStyle.Success,
        available <= 0
      )
    );
  }

  if (item.type === "container") {
    buttons.push(
      menuButton(
        menu,
        "open_box",
        "Open",
        ButtonStyle.Success,
        available <= 0
      )
    );
  }

  if (item.tradeable) {
    buttons.push(
      menuButton(
        menu,
        "sell",
        "Sell",
        ButtonStyle.Primary,
        available <= 0
      )
    );
  }

  buttons.push(
    menuButton(
      menu,
      "items",
      "Back"
    )
  );

  return {
    content: null,
    embeds: [embed],
    attachments: [],
    files: [],

    components: [
      new ActionRowBuilder()
        .addComponents(buttons)
    ],

    allowedMentions: {
      parse: []
    }
  };
}

async function buildProductMenu(menu) {
  const shopType =
    menu.data.shopType;

  const productId =
    menu.data.productId;

  const product =
    getStore(shopType)[productId];

  if (!product) {
    fail("This product is unavailable.");
  }

  const balance = getBalance(
    menu.guildId,
    menu.userId
  );

  const quantity = clamp(
    menu.data.quantity || 1,
    1,
    CONFIG.maxPurchaseQuantity
  );

  menu.data.quantity = quantity;

  const total = product.price * quantity;

  const affordable =
    balance[product.currency] >= total;

  const description = [
    getProductDescription(product),

    "",

    `**Unit Price:** ${currencyText(
      product.currency,
      product.price
    )}`,

    `**Quantity:** ${quantity}`,

    `**Total Price:** ${currencyText(
      product.currency,
      total
    )}`,

    "",

    `**Your Balance:** ${currencyText(
      product.currency,
      balance[product.currency]
    )}`,

    "",

    affordable
      ? "Confirm your purchase below."
      : "You do not have enough currency."
  ].join("\n");

  return economyPayload(
    getProductName(
      productId,
      product
    ),

    description,

    null,

    [
      new ActionRowBuilder()
        .addComponents(
          menuButton(
            menu,
            "minus",
            "-1",
            ButtonStyle.Secondary,
            quantity <= 1
          ),

          menuButton(
            menu,
            "plus",
            "+1",
            ButtonStyle.Secondary,
            quantity >=
              CONFIG.maxPurchaseQuantity
          ),

          menuButton(
            menu,
            "plus10",
            "+10",
            ButtonStyle.Secondary,
            quantity >=
              CONFIG.maxPurchaseQuantity
          ),

          menuButton(
            menu,
            "purchase",
            "Purchase",
            ButtonStyle.Success,
            !affordable
          ),

          menuButton(
            menu,
            "back_store",
            "Back"
          )
        )
    ]
  );
}

function countMarketListings(
  guildId,
  sellerId = null
) {
  if (sellerId) {
    return initDatabase()
      .prepare(`
        SELECT COUNT(*) AS total
        FROM marketplace
        WHERE guild_id = ?
        AND seller_id = ?
        AND status = 'active'
      `)
      .get(
        guildId,
        sellerId
      ).total;
  }

  return initDatabase()
    .prepare(`
      SELECT COUNT(*) AS total
      FROM marketplace
      WHERE guild_id = ?
      AND status = 'active'
    `)
    .get(guildId).total;
}

async function buildMarketMenu(menu) {
  const own = menu.type === "listings";

  const sellerId = own
    ? menu.userId
    : null;

  const limit = 8;

  const total = countMarketListings(
    menu.guildId,
    sellerId
  );

  const totalPages = Math.max(
    1,
    Math.ceil(total / limit)
  );

  const page = clamp(
    menu.data.page || 0,
    0,
    totalPages - 1
  );

  menu.data.page = page;

  const listings = getMarketListings(
    menu.guildId,
    sellerId,
    page,
    limit
  );

  const description = listings.length
    ? listings.map(listing => [
        `**${listing.item?.name || listing.item_id} ×${listing.quantity}**`,

        `Price: ${currencyText(
          "wls",
          listing.price
        )}`,

        `Seller: <@${listing.seller_id}>`
      ].join("\n")).join("\n\n")

    : own
      ? "You have no active listings."
      : "There are no items available on the market.";

  const components = [
    own
      ? inventoryNavigation(menu)
      : shopNavigation(menu)
  ];

  const select = createSelect(
    menuCustomId(
      menu,
      "listing"
    ),

    "Select a listing",

    listings.map(listing => ({
      label:
        `${listing.item?.name || listing.item_id} ×${listing.quantity}`,

      value: listing.id,

      description:
        `${formatNumber(listing.price)} World Locks`,

      emoji: {
        id: EMOJI_IDS.wls
      }
    }))
  );

  if (select) {
    components.push(select);
  }

  components.push(
    paginationRow(
      menu,
      page,
      totalPages
    )
  );

  return economyPayload(
    own
      ? "Your Market Listings"
      : "Player Market",

    description,

    null,

    components
  );
}

async function buildListingMenu(menu) {
  const listing = getMarketListing(
    menu.guildId,
    menu.data.listingId
  );

  if (
    !listing ||
    listing.status !== "active"
  ) {
    menu.type = "market";

    return buildMarketMenu(menu);
  }

  const item = validateItem(
    listing.item_id
  );

  const own =
    listing.seller_id === menu.userId;

  const balance = getBalance(
    menu.guildId,
    menu.userId
  );

  const description = [
    item.description,

    "",

    `**Quantity:** ${listing.quantity}`,

    `**Seller:** <@${listing.seller_id}>`,

    `**Total Price:** ${currencyText(
      "wls",
      listing.price
    )}`,

    `**Your Balance:** ${currencyText(
      "wls",
      balance.wls
    )}`,

    "",

    own
      ? "Cancel this listing to return the items to your inventory."
      : "Confirm to purchase this listing."
  ].join("\n");

  return economyPayload(
    item.name,

    description,

    null,

    [
      new ActionRowBuilder()
        .addComponents(
          menuButton(
            menu,

            own
              ? "cancel_listing"
              : "buy_listing",

            own
              ? "Cancel Listing"
              : "Buy Item",

            own
              ? ButtonStyle.Danger
              : ButtonStyle.Success,

            !own &&
              balance.wls < listing.price
          ),

          menuButton(
            menu,
            own
              ? "listings"
              : "market",

            "Back"
          )
        )
    ]
  );
}

async function buildMenuPayload(menu) {
  switch (menu.type) {
    case "shop":
      return buildShopHome(menu);

    case "gems":
    case "caduceus":
      return buildStoreMenu(menu);

    case "items":
      return buildInventoryMenu(menu);

    case "equipment":
      return buildEquipmentMenu(menu);

    case "buffs":
      return buildBuffMenu(menu);

    case "item":
      return buildItemMenu(menu);

    case "product":
      return buildProductMenu(menu);

    case "market":
    case "listings":
      return buildMarketMenu(menu);

    case "listing":
      return buildListingMenu(menu);

    default:
      fail("Invalid economy menu.");
  }
}

function createTextInput(
  id,
  label,
  placeholder,
  required = true,
  value = null,
  style = TextInputStyle.Short
) {
  const input = new TextInputBuilder()
    .setCustomId(id)
    .setLabel(label)
    .setPlaceholder(placeholder)
    .setStyle(style)
    .setRequired(required);

  if (
    value !== null &&
    value !== undefined
  ) {
    input.setValue(
      String(value)
    );
  }

  return new ActionRowBuilder()
    .addComponents(input);
}

async function showSellModal(
  interaction,
  menu
) {
  const item = validateItem(
    menu.data.itemId
  );

  if (!item.tradeable) {
    fail("This item cannot be sold.");
  }

  const available =
    getAvailableItemQuantity(
      menu.guildId,
      menu.userId,
      menu.data.itemId
    );

  if (available <= 0) {
    fail("You have no available items.");
  }

  const modal = new ModalBuilder()
    .setCustomId(
      [
        "eco",
        "modal",
        "sell",
        menu.id,
        menu.revision
      ].join(":")
    )

    .setTitle("Create Market Listing")

    .addComponents(
      createTextInput(
        "quantity",
        "Quantity",
        `Available: ${available}`,
        true,
        "1"
      ),

      createTextInput(
        "price",
        "Total price in World Locks",
        "Example: 100",
        true
      )
    );

  return interaction.showModal(modal);
}

async function handleMenuInteraction(
  interaction
) {
  const [
    prefix,
    category,
    menuId,
    revisionText,
    action
  ] = interaction.customId.split(":");

  const menu = getMenu(
    menuId,
    interaction.guildId,
    interaction.user.id
  );

  if (
    Number(revisionText) !==
    menu.revision
  ) {
    fail(
      "This menu has changed. Please use the latest buttons."
    );
  }

  if (menu.busy) {
    fail(
      "Please wait for the previous action to finish."
    );
  }

  if (
    action === "sell" &&
    interaction.isButton()
  ) {
    return showSellModal(
      interaction,
      menu
    );
  }

  menu.busy = true;

  try {
    await interaction.deferUpdate();

    let notice = null;

    if (
      [
        "shop",
        "gems",
        "caduceus",
        "items",
        "equipment",
        "buffs",
        "market",
        "listings"
      ].includes(action)
    ) {
      menu.type = action;
      menu.data.page = 0;
    } else {
      switch (action) {
        case "previous":
          menu.data.page = Math.max(
            0,
            (menu.data.page || 0) - 1
          );
          break;

        case "next":
          menu.data.page =
            (menu.data.page || 0) + 1;
          break;

        case "refresh":
          break;

        case "item":
          if (
            !interaction.isStringSelectMenu()
          ) {
            fail("Invalid item selection.");
          }

          menu.data.itemId =
            interaction.values[0];

          validateItem(
            menu.data.itemId
          );

          menu.type = "item";
          break;

        case "equip": {
          const item = equipItem(
            menu.guildId,
            menu.userId,
            menu.data.itemId
          );

          notice =
            `Equipped **${item.name}**.`;

          break;
        }

        case "unequip_item": {
          const item = validateItem(
            menu.data.itemId
          );

          unequipItem(
            menu.guildId,
            menu.userId,
            item.slot
          );

          notice =
            `Unequipped **${item.name}**.`;

          break;
        }

        case "unequip": {
          if (
            !interaction.isStringSelectMenu()
          ) {
            fail("Invalid equipment selection.");
          }

          const item = unequipItem(
            menu.guildId,
            menu.userId,
            interaction.values[0]
          );

          notice =
            `Unequipped **${item.name}**.`;

          break;
        }

        case "activate": {
          const buff = activateBuff(
            menu.guildId,
            menu.userId,
            menu.data.itemId
          );

          notice =
            `Activated **${buff.name}**.\nExpires <t:${Math.floor(buff.expiresAt / 1000)}:R>.`;

          break;
        }

        case "open_box": {
          const reward = openMysteryBox(
            menu.guildId,
            menu.userId
          );

          notice =
            `You received **${reward.name}**.`;

          break;
        }

        case "product":
          if (
            !interaction.isStringSelectMenu()
          ) {
            fail("Invalid product selection.");
          }

          menu.data.shopType =
            menu.type;

          menu.data.productId =
            interaction.values[0];

          menu.data.quantity = 1;

          menu.type = "product";
          break;

        case "minus":
          menu.data.quantity = clamp(
            (menu.data.quantity || 1) - 1,
            1,
            CONFIG.maxPurchaseQuantity
          );
          break;

        case "plus":
          menu.data.quantity = clamp(
            (menu.data.quantity || 1) + 1,
            1,
            CONFIG.maxPurchaseQuantity
          );
          break;

        case "plus10":
          menu.data.quantity = clamp(
            (menu.data.quantity || 1) + 10,
            1,
            CONFIG.maxPurchaseQuantity
          );
          break;

        case "back_store":
          menu.type =
            menu.data.shopType;

          break;

        case "purchase": {
          const result = purchaseShopItem(
            menu.guildId,
            menu.userId,
            menu.data.shopType,
            menu.data.productId,
            menu.data.quantity || 1
          );

          notice = [
            "**Purchase Successful**",

            `Received: ${result.name} ×${result.quantity}`,

            `Paid: ${currencyText(
              result.currency,
              result.price
            )}`
          ].join("\n");

          menu.type =
            menu.data.shopType;

          break;
        }

        case "listing":
          if (
            !interaction.isStringSelectMenu()
          ) {
            fail("Invalid market selection.");
          }

          menu.data.listingId =
            interaction.values[0];

          menu.type = "listing";

          break;

        case "buy_listing": {
          const result =
            purchaseMarketListing(
              menu.guildId,
              menu.userId,
              menu.data.listingId
            );

          notice = [
            "**Purchase Successful**",

            `Received: ${result.item.name} ×${result.quantity}`,

            `Paid: ${currencyText(
              "wls",
              result.price
            )}`
          ].join("\n");

          menu.type = "market";

          break;
        }

        case "cancel_listing": {
          const listing =
            cancelMarketListing(
              menu.guildId,
              menu.userId,
              menu.data.listingId
            );

          notice =
            `Returned **${ITEMS[listing.item_id].name} ×${listing.quantity}** to your inventory.`;

          menu.type = "listings";

          break;
        }

        default:
          fail("Unknown economy action.");
      }
    }

    menu.revision++;

    const payload =
      await buildMenuPayload(menu);

    if (notice) {
      payload.content = notice;
    }

    await interaction.editReply(
      payload
    );
  } catch (error) {
    if (interaction.deferred) {
      await interaction.followUp({
        content:
          error.economyError
            ? error.message
            : "An error occurred while updating your economy menu.",

        ephemeral: true
      }).catch(() => {});

      try {
        menu.revision++;

        await interaction.editReply(
          await buildMenuPayload(menu)
        );
      } catch {}

      if (!error.economyError) {
        console.error(
          "[ECONOMY] Menu:",
          error.message
        );
      }

      return;
    }

    throw error;
  } finally {
    menu.busy = false;
  }
}

async function handleSellModal(
  interaction,
  menuId,
  revision
) {
  const menu = getMenu(
    menuId,
    interaction.guildId,
    interaction.user.id
  );

  if (
    menu.revision !== revision ||
    menu.type !== "item"
  ) {
    fail(
      "This inventory menu has changed."
    );
  }

  if (menu.busy) {
    fail("Please wait.");
  }

  menu.busy = true;

  try {
    await interaction.deferReply({
      ephemeral: true
    });

    const quantity = validateAmount(
      interaction.fields
        .getTextInputValue("quantity")
        .trim(),

      CONFIG.maxItemQuantity
    );

    const price = validateAmount(
      interaction.fields
        .getTextInputValue("price")
        .trim()
    );

    const listing =
      createMarketListing(
        menu.guildId,
        menu.userId,
        menu.data.itemId,
        quantity,
        price
      );

    menu.revision++;

    menu.type = "listings";

    menu.data.page = 0;

    const payload =
      await buildMenuPayload(menu);

    payload.content = [
      "**Item Listed Successfully**",

      `Item: ${ITEMS[listing.itemId].name} ×${listing.quantity}`,

      `Price: ${currencyText(
        "wls",
        listing.price
      )}`,

      "The listed items are securely held until sold or cancelled."
    ].join("\n");

    await interaction.editReply(
      payload
    );
  } finally {
    menu.busy = false;
  }
}

function tradeCustomId(
  trade,
  action
) {
  return [
    "eco",
    "trade",
    trade.id,
    trade.revision,
    action
  ].join(":");
}

function formatTradeOffer(offer) {
  const lines = [
    currencyText(
      "wls",
      offer.wls
    )
  ];

  for (const item of offer.items) {
    lines.push(
      `${ITEMS[item.id].name} ×${item.quantity}`
    );
  }

  if (!offer.items.length) {
    lines.push("No items offered.");
  }

  return lines.join("\n");
}

function buildTradePayload(
  trade,
  completed = false,
  cancelled = false
) {
  const [first, second] = trade.users;

  const title = completed
    ? "Trade Completed"
    : cancelled
      ? "Trade Cancelled"
      : "Player Trade";

  const embed = createEmbed(
    title,

    completed
      ? "All items and World Locks have been transferred successfully."

      : cancelled
        ? "No items or World Locks were transferred."

        : trade.accepted
          ? "Review both offers carefully. Changing an offer resets both confirmations."

          : `<@${first}> has invited <@${second}> to trade.`,

    completed
      ? 0x72d68c
      : cancelled
        ? 0xff7777
        : CONFIG.color
  );

  for (const userId of trade.users) {
    embed.addFields({
      name:
        userId === first
          ? "Player 1"
          : "Player 2",

      value: [
        `<@${userId}>`,

        "",

        formatTradeOffer(
          trade.offers[userId]
        ),

        "",

        completed
          ? "**Completed**"
          : trade.confirmed[userId]
            ? "**Confirmed**"
            : "**Not Confirmed**"
      ].join("\n"),

      inline: true
    });
  }

  if (
    completed ||
    cancelled
  ) {
    return {
      content: null,
      embeds: [embed],
      components: [],
      allowedMentions: {
        parse: []
      }
    };
  }

  embed.setFooter({
    text:
      "Both players must confirm before anything is transferred."
  });

  const components = [];

  if (!trade.accepted) {
    components.push(
      new ActionRowBuilder()
        .addComponents(
          createButton(
            tradeCustomId(
              trade,
              "accept"
            ),

            "Accept Trade",

            ButtonStyle.Success
          ),

          createButton(
            tradeCustomId(
              trade,
              "cancel"
            ),

            "Decline",

            ButtonStyle.Danger
          )
        )
    );
  } else {
    components.push(
      new ActionRowBuilder()
        .addComponents(
          createButton(
            tradeCustomId(
              trade,
              "offer"
            ),

            "Edit Offer",

            ButtonStyle.Primary
          ),

          createButton(
            tradeCustomId(
              trade,
              "confirm"
            ),

            "Confirm",

            ButtonStyle.Success
          ),

          createButton(
            tradeCustomId(
              trade,
              "cancel"
            ),

            "Cancel Trade",

            ButtonStyle.Danger
          )
        )
    );
  }

  return {
    content: null,
    embeds: [embed],
    components,

    allowedMentions: {
      parse: []
    }
  };
}

async function showTradeOfferModal(
  interaction,
  trade
) {
  if (!trade.accepted) {
    fail("The trade has not been accepted.");
  }

  const offer =
    trade.offers[interaction.user.id];

  const itemText = offer.items.map(
    item =>
      `${item.id}:${item.quantity}`
  ).join("\n");

  const modal = new ModalBuilder()
    .setCustomId(
      [
        "eco",
        "modal",
        "trade",
        trade.id,
        trade.revision
      ].join(":")
    )

    .setTitle("Edit Trade Offer")

    .addComponents(
      createTextInput(
        "wls",
        "World Locks",
        "Enter 0 if none",
        true,
        offer.wls
      ),

      createTextInput(
        "items",
        "Items (item_id:quantity)",
        "surgical_mask:1",
        false,
        itemText || null,
        TextInputStyle.Paragraph
      )
    );

  return interaction.showModal(modal);
}

function parseTradeItems(value) {
  const text = String(
    value || ""
  ).trim();

  if (!text) {
    return [];
  }

  const lines = text
    .split(/[\n,]+/)
    .map(line => line.trim())
    .filter(Boolean);

  if (
    lines.length >
    CONFIG.maxTradeItems
  ) {
    fail("Too many items in your offer.");
  }

  return lines.map(line => {
    const parts = line.split(":");

    if (parts.length !== 2) {
      fail(
        "Use item_id:quantity for each item."
      );
    }

    const name = parts[0]
      .trim()
      .toLowerCase();

    const itemId = Object.keys(ITEMS)
      .find(id =>
        id === name ||
        ITEMS[id].name
          .toLowerCase() === name
      );

    if (!itemId) {
      fail(
        `Unknown item: ${name}`
      );
    }

    return {
      id: itemId,

      quantity: validateAmount(
        parts[1].trim(),
        CONFIG.maxItemQuantity
      )
    };
  });
}

async function handleTradeInteraction(
  interaction
) {
  const [
    prefix,
    category,
    tradeId,
    revisionText,
    action
  ] = interaction.customId.split(":");

  const trade = getTrade(tradeId);

  if (
    trade.guildId !== interaction.guildId ||
    trade.channelId !== interaction.channelId
  ) {
    fail("This trade belongs to another channel.");
  }

  if (
    !trade.users.includes(
      interaction.user.id
    )
  ) {
    fail("You are not part of this trade.");
  }

  if (
    trade.messageId &&
    interaction.message?.id !==
      trade.messageId
  ) {
    fail("This trade message is invalid.");
  }

  if (
    Number(revisionText) !==
    trade.revision
  ) {
    fail(
      "The trade has changed. Use the latest buttons."
    );
  }

  if (
    trade.busy ||
    trade.uiBusy
  ) {
    fail("Please wait.");
  }

  if (action === "offer") {
    return showTradeOfferModal(
      interaction,
      trade
    );
  }

  trade.uiBusy = true;

  try {
    await interaction.deferUpdate();

    if (action === "accept") {
      acceptTrade(
        tradeId,
        interaction.user.id
      );

      await interaction.editReply(
        buildTradePayload(trade)
      );

      return;
    }

    if (action === "cancel") {
      cancelTrade(
        tradeId,
        interaction.user.id
      );

      await interaction.editReply(
        buildTradePayload(
          trade,
          false,
          true
        )
      );

      return;
    }

    if (action === "confirm") {
      let result;

      try {
        result = confirmTrade(
          tradeId,
          interaction.user.id,
          Number(revisionText)
        );
      } catch (error) {
        await interaction.editReply(
          buildTradePayload(trade)
        ).catch(() => {});

        throw error;
      }

      if (result.success) {
        await interaction.editReply(
          buildTradePayload(
            trade,
            true
          )
        );

        return;
      }

      await interaction.editReply(
        buildTradePayload(trade)
      );

      return;
    }

    fail("Invalid trade action.");
  } catch (error) {
    await interaction.followUp({
      content:
        error.economyError
          ? error.message
          : "Unable to process this trade.",

      ephemeral: true
    }).catch(() => {});

    if (!error.economyError) {
      console.error(
        "[ECONOMY] Trade:",
        error.message
      );
    }
  } finally {
    trade.uiBusy = false;
  }
}

async function handleTradeModal(
  interaction,
  tradeId,
  revision
) {
  const trade = getTrade(tradeId);

  if (
    trade.guildId !== interaction.guildId ||
    trade.channelId !== interaction.channelId ||
    !trade.users.includes(
      interaction.user.id
    )
  ) {
    fail("This is not your trade.");
  }

  if (
    trade.busy ||
    trade.uiBusy
  ) {
    fail("Please wait.");
  }

  trade.uiBusy = true;

  try {
    await interaction.deferReply({
      ephemeral: true
    });

    const wlsText = interaction.fields
      .getTextInputValue("wls")
      .trim();

    if (!/^\d+$/.test(wlsText)) {
      fail("Invalid World Lock amount.");
    }

    const items = parseTradeItems(
      interaction.fields
        .getTextInputValue("items")
    );

    updateTradeOffer(
      tradeId,
      interaction.user.id,

      {
        wls: Number(wlsText),
        items
      },

      revision
    );

    if (trade.message) {
      await trade.message.edit(
        buildTradePayload(trade)
      );
    }

    await interaction.editReply({
      content:
        "Your trade offer has been updated. Both players must confirm again."
    });
  } finally {
    trade.uiBusy = false;
  }
}

async function executeBalance(
  interaction
) {
  const user =
    interaction.options.getUser(
      "user"
    ) || interaction.user;

  if (user.bot) {
    fail("Bots do not have currency balances.");
  }

  await interaction.deferReply({
    ephemeral: true
  });

  const balance = getBalance(
    interaction.guildId,
    user.id
  );

  const buffer = await renderBalance(
    interaction.guildId,
    user.id,
    user.username
  );

  const embed = createEmbed(
    `${user.username}'s Balance`,

    [
      `${EMOJIS.wls} **${formatNumber(balance.wls)}** World Locks`,

      `${EMOJIS.gems} **${formatNumber(balance.gems)}** Gems`,

      `${EMOJIS.caduceus} **${formatNumber(balance.caduceus)}** Caduceus`
    ].join("\n")
  );

  embed.setThumbnail(
    user.displayAvatarURL()
  );

  embed.setImage(
    "attachment://balance.png"
  );

  await interaction.editReply({
    embeds: [embed],

    files: [
      new AttachmentBuilder(
        buffer,
        {
          name: "balance.png"
        }
      )
    ]
  });
}

async function executeInventory(
  interaction
) {
  await interaction.deferReply({
    ephemeral: true
  });

  const menu = createMenu(
    interaction.guildId,
    interaction.user.id,
    "items",

    {
      username:
        interaction.user.username,

      page: 0
    }
  );

  await interaction.editReply(
    await buildMenuPayload(menu)
  );
}

async function executeShop(
  interaction
) {
  await interaction.deferReply({
    ephemeral: true
  });

  const menu = createMenu(
    interaction.guildId,
    interaction.user.id,
    "shop",

    {
      username:
        interaction.user.username,

      page: 0
    }
  );

  await interaction.editReply(
    await buildMenuPayload(menu)
  );
}

async function executePay(
  interaction
) {
  const user =
    interaction.options.getUser(
      "user",
      true
    );

  const amount = validateAmount(
    interaction.options.getInteger(
      "amount",
      true
    )
  );

  if (user.bot) {
    fail("You cannot pay a bot.");
  }

  if (
    user.id === interaction.user.id
  ) {
    fail("You cannot pay yourself.");
  }

  await interaction.deferReply({
    ephemeral: true
  });

  const result = transferWorldLocks(
    interaction.guildId,
    interaction.user.id,
    user.id,
    amount
  );

  const balance = getBalance(
    interaction.guildId,
    interaction.user.id
  );

  const embed = createEmbed(
    "Payment Successful",

    [
      `**Recipient:** <@${user.id}>`,

      `**Amount:** ${currencyText(
        "wls",
        result.amount
      )}`,

      "",

      `**Remaining Balance:** ${currencyText(
        "wls",
        balance.wls
      )}`
    ].join("\n")
  );

  await interaction.editReply({
    embeds: [embed],

    allowedMentions: {
      parse: []
    }
  });

  await user.send({
    embeds: [
      createEmbed(
        "World Locks Received",

        [
          `You received World Locks from **${interaction.user.username}**.`,

          "",

          `**Amount:** ${currencyText(
            "wls",
            amount
          )}`,

          `**Server:** ${interaction.guild.name}`
        ].join("\n")
      )
    ]
  }).catch(() => {});
}

async function executeTradeCommand(
  interaction
) {
  const user =
    interaction.options.getUser(
      "user",
      true
    );

  if (user.bot) {
    fail("You cannot trade with a bot.");
  }

  if (
    user.id === interaction.user.id
  ) {
    fail("You cannot trade with yourself.");
  }

  const trade = createTrade(
    interaction.guildId,
    interaction.channelId,
    interaction.user.id,
    user.id
  );

  try {
    await interaction.deferReply();

    const payload =
      buildTradePayload(trade);

    payload.content =
      `<@${user.id}>`;

    payload.allowedMentions = {
      users: [user.id]
    };

    await interaction.editReply(
      payload
    );

    trade.message =
      await interaction.fetchReply();

    trade.messageId =
      trade.message.id;
  } catch (error) {
    trade.finished = true;

    trades.delete(trade.id);

    throw error;
  }
}

async function executeAdmin(
  interaction
) {
  if (
    !interaction.memberPermissions?.has(
      PermissionFlagsBits.Administrator
    )
  ) {
    fail(
      "You do not have permission to manage the economy."
    );
  }

  const user =
    interaction.options.getUser(
      "user",
      true
    );

  const action =
    interaction.options.getString(
      "action",
      true
    );

  const currency =
    interaction.options.getString(
      "currency"
    );

  const itemName =
    interaction.options.getString(
      "item"
    );

  const amount =
    interaction.options.getInteger(
      "amount"
    );

  if (user.bot) {
    fail("Bots cannot receive economy assets.");
  }

  await interaction.deferReply({
    ephemeral: true
  });

  if (action === "view") {
    const balance = getBalance(
      interaction.guildId,
      user.id
    );

    const history =
      getTransactionHistory(
        interaction.guildId,
        user.id,
        8
      );

    const lines = history.map(row => {
      const value = row.currency
        ? `${row.amount > 0 ? "+" : ""}${formatNumber(row.amount)} ${row.currency}`

        : `${row.quantity > 0 ? "+" : ""}${row.quantity || 0} ${ITEMS[row.item_id]?.name || row.item_id || ""}`;

      return [
        `**${row.type}**`,

        value,

        `<t:${Math.floor(row.created_at / 1000)}:R>`
      ].join(" | ");
    });

    await interaction.editReply({
      embeds: [
        createEmbed(
          "Economy Account",

          [
            `**User:** <@${user.id}>`,

            currencyText(
              "wls",
              balance.wls
            ),

            currencyText(
              "gems",
              balance.gems
            ),

            currencyText(
              "caduceus",
              balance.caduceus
            ),

            "",

            "**Recent Transactions**",

            lines.length
              ? lines.join("\n")
              : "No transactions found."
          ].join("\n")
        )
      ],

      allowedMentions: {
        parse: []
      }
    });

    return;
  }

  if (
    !["add", "remove", "set"]
      .includes(action)
  ) {
    fail("Invalid economy action.");
  }

  if (amount === null) {
    fail("Please provide an amount.");
  }

  if (
    currency &&
    itemName
  ) {
    fail(
      "Select either a currency or an item, not both."
    );
  }

  if (
    !currency &&
    !itemName
  ) {
    fail(
      "Select a currency or provide an item."
    );
  }

  let description;

  if (currency) {
    const balance = adminAdjustCurrency(
      interaction.guildId,
      interaction.user.id,
      user.id,
      action,
      currency,
      amount
    );

    description = [
      `**User:** <@${user.id}>`,

      `**Action:** ${action}`,

      `**Amount:** ${currencyText(
        currency,
        amount
      )}`,

      `**New Balance:** ${currencyText(
        currency,
        balance
      )}`
    ].join("\n");
  } else {
    const name = itemName
      .trim()
      .toLowerCase();

    const itemId = Object.keys(ITEMS)
      .find(id =>
        id === name ||
        ITEMS[id].name
          .toLowerCase() === name
      );

    if (!itemId) {
      fail("This item does not exist.");
    }

    const quantity = adminAdjustItem(
      interaction.guildId,
      interaction.user.id,
      user.id,
      action,
      itemId,
      amount
    );

    description = [
      `**User:** <@${user.id}>`,

      `**Action:** ${action}`,

      `**Item:** ${ITEMS[itemId].name}`,

      `**Amount:** ${formatNumber(amount)}`,

      `**New Quantity:** ${formatNumber(quantity)}`
    ].join("\n");
  }

  const embed = createEmbed(
    "Economy Updated",
    description
  );

  await interaction.editReply({
    embeds: [embed],

    allowedMentions: {
      parse: []
    }
  });

  if (CONFIG.economyLogChannel) {
    const channel =
      await interaction.client.channels
        .fetch(CONFIG.economyLogChannel)
        .catch(() => null);

    if (
      channel?.isTextBased() &&
      channel.guildId === interaction.guildId &&
      typeof channel.send === "function"
    ) {
      await channel.send({
        embeds: [
          createEmbed(
            "Administrator Economy Action",

            description +
            `\n\n**Administrator:** <@${interaction.user.id}>`
          ).setTimestamp()
        ],

        allowedMentions: {
          parse: []
        }
      }).catch(() => {});
    }
  }
}

async function handleAutocomplete(
  interaction
) {
  if (
    interaction.commandName !== "economy"
  ) {
    return false;
  }

  const focused =
    interaction.options.getFocused(
      true
    );

  if (focused.name !== "item") {
    await interaction.respond([]);

    return true;
  }

  if (
    !interaction.memberPermissions?.has(
      PermissionFlagsBits.Administrator
    )
  ) {
    await interaction.respond([]);

    return true;
  }

  const query = String(
    focused.value || ""
  ).toLowerCase();

  const choices = Object.entries(ITEMS)
    .filter(([id, item]) =>
      id.includes(query) ||
      item.name
        .toLowerCase()
        .includes(query)
    )

    .slice(0, 25)

    .map(([id, item]) => ({
      name: item.name,
      value: id
    }));

  await interaction.respond(choices);

  return true;
}

async function handleEconomyError(
  interaction,
  error
) {
  const message = error.economyError
    ? error.message
    : "An error occurred while processing your economy request. Please try again.";

  if (!error.economyError) {
    console.error(
      "[ECONOMY]",
      error.code || "",
      error.message
    );
  }

  try {
    if (interaction.deferred) {
      if (
        interaction.isButton() ||
        interaction.isStringSelectMenu()
      ) {
        await interaction.followUp({
          content: message,
          ephemeral: true
        });
      } else {
        await interaction.editReply({
          content: message,
          embeds: [],
          components: [],
          attachments: []
        });
      }

      return;
    }

    if (interaction.replied) {
      await interaction.followUp({
        content: message,
        ephemeral: true
      });

      return;
    }

    await interaction.reply({
      content: message,
      ephemeral: true
    });
  } catch {}
}

async function execute(interaction) {
  const commands = [
    "balance",
    "inventory",
    "shop",
    "trade",
    "pay",
    "economy"
  ];

  if (
    !commands.includes(
      interaction.commandName
    )
  ) {
    return false;
  }

  try {
    if (!interaction.guildId) {
      fail(
        "Economy commands can only be used in a server."
      );
    }

    initDatabase();

    switch (interaction.commandName) {
      case "balance":
        await executeBalance(
          interaction
        );
        break;

      case "inventory":
        await executeInventory(
          interaction
        );
        break;

      case "shop":
        await executeShop(
          interaction
        );
        break;

      case "trade":
        await executeTradeCommand(
          interaction
        );
        break;

      case "pay":
        await executePay(
          interaction
        );
        break;

      case "economy":
        await executeAdmin(
          interaction
        );
        break;
    }
  } catch (error) {
    await handleEconomyError(
      interaction,
      error
    );
  }

  return true;
}

async function handleModal(interaction) {
  if (
    !interaction.customId
      ?.startsWith("eco:modal:")
  ) {
    return false;
  }

  try {
    const [
      prefix,
      category,
      action,
      id,
      revisionText
    ] = interaction.customId.split(":");

    const revision =
      Number(revisionText);

    if (!interaction.guildId) {
      fail("Invalid economy server.");
    }

    if (action === "sell") {
      await handleSellModal(
        interaction,
        id,
        revision
      );
    } else if (action === "trade") {
      await handleTradeModal(
        interaction,
        id,
        revision
      );
    } else {
      fail("Invalid economy form.");
    }
  } catch (error) {
    await handleEconomyError(
      interaction,
      error
    );
  }

  return true;
}

async function handleButton(interaction) {
  if (
    !interaction.customId
      ?.startsWith("eco:")
  ) {
    return false;
  }

  try {
    if (!interaction.guildId) {
      fail(
        "Economy interactions require a server."
      );
    }

    if (
      interaction.customId
        .startsWith("eco:menu:")
    ) {
      await handleMenuInteraction(
        interaction
      );

      return true;
    }

    if (
      interaction.customId
        .startsWith("eco:trade:")
    ) {
      await handleTradeInteraction(
        interaction
      );

      return true;
    }

    if (
      interaction.isModalSubmit() &&
      interaction.customId
        .startsWith("eco:modal:")
    ) {
      return handleModal(
        interaction
      );
    }

    fail("Unknown economy interaction.");
  } catch (error) {
    await handleEconomyError(
      interaction,
      error
    );
  }

  return true;
}

async function handleInteraction(
  interaction
) {
  if (interaction.isAutocomplete()) {
    return handleAutocomplete(
      interaction
    );
  }

  if (interaction.isChatInputCommand()) {
    return execute(interaction);
  }

  if (interaction.isModalSubmit()) {
    return handleModal(interaction);
  }

  if (
    interaction.isButton() ||
    interaction.isStringSelectMenu()
  ) {
    return handleButton(
      interaction
    );
  }

  return false;
}

function handleMessageDelete(message) {
  if (!message?.id) {
    return;
  }

  for (const trade of trades.values()) {
    if (
      trade.messageId === message.id &&
      !trade.finished &&
      !trade.busy
    ) {
      trade.finished = true;

      trades.delete(trade.id);
    }
  }
}

function handleMessageDeleteBulk(messages) {
  if (!messages) {
    return;
  }

  for (const message of messages.values()) {
    handleMessageDelete(message);
  }
}

function getItemCatalogue() {
  return Object.entries(ITEMS)
    .map(([id, item]) => ({
      id,
      ...JSON.parse(
        JSON.stringify(item)
      )
    }));
}

function getCurrencyCatalogue() {
  return JSON.parse(
    JSON.stringify(CURRENCIES)
  );
}

async function grantSurgeryReward(
  patient
) {
  const reward = recordSurgery(patient);

  if (
    reward.rewarded &&
    !reward.duplicate
  ) {
    await announceRareReward(
      reward
    ).catch(error => {
      console.error(
        "[ECONOMY] Announcement:",
        error.message
      );
    });
  }

  return reward;
}

function getEconomyStats(guildId) {
  const accounts = initDatabase()
    .prepare(`
      SELECT
        COUNT(*) AS users,
        COALESCE(SUM(wls), 0) AS wls,
        COALESCE(SUM(gems), 0) AS gems,
        COALESCE(SUM(caduceus), 0) AS caduceus,
        COALESCE(SUM(total_rewards), 0)
          AS rewarded_surgeries
      FROM accounts
      WHERE guild_id = ?
    `)
    .get(guildId);

  const market = initDatabase()
    .prepare(`
      SELECT COUNT(*) AS total
      FROM marketplace
      WHERE guild_id = ?
      AND status = 'active'
    `)
    .get(guildId);

  return {
    ...accounts,

    activeListings:
      market.total
  };
}

module.exports = {
  start,
  stop,

  execute,
  handleButton,
  handleModal,
  handleAutocomplete,
  handleInteraction,

  handleMessageDelete,
  handleMessageDeleteBulk,

  getBalance,
  getInventory,
  getItemQuantity,
  getAvailableItemQuantity,

  getEquippedItems,
  getActiveBuffs,
  getSurgeryEffects,

  getItemCatalogue,
  getCurrencyCatalogue,
  getEconomyStats,
  getTransactionHistory,

  addCurrency,
  removeCurrency,
  changeCurrency,

  addItem,
  removeItem,
  changeItem,

  equipItem,
  unequipItem,
  activateBuff,
  consumeInsurance,

  recordSurgery,
  grantSurgeryReward,
  getRecordedReward,
  formatSurgeryReward,
  announceRareReward,
  isEligibleSurgery,

  purchaseShopItem,
  transferWorldLocks,

  createMarketListing,
  getMarketListing,
  getMarketListings,
  purchaseMarketListing,
  cancelMarketListing,

  adminAdjustCurrency,
  adminAdjustItem,

  EMOJIS,
  EMOJI_IDS
};
