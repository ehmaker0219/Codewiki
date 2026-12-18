const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('js/app.js', 'utf8');
const handlers = new Map();
const classes = new Set();
const background = { inert: false };
const alreadyInert = { inert: true };
let modal;
const document = {
  activeElement: null,
  body: {
    children: [background, alreadyInert],
    classList: { add: name => classes.add(name), remove: name => classes.delete(name) },
    appendChild(el) { this.children.push(el); }
  },
  addEventListener(name, handler) {
    if (!handlers.has(name)) handlers.set(name, []);
    handlers.get(name).push(handler);
  },
  createElement() {
    const close = { focus() { document.activeElement = this; } };
    const nodes = { '#guideLightboxCloseBtn': close, '#guideLightboxImg': {}, '#guideLightboxCaption': {} };
    modal = {
      hidden: true, nodes, events: {},
      setAttribute() {},
      querySelector: selector => nodes[selector],
      contains: el => el === modal || Object.values(nodes).includes(el),
      addEventListener(name, handler) { this.events[name] = handler; }
    };
    return modal;
  }
};
const context = vm.createContext({ document });
vm.runInContext(source.slice(source.indexOf('  let guideLightboxEl'), source.indexOf('  function initWikiLinks')) +
  '\nglobalThis.api = { openGuideLightbox, closeGuideLightbox };', context);
const { openGuideLightbox: open, closeGuideLightbox: close } = context.api;
const trigger = { isConnected: true, focus() { document.activeElement = this; } };
const dispatchKey = (key, shiftKey = false) => {
  const event = { key, shiftKey, prevented: false, stopped: false,
    preventDefault() { this.prevented = true; }, stopPropagation() { this.stopped = true; } };
  handlers.get('keydown').forEach(handler => handler(event));
  return event;
};
open('https://external.example/test.png', 'invalid', trigger);
assert.equal(modal, undefined, 'external images must not create the viewer');
open('assets/guides/se09-display-request.png', '<script>unsafe caption</script>', trigger);
assert.equal(modal.hidden, false);
assert.equal(background.inert, true);
assert.equal(alreadyInert.inert, true);
assert.equal(classes.has('guide-lightbox-open'), true);
assert.equal(modal.nodes['#guideLightboxCaption'].textContent, '<script>unsafe caption</script>');
assert.equal(document.activeElement, modal.nodes['#guideLightboxCloseBtn']);
for (const shiftKey of [false, true]) {
  document.activeElement = trigger;
  assert.equal(dispatchKey('Tab', shiftKey).prevented, true);
  assert.equal(document.activeElement, modal.nodes['#guideLightboxCloseBtn']);
}
document.activeElement = trigger;
handlers.get('focusin').forEach(handler => handler({ target: trigger }));
assert.equal(document.activeElement, modal.nodes['#guideLightboxCloseBtn']);
const escape = dispatchKey('Escape');
assert.equal(escape.prevented && escape.stopped, true);
assert.equal(modal.hidden, true);
assert.equal(background.inert, false);
assert.equal(alreadyInert.inert, true, 'previously inert background must remain inert');
assert.equal(document.activeElement, trigger);
assert.equal(classes.has('guide-lightbox-open'), false);
open('assets/guides/se11-table-fields.png', 'Second image', trigger);
open('assets/guides/se11-view-types.png', 'Third image', trigger);
assert.equal(handlers.get('keydown').length, 1, 'reopening must reuse one key handler');
assert.equal(handlers.get('focusin').length, 1);
close(false);
assert.equal(background.inert, false, 'navigation/logout must unlock the background');
assert.notEqual(document.activeElement, trigger, 'navigation/logout must not restore focus to the previous page');
assert.match(source, /function renderDocument\(docId\) \{\s*closeGuideLightbox\(false\)/);
assert.match(source, /syncAccess: \(\) => \{\s*closeGuideLightbox\(false\)/);
assert.match(source, /window\.addEventListener\("hashchange", event => \{\s*closeGuideLightbox\(false\)/);
console.log('PASS: guide lightbox Tab/Escape focus, inert restoration, safe caption/path, reuse and navigation/session cleanup');
