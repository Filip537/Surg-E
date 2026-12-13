const fs = require('node:fs');
const path = require('node:path');
const file = path.join(__dirname, 'data', 'profiles.json');
function read() {
  if (!fs.existsSync(file)) return {};
  const value = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Invalid GrowLingo profiles file');
  }
  return value;
}
function save(data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temp = file + '.tmp';
  fs.writeFileSync(temp, JSON.stringify(data, null, 2) + '\n', { mode: 0o600 });
  fs.renameSync(temp, file);
}
function get(id) {
  const data = read();
  return data[id] || { language: 'thai', courses: {}, streak: { enabled: false, current: 0, best: 0, last: null } };
}
function update(id, fn) {
  const data = read();
  const profile = data[id] || get(id);
  fn(profile);
  data[id] = profile;
  save(data);
  return profile;
}
function progress(profile, language) {
  return profile.courses[language] ||= { level: 0, mistakes: {}, attempts: 0, correct: 0, answered: 0 };
}
module.exports = { get, update, progress };
