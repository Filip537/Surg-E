const { timeZone } = require('./config');
function today() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts();
  const part = type => parts.find(p => p.type === type).value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}
function difference(a, b) {
  return (Date.parse(b) - Date.parse(a)) / 86400000;
}
function visible(streak) {
  return streak.enabled && streak.last && difference(streak.last, today()) <= 1 ? streak.current : 0;
}
function record(streak) {
  if (!streak.enabled) return;
  const date = today();
  if (streak.last === date) return;
  streak.current = streak.last && difference(streak.last, date) === 1 ? streak.current + 1 : 1;
  streak.last = date;
  streak.best = Math.max(streak.best, streak.current);
}
function toggle(streak) {
  streak.enabled = !streak.enabled;
  streak.current = 0;
  streak.last = null;
}
module.exports = { today, visible, record, toggle };
