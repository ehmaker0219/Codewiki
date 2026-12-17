const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync('js/planner-resume.js', 'utf8');
const values = new Map(), warnings = [], changes = [];
const localStorage = {
  getItem: key => values.get(key) ?? null,
  setItem: (key, value) => values.set(key, value),
  removeItem: key => values.delete(key)
};
function tab() {
  const window = {};
  vm.runInNewContext(source, { window, localStorage });
  return owner => window.CodeWikiPlannerResume.create(owner,
    () => warnings.push(owner), key => changes.push([owner, key]));
}

const login = tab();
assert.throws(() => login(''), /account-required/);
const a = login('student:a'), b = login('student:b');
const other = tab()('student:a');
const screen = {query:'PARAMETERS', panel:{mode:'panel', scroll:72}};
a.put('screen', screen);
assert.equal(b.get('screen'), null);
assert.deepEqual(structuredClone(other.get('screen')), screen);
assert.deepEqual(structuredClone(login('student:a').get('screen')), screen);

// Do not echo imports or unchanged state as a new local edit.
other.put('screen', screen);
a.put('checklistCloud', {revision:2}, true);
assert.deepEqual(changes, [['student:a','screen']]);
assert.equal(other.get('checklistCloud').revision, 2);
assert.equal(b.get('checklistCloud'), null);
b.put('screen', {query:'LINE'});
other.put('screen', null);
assert.equal(a.get('screen'), null);
assert.equal(b.get('screen').query, 'LINE');
assert.deepEqual(changes.slice(1), [['student:b','screen'],['student:a','screen']]);

// Local state remains isolated by account even after a storage error.
assert.deepEqual(warnings, []);
values.set('cw.planner.v1:student%3Aa:screen', '{');
assert.equal(a.get('screen'), null);
assert.throws(() => a.get('screen', true), {name:'SyntaxError'});
localStorage.setItem = () => { throw new Error('quota'); };
b.put('screen', {query:'ALV'});
assert.throws(() => b.put('screen', {query:'ALV'}, true), /quota/);
assert.deepEqual(warnings, ['student:a','student:a','student:b','student:b']);
assert.equal(b.get('screen').query, 'LINE');
assert.equal(changes.length, 3);
console.log('PASS: account-scoped planner resume, reload, no import echo and storage warnings');
