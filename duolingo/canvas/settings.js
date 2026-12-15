module.exports = function settings(p) {
  return { title: 'Learning Settings', subtitle: 'Customise your learning experience', blocks: [
    { value: `Daily streak: ${p.streak.enabled ? 'Enabled' : 'Disabled'}`, bold: true, type: p.streak.enabled ? 'success' : 'normal' },
    { value: `Best streak: ${p.streak.best || 0} days` },
    { value: 'Turning streak tracking off resets the current streak, not your course progress.' }
  ] };
};
