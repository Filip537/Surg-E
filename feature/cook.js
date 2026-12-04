const {
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    AttachmentBuilder,
    EmbedBuilder,
    StringSelectMenuBuilder
} = require("discord.js");

const { createCanvas, loadImage } = require("canvas");
const crypto = require("crypto");

const sessions = new Map();
const imageCache = new Map();

const CONFIG = {
    sessionTimeout: 15 * 60 * 1000,
    maxTurns: 65,
    width: 900,
    height: 570
};

const EMOJIS = {
    taste: "1578321251049668710",
    pan: "1578321245085237258",
    salt: "1578321240937070672",
    butter: "1578321231856271420",
    baste: "1578321226873446470",
    flip: "1578321223388233831",
    glaze_brush: "1578321301167411282",
    mandarin: "1578321295836323961",
    pepper: "1578321289007865936",
    wait: "1578321285413474404",
    pound: "1578321279201706025",
    knife: "1578321272990081105",
    remove: "1578321266715402411",
    lime: "1578321263502557305",
    serve: "1578321258918051980",
    lower_heat: "1578321254916694130",

    paprika: "1578321530809491466",
    salmon: "1578321527781200013",
    pork_belly: "1578321523322654820",
    rice_noodles: "1578321519367688372",
    pasta: "1578321514040791090",
    mint: "1578321508592263168",
    flour: "1578321501445169182",
    egg: "1578321496600739901",

    sugar: "1578321573788655778",
    beef_steak: "1578321569716109393",
    basil: "1578321565274218576",
    squid: "1578321558991020102",
    peanuts: "1578321550334234624",
    rosemary: "1578321544889765969",
    shrimp: "1578321538950635690",

    cumin: "1578321625525518357",
    cooked_rice: "1578321620039377006",
    coarse_salt: "1578321616092536892",
    duck_breast: "1578321612460138536",
    crab: "1578321603836772503",
    uncooked_rice: "1578321599579422771",
    cilantro: "1578321594613239910",
    black_peppercorns: "1578321588145754153",
    chicken: "1578321581535527004",
    tofu: "1578321577483833454",

    red_onion: "1578321833227452447",
    mandarin_ingredient: "1578321829523619890",
    lemon: "1578321825497354281",
    green_papaya: "1578321818991861840",
    lime_ingredient: "1578321812054605896",
    ginger: "1578321804211003422",
    potato: "1578321796761919590",
    garlic: "1578321790017736885",

    bell_pepper: "1578321874499145731",
    avocado: "1578321868862001193",
    shiitake: "1578321863778631760",
    sweet_potato: "1578321860263678044",
    scallions: "1578321855226449990",
    red_chili: "1578321850801586226",
    pineapple: "1578321846137520260",

    eggplant: "1578321926982733895",
    cucumber: "1578321922662600814",
    corn: "1578321918363303936",
    carrot: "1578321911484514375",
    celery: "1578321907659313345",
    zucchini: "1578321903049900082",
    cabbage: "1578321898465525790",
    tomato: "1578321892144844890",
    broccoli: "1578321886079623258",
    button_mushroom: "1578321881725931592",

    bbq_sauce: "1578322283624140800",
    chili_oil: "1578322275449446430",
    sriracha: "1578322265659936828",
    balsamic_vinegar: "1578322256398913626",
    soy_sauce: "1578322245707890708",
    sesame_oil: "1578322235620466718",
    mustard: "1578322224996417620",
    oyster_sauce: "1578322220021977223",
    mandarin_glaze: "1578322209745801367",
    olive_oil: "1578322200648482977",
    pesto: "1578322190477172807",
    mayonnaise: "1578322185666297929",
    rice_vinegar: "1578322179651543071",
    lime_juice: "1578322170822791209",
    maple_syrup: "1578322165550424105",

    ketchup: "1578322365090365481",
    fish_sauce: "1578322361181020260",
    cream: "1578322357146226688",
    hot_sauce: "1578322349009141861",
    hoisin: "1578322343078527058",
    teriyaki: "1578322308085579846",
    honey: "1578322303236972637",
    tomato_sauce: "1578322296584667188",
    sweet_chili_sauce: "1578322292574781481",
    coconut_milk: "1578322287801933904"
};

const TOOLS = [
    "taste",
    "pan",
    "baste",
    "flip",
    "glaze_brush",
    "wait",
    "pound",
    "knife",
    "remove",
    "serve",
    "lower_heat"
];

const SEASONINGS = [
    "salt",
    "pepper",
    "coarse_salt",
    "black_peppercorns",
    "sugar",
    "paprika",
    "cumin"
];

const SAUCES = [
    "bbq_sauce",
    "chili_oil",
    "sriracha",
    "balsamic_vinegar",
    "soy_sauce",
    "sesame_oil",
    "mustard",
    "oyster_sauce",
    "mandarin_glaze",
    "olive_oil",
    "pesto",
    "mayonnaise",
    "rice_vinegar",
    "lime_juice",
    "maple_syrup",
    "ketchup",
    "fish_sauce",
    "cream",
    "hot_sauce",
    "hoisin",
    "teriyaki",
    "honey",
    "tomato_sauce",
    "sweet_chili_sauce",
    "coconut_milk"
];

const INGREDIENTS = Object.keys(EMOJIS).filter(
    key =>
        !TOOLS.includes(key) &&
        !SEASONINGS.includes(key) &&
        !SAUCES.includes(key)
);

const DIFFICULTIES = {
    Easy: {
        choices: 5,
        mistakes: 6,
        damage: 6,
        emergency: 0,
        maxEvents: 0
    },

    Medium: {
        choices: 8,
        mistakes: 5,
        damage: 9,
        emergency: 5,
        maxEvents: 1
    },

    Hard: {
        choices: 12,
        mistakes: 4,
        damage: 12,
        emergency: 12,
        maxEvents: 3
    },

    Expert: {
        choices: 15,
        mistakes: 3,
        damage: 17,
        emergency: 20,
        maxEvents: 4
    }
};

