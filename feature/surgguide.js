
const { EmbedBuilder } = require("discord.js");

const EMOJIS = {
  antiseptic: "1578253366834761849",
  scalpel: "1578253369921896529",
  fix: "1578253364142153728",
  labkit: "1578253333884571719",
  antibiotics: "1578253330508152862",
  splint: "1578253374376255608",
  clamp: "1578253355468464128",
  sponge: "1578253358295290046",
  transfusion: "1578253361411657808",
  anesthetic: "1578253311021162626",
  defibrillator: "1578253340888932362",
  pins: "1578253352435974175",
  stitches: "1578253347167801475",
  ultrasound: "1578253336879038624"
};

const TOOLS = {
  antiseptic: "Antiseptic",
  scalpel: "Scalpel",
  fix: "Fix It",
  labkit: "Lab Kit",
  antibiotics: "Antibiotics",
  splint: "Splint",
  clamp: "Clamp",
  sponge: "Sponge",
  transfusion: "Transfusion",
  anesthetic: "Anesthetic",
  defibrillator: "Defibrillator",
  pins: "Pins",
  stitches: "Stitches",
  ultrasound: "Ultrasound"
};

const GUIDES = {
  "Torn Punching Muscle": {
    steps: [
      ["ultrasound", "Identify the diagnosis."],
      ["anesthetic", "Sedate."],
      ["scalpel", "1 incision."],
      ["fix", "Treat."],
      ["stitches", "Close."]
    ],
    notes: "Tough Skin may require additional incisions."
  },

  "Gem Cuts": {
    steps: [
      ["ultrasound", "Identify the diagnosis."],
      ["anesthetic", "Sedate."],
      ["scalpel", "2 incisions."],
      ["fix", "Treat."],
      ["stitches", "Close all incisions."]
    ],
    notes: "Monitor bleeding."
  },

  "Broken Heart": {
    steps: [
      ["labkit", "Unlock medication."],
      ["antibiotics", "Target 98.6°F."],
      ["ultrasound", "Identify the diagnosis."],
      ["anesthetic", "Sedate."],
      ["scalpel", "Until Fix It unlocks."],
      ["pins", "Repair both shattered bones."],
      ["splint", "Repair remaining fractures."],
      ["fix", "Treat."],
      ["stitches", "Close."]
    ],
    notes: "Frequent cardiac arrests. Keep visibility high and prioritize resuscitation."
  },

  "Grumbleteeth": {
    steps: [
      ["labkit", "Unlock medication."],
      ["antibiotics", "Target 98.6°F."],
      ["ultrasound", "Identify the diagnosis."],
      ["anesthetic", "Sedate."],
      ["scalpel", "Usually 1 incision."],
      ["pins", "Repair shattered bone."],
      ["splint", "Repair fracture."],
      ["fix", "Treat."],
      ["stitches", "Close."]
    ],
    notes: "Use Sponge if visibility deteriorates."
  },

  "Chicken Feet": {
    steps: [
      ["labkit", "Unlock medication."],
      ["antibiotics", "Target 98.6°F."],
      ["ultrasound", "Identify the diagnosis."],
      ["anesthetic", "Sedate."],
      ["scalpel", "Until Fix It unlocks."],
      ["pins", "Repair both shattered bones."],
      ["splint", "Repair fractures."],
      ["fix", "Treat."],
      ["stitches", "Close."]
    ],
    notes: "Monitor sanitation."
  },

  "Chaos Infection": {
    steps: [
      ["sponge", "Restore visibility."],
      ["labkit", "Unlock medication."],
      ["antibiotics", "Target 98.6°F."],
      ["stitches", "Control bleeding."],
      ["ultrasound", "Identify the diagnosis."],
      ["splint", "Repair fractures."],
      ["anesthetic", "Sedate."],
      ["scalpel", "Usually 3 incisions."],
      ["fix", "Treat."],
      ["stitches", "Close."]
    ],
    notes: "Unpredictable fever, consciousness and cardiac complications."
  },

  "Lupus": {
    steps: [
      ["labkit", "Unlock medication."],
      ["antibiotics", "Begin fever control."],
      ["anesthetic", "Sedate."],
      ["antibiotics", "Target 98.6°F."],
      ["antiseptic", "Disinfect."],
      ["transfusion", "Restore pulse."],
      ["ultrasound", "Identify the diagnosis."],
      ["scalpel", "Reach 3 incisions."],
      ["fix", "Treat."],
      ["stitches", "Close."]
    ],
    notes: "Howling can reopen wounds. Control bleeding with Stitches or Clamp."
  },

  "Brainworms": {
    steps: [
      ["labkit", "Unlock medication."],
      ["antibiotics", "Target 98.6°F."],
      ["stitches", "Control bleeding."],
      ["ultrasound", "Identify the diagnosis."],
      ["anesthetic", "Sedate."],
      ["scalpel", "1 incision."],
      ["clamp", "Control bleeding if needed."],
      ["pins", "Repair shattered bone."],
      ["splint", "Repair fracture."],
      ["scalpel", "Reach 2 incisions."],
      ["fix", "Remove worms; retry if necessary."],
      ["stitches", "Close."]
    ],
    notes: "Stabilize the patient before attempting Fix It."
  },

  "Moldy Guts": {
    steps: [
      ["labkit", "Unlock medication."],
      ["antibiotics", "Target 98.6°F."],
      ["ultrasound", "Identify the diagnosis."],
      ["anesthetic", "Sedate."],
      ["scalpel", "Usually 2 incisions."],
      ["pins", "Repair shattered bone."],
      ["fix", "Treat."],
      ["stitches", "Close."],
      ["splint", "Repair fractures."]
    ],
    notes: "Bursting guts can repeatedly obstruct visibility. Keep Sponge available."
  },

  "Ecto-Bones": {
    steps: [
      ["sponge", "Restore visibility."],
      ["ultrasound", "Identify the diagnosis."],
      ["splint", "Repair initial fractures."],
      ["anesthetic", "Sedate."],
      ["scalpel", "1 incision."],
      ["pins", "Repair shattered bones."],
      ["stitches", "Close."],
      ["splint", "Repair remaining fractures."]
    ],
    notes: "Failed Pins may create additional shattered bones. Use Fix It if required in Growtopia."
  },

  "Fatty-Liver": {
    steps: [
      ["labkit", "Unlock medication."],
      ["antibiotics", "Target 98.6°F."],
      ["sponge", "Restore visibility if needed."],
      ["antiseptic", "Disinfect if needed."],
      ["ultrasound", "Identify the diagnosis."],
      ["anesthetic", "Sedate."],
      ["scalpel", "3 incisions."],
      ["fix", "Treat."],
      ["stitches", "Close."]
    ],
    notes: "Frequent cardiac arrests. Maintain visibility and monitor the heart."
  }
};

