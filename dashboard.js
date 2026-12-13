const { StringSelectMenuBuilder } = require('discord.js');
const { courses, units, total } = require('./courses');
const { progress } = require('./storage');
const { location } = require('./progression');
const { visible } = require('./streak');
const { embed, button, row, bar, ButtonStyle } = require('./renderer');
function menu(i, p) {
  const c = courses[p.language];
  const v = progress(p, c.key);
  const l = location(v.level);
  const id = action => `duo:${i.user.id}:${action}`;
  return { embeds: [embed(i, 'GrowLingo', `${c.emoji} **${c.name}**\n\n${l.complete ? 'Course complete' : `Unit ${l.unit + 1} · ${l.title}\n${l.stage}`}\n${bar(v.level, total)}\n${v.level}/${total} lessons\n\n${p.streak.enabled ? `🔥 ${visible(p.streak)} day streak` : 'Streak off · learn at your own pace'}`)], components: [row(button(id('lesson'), l.complete ? 'Review course' : 'Continue', ButtonStyle.Success), button(id('practice'), 'Practice'), button(id('mistakes'), 'Mistakes')), row(button(id('languages'), 'Languages'), button(id('path'), 'Course path'), button(id('settings'), 'Settings'))] };
}
function languages(i, p, page = 0) {
  const all = Object.values(courses).sort((a,b) => a.name.localeCompare(b.name));
  const id = action => `duo:${i.user.id}:${action}`;
  const select = new StringSelectMenuBuilder().setCustomId(id('select')).setPlaceholder('Choose a language').addOptions(all.slice(page * 15, page * 15 + 15).map(c => ({ label: c.name, value: c.key, emoji: c.emoji, description: c.native, default: c.key === p.language })));
  return { embeds: [embed(i, 'Languages', `Page ${page + 1}/2 · Your progress is saved separately.`)], components: [row(select), row(button(id(page ? 'lang0' : 'lang1'), page ? 'Previous' : 'Next'), button(id('home'), 'Back'))] };
}
function path(i, p) {
  const c = courses[p.language];
  const v = progress(p, c.key);
  return { embeds: [embed(i, `${c.emoji} Course path`, units.map(([name], index) => `${v.level >= (index + 1) * 5 ? '✅' : v.level >= index * 5 ? '🟩' : '🔒'} **${index + 1}. ${name}** · ${Math.max(0, Math.min(5, v.level - index * 5))}/5`).join('\n'))], components: [row(button(`duo:${i.user.id}:home`, 'Back'))] };
}
function settings(i,p) {
  const id = action => `duo:${i.user.id}:${action}`;
  return { embeds: [embed(i,'Settings',`Daily streak: **${p.streak.enabled ? 'On' : 'Off'}**\nBest streak: ${p.streak.best} days\n\nTurning streak tracking off resets the current streak, not course progress.`)], components: [row(button(id('toggle'), p.streak.enabled ? 'Disable streak' : 'Enable streak'),button(id('home'),'Back'))] };
}
module.exports = { menu, languages, path, settings };