const RECIPES = {
    garlic_butter_steak: {
        name: "Garlic Butter Steak",
        difficulty: "Hard",
        main: "beef_steak",
        heat: 180,
        steps: [
            "beef_steak",
            "salt",
            "pepper",
            "pan",
            "olive_oil",
            "wait",
            "flip",
            "butter",
            "garlic",
            "rosemary",
            "baste",
            "wait",
            "remove",
            "taste",
            "serve"
        ]
    },

    lemon_salmon: {
        name: "Lemon Butter Salmon",
        difficulty: "Medium",
        main: "salmon",
        heat: 165,
        steps: [
            "salmon",
            "salt",
            "pepper",
            "pan",
            "olive_oil",
            "wait",
            "flip",
            "butter",
            "lemon",
            "baste",
            "remove",
            "taste",
            "serve"
        ]
    },

    mandarin_duck: {
        name: "Mandarin Glazed Duck",
        difficulty: "Expert",
        main: "duck_breast",
        heat: 170,
        steps: [
            "duck_breast",
            "knife",
            "coarse_salt",
            "black_peppercorns",
            "pan",
            "wait",
            "flip",
            "lower_heat",
            "mandarin_ingredient",
            "ginger",
            "honey",
            "mandarin_glaze",
            "glaze_brush",
            "wait",
            "baste",
            "remove",
            "taste",
            "serve"
        ]
    },

    chicken_fried_rice: {
        name: "Chicken Fried Rice",
        difficulty: "Medium",
        main: "cooked_rice",
        heat: 180,
        steps: [
            "chicken",
            "knife",
            "pan",
            "sesame_oil",
            "garlic",
            "chicken",
            "wait",
            "egg",
            "cooked_rice",
            "carrot",
            "soy_sauce",
            "oyster_sauce",
            "scallions",
            "taste",
            "remove",
            "serve"
        ]
    },

    tomato_pasta: {
        name: "Tomato Basil Pasta",
        difficulty: "Easy",
        main: "pasta",
        heat: 145,
        steps: [
            "pasta",
            "pan",
            "olive_oil",
            "garlic",
            "tomato",
            "tomato_sauce",
            "salt",
            "pepper",
            "wait",
            "basil",
            "remove",
            "serve"
        ]
    },

    papaya_salad: {
        name: "Spicy Papaya Salad",
        difficulty: "Hard",
        main: "green_papaya",
        heat: 0,
        steps: [
            "green_papaya",
            "knife",
            "garlic",
            "red_chili",
            "pound",
            "sugar",
            "fish_sauce",
            "lime_juice",
            "tomato",
            "peanuts",
            "pound",
            "taste",
            "serve"
        ]
    },

    pad_thai: {
        name: "Shrimp Pad Thai",
        difficulty: "Expert",
        main: "rice_noodles",
        heat: 175,
        steps: [
            "rice_noodles",
            "shrimp",
            "pan",
            "sesame_oil",
            "garlic",
            "shrimp",
            "wait",
            "egg",
            "rice_noodles",
            "fish_sauce",
            "sugar",
            "lime_juice",
            "peanuts",
            "scallions",
            "taste",
            "remove",
            "serve"
        ]
    },

    crispy_pork: {
        name: "Crispy Pork Belly",
        difficulty: "Hard",
        main: "pork_belly",
        heat: 185,
        steps: [
            "pork_belly",
            "knife",
            "coarse_salt",
            "pepper",
            "pan",
            "wait",
            "flip",
            "wait",
            "lower_heat",
            "honey",
            "soy_sauce",
            "glaze_brush",
            "remove",
            "serve"
        ]
    },

    teriyaki_chicken: {
        name: "Teriyaki Chicken",
        difficulty: "Medium",
        main: "chicken",
        heat: 170,
        steps: [
            "chicken",
            "knife",
            "salt",
            "pan",
            "sesame_oil",
            "wait",
            "flip",
            "ginger",
            "teriyaki",
            "glaze_brush",
            "wait",
            "remove",
            "serve"
        ]
    },

    garlic_shrimp: {
        name: "Garlic Butter Shrimp",
        difficulty: "Easy",
        main: "shrimp",
        heat: 155,
        steps: [
            "shrimp",
            "salt",
            "pan",
            "butter",
            "garlic",
            "wait",
            "flip",
            "lemon",
            "remove",
            "serve"
        ]
    },

    creamy_mushroom_pasta: {
        name: "Creamy Mushroom Pasta",
        difficulty: "Medium",
        main: "pasta",
        heat: 145,
        steps: [
            "pasta",
            "pan",
            "butter",
            "garlic",
            "button_mushroom",
            "shiitake",
            "cream",
            "salt",
            "pepper",
            "lower_heat",
            "wait",
            "remove",
            "serve"
        ]
    },

    spicy_tofu: {
        name: "Spicy Glazed Tofu",
        difficulty: "Medium",
        main: "tofu",
        heat: 165,
        steps: [
            "tofu",
            "knife",
            "pan",
            "sesame_oil",
            "wait",
            "flip",
            "garlic",
            "soy_sauce",
            "chili_oil",
            "sriracha",
            "glaze_brush",
            "remove",
            "serve"
        ]
    },

    coconut_curry: {
        name: "Coconut Chicken Curry",
        difficulty: "Hard",
        main: "chicken",
        heat: 150,
        steps: [
            "chicken",
            "knife",
            "pan",
            "olive_oil",
            "garlic",
            "ginger",
            "cumin",
            "paprika",
            "coconut_milk",
            "potato",
            "carrot",
            "fish_sauce",
            "lower_heat",
            "wait",
            "cilantro",
            "taste",
            "remove",
            "serve"
        ]
    },

    bbq_steak: {
        name: "BBQ Glazed Steak",
        difficulty: "Hard",
        main: "beef_steak",
        heat: 185,
        steps: [
            "beef_steak",
            "salt",
            "black_peppercorns",
            "pan",
            "olive_oil",
            "wait",
            "flip",
            "bbq_sauce",
            "glaze_brush",
            "wait",
            "remove",
            "serve"
        ]
    },

    pesto_pasta: {
        name: "Basil Pesto Pasta",
        difficulty: "Easy",
        main: "pasta",
        heat: 135,
        steps: [
            "pasta",
            "pan",
            "olive_oil",
            "garlic",
            "pesto",
            "basil",
            "salt",
            "wait",
            "remove",
            "serve"
        ]
    },

    spicy_squid: {
        name: "Spicy Garlic Squid",
        difficulty: "Hard",
        main: "squid",
        heat: 175,
        steps: [
            "squid",
            "knife",
            "pan",
            "sesame_oil",
            "garlic",
            "red_chili",
            "wait",
            "flip",
            "oyster_sauce",
            "lime_juice",
            "cilantro",
            "remove",
            "serve"
        ]
    },

    pineapple_rice: {
        name: "Pineapple Fried Rice",
        difficulty: "Medium",
        main: "cooked_rice",
        heat: 175,
        steps: [
            "pineapple",
            "knife",
            "pan",
            "sesame_oil",
            "garlic",
            "egg",
            "cooked_rice",
            "pineapple",
            "carrot",
            "soy_sauce",
            "scallions",
            "remove",
            "serve"
        ]
    },

    vegetable_stir_fry: {
        name: "Vegetable Stir Fry",
        difficulty: "Medium",
        main: "broccoli",
        heat: 180,
        steps: [
            "broccoli",
            "carrot",
            "bell_pepper",
            "knife",
            "pan",
            "sesame_oil",
            "garlic",
            "broccoli",
            "carrot",
            "bell_pepper",
            "zucchini",
            "oyster_sauce",
            "wait",
            "remove",
            "serve"
        ]
    },

    avocado_salad: {
        name: "Avocado Garden Salad",
        difficulty: "Easy",
        main: "avocado",
        heat: 0,
        steps: [
            "avocado",
            "knife",
            "cucumber",
            "tomato",
            "red_onion",
            "olive_oil",
            "balsamic_vinegar",
            "salt",
            "taste",
            "serve"
        ]
    },

    honey_crab: {
        name: "Honey Chili Crab",
        difficulty: "Expert",
        main: "crab",
        heat: 170,
        steps: [
            "crab",
            "pan",
            "butter",
            "garlic",
            "ginger",
            "red_chili",
            "wait",
            "flip",
            "honey",
            "sweet_chili_sauce",
            "glaze_brush",
            "lower_heat",
            "wait",
            "lime_juice",
            "remove",
            "serve"
        ]
    },

    mandarin_special: {
        name: "Mandarin's Signature Dish",
        difficulty: "Expert",
        main: "mandarin",
        heat: 160,
        exclusive: true,
        steps: [
            "duck_breast",
            "knife",
            "coarse_salt",
            "black_peppercorns",
            "pan",
            "wait",
            "flip",
            "lower_heat",
            "mandarin",
            "mandarin_ingredient",
            "ginger",
            "honey",
            "maple_syrup",
            "mandarin_glaze",
            "glaze_brush",
            "baste",
            "wait",
            "remove",
            "taste",
            "serve"
        ]
    }
};

const TOOL_NAMES = {
    pan: "Heat Pan",
    taste: "Taste",
    baste: "Baste",
    flip: "Flip Food",
    glaze_brush: "Apply Glaze",
    wait: "Wait",
    pound: "Pound",
    knife: "Cut / Prepare",
    remove: "Remove From Heat",
    serve: "Serve",
    lower_heat: "Lower Heat"
};