function emoji(tool) {
  return `<:${tool}:${EMOJIS[tool]}>`;
}

function normalize(value) {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

async function execute(interaction) {
  const selected = interaction.options.getString(
    "malady",
    true
  );

  const name = Object.keys(GUIDES).find(
    key => normalize(key) === normalize(selected)
  );

  if (!name) {
    return interaction.reply({
      content: "Invalid malady selected.",
      ephemeral: true
    });
  }

  const guide = GUIDES[name];

  const procedure = guide.steps
    .map(([tool, instruction], index) =>
      `**${index + 1}.** ${emoji(tool)} **${TOOLS[tool]}**\n` +
      `${instruction}`
    )
    .join("\n\n");

  const emergency = [
    `${emoji("defibrillator")} **Heart stopped:** Defibrillator.`,
    `${emoji("sponge")} **Poor visibility:** Sponge.`,
    `${emoji("transfusion")} **Weak pulse:** Transfusion.`,
    `${emoji("anesthetic")} **Awake:** Anesthetic before Scalpel.`,
    `${emoji("antiseptic")} **Dirty site:** Antiseptic.`,
    `${emoji("antibiotics")} **Fever:** Antibiotics.`
  ].join("\n");

  const embed = new EmbedBuilder()
    .setColor("#8B5A2B")
    .setTitle(`Surgery Guide | ${name}`)
    .setThumbnail(
      interaction.client.user.displayAvatarURL({
        size: 256
      })
    )
    .setDescription(
      "**Treatment Procedure**\n\n" +
      procedure
    )
    .addFields(
      {
        name: "Important Notes",
        value: guide.notes,
        inline: false
      },
      {
        name: "Emergency Situations",
        value: emergency,
        inline: false
      },
      {
        name: "Reference",
        value:
          "[Growtopia Surgery Guide](https://growtopia.fandom.com/wiki/Guide:Surgery)",
        inline: false
      }
    )
    .setFooter({
      text: "Surg-E • Growtopia Surgery Guide",
      iconURL: interaction.client.user.displayAvatarURL()
    });

  return interaction.reply({
    embeds: [embed],
    allowedMentions: {
      parse: []
    }
  });
}

module.exports = {
  execute
};
