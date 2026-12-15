// Run the actual viewer with local object URLs and controllable image decoding.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

class Element {
  children = [];
  style = { setProperty() {} };
  textContent = '';
  replaceChildren(...nodes) {
    for (const node of this.children) node.parentNode = null;
    this.children = [];
    this.append(...nodes);
  }
  append(...nodes) {
    for (const node of nodes) node.parentNode = this;
    this.children.push(...nodes);
  }
  querySelector(tag) { return this.children.find(n => n.tagName === tag.toUpperCase()) || null; }
}
const nodes = {};
const document = {
  baseURI: 'https://example.invalid/planner.html',
  getElementById(id) { return nodes[id] ||= new Element(); }
};
const el = name => document.getElementById('exam' + name);
const sheet = el('Sheet'), viewport = el('Pdf'), status = el('PdfStatus');
viewport.clientWidth = 824;
let resize;
class ResizeObserver {
  constructor(callback) { resize = callback; }
  observe(target) { assert.equal(target, viewport); }
}
const files = new Map(), decoded = [], revoked = [], imports = [];
class LocalURL extends URL {
  constructor(...args) { super(...args); imports.push(this.href); }
  static createObjectURL(file) {
    const url = 'blob:local-reader-' + files.size;
    files.set(url, file);
    return url;
  }
  static revokeObjectURL(url) { revoked.push(url); }
}
class Image extends Element {
  tagName = 'IMG';
  naturalWidth = 1600;
  naturalHeight = 1000;
  async decode() {
    const file = files.get(this.src);
    decoded.push(file);
    if (file.error) throw new Error('Cannot decode');
    await file.pending;
  }
}
const window = {};
vm.runInNewContext(fs.readFileSync('js/exam-pdf.js', 'utf8'), {
  window, document, Image, ResizeObserver, URL: LocalURL
}, {
  filename: 'exam-pdf.js',
  importModuleDynamically(path) { imports.push(path); throw new Error('Unexpected PDF.js import'); }
});
const reader = window.CodeWikiExamPdf;
const png = { name: '시험지.png', type: 'image/png' };
const jpeg = { name: '두 번째.jpg', type: 'image/jpeg' };
function displayed(file) {
  assert.equal(status.textContent, '');
  assert.equal(sheet.children.length, 1);
  const img = sheet.querySelector('img');
  assert.ok(img && files.get(img.src) === file);
  assert.ok(img.alt);
  assert.ok(decoded.includes(file));
  assert.equal(Number(el('Page').value), 1);
  assert.equal(Number(el('Page').max), 1);
  assert.equal(el('Pages').textContent, '/ 1');
  assert.ok(el('Page').disabled && !el('Fit').disabled);
  assert.ok(el('Prev').disabled && el('Next').disabled);
  return img.src;
}
function expectReleased() {
  assert.deepEqual([...revoked].sort(), [...files.keys()].sort(), 'each local URL is released exactly once');
}

(async () => {
  await reader.load(png);
  const first = displayed(png);
  assert.equal(sheet.style.width, '800px');
  assert.ok(!el('More').disabled && !el('Less').disabled);
  viewport.scrollTop = 160;
  el('More').onclick();
  assert.equal(sheet.style.width, '1000px');
  assert.equal(viewport.scrollTop, 160);
  el('Less').onclick();
  el('Less').onclick();
  assert.equal(sheet.style.width, '600px');
  el('Less').onclick();
  assert.ok(el('Less').disabled);
  el('Fit').onclick();
  assert.equal(sheet.style.width, '800px');
  viewport.clientWidth = 424;
  resize();
  assert.equal(sheet.style.width, '400px');
  assert.equal(displayed(png), first);
  assert.equal(files.size, 1, 'changing scale reuses the image');

  await reader.load(jpeg);
  displayed(jpeg);
  assert.equal(viewport.scrollTop, 0);
  assert.ok(revoked.includes(first), 'replacement releases the old file');

  // The learner may switch to the planner while the replacement is decoding.
  // Returning to the same dialog width must still display the new image.
  const replacement = reader.load(png);
  viewport.clientWidth = 0;
  resize();
  await replacement;
  viewport.clientWidth = 424;
  resize();
  displayed(png);
  assert.equal(sheet.style.width, '400px');
  reader.close();
  reader.close();
  expectReleased();
  assert.equal(sheet.children.length, 0);
  assert.equal(status.textContent, '');

  await reader.load({ ...png, error: true });
  assert.equal(sheet.children.length, 0);
  assert.ok(status.textContent && !status.textContent.includes('PDF'), 'show an image error, not a PDF error');
  expectReleased();

  // A pending decode must not reattach the old image or overwrite newer status.
  for (const replace of [false, true]) {
    let finish, fail;
    const slow = { ...png, pending: new Promise((resolve, reject) => { finish = resolve; fail = reject; }) };
    const loading = reader.load(slow);
    await new Promise(setImmediate);
    assert.equal(decoded.at(-1), slow);
    assert.equal(sheet.children.length, 0);
    if (replace) {
      await reader.load(jpeg);
      const current = displayed(jpeg);
      fail(new Error('obsolete decode failed'));
      await loading;
      assert.equal(displayed(jpeg), current);
      reader.close();
    } else {
      reader.close();
      expectReleased();
      finish();
      await loading;
    }
    assert.equal(sheet.children.length, 0);
    assert.equal(status.textContent, '');
    expectReleased();
  }
  assert.deepEqual(imports, [], 'images do not load PDF.js');
  console.log('PASS: local exam images, fit/zoom, replacement, cleanup and stale decode handling');
})().catch(error => { console.error(error); process.exitCode = 1; });
