// Back and forward return to the reading position; new links open at the top.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const source = fs.readFileSync('js/app.js', 'utf8').replace(/\r\n/g, '\n');
const start = source.indexOf('  let readingTimer = null;');
const end = source.indexOf('  function showDocument(', start);
assert.ok(start > 0 && end > start, 'reading position functions must exist');

const page = { hidden: false, sections: [] };
const section = (id, y) => ({ id, y, hidden: false,
  getBoundingClientRect() { return { top: this.y - context.window.scrollY }; } });
const context = vm.createContext({
  clearTimeout, setTimeout,
  window: { scrollY: 0, location: { hash: '#doc/unit-04' }, scrollTo({ top }) { this.scrollY = top; } },
  history: { state: null, replaceState(state) { this.state = JSON.parse(JSON.stringify(state)); } },
  document: { getElementById: id => page.sections.find(s => s.id === id) || null },
  articleContainer: { querySelectorAll: () => page.sections },
  isDocumentViewHidden: () => page.hidden
});
vm.runInContext(source.slice(start, end), context);
const { window, history } = context;

page.sections = [section('sec-1', 200), section('sec-2', 1000), section('sec-3', 3000)];
history.state = { other: 1 };
window.scrollY = 1400;
context.saveReadingPosition();
assert.equal(history.state.other, 1, 'saving must keep other history state');
assert.deepEqual(history.state.cwReading, { top: 1400, section: 'sec-2', offset: -400 });

// A folded part above the section made the redrawn document 300px shorter.
const saved = history.state.cwReading;
page.sections[1].y = 700;
window.scrollY = 0;
context.restoreReadingPosition(saved);
assert.equal(window.scrollY, 1100);

// A section hidden by a tab falls back to the saved scroll offset.
page.sections[1].hidden = true;
context.restoreReadingPosition(saved);
assert.equal(window.scrollY, 1400);

context.restoreReadingPosition(null);
assert.equal(window.scrollY, 0, 'a new link must open at the top');

// Feature pages must not write a document position into their own entry.
history.state = null;
page.hidden = true;
context.saveReadingPosition();
page.hidden = false;
window.location.hash = '#planner';
context.saveReadingPosition();
assert.equal(history.state, null);

assert.match(source, /addEventListener\("popstate", \(\) => \{ clearTimeout\(readingTimer\)/,
  'a pending save must not land in another history entry');
console.log('Reading position tests passed.');
