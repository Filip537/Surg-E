const feedback = require('./feedback');
const instructions = {
  choice: 'Choose the correct meaning', reverse: 'Choose the matching phrase',
  written: 'Write the correct translation', truefalse: 'Is this translation correct?',
  blank: 'Choose the missing word', arrange: 'Arrange the words correctly'
};
module.exports = function question(s, course, total) {
  const q = s.questions[s.index];
  const blocks = [
    { value: instructions[q.type] || 'Answer the question', size: 28, bold: true },
    { value: q.prompt, size: 36, bold: true, type: 'success' }
  ];
  if (s.feedback) blocks.push(...feedback(q, s.feedback.correct));
  else {
    if (q.hint) blocks.push({ value: `Hint: ${q.hint}`, size: 21 });
    if (q.type === 'written') blocks.push({ value: 'Press Type Answer to enter your translation.' });
    else if (q.type === 'arrange') {
      blocks.push({ value: `Your answer:\n${s.selected.map(n => q.tokens[n]).join(' ') || 'Select words below'}`, bold: true });
      blocks.push({ value: `Word bank:\n${q.tokens.filter((_, n) => !s.selected.includes(n)).join('  ·  ') || 'All words selected'}` });
    } else blocks.push(...(q.choices || []).map((choice, n) => ({ value: `${String.fromCharCode(65 + n)}. ${choice}`, size: 25 })));
  }
  return { title: `${course.name} Lesson`, subtitle: `Level ${Math.min(s.level + 1, total)} · ${s.mode}`,
    progress: { done: s.index + Number(Boolean(s.feedback)), total: s.questions.length, label: `Question ${s.index + 1}/${s.questions.length}` }, blocks };
};
