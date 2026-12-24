// Exercise the real delegated tooltip handlers, independent of hash routing order.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const app = fs.readFileSync('js/app.js', 'utf8');
const listeners = new Map();
function eventTarget() {
  const handlers = new Map();
  return {
    addEventListener(type, fn, options) {
      assert.ok(!handlers.has(type), 'duplicate listener for ' + type);
      handlers.set(type, fn);
      listeners.set(type, options);
    },
    fire(type, event = {}) { handlers.get(type)?.({ type, ...event }); }
  };
}
const document = Object.assign(eventTarget(), {
  getElementById: () => null, querySelectorAll: () => [],
  documentElement: { toggleAttribute() {} }
});
const locked = new Set(['locked']);
const window = Object.assign(eventTarget(), {
  location: { hash: '#doc/unit-05' }, innerWidth: 840, innerHeight: 540,
  WIKI_DOCS: {
    'bc410-04': { id: 'bc410-04', title: 'BC410 Unit 4 · Screen Error Handling', summary: '<b>test</b>' },
    'unit-05': { id: 'unit-05', title: 'Internal Table' }, locked: { id: 'locked', title: 'Unavailable' }
  },
  CodeWikiAuth: { getCurrentUser: () => ({ role: 'student' }) },
  CodeWikiTelemetry: { isMenuEnabled: id => !locked.has(id) },
  CodeWikiLearning: { escape: s => s.replaceAll('<', '&lt;'), plain: s => s }
});
const card = {
  id: 'hoverPreviewCard', style: {}, hidden: true, innerHTML: '',
  set textContent(value) { this.innerHTML = value; },
  classList: {
    add(name) { assert.equal(name, 'hidden'); card.hidden = true; },
    remove(name) { assert.equal(name, 'hidden'); card.hidden = false; }
  }
};
let notify;
const watched = new Set();
class Observer {
  constructor(callback) { notify = callback; }
  observe(node) { watched.add(node); }
  disconnect() { watched.clear(); }
}
const parent = {};
function makeLink(id) {
  const attrs = new Map([['data-doc', id]]);
  return {
    isConnected: true, parentElement: parent,
    closest(selector) { return selector === '.wiki-link[data-doc]' ? this : null; },
    getClientRects() { return parent.hidden ? [] : [{}]; },
    getBoundingClientRect() { return { left: 38, bottom: 44 }; },
    getAttribute: name => attrs.get(name), hasAttribute: name => attrs.has(name),
    setAttribute: (name, value) => attrs.set(name, value), removeAttribute: name => attrs.delete(name)
  };
}
const context = {
  document, window, hoverPreviewCard: card, MutationObserver: Observer,
  getCategoryName: () => 'BC410', closeGuideLightbox() {},
  currentPage: null, currentDocId: 'unit-05', articleContainer: { _applyDocView: null }
};
vm.runInNewContext(app.slice(app.indexOf('  function isDocAccessible(doc)'), app.indexOf('  let pendingNavigation')) +
  app.slice(app.indexOf('  const menuTriggers ='), app.indexOf('  window.CodeWikiApp =')) +
  app.slice(app.indexOf('  function movePreviewCard('), app.indexOf('  function initSearch()')) +
  '\nconst closeWikiPreview = initWikiPreview();', context);
const link = makeLink('bc410-04');
const other = makeLink('unit-05');
const child = { closest: () => link };
function hover(target = link) {
  document.fire('mouseover', { target, clientX: 24, clientY: 80 });
  assert.equal(card.hidden, false);
  assert.ok(watched.has(target) && watched.has(parent));
}
function closed() {
  assert.equal(card.hidden, true);
  assert.equal(card.innerHTML, '');
  assert.equal(watched.size, 0);
  assert.equal(link.hasAttribute('aria-describedby'), false);
}

hover();
assert.match(card.innerHTML, /BC410 Unit 4/);
assert.doesNotMatch(card.innerHTML, /<b>/);
document.fire('mouseout', { target: link, relatedTarget: child });
document.fire('mouseover', { target: child, relatedTarget: link });
document.fire('mousemove', { target: child, clientX: 830, clientY: 535 });
assert.equal(card.hidden, false);
assert.ok(parseInt(card.style.left) + 320 < window.innerWidth);
document.fire('mouseout', { target: child });
closed();

document.fire('focusin', { target: link });
assert.equal(card.hidden, false);
assert.equal(link.getAttribute('aria-describedby'), card.id);
assert.equal(card.style.left, '54px');
document.fire('focusout', { target: link });
closed();
other.setAttribute('aria-describedby', 'existing-description');
hover();
document.fire('focusin', { target: other });
document.fire('mouseout', { target: link }); // a late leave must not dismiss a newer owner
assert.match(card.innerHTML, /Internal Table/);
window.fire('keydown', { key: 'ArrowDown' });
assert.equal(card.hidden, false);
window.fire('keydown', { key: 'Escape' });
assert.equal(other.getAttribute('aria-describedby'), 'existing-description');
closed();

assert.equal(listeners.get('scroll').capture, true, 'scroll in a nested panel does not bubble');
assert.equal(listeners.get('click'), true, 'dismiss even when the control stops propagation');
for (const type of ['click', 'pointerdown', 'scroll', 'blur', 'pagehide', 'resize', 'popstate', 'hashchange', 'visibilitychange']) {
  hover();
  (type === 'visibilitychange' ? document : window).fire(type, { target: parent, defaultPrevented: true });
  document.fire('mousemove', { target: link, clientX: 5, clientY: 7 });
  notify(); // a delayed DOM update must not bring back the tooltip
  closed();
}

// A remote lock can affect a link without rerendering its untabbed source document.
for (const type of ['focusin', 'mouseover']) {
  const enter = () => document.fire(type, { target: link, clientX: 24, clientY: 80 });
  enter();
  context.syncMenuLocks(false);
  assert.equal(card.hidden, false, 'an unchanged poll preserves the current preview');
  locked.add('bc410-04');
  context.syncMenuLocks(true);
  closed();
  enter();
  closed();
  locked.delete('bc410-04');
  context.syncMenuLocks(true);
  closed();
  enter();
  assert.equal(card.hidden, false, 'a new interaction can reopen the unlocked document');
  window.fire('keydown', { key: 'Escape' });
  closed();
}

// No mouseout is dispatched when the hovered link is removed before entering Planner.
hover();
link.isConnected = false;
window.location.hash = '#planner';
window.fire('hashchange');
closed();
document.fire('mouseover', { target: link });
closed();
link.isConnected = true;
hover();
parent.hidden = true;
notify();
closed();
parent.hidden = false;
hover();
link.isConnected = false;
notify();
closed();
link.isConnected = true;
hover();
link.setAttribute('data-doc', 'unit-05');
notify();
closed();
hover(other);
document.fire('mouseover', { target: makeLink('locked') });
closed();
console.log('PASS: document preview ownership, focus, hover, remote locks, dismissal, nested scroll and detached links');
