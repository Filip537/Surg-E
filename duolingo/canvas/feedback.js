module.exports = function feedback(q, correct) {
  return [
    { value: correct ? 'Excellent! Correct answer.' : 'Not quite! Keep practising.', size: 30, bold: true, type: correct ? 'success' : 'error' },
    { value: `Correct answer: ${q.answer}`, bold: true },
    ...(q.explanation ? [{ value: q.explanation }] : [])
  ];
};
