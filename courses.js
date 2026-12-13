const fs = require('node:fs');
const path = require('node:path');
const courses = Object.fromEntries(
  fs.readdirSync(path.join(__dirname, 'languages'))
    .filter(file => file.endsWith('.js'))
    .map(file => {
      const course = require(path.join(__dirname, 'languages', file));
      return [course.key, course];
    })
);
const units = [
  ['First words', [0, 1, 2, 8, 9, 10, 11]],
  ['Everyday objects', [3, 4, 5, 6, 7]],
  ['Numbers', [12, 13, 14, 15]],
  ['Family', [16, 17, 18, 19]],
  ['Food and drinks', [20, 21, 22, 23]],
  ['Getting around', [24, 25, 26, 27]],
  ['About yourself', [28, 29, 30, 31]]
];
const stages = ['Learn', 'Recall', 'Translate', 'Review', 'Unit check'];
module.exports = { courses, units, stages, total: units.length * stages.length };