const HINTS = {
    pan: "The cooking station needs heat.",
    knife: "The ingredients need to be prepared.",
    flip: "One side is cooking faster than the other.",
    baste: "The surface needs moisture and flavour.",
    wait: "The food needs more cooking time.",
    remove: "The food is ready to leave the heat.",
    lower_heat: "The cooking temperature needs to be reduced.",
    taste: "Check the flavour before continuing.",
    serve: "The dish is ready for presentation.",
    pound: "The ingredients need to be crushed.",
    glaze_brush: "Spread the glaze evenly over the food.",

    salt: "The dish lacks basic seasoning.",
    pepper: "The dish needs a mild peppery kick.",
    coarse_salt: "Use a larger-grained seasoning.",
    black_peppercorns: "Add a stronger whole pepper aroma.",
    sugar: "The flavour needs sweetness.",
    cumin: "Add a warm, earthy spice.",
    paprika: "Add a mild red powdered spice.",

    butter: "Add richness with a creamy cooking fat.",
    garlic: "Add a strong aromatic bulb.",
    ginger: "Add a warm and slightly sharp aromatic root.",
    rosemary: "Add a fragrant woody herb.",
    basil: "Add a fresh sweet aromatic herb.",
    cilantro: "Add a fresh citrus-like herb.",
    mint: "Add a refreshing herb.",

    olive_oil: "Add a Mediterranean cooking oil.",
    sesame_oil: "Add a fragrant nutty cooking oil.",
    soy_sauce: "Add a dark salty fermented bean sauce.",
    oyster_sauce: "Add a thick savoury shellfish sauce.",
    fish_sauce: "Add a salty fermented fish sauce.",
    tomato_sauce: "Add a red tomato-based cooking sauce.",
    mandarin_glaze: "Add a sweet orange citrus glaze.",
    honey: "Add a thick natural sweetener.",
    maple_syrup: "Add a sweet tree-derived syrup.",
    teriyaki: "Add a sweet Japanese-style sauce.",
    bbq_sauce: "Add a smoky barbecue flavour.",
    chili_oil: "Add spicy infused oil.",
    sriracha: "Add a spicy garlic chilli sauce.",
    sweet_chili_sauce: "Add a sweet and spicy sauce.",
    coconut_milk: "Add a creamy tropical liquid.",
    cream: "Add a rich dairy liquid.",
    pesto: "Add a green herb-based sauce.",
    balsamic_vinegar: "Add a dark acidic dressing.",
    lime_juice: "Add a sharp green citrus juice.",
    rice_vinegar: "Add a mild rice-based vinegar.",
    hoisin: "Add a thick sweet fermented bean sauce.",
    ketchup: "Add a sweet tomato condiment.",
    mustard: "Add a sharp yellow condiment.",
    mayonnaise: "Add a creamy egg-based condiment.",
    hot_sauce: "Add a fiery liquid condiment.",

    beef_steak: "Select a suitable cut of red meat.",
    chicken: "Select the poultry.",
    duck_breast: "Select a rich cut of waterfowl.",
    pork_belly: "Select a fatty layered cut of pork.",
    salmon: "Select the orange-fleshed fish.",
    shrimp: "Select the curved shellfish.",
    squid: "Select the tentacled seafood.",
    crab: "Select the seafood with claws.",
    tofu: "Select the soft soybean protein.",
    egg: "Add the protein with a shell.",

    pasta: "Select the wheat-based carbohydrate.",
    rice_noodles: "Select the thin rice-based noodles.",
    cooked_rice: "Select rice that has already been cooked.",
    uncooked_rice: "Select the raw rice grains.",
    flour: "Select the finely ground grain powder.",

    green_papaya: "Select the unripe tropical fruit.",
    mandarin: "Select the whole orange citrus fruit.",
    mandarin_ingredient: "Select the peeled orange citrus.",
    lemon: "Add the yellow citrus fruit.",
    lime: "Add a wedge of green citrus.",
    lime_ingredient: "Select the whole green citrus fruit.",
    pineapple: "Add a sweet tropical fruit.",
    avocado: "Add a creamy green fruit.",

    potato: "Add a starchy root vegetable.",
    sweet_potato: "Add a sweet orange root vegetable.",
    carrot: "Add a crunchy orange vegetable.",
    tomato: "Add a juicy red ingredient.",
    red_onion: "Add the purple aromatic bulb.",
    scallions: "Add fresh green onions.",
    red_chili: "Add fresh spicy red heat.",
    bell_pepper: "Add a mild green pepper.",
    broccoli: "Add a green flowering vegetable.",
    cabbage: "Add a leafy round vegetable.",
    cucumber: "Add a refreshing green vegetable.",
    zucchini: "Add a mild summer squash.",
    eggplant: "Add a purple vegetable.",
    celery: "Add a crunchy green stalk.",
    corn: "Add sweet yellow kernels.",
    shiitake: "Add an earthy Asian mushroom.",
    button_mushroom: "Add a round white mushroom.",
    peanuts: "Add a crunchy nut topping."
};

function label(key) {
    if (!key) return "Unknown";

    return TOOL_NAMES[key] ||
        key.split("_")
            .map(word =>
                word.charAt(0).toUpperCase() +
                word.slice(1)
            )
            .join(" ");
}

function emoji(key) {
    return EMOJIS[key]
        ? `<:cook_${key}:${EMOJIS[key]}>`
        : "";
}

function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

function random(min, max) {
    return Math.floor(
        Math.random() * (max - min + 1)
    ) + min;
}

function shuffle(array) {
    const result = [...array];

    for (let i = result.length - 1; i > 0; i--) {
        const j = random(0, i);

        [result[i], result[j]] = [
            result[j],
            result[i]
        ];
    }

    return result;
}

function recipeEntries() {
    return Object.entries(RECIPES);
}

function randomRecipe() {
    const available = recipeEntries()
        .filter(([, recipe]) => !recipe.exclusive)
        .map(([key]) => key);

    return available[
        random(0, available.length - 1)
    ];
}

function createSession(interaction, recipeKey) {
    const recipe = RECIPES[recipeKey];

    return {
        id: crypto.randomBytes(6).toString("hex"),

        userId: interaction.user.id,
        username:
            interaction.member?.displayName ||
            interaction.user.username,

        guildId: interaction.guildId,
        channelId: interaction.channelId,
        messageId: null,

        recipeKey,
        recipe,
        difficulty: DIFFICULTIES[recipe.difficulty],

        step: 0,
        turn: 0,
        mistakes: 0,

        quality: 100,
        temperature: 0,
        doneness: 0,
        seasoning: 0,
        freshness: 100,

        heating: false,
        finished: false,
        failed: false,
        busy: true,

        options: [],
        ingredients: [],
        history: [],

        event: null,
        eventCount: 0,

        status: "Your cooking station is ready.",
        updatedAt: Date.now()
    };
}

function expectedAction(session) {
    if (session.event) {
        return session.event.action;
    }

    return session.recipe.steps[session.step];
}

function stageName(session) {
    if (session.failed) return "Failed";
    if (session.finished) return "Completed";
    if (session.event) return "Kitchen Emergency";

    const action = expectedAction(session);

    if (action === "serve") return "Serving";
    if (action === "taste") return "Taste Testing";
    if (action === "remove") return "Finishing";
    if (action === "knife") return "Preparation";
    if (action === "pound") return "Preparation";
    if (action === "pan") return "Heating";

    if (SEASONINGS.includes(action)) {
        return "Seasoning";
    }

    if (SAUCES.includes(action)) {
        return "Adding Sauce";
    }

    if (session.heating) {
        return "Cooking";
    }

    return "Preparation";
}

