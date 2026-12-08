const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const DATABASE_PATH = path.join(__dirname, "items.json");
const DAT_PATH = path.join(__dirname, "items.dat");
const BACKUP_PATH = path.join(__dirname, "items.backup.json");

const TEXTURE_PATH =
  process.env.GT_TEXTURE_PATH ||
  "/home/growtopia/.wine-growtopia/drive_c/users/growtopia/AppData/Local/Growtopia/game";

const SOURCE_URL = process.env.GT_ITEMS_JSON_URL || "";
const SYNC_INTERVAL = 6 * 60 * 60 * 1000;

const CLOTHING_TYPES = {
  0: "hat",
  1: "shirt",
  2: "pants",
  3: "feet",
  4: "face",
  5: "hand",
  6: "back",
  7: "hair",
  8: "chest"
};

const SLOTS = [
  "hat",
  "hair",
  "face",
  "chest",
  "back",
  "hand",
  "shirt",
  "pants",
  "feet"
];

let timer = null;
let syncing = false;
let cachedItems = [];
let cachedMtime = 0;
let lastSync = null;
let lastError = null;

let idMap = new Map();
let nameMap = new Map();
let clothingCache = [];

function getClothingCategory(item) {
  if (!item) return null;

  if (Number(item.actionType) !== 20) {
    return null;
  }

  const rawType =
    item.clothingType ??
    item.clothing_type ??
    item.clothesType ??
    item.clothes_type;

  if (rawType !== undefined && rawType !== null) {
    const type = String(rawType).toLowerCase();

    if (SLOTS.includes(type)) {
      return type;
    }

    if (CLOTHING_TYPES[Number(rawType)]) {
      return CLOTHING_TYPES[Number(rawType)];
    }
  }

  const texture = String(
    item.texture || ""
  ).toLowerCase();

  if (!texture.startsWith("player_")) {
    return null;
  }

  if (texture.includes("hairhair")) return "hat";
  if (texture.includes("hair")) return "hair";
  if (texture.includes("hat")) return "hat";
  if (texture.includes("faceitem")) return "face";
  if (texture.includes("chestitem")) return "chest";
  if (texture.includes("back")) return "back";
  if (texture.includes("handitem")) return "hand";
  if (texture.includes("shirt")) return "shirt";
  if (texture.includes("pants")) return "pants";
  if (texture.includes("feet")) return "feet";

  return null;
}

function getSpriteCoordinates(item) {
  if (!item) return null;

  const rawX =
    item.textureX ??
    item.texture_x ??
    item.spriteX ??
    item.sprite_x;

  const rawY =
    item.textureY ??
    item.texture_y ??
    item.spriteY ??
    item.sprite_y;

  if (
    rawX === undefined ||
    rawX === null ||
    rawY === undefined ||
    rawY === null
  ) {
    return null;
  }

  const x = Number(rawX);
  const y = Number(rawY);

  if (
    !Number.isInteger(x) ||
    !Number.isInteger(y) ||
    x < 0 ||
    y < 0
  ) {
    return null;
  }

  return { x, y };
}

function normalizeItems(raw) {
  const items = Array.isArray(raw)
    ? raw
    : raw?.items;

  if (!Array.isArray(items)) {
    throw new Error("Invalid item database format.");
  }

  return items
    .filter(item =>
      item &&
      item.id !== null &&
      item.id !== undefined &&
      Number.isInteger(Number(item.id)) &&
      typeof item.name === "string" &&
      item.name.trim().length > 0
    )
    .map(item => ({
      ...item,
      id: Number(item.id),
      name: item.name.trim()
    }));
}

function isValidClothing(item) {
  if (!item || !item.name) return false;

  if (Number(item.actionType) !== 20) {
    return false;
  }

  const name = item.name.toLowerCase();

  if (name.endsWith(" seed")) return false;
  if (name.includes("placeholder")) return false;
  if (name.startsWith("unused")) return false;
  if (name.startsWith("blank")) return false;

  return Boolean(getClothingCategory(item));
}

