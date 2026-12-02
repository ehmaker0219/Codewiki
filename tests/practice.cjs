const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

// Keep the retired question bank available for future content reuse, without
// loading a hidden feature or wiring unreachable controls on every visit.
const ctx = vm.createContext({window: {}});
for (const name of ['data', 'ui5-data', 'class-notes', 'exam-reviews', 'practice']) {
  vm.runInContext(fs.readFileSync(`js/${name}.js`, 'utf8'), ctx);
}
assert.equal(ctx.window.WIKI_PRACTICE.length, 6);
const ids = new Set();
for (const category of ctx.window.WIKI_PRACTICE) {
  assert.ok(ctx.window.WIKI_DOCS[category.doc]);
  assert.equal(category.questions.length, 10);
  for (const question of category.questions) {
    assert.ok(question.id && question.title && question.body && question.conditions.length >= 2);
    assert.ok(!ids.has(question.id));
    ids.add(question.id);
  }
}
assert.equal(ids.size, 60);
const index = fs.readFileSync('index.html', 'utf8');
assert.doesNotMatch(index, /js\/practice(?:-ui)?\.js|id="(?:practiceDialog|openPracticeBtn)"/);
assert.equal(fs.existsSync('js/practice-ui.js'), false, 'retired controller is removed');
console.log('PASS: 60 archived practice questions retain IDs and document links; retired UI is absent from startup');