function actionHint(session) {
    if (session.finished) {
        return session.failed
            ? "The dish could not be completed."
            : "Your dish has been served successfully.";
    }

    if (session.event) {
        return session.event.hint;
    }

    const action = expectedAction(session);

    if (session.recipe.difficulty === "Easy") {
        return `Next: ${label(action)}.`;
    }

    return HINTS[action] ||
        `The recipe requires ${label(action).toLowerCase()}.`;
}

function generateOptions(session) {
    if (session.finished) {
        session.options = [];
        return;
    }

    const correct = expectedAction(session);

    if (!correct || !EMOJIS[correct]) {
        throw new Error(
            `Invalid cooking action: ${correct}`
        );
    }

    let pool;

    if (TOOLS.includes(correct)) {
        pool = TOOLS;
    } else if (SAUCES.includes(correct)) {
        pool = SAUCES;
    } else if (SEASONINGS.includes(correct)) {
        pool = SEASONINGS;
    } else {
        pool = INGREDIENTS;
    }

    const allowed = key => {
        if (
            key === "mandarin" &&
            !session.recipe.exclusive
        ) {
            return false;
        }

        return key !== correct;
    };

    const related = shuffle(
        pool.filter(allowed)
    );

    const remaining = shuffle(
        Object.keys(EMOJIS).filter(
            key =>
                allowed(key) &&
                !related.includes(key)
        )
    );

    const distractors = [
        ...related,
        ...remaining
    ].slice(
        0,
        session.difficulty.choices - 1
    );

    session.options = shuffle([
        correct,
        ...distractors
    ]);
}

function addHistory(session, message) {
    session.history.push(message);

    if (session.history.length > 5) {
        session.history.shift();
    }
}

function applyMistake(session, action) {
    session.mistakes++;

    const damage =
        session.difficulty.damage + random(0, 5);

    session.quality -= damage;
    session.freshness -= random(2, 6);

    if (session.heating) {
        session.temperature += random(5, 12);
        session.doneness += random(2, 5);
    }

    if (SEASONINGS.includes(action)) {
        session.seasoning += random(12, 22);

        session.status =
            "Incorrect seasoning! The flavour is unbalanced.";
    } else if (SAUCES.includes(action)) {
        session.status =
            "Wrong sauce! The dish has lost quality.";
    } else if (action === "serve") {
        session.status =
            "The dish is not ready to serve.";
    } else if (action === "flip") {
        session.status =
            "You flipped the food at the wrong time.";
    } else if (action === "wait") {
        session.status =
            "You waited at the wrong time.";
    } else if (action === "remove") {
        session.status =
            "The food is not ready to leave the heat.";
    } else {
        session.status =
            `${label(action)} was used incorrectly.`;
    }

    addHistory(session, session.status);
}

function applyCorrect(session, action) {
    switch (action) {
        case "pan":
            session.heating = true;
            session.temperature = session.recipe.heat;
            session.status =
                "The pan is heated and ready.";
            break;

        case "lower_heat":
            session.temperature -= random(18, 28);
            session.status =
                "The cooking temperature has been reduced.";
            break;

        case "wait":
            if (session.heating) {
                session.doneness += random(8, 14);
                session.temperature += random(2, 8);

                session.status =
                    "The food has cooked further.";
            } else {
                session.status =
                    "The food has been allowed to rest.";
            }
            break;

        case "flip":
            if (session.heating) {
                session.doneness += random(5, 9);
            }

            session.status =
                "The food has been flipped evenly.";
            break;

        case "baste":
            session.quality += 2;
            session.status =
                "The food has been basted successfully.";
            break;

        case "glaze_brush":
            session.quality += 2;
            session.status =
                "The glaze has been applied evenly.";
            break;

        case "remove":
            session.heating = false;
            session.temperature = 0;
            session.status =
                "The food has been removed from the heat.";
            break;

        case "knife":
            session.status =
                "The ingredients have been prepared.";
            break;

        case "pound":
            session.status =
                "The ingredients have been crushed.";
            break;

        case "taste":
            session.status =
                session.seasoning > 85
                    ? "The dish tastes overseasoned."
                    : "The flavour is well balanced.";
            break;

        case "serve":
            session.status =
                "The dish has been served.";
            break;

        default:
            session.ingredients.push(action);

            if (
                SEASONINGS.includes(action) ||
                SAUCES.includes(action)
            ) {
                session.seasoning += random(4, 8);
            }

            session.status =
                `${label(action)} added successfully.`;
            break;
    }

    if (
        session.heating &&
        ![
            "pan",
            "wait",
            "lower_heat",
            "flip"
        ].includes(action)
    ) {
        session.doneness += random(1, 3);
        session.temperature += random(0, 3);
    }

    addHistory(session, session.status);
}

function createEmergency(session) {
    if (session.event || session.finished) return;
    if (!session.heating) return;
    if (session.step < 4) return;

    if (
        session.eventCount >=
        session.difficulty.maxEvents
    ) {
        return;
    }

    const next =
        session.recipe.steps[session.step];

    if (
        !next ||
        [
            "serve",
            "remove",
            "lower_heat"
        ].includes(next)
    ) {
        return;
    }

    const overheating =
        session.temperature >= 230;

    if (
        !overheating &&
        random(1, 100) >
        session.difficulty.emergency
    ) {
        return;
    }

    const events = [
        {
            name: "Overheating",
            action: "lower_heat",
            hint:
                "The pan is overheating! Reduce the heat immediately."
        },
        {
            name: "Uneven Cooking",
            action: "flip",
            hint:
                "One side of the food is cooking too quickly."
        },
        {
            name: "Dry Surface",
            action: "baste",
            hint:
                "The surface is becoming dry and needs moisture."
        },
        {
            name: "Flavour Imbalance",
            action: "taste",
            hint:
                "The flavour seems unusual. Check it before continuing."
        }
    ];

    session.event = overheating
        ? events[0]
        : events[random(0, events.length - 1)];

    session.eventCount++;

    if (
        session.event.name === "Overheating" &&
        !overheating
    ) {
        session.temperature += random(12, 20);
    }

    session.status = session.event.hint;

    addHistory(session, session.status);
}

function normalize(session) {
    session.quality = clamp(
        session.quality, 0, 100
    );

    session.freshness = clamp(
        session.freshness, 0, 100
    );

    session.seasoning = clamp(
        session.seasoning, 0, 100
    );

    session.temperature = clamp(
        session.temperature, 0, 300
    );

    session.doneness = clamp(
        session.doneness, 0, 150
    );
}

function finish(session, failed, reason) {
    session.finished = true;
    session.failed = failed;
    session.heating = false;
    session.event = null;
    session.options = [];
    session.status = reason;
    session.updatedAt = Date.now();

    addHistory(session, reason);
}