function rebuildCache(items) {
  idMap = new Map();
  nameMap = new Map();
  clothingCache = [];

  for (const item of items) {
    idMap.set(Number(item.id), item);

    nameMap.set(
      item.name.toLowerCase(),
      item
    );

    if (!isValidClothing(item)) {
      continue;
    }

    clothingCache.push({
      ...item,
      clothingCategory: getClothingCategory(item),
      spriteCoordinates: getSpriteCoordinates(item)
    });
  }
}

function loadItems(force = false) {
  if (!fs.existsSync(DATABASE_PATH)) {
    return cachedItems;
  }

  try {
    const stat = fs.statSync(DATABASE_PATH);

    if (
      !force &&
      cachedMtime === stat.mtimeMs &&
      cachedItems.length
    ) {
      return cachedItems;
    }

    const raw = JSON.parse(
      fs.readFileSync(DATABASE_PATH, "utf8")
    );

    const items = normalizeItems(raw);

    rebuildCache(items);

    cachedItems = items;
    cachedMtime = stat.mtimeMs;

    return cachedItems;
  } catch (error) {
    console.error(
      "[ITEMSYNC LOAD]",
      error.message
    );

    return cachedItems;
  }
}

function getItems() {
  return loadItems();
}

function getItemById(id) {
  loadItems();

  return idMap.get(Number(id)) || null;
}

function getItemByName(name) {
  loadItems();

  const search = String(name || "")
    .trim()
    .toLowerCase();

  return nameMap.get(search) || null;
}

function getClothingItems(category = null) {
  loadItems();

  if (!category) {
    return clothingCache.slice();
  }

  const search = String(category).toLowerCase();

  return clothingCache.filter(
    item => item.clothingCategory === search
  );
}

function getTexturePath(item) {
  if (!item?.texture) return null;

  const filename = path.basename(
    String(item.texture)
  );

  const fullPath = path.join(
    TEXTURE_PATH,
    filename
  );

  return fs.existsSync(fullPath)
    ? fullPath
    : null;
}

function getTextureByName(filename) {
  if (!filename) return null;

  const fullPath = path.join(
    TEXTURE_PATH,
    path.basename(String(filename))
  );

  return fs.existsSync(fullPath)
    ? fullPath
    : null;
}

function getPlayerTextures() {
  if (!fs.existsSync(TEXTURE_PATH)) {
    return [];
  }

  return fs.readdirSync(TEXTURE_PATH)
    .filter(filename =>
      filename.startsWith("player_") &&
      filename.endsWith(".rttex")
    )
    .map(filename => ({
      name: filename,
      path: path.join(
        TEXTURE_PATH,
        filename
      )
    }));
}

function getDatInfo() {
  if (!fs.existsSync(DAT_PATH)) {
    return null;
  }

  try {
    const buffer = fs.readFileSync(DAT_PATH);

    if (buffer.length < 6) {
      return null;
    }

    return {
      version: buffer.readUInt16LE(0),
      itemCount: buffer.readUInt32LE(2),
      size: buffer.length,
      hash: crypto
        .createHash("sha256")
        .update(buffer)
        .digest("hex")
    };
  } catch (error) {
    console.error(
      "[ITEMSYNC DAT]",
      error.message
    );

    return null;
  }
}

function mergeItems(oldItems, newItems) {
  const oldMap = new Map(
    oldItems.map(item => [
      Number(item.id),
      item
    ])
  );

  const preservedFields = [
    "break",
    "harvest",
    "farmable",
    "seedless",
    "breakable",
    "harvestable",
    "aliases",
    "image"
  ];

  return newItems.map(item => {
    const previous = oldMap.get(
      Number(item.id)
    );

    if (!previous) {
      return item;
    }

    const merged = {
      ...previous,
      ...item
    };

    for (const field of preservedFields) {
      if (previous[field] !== undefined) {
        merged[field] = previous[field];
      }
    }

    return merged;
  });
}

