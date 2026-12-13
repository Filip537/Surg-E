const { ModalBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');
const { courses, total } = require('./courses');
const store = require('./storage');
const streak = require('./streak');
const sessions = require('./sessions');
const lessons = require('./lessons');
const dashboard = require('./dashboard');
const { normalize } = require('./questions');
const { passAccuracy } = require('./config');
const { embed, button, row, bar, ButtonStyle } = require('./renderer');

function homeId(i) { return `duo:${i.user.id}:home`; }
function sessionId(s, action, value = '') {
  return `duo:${s.owner}:${action}:${s.id}:${s.revision}:${value}`;
}
function questionView(i, s) {
  const q = s.questions[s.index];
  const instructions = {
    choice: 'Choose the meaning.', reverse: 'Choose the matching phrase.',
    written: 'Type the matching phrase in your course language.',
    truefalse: 'Is this translation correct?', blank: 'Choose the missing word.',
    arrange: 'Arrange the words to match the meaning.'
  };
  const components = [];
  let extra = '';
  if (s.feedback) {
    extra = `\n\n${s.feedback.correct ? '✅ Correct' : '❌ Not quite'}\n${q.explanation}`;
    components.push(row(button(sessionId(s, 'next'), 'Continue', ButtonStyle.Success)));
  } else if (q.type === 'written') {
    components.push(row(button(sessionId(s, 'write'), 'Type answer', ButtonStyle.Primary)));
  } else if (q.type === 'arrange') {
    extra = `\n\n**Your answer:** ${s.selected.map(n => q.tokens[n]).join(' ') || '—'}`;
    const available = q.tokens.map((word, n) => ({ word, n })).filter(t => !s.selected.includes(t.n));
    for (let n = 0; n < available.length; n += 5) {
      components.push(row(...available.slice(n, n + 5).map(t => button(sessionId(s, 'token', t.n), t.word))));
    }
    components.push(row(button(sessionId(s, 'reset'), 'Clear'), button(sessionId(s, 'check'), 'Check', ButtonStyle.Success).setDisabled(s.selected.length !== q.tokens.length)));
  } else {
    components.push(row(...q.choices.slice(0, 2).map((choice,n) => button(sessionId(s, 'answer', n), choice.slice(0,80)))));
    if (q.choices.length > 2) components.push(row(...q.choices.slice(2).map((choice,n) => button(sessionId(s, 'answer', n + 2), choice.slice(0,80)))));
  }
  components.push(row(button(sessionId(s, 'quit'), 'Exit lesson')));
  const course = courses[s.language];
  return { embeds: [embed(i, `${course.emoji} ${course.name}`, `${bar(s.index, s.questions.length)}\n${s.index + 1}/${s.questions.length} · ${s.mode}\n\n${instructions[q.type]}\n\n**${q.prompt}**${q.hint && !s.feedback ? `\n*${q.hint}*` : ''}${extra}`)], components };
}
function startLesson(i, p, mode) {
  const progress = store.progress(p,p.language);
  if (progress.level >= total && mode === 'lesson') mode = 'practice';
  const questions = lessons.create(courses[p.language], progress, mode);
  if (!questions.length) return null;
  return sessions.start(i.user.id, { language: p.language, level: progress.level, mode, questions, feedback: null });
}
function evaluate(i, s, answer) {
  if (s.feedback) return;
  const q = s.questions[s.index];
  const correct = normalize(answer) === normalize(q.answer);
  store.update(i.user.id, p => {
    const v = store.progress(p, s.language);
    v.answered++;
    if (correct) {
      v.correct++;
      if (s.mode === 'mistakes') delete v.mistakes[q.id];
    } else {
      v.mistakes[q.id] = (v.mistakes[q.id] || 0) + 1;
    }
  });
  s.correct += Number(correct);
  s.feedback = { correct };
  s.revision++;
}
function finish(i,s) {
  const passed = s.correct / s.questions.length >= passAccuracy;
  const p = store.update(i.user.id, p => {
    const v = store.progress(p,s.language);
    v.attempts++;
    if (passed && s.mode === 'lesson' && v.level === s.level) v.level = Math.min(total,v.level + 1);
    if (passed) streak.record(p.streak);
  });
  sessions.end(s.id);
  const id = action => `duo:${i.user.id}:${action}`;
  return { embeds: [embed(i, passed ? 'Lesson complete' : 'Try again', `${courses[s.language].emoji} **${s.correct}/${s.questions.length} correct**\n${Math.round(100*s.correct/s.questions.length)}% accuracy\n\n${passed && s.mode === 'lesson' ? 'Next lesson unlocked.' : passed ? 'Practice complete.' : 'Reach 75% to pass. Your mistakes are saved for review.'}\n${p.streak.enabled ? `🔥 ${streak.visible(p.streak)} day streak` : ''}`)], components: [row(button(id(s.mode), passed ? 'Continue' : 'Try again', ButtonStyle.Success),button(homeId(i),'Dashboard'))] };
}
async function execute(i) {
  return i.reply({ ...dashboard.menu(i,store.get(i.user.id)), allowedMentions: { parse: [] } });
}
async function reject(i, content) { return i.reply({ content, ephemeral: true }); }
async function handleButton(i) {
  const [prefix, owner, action, sid, rev, value] = i.customId.split(':');
  if (prefix !== 'duo') return;
  if (owner !== i.user.id) return reject(i,'Use /duolingo to open your own course.');
  if (sid) {
    const s = sessions.get(sid,owner);
    if (!s || String(s.revision) !== rev) return reject(i,'This question has expired.');
    const q = s.questions[s.index];
    if (action === 'quit') { sessions.end(s.id); return i.update(dashboard.menu(i,store.get(owner))); }
    if (action === 'next' && s.feedback) {
      s.index++;
      s.revision++;
      s.feedback = null;
      s.selected = [];
      if (s.index >= s.questions.length) return i.update(finish(i,s));
    } else if (!s.feedback && action === 'answer' && q.choices && q.type !== 'written' && /^\d+$/.test(value) && q.choices[Number(value)] !== undefined) {
      evaluate(i,s,q.choices[Number(value)]);
    } else if (!s.feedback && q.type === 'arrange' && action === 'token' && /^\d+$/.test(value) && q.tokens[Number(value)] !== undefined && !s.selected.includes(Number(value))) {
      s.selected.push(Number(value)); s.revision++;
    } else if (!s.feedback && q.type === 'arrange' && action === 'reset') {
      s.selected = []; s.revision++;
    } else if (!s.feedback && q.type === 'arrange' && action === 'check' && s.selected.length === q.tokens.length) {
      evaluate(i,s,s.selected.map(n => q.tokens[n]).join(' '));
    } else if (!s.feedback && q.type === 'written' && action === 'write') {
      const input = new TextInputBuilder().setCustomId('answer').setLabel('Your answer').setStyle(TextInputStyle.Short).setRequired(true).setMaxLength(300);
      return i.showModal(new ModalBuilder().setCustomId(sessionId(s,'submit')).setTitle('Translation').addComponents(row(input)));
    } else return reject(i,'This action is no longer available.');
    return i.update(questionView(i,s));
  }
  const p = store.get(owner);
  if (action === 'home') return i.update(dashboard.menu(i,p));
  if (action === 'languages' || action === 'lang0' || action === 'lang1') return i.update(dashboard.languages(i,p,action === 'lang1' ? 1 : 0));
  if (action === 'path') return i.update(dashboard.path(i,p));
  if (action === 'settings') return i.update(dashboard.settings(i,p));
  if (action === 'toggle') return i.update(dashboard.settings(i,store.update(owner,p => streak.toggle(p.streak))));
  if (['lesson','practice','mistakes'].includes(action)) {
    const s = startLesson(i,p,action);
    if (!s) return reject(i,'No saved mistakes to review.');
    return i.update(questionView(i,s));
  }
  return reject(i,'Open /duolingo again.');
}
async function handleSelectMenu(i) {
  const [prefix,owner,action] = i.customId.split(':');
  if (prefix !== 'duo' || action !== 'select') return;
  if (owner !== i.user.id) return reject(i,'This menu belongs to another learner.');
  const language = i.values[0];
  if (!Object.hasOwn(courses,language)) return reject(i,'Unknown language.');
  const p = store.update(owner,p => { p.language = language; store.progress(p,language); });
  return i.update(dashboard.menu(i,p));
}
async function handleModal(i) {
  const [prefix,owner,action,sid,rev] = i.customId.split(':');
  if (prefix !== 'duo' || action !== 'submit') return;
  if (owner !== i.user.id) return reject(i,'This lesson belongs to another learner.');
  const s = sessions.get(sid,owner);
  if (!s || String(s.revision) !== rev || s.feedback || s.questions[s.index].type !== 'written') return reject(i,'This question has expired.');
  evaluate(i,s,i.fields.getTextInputValue('answer'));
  return i.update(questionView(i,s));
}
module.exports = { execute, handleButton, handleSelectMenu, handleModal };
