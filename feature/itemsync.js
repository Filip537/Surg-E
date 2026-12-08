const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const DATABASE_PATH = path.join(__dirname, "items.json");
const DAT_PATH = path.join(__dirname, "items.dat");
const BACKUP_PATH = path.join(__dirname, "items.backup.json");

const TEXTURE_PATH =
  "/home/growtopia/.wine-growtopia/drive_c/users/growtopia/AppData/Local/Growtopia/game";

const SYNC_INTERVAL = 6 * 60 * 60 * 1000;

const SOURCE_URL = process.env.GT_ITEMS_JSON_URL || "";

let timer = null;
let syncing = false;
let cachedItems = [];
let cachedMtime = 0;
let lastSync = null;
let lastError = null;

function getClothingCategory(item) {
  const texture = String(item.texture || "").toLowerCase();

  if (!texture.startsWith("player_")) return null;
  if (Number(item.actionType) !== 20) return null;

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

function normalizeItems(raw) {
  const items = Array.isArray(raw)
    ? raw
    : raw?.items;

  if (!Array.isArray(items)) {
    throw new Error("Invalid item database format.");
  }

  return items.filter(item =>
    item &&
    Number.isInteger(Number(item.id)) &&
    typeof item.name === "string" &&
    item.name.trim().length > 0
  );
}

function loadItems(force = false) {
  if (!fs.existsSync(DATABASE_PATH)) {
    return cachedItems;
  }

  const stat = fs.statSync(DATABASE_PATH);

  if (!force && cachedMtime === stat.mtimeMs) {
    return cachedItems;
  }

  try {
    const raw = JSON.parse(
      fs.readFileSync(DATABASE_PATH, "utf8")
    );

    const items = normalizeItems(raw);

    cachedItems = items;
    cachedMtime = stat.mtimeMs;

    return cachedItems;
  } catch (error) {
    console.error("[ITEMSYNC LOAD]", error.message);
    return cachedItems;
  }
}

function getItems() {
  return loadItems();
}

function getItemById(id) {
  return loadItems().find(
    item => Number(item.id) === Number(id)
  ) || null;
}

function getItemByName(name) {
  const search = String(name || "")
    .trim()
    .toLowerCase();

  return loadItems().find(
    item => item.name.toLowerCase() === search
  ) || null;
}

function getClothingItems(category = null) {
  return loadItems()
    .map(item => ({
      ...item,
      clothingCategory: getClothingCategory(item)
    }))
    .filter(item => {
      if (!item.clothingCategory) return false;

      if (category) {
        return item.clothingCategory === category;
      }

      return true;
    });
}

function getTexturePath(item) {
  if (!item?.texture) return null;

  const filename = path.basename(item.texture);
  const fullPath = path.join(TEXTURE_PATH, filename);

  return fs.existsSync(fullPath)
    ? fullPath
    : null;
}

function getDatInfo() {
  if (!fs.existsSync(DAT_PATH)) {
    return null;
  }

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
}

function mergeItems(oldItems, newItems) {
  const oldMap = new Map(
    oldItems.map(item => [
      Number(item.id),
      item
    ])
  );

  return newItems.map(item => {
    const previous = oldMap.get(Number(item.id));

    if (!previous) {
      return item;
    }

    const merged = {
      ...previous,
      ...item
    };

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

    for (const field of preservedFields) {
      if (previous[field] !== undefined) {
        merged[field] = previous[field];
      }
    }

    return merged;
  });
}

function saveDatabase(items) {
  const temporaryPath = DATABASE_PATH + ".tmp";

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

      lastSync = new Date().toISOString();
      lastError = null;

      return false;
    }

    const response = await fetch(SOURCE_URL, {
      signal: AbortSignal.timeout(30000),
      headers: {
        Accept: "application/json",
        "User-Agent": "GrowBuddy-ItemSync"
      }
    });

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

  for (const item of items) {
    const category = getClothingCategory(item);

    if (category && category in categories) {
      categories[category]++;
    }
  }

  return {
    totalItems: items.length,
    clothingItems: Object.values(categories)
      .reduce((a, b) => a + b, 0),
    categories,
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
  getTexturePath,
  getDatInfo,
  getStatus
};
