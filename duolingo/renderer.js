const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { color } = require('./config');
function embed(interaction, title, description) {
  return new EmbedBuilder().setColor(color).setTitle(title).setDescription(description).setThumbnail(interaction.client.user.displayAvatarURL());
}
function button(id, label, style = ButtonStyle.Secondary) {
  return new ButtonBuilder().setCustomId(id).setLabel(label).setStyle(style);
}
function row(...buttons) { return new ActionRowBuilder().addComponents(buttons); }
function bar(done, total) {
  const count = Math.round(10 * Math.min(1, done / total));
  return '🟩'.repeat(count) + '⬛'.repeat(10 - count);
}
module.exports = { embed, button, row, bar, ButtonStyle };