function processAction(session, action) {
    if (session.finished) return;

    session.turn++;
    session.updatedAt = Date.now();

    const correct = expectedAction(session);
    const resolvingEmergency = Boolean(session.event);
    const wasCorrect = action === correct;

    if (!wasCorrect) {
        applyMistake(session, action);
    } else {
        applyCorrect(session, action);

        if (resolvingEmergency) {
            session.event = null;
            session.status =
                "Kitchen emergency resolved successfully.";

            addHistory(session, session.status);
        } else {
            session.step++;
        }
    }

    if (session.temperature >= 245) {
        session.quality -= 12;
        session.status =
            "The food is beginning to burn!";
    }

    if (session.doneness > 110) {
        session.quality -= 8;
        session.status =
            "The food is becoming overcooked.";
    }

    if (session.seasoning > 90) {
        session.quality -= 5;
    }

    normalize(session);

    if (
        session.mistakes >=
        session.difficulty.mistakes
    ) {
        return finish(
            session,
            true,
            "Too many cooking mistakes. The dish is ruined."
        );
    }

    if (session.quality <= 0) {
        return finish(
            session,
            true,
            "The dish has lost all its quality."
        );
    }

    if (session.freshness <= 0) {
        return finish(
            session,
            true,
            "The ingredients are no longer fresh."
        );
    }

    if (session.temperature >= 285) {
        return finish(
            session,
            true,
            "The food has been completely burned."
        );
    }

    if (
        session.step >=
        session.recipe.steps.length
    ) {
        return finish(
            session,
            false,
            "Your dish has been completed successfully."
        );
    }

    if (session.turn >= CONFIG.maxTurns) {
        return finish(
            session,
            true,
            "You have taken too many cooking turns."
        );
    }

    if (
        wasCorrect &&
        !resolvingEmergency
    ) {
        createEmergency(session);
    }

    normalize(session);
    generateOptions(session);
}

function getRating(session) {
    if (session.failed) {
        return "FAILED";
    }

    if (
        session.quality >= 95 &&
        session.mistakes === 0
    ) {
        return "PERFECT";
    }

    if (session.quality >= 85) {
        return "EXCELLENT";
    }

    if (session.quality >= 65) {
        return "GOOD";
    }

    if (session.quality >= 40) {
        return "AVERAGE";
    }

    return "POOR";
}

async function getEmojiImage(key) {
    const id = EMOJIS[key];

    if (!id) return null;

    if (imageCache.has(id)) {
        return imageCache.get(id);
    }

    const promise = (async () => {
        const controller = new AbortController();

        const timeout = setTimeout(
            () => controller.abort(),
            2500
        );

        try {
            const response = await fetch(
                `https://cdn.discordapp.com/emojis/${id}.png?size=128`,
                {
                    signal: controller.signal
                }
            );

            if (!response.ok) return null;

            const buffer = Buffer.from(
                await response.arrayBuffer()
            );

            return await loadImage(buffer);
        } catch {
            return null;
        } finally {
            clearTimeout(timeout);
        }
    })();

    imageCache.set(id, promise);

    const image = await promise;

    if (!image) {
        imageCache.delete(id);
    }

    return image;
}

function roundedRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);

    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

function panel(ctx, x, y, w, h, fill, border) {
    roundedRect(ctx, x, y, w, h, 12);

    ctx.fillStyle = fill;
    ctx.fill();

    ctx.lineWidth = 2.5;
    ctx.strokeStyle = border;
    ctx.stroke();
}

function text(
    ctx,
    value,
    x,
    y,
    size,
    color,
    bold = false,
    align = "left"
) {
    ctx.font =
        `${bold ? "bold " : ""}${size}px Arial`;

    ctx.fillStyle = color;
    ctx.textAlign = align;

    ctx.fillText(
        String(value),
        x,
        y
    );

    ctx.textAlign = "left";
}

function wrappedText(
    ctx,
    value,
    x,
    y,
    width,
    size,
    color,
    maxLines = 2
) {
    ctx.font = `${size}px Arial`;
    ctx.fillStyle = color;
    ctx.textAlign = "left";

    const words = String(value).split(" ");
    const lines = [];

    let line = "";

    for (const word of words) {
        const test = line
            ? `${line} ${word}`
            : word;

        if (
            ctx.measureText(test).width > width &&
            line
        ) {
            lines.push(line);
            line = word;
        } else {
            line = test;
        }
    }

    if (line) {
        lines.push(line);
    }

    const visible = lines.slice(0, maxLines);

    if (lines.length > maxLines) {
        let last = visible[maxLines - 1];

        while (
            ctx.measureText(`${last}...`).width >
            width &&
            last.length > 0
        ) {
            last = last.slice(0, -1);
        }

        visible[maxLines - 1] = `${last}...`;
    }

    visible.forEach((entry, index) => {
        ctx.fillText(
            entry,
            x,
            y + index * (size + 5)
        );
    });
}

function drawSnow(ctx, width, height) {
    for (let i = 0; i < 150; i++) {
        const x =
            (i * 137.39 + 31) % width;

        const y =
            (i * 73.71 + 17) % height;

        const radius =
            1 + (i % 4) * 0.7;

        ctx.beginPath();

        ctx.arc(
            x,
            y,
            radius,
            0,
            Math.PI * 2
        );

        ctx.fillStyle =
            `rgba(255,255,255,${0.15 + (i % 5) * 0.07})`;

        ctx.fill();
    }
}

function drawBar(
    ctx,
    title,
    value,
    max,
    x,
    y,
    width,
    color,
    display
) {
    text(
        ctx,
        title,
        x,
        y,
        17,
        "#fff0d8",
        true
    );

    text(
        ctx,
        display || `${Math.round(value)}/${max}`,
        x + width,
        y,
        16,
        "#ffffff",
        true,
        "right"
    );

    roundedRect(
        ctx,
        x,
        y + 10,
        width,
        16,
        6
    );

    ctx.fillStyle = "#3e210f";
    ctx.fill();

    const fillWidth =
        width * clamp(value / max, 0, 1);

    if (fillWidth > 0) {
        roundedRect(
            ctx,
            x,
            y + 10,
            fillWidth,
            16,
            Math.min(6, fillWidth / 2)
        );

        ctx.fillStyle = color;
        ctx.fill();
    }
}

function qualityColor(quality) {
    if (quality >= 75) return "#7ee36b";
    if (quality >= 45) return "#ffd05b";

    return "#ff665c";
}

function temperatureColor(temperature) {
    if (temperature >= 230) return "#ff3d36";
    if (temperature >= 190) return "#ff7741";
    if (temperature >= 100) return "#ffb747";

    return "#f4d69c";
}

function difficultyColor(difficulty) {
    return {
        Easy: "#a4f18d",
        Medium: "#ffdf81",
        Hard: "#ffac62",
        Expert: "#ff7777"
    }[difficulty] || "#ffffff";
}

function getTemperatureStatus(session) {
    if (!session.heating) {
        return "Heat Off";
    }

    if (session.temperature >= 245) {
        return "Burning";
    }

    if (session.temperature >= 230) {
        return "Overheating";
    }

    if (session.temperature >= 190) {
        return "High Heat";
    }

    if (session.temperature >= 130) {
        return "Medium Heat";
    }

    return "Low Heat";
}

