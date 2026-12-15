module.exports = function results(s, course, passed, passAccuracy, streakText) {
  const accuracy = Math.round(100 * s.correct / s.questions.length);
  return {
    title: passed ? 'Great Job!' : 'Keep Practising!', subtitle: `${course.name} · ${s.mode}`,
    progress: { done: s.correct, total: s.questions.length, label: `Accuracy — ${accuracy}%` },
    blocks: [
      { value: `${s.correct}/${s.questions.length} correct`, size: 36, bold: true, type: passed ? 'success' : 'error' },
      { value: passed ? (s.mode === 'lesson' ? 'Lesson completed. Keep learning!' : 'Practice complete.') : `Reach ${Math.round(passAccuracy * 100)}% to pass. Your mistakes are saved for review.` },
      { value: streakText }
    ]
  };
};
