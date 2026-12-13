const { randomInt } = require('node:crypto');
function shuffle(array) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
function normalize(value) {
  return String(value).normalize('NFKC').toLocaleLowerCase().replace(/[\p{P}\s]+/gu, ' ').trim();
}
function make(course, id, type) {
  const [native, english, hint] = course.words[id];
  const reverse = type === 'reverse' || type === 'written';
  const column = reverse ? 0 : 1;
  const answer = reverse ? native : english;
  const wrong = shuffle([...new Set(course.words.map(w => w[column]).filter(w => normalize(w) !== normalize(answer)))]).slice(0, 3);
  const prompt = reverse ? english : native;
  if (type === 'truefalse') {
    const correct = randomInt(2) === 0;
    return { id, type, prompt: `${native}\n= ${correct ? english : wrong[0]}`, answer: correct ? 'True' : 'False', choices: ['True', 'False'], explanation: `${native} — ${english}` };
  }
  if (type === 'arrange' && english.split(' ').length >= 3) {
    const words = english.split(' ');
    return { id, type, prompt: native, answer: english, tokens: shuffle(words), explanation: english };
  }
  if (type === 'blank' && english.split(' ').length >= 3) {
    const words = english.split(' ');
    const position = randomInt(words.length);
    const missing = words[position];
    const distractors = shuffle([...new Set(course.words.flatMap(w => w[1].split(' ')).filter(w => normalize(w) !== normalize(missing)))]).slice(0, 3);
    words[position] = '___';
    return { id, type, prompt: `${native}\n${words.join(' ')}`, answer: missing, choices: shuffle([missing, ...distractors]), explanation: english };
  }
  return { id, type: type === 'written' ? type : reverse ? 'reverse' : 'choice', prompt, answer, hint: reverse ? '' : hint, choices: shuffle([answer, ...wrong]), explanation: `${native} — ${english}` };
}
module.exports = { make, shuffle, normalize };
