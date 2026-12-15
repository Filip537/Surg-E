const { ModalBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');
const { courses, total } = require('./courses');
const store = require('./storage');
const streak = require('./streak');
const sessions = require('./sessions');
const lessons = require('./lessons');
const dashboard = require('./dashboard');
const { normalize } = require('./questions');
const { passAccuracy } = require('./config');
const {
  canvasView,
  button,
  row,
  ButtonStyle
} = require('./renderer');

function homeId(i) { return `duo:${i.user.id}:home`; }
function sessionId(s, action, value = '') {
  return `duo:${s.owner}:${action}:${s.id}:${s.revision}:${value}`;
}
function questionView(i, s) {
  const q = s.questions[s.index];
  const course = courses[s.language];

  const instructions = {
    choice: 'Choose the correct meaning',
    reverse: 'Choose the matching phrase',
    written: 'Write the correct translation',
    truefalse: 'Is this translation correct?',
    blank: 'Choose the missing word',
    arrange: 'Arrange the words correctly'
  };

  const components = [];

  const blocks = [
    {
      value: instructions[q.type] || 'Answer the question',
      size: 28,
      bold: true
    },
    {
      value: q.prompt,
      size: 38,
      bold: true,
      type: 'success'
    }
  ];

  if (q.hint && !s.feedback) {
    blocks.push({
      value: `Hint: ${q.hint}`,
      size: 21
    });
  }

  if (s.feedback) {
    blocks.push({
      value: s.feedback.correct
        ? 'Excellent! Correct answer.'
        : 'Not quite! Keep practising.',
      size: 30,
      bold: true,
      type: s.feedback.correct ? 'success' : 'error'
    });

    blocks.push({
      value: `Correct answer: ${q.answer}`,
      bold: true
    });

    if (q.explanation) {
      blocks.push({
        value: q.explanation
      });
    }

    components.push(
      row(
        button(
          sessionId(s, 'next'),
          'Continue',
          ButtonStyle.Success
        )
      )
    );

  } else if (q.type === 'written') {
    blocks.push({
      value: 'Press Type Answer to enter your translation.'
    });

    components.push(
      row(
        button(
          sessionId(s, 'write'),
          'Type Answer',
          ButtonStyle.Primary
        )
      )
    );

  } else if (q.type === 'arrange') {
    const answer = s.selected
      .map(n => q.tokens[n])
      .join(' ');

    blocks.push({
      value: `Your answer:\n${answer || 'Select words below'}`,
      bold: true
    });

    const available = q.tokens
      .map((word, n) => ({ word, n }))
      .filter(t => !s.selected.includes(t.n));

    blocks.push({
      value: `Word bank:\n${available.map(t => t.word).join('   ·   ') || 'All words selected'}`
    });

    const wordButtons = available.slice(0, 15);

    for (let n = 0; n < wordButtons.length; n += 5) {
      components.push(
        row(
          ...wordButtons.slice(n, n + 5).map(t =>
            button(
              sessionId(s, 'token', t.n),
              String(t.word).slice(0, 80)
            )
          )
        )
      );
    }

    components.push(
      row(
        button(sessionId(s, 'reset'), 'Clear'),
        button(
          sessionId(s, 'check'),
          'Check Answer',
          ButtonStyle.Success
        ).setDisabled(
          s.selected.length !== q.tokens.length
        )
      )
    );

  } else {
    const choices = q.choices || [];

    blocks.push({
      value: choices.map((choice, n) =>
        `${String.fromCharCode(65 + n)}. ${choice}`
      ).join('\n\n'),
      size: 26
    });

    for (let n = 0; n < choices.length && n < 20; n += 5) {
      components.push(
        row(
          ...choices.slice(n, n + 5).map((choice, offset) => {
            const index = n + offset;

            return button(
              sessionId(s, 'answer', index),
              `${String.fromCharCode(65 + index)}. ${choice}`
                .slice(0, 80)
            );
          })
        )
      );
    }
  }

  components.push(
    row(
      button(
        sessionId(s, 'quit'),
        'Exit Lesson',
        ButtonStyle.Danger
      )
    )
  );

  return canvasView(
    i,
    `Duolingo — ${course.name}`,
    {
      title: `${course.name} Lesson`,
      subtitle: `Level ${Math.min(s.level + 1, total)} · ${s.mode}`,
      progress: {
        done: s.index + Number(Boolean(s.feedback)),
        total: s.questions.length,
        label: `Question ${s.index + 1}/${s.questions.length}`
      },
      blocks
    },
    components
  );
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
  const accuracy = Math.round(
    100 * s.correct / s.questions.length
  );

  return canvasView(
    i,
    passed ? 'Duolingo — Lesson Complete' : 'Duolingo — Try Again',
    {
      title: passed ? 'Great Job!' : 'Keep Practising!',
      subtitle: `${courses[s.language].name} · ${s.mode}`,
      progress: {
        done: s.correct,
        total: s.questions.length,
        label: `Accuracy — ${accuracy}%`
      },
      blocks: [
        {
          value: passed ? 'Lesson completed successfully!' : 'You can try again.',
          bold: true,
          size: 30,
          type: passed ? 'success' : 'error'
        },
        {
          value: [
            `Correct answers: ${s.correct}`,
            `Incorrect answers: ${s.questions.length - s.correct}`,
            `Total questions: ${s.questions.length}`,
            `Accuracy: ${accuracy}%`
          ].join('\n')
        },
        {
          value: passed && s.mode === 'lesson'
            ? 'Your next lesson has been unlocked.'
            : passed
              ? 'Practice completed.'
              : `Reach ${Math.round(passAccuracy * 100)}% to pass. Your mistakes are saved for review.`,
          type: passed ? 'success' : 'error'
        },
        {
          value: p.streak.enabled
            ? `Daily streak: ${streak.visible(p.streak)} days`
            : 'Keep learning at your own pace.'
        }
      ]
    },
    [
      row(
        button(
          id(s.mode),
          passed ? 'Continue' : 'Try Again',
          ButtonStyle.Success
        ),
        button(homeId(i), 'Dashboard')
      )
    ]
  );
}
async function updateView(i, render) {
  await i.deferUpdate();

  try {
    return await i.editReply(render());
  } catch (error) {
    console.error('[DUOLINGO UPDATE]', error);

    return i.followUp({
      content: 'Unable to display this screen. Please use /duolingo again.',
      ephemeral: true
    }).catch(() => {});
  }
}

async function execute(i) {
  await i.deferReply();

  try {
    return await i.editReply({
      ...dashboard.menu(i, store.get(i.user.id)),
      allowedMentions: { parse: [] }
    });
  } catch (error) {
    console.error('[DUOLINGO EXECUTE]', error);

    return i.editReply({
      content: 'Unable to open Duolingo.',
      embeds: [],
      components: [],
      attachments: []
    });
  }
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
    if (action === 'quit') {
      sessions.end(s.id);

      return updateView(i, () =>
        dashboard.menu(i, store.get(owner))
      );
    }
    if (action === 'next' && s.feedback) {
      s.index++;
      s.revision++;
      s.feedback = null;
      s.selected = [];
      if (s.index >= s.questions.length) {
        return updateView(i, () => finish(i, s));
      }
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
    return updateView(i, () => questionView(i, s));
  }
  const p = store.get(owner);
  if (action === 'home') {
    return updateView(i, () => dashboard.menu(i, p));
  }

  if (action === 'languages' || action === 'lang0' || action === 'lang1') {
    return updateView(i, () =>
      dashboard.languages(i, p, action === 'lang1' ? 1 : 0)
    );
  }

  if (/^lang_-?\d+$/.test(action)) {
    const page = Number(action.slice(5));

    return updateView(i, () =>
      dashboard.languages(i, p, page)
    );
  }

  if (action === 'path') {
    return updateView(i, () => dashboard.path(i, p));
  }

  if (/^path_-?\d+$/.test(action)) {
    const page = Number(action.slice(5));

    return updateView(i, () =>
      dashboard.path(i, p, page)
    );
  }

  if (action === 'settings') {
    return updateView(i, () => dashboard.settings(i, p));
  }

  if (action === 'toggle') {
    const updated = store.update(owner, p =>
      streak.toggle(p.streak)
    );

    return updateView(i, () =>
      dashboard.settings(i, updated)
    );
  }

  if (['lesson', 'practice', 'mistakes'].includes(action)) {
    const s = startLesson(i, p, action);

    if (!s) {
      return reject(i, 'No saved mistakes to review.');
    }

    return updateView(i, () => questionView(i, s));
  }

  return reject(i, 'Open /duolingo again.');
}
async function handleSelectMenu(i) {
  const [prefix,owner,action] = i.customId.split(':');
  if (prefix !== 'duo' || action !== 'select') return;
  if (owner !== i.user.id) return reject(i,'This menu belongs to another learner.');
  const language = i.values[0];
  if (!Object.hasOwn(courses,language)) return reject(i,'Unknown language.');
  const p = store.update(owner,p => { p.language = language; store.progress(p,language); });
  return updateView(i, () => dashboard.menu(i, p));
}
async function handleModal(i) {
  const [prefix,owner,action,sid,rev] = i.customId.split(':');
  if (prefix !== 'duo' || action !== 'submit') return;
  if (owner !== i.user.id) return reject(i,'This lesson belongs to another learner.');
  const s = sessions.get(sid,owner);
  if (!s || String(s.revision) !== rev || s.feedback || s.questions[s.index]?.type !== 'written') return reject(i,'This question has expired.');
  evaluate(i,s,i.fields.getTextInputValue('answer'));
  return updateView(i, () => questionView(i, s));
}
module.exports = { execute, handleButton, handleSelectMenu, handleModal };
