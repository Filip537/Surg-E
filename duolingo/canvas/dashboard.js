function dashboard(i, course, v, location, total, streakText) {
  const accuracy = v.answered ? Math.round(100 * v.correct / v.answered) : 0;
  return {
    title: 'Your Learning Dashboard',
    subtitle: `Welcome back, ${i.user.globalName || i.user.username}`,
    progress: { done: v.level, total, label: `Course progress — ${total ? Math.round(100 * v.level / total) : 0}%` },
    blocks: [
      { value: `${course.name} Course`, size: 32, bold: true, type: 'success' },
      { value: `Current level: ${Math.min(v.level + 1, total)}\nCompleted lessons: ${v.level}/${total}\nAccuracy: ${accuracy}%\nMistakes to review: ${Object.keys(v.mistakes || {}).length}` },
      { value: location.complete ? 'Course completed!' : `Next lesson\nUnit ${location.unit + 1} — ${location.title}\n${location.stage}`, bold: true, type: 'success' },
      { value: streakText }
    ]
  };
}
module.exports = dashboard;