async function renderCanvas(session) {
    const canvas = createCanvas(
        CONFIG.width,
        CONFIG.height
    );

    const ctx = canvas.getContext("2d");

    const gradient = ctx.createLinearGradient(
        0,
        0,
        CONFIG.width,
        CONFIG.height
    );

    gradient.addColorStop(0, "#ffb653");
    gradient.addColorStop(0.45, "#d96c24");
    gradient.addColorStop(1, "#71320e");

    ctx.fillStyle = gradient;

    ctx.fillRect(
        0,
        0,
        CONFIG.width,
        CONFIG.height
    );

    drawSnow(
        ctx,
        CONFIG.width,
        CONFIG.height
    );

    panel(
        ctx,
        12, 12, 876, 546,
        "rgba(79,33,10,0.28)",
        "#ffd38a"
    );

    panel(
        ctx,
        25, 25, 850, 75,
        "#80390f",
        "#ffd38a"
    );

    text(
        ctx,
        "SURG-E COOKING",
        43, 56,
        28,
        "#ffffff",
        true
    );

    text(
        ctx,
        session.recipe.name,
        44, 83,
        20,
        "#ffe0a8",
        true
    );

    text(
        ctx,
        session.recipe.difficulty.toUpperCase(),
        854, 53,
        18,
        difficultyColor(
            session.recipe.difficulty
        ),
        true,
        "right"
    );

    text(
        ctx,
        `Chef: ${session.username.slice(0, 22)}`,
        854, 80,
        16,
        "#ffffff",
        true,
        "right"
    );

    panel(
        ctx,
        25, 112, 285, 291,
        "#773413",
        "#ffbf6c"
    );

    ctx.beginPath();

    ctx.arc(
        167,
        226,
        92,
        0,
        Math.PI * 2
    );

    ctx.fillStyle = "#a84d1c";
    ctx.fill();

    ctx.strokeStyle = "#ffd18a";
    ctx.lineWidth = 3;
    ctx.stroke();

    const mainImage = await getEmojiImage(
        session.recipe.main
    );

    if (mainImage) {
        ctx.drawImage(
            mainImage,
            97, 156,
            140, 140
        );
    } else {
        text(
            ctx,
            label(session.recipe.main),
            167, 230,
            17,
            "#ffffff",
            true,
            "center"
        );
    }

    text(
        ctx,
        stageName(session),
        167, 340,
        21,
        session.event
            ? "#ff8877"
            : "#ffffff",
        true,
        "center"
    );

    text(
        ctx,
        getTemperatureStatus(session),
        167, 363,
        16,
        "#ffce86",
        true,
        "center"
    );

    text(
        ctx,
        `Turn ${session.turn} | Mistakes ${session.mistakes}/${session.difficulty.mistakes}`,
        167, 387,
        15,
        "#ffe4c2",
        false,
        "center"
    );

    panel(
        ctx,
        322, 112, 553, 291,
        "#70300f",
        "#ffbf6c"
    );

    drawBar(
        ctx,
        "Food Quality",
        session.quality,
        100,
        342, 143, 510,
        qualityColor(session.quality),
        `${session.quality}%`
    );

    drawBar(
        ctx,
        "Temperature",
        session.temperature,
        300,
        342, 194, 510,
        temperatureColor(
            session.temperature
        ),
        `${session.temperature}°C`
    );

    drawBar(
        ctx,
        "Cooking Progress",
        session.step,
        session.recipe.steps.length,
        342, 245, 510,
        "#ffb936",
        `${session.step}/${session.recipe.steps.length}`
    );

    drawBar(
        ctx,
        "Seasoning",
        session.seasoning,
        100,
        342, 296, 510,
        session.seasoning > 85
            ? "#ff675c"
            : "#f5d479",
        `${session.seasoning}%`
    );

    drawBar(
        ctx,
        "Freshness",
        session.freshness,
        100,
        342, 347, 510,
        "#9ce88b",
        `${session.freshness}%`
    );

    panel(
        ctx,
        25, 415, 850, 130,
        session.event
            ? "#762b17"
            : "#54250e",
        session.event
            ? "#ff7160"
            : "#ffc36c"
    );

    let title = "COOKING STATUS";

    if (session.finished) {
        title = getRating(session);
    } else if (session.event) {
        title =
            session.event.name.toUpperCase();
    }

    text(
        ctx,
        title,
        44, 441,
        21,
        session.failed || session.event
            ? "#ff8b7c"
            : "#ffd18b",
        true
    );

    wrappedText(
        ctx,
        session.status,
        44, 467,
        810,
        17,
        "#ffffff",
        2
    );

    if (!session.finished) {
        wrappedText(
            ctx,
            actionHint(session),
            44, 512,
            810,
            16,
            "#ffe0a5",
            2
        );
    } else {
        text(
            ctx,
            `Final Quality: ${session.quality}% | Total Turns: ${session.turn}`,
            44, 520,
            17,
            "#ffe0a5",
            true
        );
    }

    return canvas.toBuffer("image/png");
}

function buildButtons(session) {
    const rows = [];

    if (session.finished) {
        rows.push(
            new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId(
                            `cook:${session.id}:${session.turn}:retry`
                        )
                        .setLabel("Cook Again")
                        .setEmoji(EMOJIS.pan)
                        .setStyle(
                            ButtonStyle.Success
                        ),

                    new ButtonBuilder()
                        .setCustomId(
                            `cook:${session.id}:${session.turn}:random`
                        )
                        .setLabel("Random Recipe")
                        .setStyle(
                            ButtonStyle.Primary
                        ),

                    new ButtonBuilder()
                        .setCustomId(
                            `cook:${session.id}:${session.turn}:close`
                        )
                        .setLabel("Close")
                        .setStyle(
                            ButtonStyle.Secondary
                        )
                )
        );

        return rows;
    }

    const buttons = session.options.map(
        action => {
            return new ButtonBuilder()
                .setCustomId(
                    `cook:${session.id}:${session.turn}:${action}`
                )
                .setLabel(label(action))
                .setEmoji(EMOJIS[action])
                .setStyle(
                    ButtonStyle.Secondary
                );
        }
    );

    for (
        let i = 0;
        i < buttons.length;
        i += 5
    ) {
        rows.push(
            new ActionRowBuilder()
                .addComponents(
                    buttons.slice(i, i + 5)
                )
        );
    }

    rows.push(
        new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId(
                        `cook:${session.id}:${session.turn}:cancel`
                    )
                    .setLabel("Abandon Dish")
                    .setStyle(
                        ButtonStyle.Danger
                    )
            )
    );

    return rows;
}

function buildFallbackEmbed(session) {
    const embed = new EmbedBuilder()
        .setColor(
            session.failed
                ? 0xc0392b
                : 0xf28c28
        )
        .setTitle(
            `Cooking: ${session.recipe.name}`
        )
        .setDescription(
            [
                `**${stageName(session)}**`,
                session.status,
                "",
                actionHint(session)
            ].join("\n")
        )
        .addFields(
            {
                name: "Difficulty",
                value: session.recipe.difficulty,
                inline: true
            },
            {
                name: "Quality",
                value: `${session.quality}%`,
                inline: true
            },
            {
                name: "Temperature",
                value: `${session.temperature}°C`,
                inline: true
            },
            {
                name: "Progress",
                value:
                    `${session.step}/${session.recipe.steps.length}`,
                inline: true
            },
            {
                name: "Seasoning",
                value: `${session.seasoning}%`,
                inline: true
            },
            {
                name: "Mistakes",
                value:
                    `${session.mistakes}/${session.difficulty.mistakes}`,
                inline: true
            }
        )
        .setFooter({
            text:
                `Chef: ${session.username} | Turn ${session.turn}`
        });

    if (session.finished) {
        embed.addFields({
            name: "Final Rating",
            value: getRating(session),
            inline: false
        });
    }

    return embed;
}

async function updatePanel(
    interaction,
    session
) {
    const components =
        buildButtons(session);

    let message;

    try {
        const buffer =
            await renderCanvas(session);

        const attachment =
            new AttachmentBuilder(
                buffer,
                {
                    name: "cooking.png"
                }
            );

        const embed = new EmbedBuilder()
            .setColor(
                session.failed
                    ? 0xc0392b
                    : 0xf28c28
            )
            .setImage(
                "attachment://cooking.png"
            );

        message = await interaction.editReply({
            content: null,
            embeds: [embed],
            attachments: [],
            files: [attachment],
            components
        });
    } catch (error) {
        if (
            Number(error.code) === 10008 ||
            Number(error.code) === 10003
        ) {
            throw error;
        }

        console.error(
            "[Cook Panel]",
            error.message
        );

        message = await interaction.editReply({
            content: null,
            embeds: [
                buildFallbackEmbed(session)
            ],
            attachments: [],
            components
        });
    }

    session.messageId = message.id;
    session.channelId = message.channelId;
    session.updatedAt = Date.now();

    return message;
}

