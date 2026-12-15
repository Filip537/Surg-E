module.exports = function languages(current, available, page, pages, count) {
  return { title: 'Choose Your Language', subtitle: `${count} available languages · Page ${page + 1}/${pages}`,
    blocks: [ { value: `Current course: ${current.name}`, bold: true, type: 'success' },
      { value: available.map(c => `${c.name} — ${c.native}`).join('\n') },
      { value: 'Your progress is saved separately for every language.' } ] };
};
