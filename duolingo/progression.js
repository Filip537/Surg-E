const { units, stages, total } = require('./courses');
function location(level) {
  const index = Math.min(total - 1, Math.max(0, level));
  const unit = Math.floor(index / stages.length);
  return { unit, title: units[unit][0], stage: stages[index % stages.length], ids: units[unit][1], complete: level >= total };
}
function unlocked(level) {
  const unit = location(level).unit;
  return units.slice(0, unit + 1).flatMap(entry => entry[1]);
}
module.exports = { location, unlocked };