function isActive(session) {
    if (!session) return false;
    if (session.busy) return true;
    if (session.finished) return false;

    return (
        Date.now() - session.updatedAt <
        CONFIG.sessionTimeout
    );
}

async function messageDeleted(
    interaction,
    session
) {
    if (
        !session.channelId ||
        !session.messageId
    ) {
        return false;
    }

    try {
        const channel =
            await interaction.client.channels.fetch(
                session.channelId,
                {
                    force: true
                }
            );

        if (!channel) {
            return true;
        }

        if (!channel.messages) {
            return false;
        }

        await channel.messages.fetch({
            message: session.messageId,
            force: true
        });

        return false;
    } catch (error) {
        return (
            Number(error.code) === 10008 ||
            Number(error.code) === 10003
        );
    }
}

function resolveRecipe(input) {
    if (!input) return null;

    const value = String(input)
        .trim()
        .toLowerCase();

    if (
        Object.prototype.hasOwnProperty.call(
            RECIPES,
            value
        )
    ) {
        return value;
    }

    const normalized = value
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "");

    if (
        Object.prototype.hasOwnProperty.call(
            RECIPES,
            normalized
        )
    ) {
        return normalized;
    }

    const match = recipeEntries().find(
        ([, recipe]) =>
            recipe.name.toLowerCase() === value
    );

    return match
        ? match[0]
        : null;
}

async function privateReply(
    interaction,
    content
) {
    try {
        if (
            interaction.replied ||
            interaction.deferred
        ) {
            return await interaction.followUp({
                content,
                ephemeral: true
            });
        }

        return await interaction.reply({
            content,
            ephemeral: true
        });
    } catch (error) {
        console.error(
            "[Cook Reply]",
            error.message
        );
    }
}

async function execute(interaction) {
    if (
        interaction.commandName ===
        "cookbook"
    ) {
        return executeCookbook(interaction);
    }

    if (!interaction.guildId) {
        return privateReply(
            interaction,
            "Cooking can only be used inside a server."
        );
    }

    const input =
        interaction.options.getString(
            "recipe"
        );

    let recipeKey = input
        ? resolveRecipe(input)
        : randomRecipe();

    if (!recipeKey) {
        return privateReply(
            interaction,
            "Recipe not found. Use /cookbook to view available recipes."
        );
    }

    const userId =
        interaction.user.id;

    let existing =
        sessions.get(userId);

    if (existing?.busy) {
        return privateReply(
            interaction,
            "Your cooking session is currently being updated."
        );
    }

    if (isActive(existing)) {
        const deleted =
            await messageDeleted(
                interaction,
                existing
            );

        if (
            sessions.get(userId) !==
            existing
        ) {
            return privateReply(
                interaction,
                "Your cooking session has changed. Please try again."
            );
        }

        if (
            deleted &&
            !existing.busy
        ) {
            sessions.delete(userId);
        } else {
            return privateReply(
                interaction,
                "You already have an active cooking session."
            );
        }
    }

    existing = sessions.get(userId);

    if (isActive(existing)) {
        return privateReply(
            interaction,
            "You already have an active cooking session."
        );
    }

    const session =
        createSession(
            interaction,
            recipeKey
        );

    sessions.set(
        userId,
        session
    );

    try {
        await interaction.deferReply();

        generateOptions(session);

        await updatePanel(
            interaction,
            session
        );
    } catch (error) {
        console.error(
            "[Cook Execute]",
            error
        );

        if (
            sessions.get(userId) ===
            session
        ) {
            sessions.delete(userId);
        }

        if (interaction.deferred) {
            await interaction.editReply({
                content:
                    "Unable to start cooking. Please try again.",
                embeds: [],
                attachments: [],
                components: []
            }).catch(() => {});
        } else {
            await privateReply(
                interaction,
                "Unable to start cooking. Please try again."
            );
        }
    } finally {
        session.busy = false;
    }
}

async function handleButton(interaction) {
    if (
        !interaction.customId.startsWith(
            "cook:"
        )
    ) {
        return false;
    }

    const [
        ,
        sessionId,
        turnValue,
        action
    ] = interaction.customId.split(":");

    const session = Array.from(
        sessions.values()
    ).find(
        entry => entry.id === sessionId
    );

    if (!session) {
        await privateReply(
            interaction,
            "This cooking session has expired. Use /cook to start again."
        );

        return true;
    }

    if (
        session.guildId !==
        interaction.guildId ||
        session.messageId !==
        interaction.message.id
    ) {
        await privateReply(
            interaction,
            "This cooking panel is no longer valid."
        );

        return true;
    }

    if (
        session.userId !==
        interaction.user.id
    ) {
        await privateReply(
            interaction,
            "Only the chef can use these cooking tools."
        );

        return true;
    }

    if (session.busy) {
        await privateReply(
            interaction,
            "Please wait for the current cooking action to finish."
        );

        return true;
    }

    if (
        Number(turnValue) !==
        session.turn
    ) {
        await privateReply(
            interaction,
            "This cooking action is outdated."
        );

        return true;
    }

    if (
        Date.now() - session.updatedAt >=
        CONFIG.sessionTimeout
    ) {
        sessions.delete(session.userId);

        await privateReply(
            interaction,
            "Your cooking session has expired."
        );

        return true;
    }

    session.busy = true;

    let nextSession = null;

    try {
        await interaction.deferUpdate();

        if (action === "close") {
            if (!session.finished) {
                return true;
            }

            await interaction.editReply({
                components: []
            });

            sessions.delete(
                session.userId
            );

            return true;
        }

        if (action === "cancel") {
            if (session.finished) {
                return true;
            }

            session.turn++;

            finish(
                session,
                true,
                "The chef has abandoned the dish."
            );

            await updatePanel(
                interaction,
                session
            );

            return true;
        }

        if (
            action === "retry" ||
            action === "random"
        ) {
            if (!session.finished) {
                return true;
            }

            const recipeKey =
                action === "retry"
                    ? session.recipeKey
                    : randomRecipe();

            nextSession =
                createSession(
                    interaction,
                    recipeKey
                );

            generateOptions(
                nextSession
            );

            sessions.set(
                session.userId,
                nextSession
            );

            await updatePanel(
                interaction,
                nextSession
            );

            return true;
        }

        if (session.finished) {
            return true;
        }

        if (
            !session.options.includes(
                action
            )
        ) {
            await privateReply(
                interaction,
                "That cooking tool is not currently available."
            );

            return true;
        }

        processAction(
            session,
            action
        );

        await updatePanel(
            interaction,
            session
        );
    } catch (error) {
        console.error(
            "[Cook Button]",
            error
        );

        const deleted =
            Number(error.code) === 10008 ||
            Number(error.code) === 10003;

        if (deleted) {
            sessions.delete(
                session.userId
            );
        } else if (nextSession) {
            sessions.set(
                session.userId,
                session
            );
        } else {
            sessions.delete(
                session.userId
            );
        }

        await privateReply(
            interaction,
            deleted
                ? "The cooking panel was deleted. Use /cook to start again."
                : nextSession
                    ? "Unable to restart cooking. Please try again."
                    : "The cooking session could not be updated. Use /cook to start again."
        );
    } finally {
        session.busy = false;

        if (nextSession) {
            nextSession.busy = false;
        }
    }

    return true;
}

