const { randomBytes } = require('node:crypto');
const { sessionTimeout } = require('./config');
const sessions = new Map();
function start(owner, data) {
  for (const [id, s] of sessions) if (s.owner === owner) sessions.delete(id);
  const id = randomBytes(8).toString('hex');
  const session = { id, owner, ...data, index: 0, correct: 0, selected: [], revision: 0, expires: Date.now() + sessionTimeout };
  sessions.set(id, session);
  return session;
}
function get(id, owner) {
  const session = sessions.get(id);
  if (!session || session.owner !== owner || session.expires < Date.now()) return null;
  session.expires = Date.now() + sessionTimeout;
  return session;
}
function end(id) { sessions.delete(id); }
const timer = setInterval(() => {
  for (const [id, s] of sessions) if (s.expires < Date.now()) sessions.delete(id);
}, 60000);
timer.unref();
module.exports = { start, get, end };
