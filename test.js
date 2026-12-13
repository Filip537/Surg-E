const assert = require('node:assert/strict');
const { courses, units, total } = require('./courses');
const { create } = require('./lessons');
const { normalize } = require('./questions');
const sessions = require('./sessions');
assert.equal(Object.keys(courses).length, 30);
assert.equal(total,35);
for (const course of Object.values(courses)) {
  assert.equal(course.words.length,32);
  assert.equal(new Set(units.flatMap(u => u[1])).size,32);
  for (let level = 0; level < total; level++) {
    const questions = create(course,{level,mistakes:{}},'lesson');
    assert.equal(questions.length,8);
    for (const q of questions) {
      assert.ok(q.prompt && q.answer);
      if(q.choices) assert.ok(q.choices.includes(q.answer));
      if(q.tokens) assert.deepEqual([...q.tokens].sort(),q.answer.split(' ').sort());
    }
  }
}
assert.equal(normalize(' Hello! '),'hello');
const s = sessions.start('one',{});
assert.equal(sessions.get(s.id,'two'),null);
assert.equal(sessions.get(s.id,'one'),s);
sessions.start('one',{});
assert.equal(sessions.get(s.id,'one'),null);
console.log('Passed: 30 courses, 1,050 lesson stages, question generation and session ownership.');
