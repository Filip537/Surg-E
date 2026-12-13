module.exports = {
  color: 0x427A39,
  sessionTimeout: 30 * 60 * 1000,
  questionsPerLesson: 8,
  passAccuracy: 0.75,
  timeZone: process.env.DUO_TIMEZONE || 'UTC'
};
