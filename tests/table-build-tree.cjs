const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = file => fs.readFileSync(file, 'utf8');
const existingWidget = () => {};
const ctx = { window: { WIKI_WIDGETS: { existing: existingWidget } } };
for (const name of ['data', 'class-notes', 'learning-tools', 'table-build-tree']) {
  vm.runInNewContext(read(`js/${name}.js`), ctx);
}
const { WIKI_WIDGETS: widgets, WIKI_DOCS: docs, CodeWikiTableBuildTree: guide, CodeWikiLearning: learning } = ctx.window;
assert.equal(widgets.existing, existingWidget, 'registering the guide preserves other widgets');
assert.equal(widgets['internal-table-build-tree'], guide.mount);
const doc = docs['abap-thinking-flow'];
const guideSection = doc.sections.find(section => section.tab === 'build-table'
  && section.blocks.some(block => block.widgetId === 'internal-table-build-tree'));
assert.ok(guideSection, 'the creation tree is mounted in its own sidebar tab');
const widgetBlock = guideSection.blocks.find(block => block.widgetId === 'internal-table-build-tree');
assert.equal(widgetBlock.scenarios, guide.paths, 'search indexes the same paths rendered by the widget');
assert.deepEqual(Array.from(guide.paths, path => path.id), ['existing', 'global', 'local']);
for (const path of guide.paths) {
  assert.doesNotMatch(path.code + path.declaration, /@|\bDATA\s*\(|\b(?:VALUE|NEW|COND|REDUCE)\s*#/i, 'examples retain Classic ABAP syntax');
}

// The mock derives path/button nodes from the actual rendered markup. It tracks
// selection, accessibility state and event dispatch rather than layout geometry.
function makeSlot() {
  let markup = '';
  let branches = [];
  let buttons = [];
  let status;
  let result;
  let fields;
  const listeners = new Map();
  const slot = {
    onclick: null, statusWrites: 0,
    set innerHTML(value) {
      markup = value;
      const matches = Array.from(markup.matchAll(/<div\b[^>]*data-build-path="([^"]+)"[^>]*>/g));
      branches = matches.map((match, i) => {
        const classes = new Set((match[0].match(/class="([^"]*)"/)?.[1] || '').split(/\s+/));
        return {
          dataset: { buildPath: match[1] },
          markup: markup.slice(match.index, matches[i + 1]?.index || markup.length),
          classList: {
            toggle(name, enabled) { if (enabled) classes.add(name); else classes.delete(name); },
            contains(name) { return classes.has(name); }
          }
        };
      });
      buttons = Array.from(markup.matchAll(/<button\b[^>]*data-build-choice="([^"]+)"[^>]*>/g), match => {
        const action = { textContent: '' };
        const attrs = new Map();
        return {
          dataset: { buildChoice: match[1] },
          setAttribute(name, value) { attrs.set(name, value); },
          getAttribute(name) { return attrs.get(name); },
          querySelector(selector) { assert.equal(selector, '.itbuild-choice-action'); return action; },
          closest(selector) { return selector === '[data-build-choice]' ? this : null; }
        };
      });
      let statusText = '';
      status = {
        get textContent() { return statusText; },
        set textContent(value) { statusText = value; slot.statusWrites++; }
      };
      result = {};
      fields = new Map([
        ['.itbuild-missing-types', { hidden: false }],
        ['.itbuild-structure-context', { textContent: '' }],
        ['.itbuild-final-code', { textContent: '' }],
        ['.itbuild-create-order', { textContent: '' }]
      ]);
      for (const selector of fields.keys()) {
        const className = selector.slice(1);
        assert.ok(Array.from(markup.matchAll(/class="([^"]*)"/g))
          .some(match => match[1].split(/\s+/).includes(className)), `${selector}: interactive target exists in the rendered markup`);
      }
    },
    get innerHTML() { return markup; },
    querySelectorAll(selector) {
      if (selector === '[data-build-path]') return branches;
      if (selector === '[data-build-choice]') return buttons;
      throw new Error(`unexpected query: ${selector}`);
    },
    querySelector(selector) {
      if (selector === '.itbuild-current') return status;
      if (selector === '.itbuild-result') return result;
      if (fields.has(selector)) return fields.get(selector);
      throw new Error(`unexpected query: ${selector}`);
    },
    contains(node) { return buttons.includes(node) || branches.includes(node); },
    addEventListener(type, handler) { const set = listeners.get(type) || new Set(); set.add(handler); listeners.set(type, set); },
    removeEventListener(type, handler) { listeners.get(type)?.delete(handler); },
    click(target) {
      const event = { target };
      slot.onclick?.(event);
      for (const handler of listeners.get('click') || []) handler(event);
    },
    button(id) { return buttons.find(button => button.dataset.buildChoice === id); },
    branch(id) { return branches.find(branch => branch.dataset.buildPath === id); }
  };
  return slot;
}
const slot = makeSlot();
guide.mount(slot);
function assertSelected(id) {
  for (const path of guide.paths) {
    assert.equal(slot.branch(path.id).classList.contains('is-selected'), path.id === id, 'only the selected branch is highlighted');
    assert.equal(slot.button(path.id).getAttribute('aria-pressed'), String(path.id === id), 'button accessibility state matches the visible path');
  }
  const label = guide.paths.find(path => path.id === id).label;
  assert.ok(slot.querySelector('.itbuild-current').textContent.startsWith(`${label} 선택.`), 'live status describes the selected path');
  assert.equal(slot.querySelector('.itbuild-missing-types').hidden, id === 'existing', 'existing Structure reuse bypasses Data Element and Domain preparation');
  assert.equal(slot.querySelector('.itbuild-final-code').textContent, guide.paths.find(path => path.id === id).declaration, 'the resulting declaration follows the selected Structure');
}
assertSelected('global');
const stages = ['need', 'structure', 'element', 'domain'].map(stage => slot.innerHTML.search(new RegExp(`data-stage=["']${stage}["']`)));
assert.ok(stages.every((position, i) => position >= 0 && (i === 0 || position > stages[i - 1])), 'the decision tree starts at the needed Internal Table, then looks backward through Structure, Data Element and Domain');
assert.match(slot.innerHTML, /DATA gs_data LIKE LINE OF gt_data\./, 'all Structure paths lead to a Work Area derived from the declared Internal Table');
assert.match(slot.querySelector('.itbuild-current').textContent, /SE11.*Activate/);
assert.match(slot.querySelector('.itbuild-create-order').textContent, /Domain.*Data Element.*Structure.*Internal Table/, 'actual creation order is shown separately from reverse dependency discovery');
slot.click({ closest: selector => selector === '[data-build-choice]' ? slot.button('existing') : null });
assertSelected('existing');
slot.click(slot.button('local'));
assertSelected('local');
assert.match(slot.querySelector('.itbuild-structure-context').textContent, /Local/);
const before = slot.statusWrites;
assert.equal(slot._selectDocScenario('unknown'), null);
assert.equal(slot.statusWrites, before, 'an invalid search scenario leaves the active path unchanged');
assertSelected('local');
assert.equal(slot._selectDocScenario('existing'), slot.querySelector('.itbuild-result'), 'search selection returns the focused result node');
assertSelected('existing');

const staleButton = slot.button('global');
guide.mount(slot);
assertSelected('global');
const beforeStaleClick = slot.statusWrites;
slot.click(staleButton);
assert.equal(slot.statusWrites, beforeStaleClick, 'controls from a previous mount cannot change the current tree');
const beforeClick = slot.statusWrites;
slot.click(slot.button('local'));
assert.equal(slot.statusWrites, beforeClick + 1, 'remount leaves exactly one effective click handler');
assertSelected('local');

const index = learning.indexDocuments(Object.values(docs));
for (const [term, scenarioId] of [['ts_data', 'local'], ['ZS_BOOKING_F##', 'global'], ['ZS_BOOKING_F##', 'existing']]) {
  const result = learning.search(index, term).find(item => item.doc.id === doc.id);
  assert.ok(result, `search finds the creation guide: ${term}`);
  // The document may also explain the same declaration in a later code block;
  // the widget itself must index a selectable, correctly identified scenario.
  const entries = index.find(item => item.doc.id === doc.id).entries;
  assert.ok(entries.some(entry => entry.sectionTab === 'build-table' && entry.scenarioId === scenarioId
    && entry.text.includes(term)), `${term}: widget search entry retains its selectable path`);
}
console.log('PASS: reverse type discovery, existing Structure bypass, Local/Global selection, Classic declarations, exact scenario search and duplicate-free remount');