function buildCookbookMenu(
    userId,
    selected = null
) {
    const menu =
        new StringSelectMenuBuilder()
            .setCustomId(
                `cookbook:${userId}`
            )
            .setPlaceholder(
                "Select a cooking recipe"
            )
            .setMinValues(1)
            .setMaxValues(1);

    const options =
        recipeEntries().map(
            ([key, recipe]) => ({
                label: recipe.name,
                value: key,
                description:
                    `${recipe.difficulty} | ${recipe.steps.length} steps${recipe.exclusive ? " | Exclusive" : ""}`,
                emoji: {
                    id: EMOJIS[recipe.main]
                },
                default: selected === key
            })
        );

    menu.addOptions(options);

    return new ActionRowBuilder()
        .addComponents(menu);
}

function buildCookbookEmbed() {
    const embed = new EmbedBuilder()
        .setColor(0xf28c28)
        .setTitle("Surg-E Cookbook")
        .setDescription(
            [
                "Welcome to the Surg-E cooking guide.",
                "",
                "Select a recipe from the menu below to view its ingredients, cooking tools and instructions.",
                "",
                "**Available Recipes**",
                `Total recipes: ${recipeEntries().length}`
            ].join("\n")
        );

    for (
        const difficulty of [
            "Easy",
            "Medium",
            "Hard",
            "Expert"
        ]
    ) {
        const recipes =
            recipeEntries()
                .filter(
                    ([, recipe]) =>
                        recipe.difficulty ===
                        difficulty
                )
                .map(
                    ([, recipe]) =>
                        `${emoji(recipe.main)} ${recipe.name}${recipe.exclusive ? " (Exclusive)" : ""}`
                );

        if (recipes.length > 0) {
            embed.addFields({
                name: `${difficulty} Recipes`,
                value: recipes.join("\n"),
                inline: false
            });
        }
    }

    embed.setFooter({
        text:
            "Use /cook to begin a cooking session."
    });

    return embed;
}

function buildRecipeEmbed(recipeKey) {
    const recipe =
        RECIPES[recipeKey];

    const ingredients =
        [...new Set(
            recipe.steps.filter(
                action =>
                    !TOOLS.includes(action)
            )
        )];

    const tools =
        [...new Set(
            recipe.steps.filter(
                action =>
                    TOOLS.includes(action)
            )
        )];

    const instructions =
        recipe.steps.map(
            (action, index) =>
                `**${index + 1}.** ${emoji(action)} ${label(action)}`
        );

    const embed = new EmbedBuilder()
        .setColor(0xf28c28)
        .setTitle(
            `${recipe.name}${recipe.exclusive ? " (Exclusive)" : ""}`
        )
        .setThumbnail(
            `https://cdn.discordapp.com/emojis/${EMOJIS[recipe.main]}.png?size=128`
        )
        .addFields(
            {
                name: "Difficulty",
                value: recipe.difficulty,
                inline: true
            },
            {
                name: "Cooking Steps",
                value:
                    String(recipe.steps.length),
                inline: true
            },
            {
                name: "Starting Temperature",
                value: recipe.heat
                    ? `${recipe.heat}°C`
                    : "No heat required",
                inline: true
            },
            {
                name: "Required Ingredients",
                value:
                    ingredients.map(
                        action =>
                            `${emoji(action)} ${label(action)}`
                    ).join("\n") ||
                    "None",
                inline: true
            },
            {
                name: "Required Tools",
                value:
                    tools.map(
                        action =>
                            `${emoji(action)} ${label(action)}`
                    ).join("\n") ||
                    "None",
                inline: true
            }
        );

    let chunk = "";

    for (const instruction of instructions) {
        const next = chunk
            ? `${chunk}\n${instruction}`
            : instruction;

        if (next.length > 1000) {
            embed.addFields({
                name: "Cooking Instructions",
                value: chunk,
                inline: false
            });

            chunk = instruction;
        } else {
            chunk = next;
        }
    }

    if (chunk) {
        embed.addFields({
            name: "Cooking Instructions",
            value: chunk,
            inline: false
        });
    }

    embed.setFooter({
        text:
            "Kitchen emergencies may interrupt the normal cooking sequence."
    });

    return embed;
}

async function executeCookbook(
    interaction
) {
    try {
        const input =
            interaction.options.getString(
                "recipe"
            );

        if (input) {
            const recipeKey =
                resolveRecipe(input);

            if (!recipeKey) {
                return privateReply(
                    interaction,
                    "That recipe does not exist."
                );
            }

            return await interaction.reply({
                embeds: [
                    buildRecipeEmbed(
                        recipeKey
                    )
                ],
                components: [
                    buildCookbookMenu(
                        interaction.user.id,
                        recipeKey
                    )
                ]
            });
        }

        await interaction.reply({
            embeds: [
                buildCookbookEmbed()
            ],
            components: [
                buildCookbookMenu(
                    interaction.user.id
                )
            ]
        });
    } catch (error) {
        console.error(
            "[Cookbook]",
            error
        );

        await privateReply(
            interaction,
            "Unable to open the cookbook."
        );
    }
}

async function handleSelect(
    interaction
) {
    if (
        !interaction.customId.startsWith(
            "cookbook:"
        )
    ) {
        return false;
    }

    const userId =
        interaction.customId.split(":")[1];

    if (
        interaction.user.id !==
        userId
    ) {
        await privateReply(
            interaction,
            "Use /cookbook to open your own cooking guide."
        );

        return true;
    }

    const recipeKey =
        interaction.values[0];

    if (
        !Object.prototype.hasOwnProperty.call(
            RECIPES,
            recipeKey
        )
    ) {
        await privateReply(
            interaction,
            "That recipe is no longer available."
        );

        return true;
    }

    try {
        await interaction.update({
            embeds: [
                buildRecipeEmbed(
                    recipeKey
                )
            ],
            components: [
                buildCookbookMenu(
                    userId,
                    recipeKey
                )
            ]
        });
    } catch (error) {
        console.error(
            "[Cookbook Select]",
            error
        );

        await privateReply(
            interaction,
            "Unable to load the selected recipe."
        );
    }

    return true;
}

async function autocomplete(
    interaction
) {
    try {
        const focused = String(
            interaction.options.getFocused()
        ).toLowerCase();

        const results =
            recipeEntries()
                .filter(
                    ([key, recipe]) =>
                        key.includes(focused) ||
                        recipe.name
                            .toLowerCase()
                            .includes(focused)
                )
                .slice(0, 25)
                .map(
                    ([key, recipe]) => ({
                        name:
                            `${recipe.name} (${recipe.difficulty})`,
                        value: key
                    })
                );

        await interaction.respond(
            results
        );
    } catch (error) {
        console.error(
            "[Cook Autocomplete]",
            error
        );

        if (!interaction.responded) {
            await interaction.respond([])
                .catch(() => {});
        }
    }
}

function handleMessageDelete(message) {
    if (!message?.id) return;

    for (
        const [userId, session]
        of sessions.entries()
    ) {
        if (
            session.messageId === message.id
        ) {
            sessions.delete(userId);
        }
    }
}

function handleMessageDeleteBulk(messages) {
    for (const message of messages.values()) {
        handleMessageDelete(message);
    }
}

const cleanupTimer = setInterval(() => {
    const now = Date.now();

    for (
        const [userId, session]
        of sessions.entries()
    ) {
        if (session.busy) continue;

        if (
            now - session.updatedAt >=
            CONFIG.sessionTimeout
        ) {
            sessions.delete(userId);
        }
    }
}, 60 * 1000);

cleanupTimer.unref();

module.exports = {
    execute,
    executeCookbook,
    handleButton,
    handleSelect,
    autocomplete,
    handleMessageDelete,
    handleMessageDeleteBulk,
    RECIPES,
    EMOJIS
};
