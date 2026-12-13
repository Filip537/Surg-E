# GrowLingo

Standalone Discord.js v14 module for GrowBuddy. No rewards, currency, hearts, paid API, or external database. Install the entire `duolingo` folder at repository root. Requires Node.js 18+ and the existing discord.js dependency.

## Content

30 starter courses, each with 32 vocabulary/phrase entries in seven thematic units and five practice stages per unit (35 lessons per course). Lessons have eight questions; 75% unlocks the next stage. Exercises include multiple choice, reverse translation, written recall, true/false, English word ordering and English fill-in-the-blank. The English course uses English definitions. Some question types fall back to multiple choice for short phrases. Written grading uses normalized exact matches; valid alternative translations can be rejected. Content is introductory and not independently reviewed by native speakers. No advanced grammar, placement test, audio or official Duolingo integration. Visuals use a single green embed, progress blocks and Discord's native fonts; no canvas dependency or external images.

## Integration

In root `index.js`, add after other imports:

```js
const duolingo = require('./duolingo/duolingo.js');
```

Inside the existing InteractionCreate try block, before any autocomplete or button handling:

```js
if (interaction.isModalSubmit() && interaction.customId.startsWith('duo:')) {
  return await duolingo.handleModal(interaction);
}
if (interaction.isButton() && interaction.customId.startsWith('duo:')) {
  return await duolingo.handleButton(interaction);
}
if (interaction.isStringSelectMenu() && interaction.customId.startsWith('duo:')) {
  return await duolingo.handleSelectMenu(interaction);
}
```

Inside the existing switch on `interaction.commandName`:

```js
case 'duolingo':
  return await duolingo.execute(interaction);
```

Optionally add a `/duolingo` line to the existing help description. In `deploy.js`, inside the `commands` array, add:

```js
new SlashCommandBuilder()
  .setName('duolingo')
  .setDescription('Learn and practice a language')
  .setDMPermission(false),
```

Do not replace existing root files. Then from the VPS repository root:

```sh
node --check duolingo/duolingo.js
node --check index.js
node --check deploy.js
node deploy.js
pm2 restart Surg-E
```

Profiles are automatically created at `duolingo/data/profiles.json`; back this file up and do not commit it. Single Node process only (JSON storage). Old prototype profiles are not imported. Streaks are off by default, count successful lessons and use UTC unless `DUO_TIMEZONE` is configured (e.g. `Asia/Vientiane`); toggling off resets the current streak, not the best record. Active lesson sessions expire after 30 minutes or on restart. Saved course progress and mistakes survive restarts. A new lesson replaces the user's previous active lesson. Buttons and menus are owner-protected, and outdated question buttons are rejected.

Run `node duolingo/test.js` to check content and question generation without Discord credentials.
