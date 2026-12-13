const { make, shuffle } = require('./questions');
const { location, unlocked } = require('./progression');
const { questionsPerLesson } = require('./config');
function create(course, progress, mode) {
  const place = location(progress.level);
  const pool = mode === 'mistakes' ? Object.keys(progress.mistakes).map(Number).filter(id => course.words[id]) : mode === 'practice' ? unlocked(progress.level) : place.ids;
  if (!pool.length) return [];
  const review = mode !== 'lesson' || ['Review', 'Unit check'].includes(place.stage);
  const types = review ? ['choice', 'reverse', 'written', 'truefalse', 'blank', 'arrange'] : place.stage === 'Learn' ? ['choice', 'reverse'] : ['choice', 'reverse', 'written', 'truefalse', 'blank', 'arrange'];
  const result = [];
  while (result.length < questionsPerLesson) {
    for (const id of shuffle(pool)) {
      result.push(make(course, id, types[result.length % types.length]));
      if (result.length === questionsPerLesson) break;
    }
  }
  return result;
}
module.exports = { create };
