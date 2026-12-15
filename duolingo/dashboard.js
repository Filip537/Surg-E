const { StringSelectMenuBuilder } = require('discord.js');
const { courses, units, total } = require('./courses');
const { progress } = require('./storage');
const { location } = require('./progression');
const { visible } = require('./streak');
const {
  canvasView,
  button,
  row,
  ButtonStyle
} = require('./renderer');
function menu(i, p) {
  const c = courses[p.language];
  const v = progress(p, c.key);
  const l = location(v.level);

  const id = action => `duo:${i.user.id}:${action}`;

  const accuracy = v.answered > 0
    ? Math.round((v.correct / v.answered) * 100)
    : 0;

  const percentage = total > 0
    ? Math.round((v.level / total) * 100)
    : 0;

  const mistakeCount = Object.keys(v.mistakes || {}).length;

  return canvasView(
    i,
    `Welcome ${i.user.globalName || i.user.username} to Duolingo!`,
    {
      title: 'Your Learning Dashboard',
      subtitle: `Welcome back, ${i.user.globalName || i.user.username}`,
      progress: {
        done: v.level,
        total,
        label: `Course progress — ${percentage}%`
      },
      blocks: [
        {
          value: `${c.name} Course`,
          size: 32,
          bold: true,
          type: 'success'
        },
        {
          value: [
            `Current level: ${Math.min(v.level + 1, total)}`,
            `Completed lessons: ${v.level}/${total}`,
            `Accuracy: ${accuracy}%`,
            `Mistakes to review: ${mistakeCount}`
          ].join('\n')
        },
        {
          value: l.complete
            ? 'Course completed!'
            : `Your next lesson\nUnit ${l.unit + 1} — ${l.title}\n${l.stage}`,
          bold: true,
          type: 'success'
        },
        {
          value: p.streak.enabled
            ? `Daily streak: ${visible(p.streak)} days`
            : 'Streak disabled — learn at your own pace.'
        }
      ]
    },
    [
      row(
        button(
          id('lesson'),
          l.complete ? 'Review Course' : 'Start Lesson',
          ButtonStyle.Success
        ),
        button(id('practice'), 'Practice'),
        button(id('mistakes'), 'Review Mistakes')
      ),
      row(
        button(id('languages'), 'Languages'),
        button(id('path'), 'Learning Path', ButtonStyle.Primary),
        button(id('settings'), 'Settings')
      )
    ]
  );
}
function languages(i, p, page = 0) {
  const all = Object.values(courses)
    .sort((a, b) => a.name.localeCompare(b.name));

  const pageSize = 15;

  const maxPage = Math.max(
    0,
    Math.ceil(all.length / pageSize) - 1
  );

  page = Math.max(0, Math.min(maxPage, page));

  const available = all.slice(
    page * pageSize,
    page * pageSize + pageSize
  );

  const id = action => `duo:${i.user.id}:${action}`;

  const select = new StringSelectMenuBuilder()
    .setCustomId(id('select'))
    .setPlaceholder('Choose a language')
    .addOptions(
      available.map(c => ({
        label: c.name,
        value: c.key,
        emoji: c.emoji,
        description: c.native,
        default: c.key === p.language
      }))
    );

  return canvasView(i, 'Duolingo — Languages', {
    title: 'Choose Your Language',
    subtitle: `${all.length} available languages`,
    blocks: [
      {
        value: `Current course: ${courses[p.language].name}`,
        type: 'success',
        bold: true
      },
      {
        value: available.map(c =>
          `${c.name} — ${c.native}`
        ).join('\n')
      },
      {
        value: `Page ${page + 1}/${maxPage + 1}\nYour progress is saved separately for every language.`
      }
    ]
  }, [
    row(select),
    row(
      button(id(`lang_${page - 1}`), 'Previous')
        .setDisabled(page === 0),

      button(id(`lang_${page + 1}`), 'Next')
        .setDisabled(page >= maxPage),

      button(id('home'), 'Back')
    )
  ]);
}
function path(i, p, page = null) {
  const c = courses[p.language];
  const v = progress(p, c.key);

  const pageSize = 5;
  const maxPage = Math.max(
    0,
    Math.ceil(units.length / pageSize) - 1
  );

  const currentUnit = Math.floor(v.level / 5);

  page = page === null
    ? Math.floor(currentUnit / pageSize)
    : page;

  page = Math.max(0, Math.min(maxPage, page));

  const start = page * pageSize;

  const map = units
    .slice(start, start + pageSize)
    .map(([name], offset) => {
      const index = start + offset;

      const done = Math.max(
        0,
        Math.min(5, v.level - index * 5)
      );

      return {
        number: index + 1,
        title: `Unit ${index + 1} — ${name}`,
        done,
        state:
          done === 5
            ? 'complete'
            : v.level >= index * 5
              ? 'current'
              : 'locked'
      };
    });

  const id = action => `duo:${i.user.id}:${action}`;

  return canvasView(i, 'Duolingo — Learning Path', {
    title: `${c.name} Learning Path`,
    subtitle: `Page ${page + 1} of ${maxPage + 1}`,
    progress: {
      done: v.level,
      total,
      label: `${v.level}/${total} lessons completed`
    },
    map
  }, [
    row(
      button(id(`path_${page - 1}`), 'Previous')
        .setDisabled(page === 0),

      button(id('lesson'), 'Start Lesson', ButtonStyle.Success),

      button(id(`path_${page + 1}`), 'Next')
        .setDisabled(page >= maxPage)
    ),
    row(button(id('home'), 'Dashboard'))
  ]);
}
function settings(i, p) {
  const id = action => `duo:${i.user.id}:${action}`;

  return canvasView(i, 'Duolingo — Settings', {
    title: 'Learning Settings',
    subtitle: 'Customise your learning experience',
    blocks: [
      {
        value: `Daily streak: ${p.streak.enabled ? 'Enabled' : 'Disabled'}`,
        bold: true,
        type: p.streak.enabled ? 'success' : 'normal'
      },
      {
        value: `Best streak: ${p.streak.best || 0} days`
      },
      {
        value: 'Turning streak tracking off resets the current streak, not your course progress.'
      }
    ]
  }, [
    row(
      button(
        id('toggle'),
        p.streak.enabled ? 'Disable streak' : 'Enable streak',
        p.streak.enabled ? ButtonStyle.Danger : ButtonStyle.Success
      ),
      button(id('home'), 'Back')
    )
  ]);
}
module.exports = { menu, languages, path, settings };