function saveDatabase(items) {
  const temporaryPath =
    DATABASE_PATH + ".tmp";

  if (fs.existsSync(DATABASE_PATH)) {
    fs.copyFileSync(
      DATABASE_PATH,
      BACKUP_PATH
    );
  }

  fs.writeFileSync(
    temporaryPath,
    JSON.stringify(items),
    "utf8"
  );

  fs.renameSync(
    temporaryPath,
    DATABASE_PATH
  );

  loadItems(true);
}

async function sync() {
  if (syncing) return false;

  syncing = true;

  try {
    const currentItems = loadItems(true);

    if (!SOURCE_URL) {
      console.log(
        `[ITEMSYNC] Local database: ${currentItems.length} items.`
      );

      lastError = null;

      return false;
    }

    const response = await fetch(
      SOURCE_URL,
      {
        signal: AbortSignal.timeout(30000),
        headers: {
          Accept: "application/json",
          "User-Agent": "GrowBuddy-ItemSync"
        }
      }
    );

    if (!response.ok) {
      throw new Error(
        `Source returned HTTP ${response.status}`
      );
    }

    const raw = await response.json();
    const newItems = normalizeItems(raw);

    if (newItems.length < 1000) {
      throw new Error(
        "Downloaded database is incomplete."
      );
    }

    if (newItems.length < currentItems.length) {
      throw new Error(
        "Downloaded database contains fewer items."
      );
    }

    const uniqueIds = new Set(
      newItems.map(item => Number(item.id))
    );

    if (uniqueIds.size !== newItems.length) {
      throw new Error(
        "Downloaded database contains duplicate IDs."
      );
    }

    const merged = mergeItems(
      currentItems,
      newItems
    );

    saveDatabase(merged);

    lastSync = new Date().toISOString();
    lastError = null;

    console.log(
      `[ITEMSYNC] Updated ${merged.length} items.`
    );

    return true;
  } catch (error) {
    lastError = error.message;

    console.error(
      "[ITEMSYNC ERROR]",
      error.message
    );

    return false;
  } finally {
    syncing = false;
  }
}

function getStatus() {
  const items = loadItems();

  const categories = {
    hat: 0,
    hair: 0,
    face: 0,
    chest: 0,
    back: 0,
    hand: 0,
    shirt: 0,
    pants: 0,
    feet: 0
  };

  let itemsWithCoordinates = 0;
  let clothingWithCoordinates = 0;
  let clothingWithTextures = 0;

  for (const item of items) {
    if (getSpriteCoordinates(item)) {
      itemsWithCoordinates++;
    }
  }

  for (const item of clothingCache) {
    const category = item.clothingCategory;

    if (category in categories) {
      categories[category]++;
    }

    if (getSpriteCoordinates(item)) {
      clothingWithCoordinates++;
    }

    if (getTexturePath(item)) {
      clothingWithTextures++;
    }
  }

  return {
    totalItems: items.length,
    clothingItems: clothingCache.length,
    categories,
    itemsWithCoordinates,
    clothingWithCoordinates,
    clothingWithTextures,
    playerTextures: getPlayerTextures().length,
    lastSync,
    lastError,
    syncing,
    automaticSource: Boolean(SOURCE_URL),
    dat: getDatInfo()
  };
}

function start() {
  if (timer) return;

  const items = loadItems(true);

  console.log(
    `[ITEMSYNC] Loaded ${items.length} items.`
  );

  console.log(
    `[ITEMSYNC] Loaded ${clothingCache.length} clothing items.`
  );

  sync();

  timer = setInterval(() => {
    sync();
  }, SYNC_INTERVAL);

  timer.unref();
}

function stop() {
  if (!timer) return;

  clearInterval(timer);
  timer = null;
}

module.exports = {
  start,
  stop,
  sync,
  getItems,
  getItemById,
  getItemByName,
  getClothingCategory,
  getClothingItems,
  getSpriteCoordinates,
  getTexturePath,
  getTextureByName,
  getPlayerTextures,
  getDatInfo,
  getStatus
};
