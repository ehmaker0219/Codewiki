// Run the actual viewer with local object URLs and controllable image decoding.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

class Element {
  children = [];
  style = { setProperty() {} };
  textContent = '';
  dataset = {};
  listeners = {};
  addEventListener(type, callback) { this.listeners[type] = callback; }
  focus() { document.activeElement = this; }
  closest(selector) {
    return selector === '.exam-text-layer span' && this.tagName === 'SPAN' &&
      this.parentNode?.className === 'exam-text-layer' ? this : null;
  }
  setPointerCapture(id) { this.capture = id; }
  hasPointerCapture(id) { return this.capture === id; }
  releasePointerCapture(id) { assert.equal(this.capture, id); this.capture = undefined; }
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
const encoded = [], jobs = [], reads = [];
let encode;
class Canvas extends Element {
  tagName = 'CANVAS';
  getContext(kind) {
    assert.equal(kind, '2d');
    return { drawImage: (image, ...rect) => {
      this.source = files.get(image.src);
      this.rect = rect;
    }};
  }
  toBlob(done, type) {
    encoded.push({ canvas: this, width: this.width, height: this.height });
    if (encode) encode(done);
    else done(new Blob(['encoded bitmap'], {type}));
  }
}
const document = {
  baseURI: 'https://example.invalid/planner.html',
  createElement(tag) { return tag === 'canvas' ? new Canvas() : new Element(); },
  getElementById(id) { return nodes[id] ||= new Element(); }
};
const el = name => document.getElementById('exam' + name);
const sheet = el('Sheet'), viewport = el('Pdf'), status = el('PdfStatus');
viewport.clientWidth = 824;
viewport.clientHeight = 524;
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
  removeAttribute(name) { if (name === 'src') this.src = ''; }
  async decode() {
    const file = files.get(this.src);
    this.naturalWidth = file.width ?? this.naturalWidth;
    this.naturalHeight = file.height ?? this.naturalHeight;
    decoded.push(file);
    if (file.error) throw new Error('Cannot decode');
    await file.pending;
  }
}
class FileReader {
  async readAsArrayBuffer(file) {
    reads.push(this);
    this.readyState = 1;
    this.result = await file.arrayBuffer();
    if (this.readyState === 1) { this.readyState = 2; this.onload(); }
  }
  abort() { this.readyState = 2; this.aborted = true; this.onabort(); }
}
const pdfModule = {
  GlobalWorkerOptions: {},
  TextLayer: class {
    constructor({container, viewport}) {
      this.container = container;
      this.container.viewport = viewport;
    }
    async render() {
      const span = new Element();
      span.tagName = 'SPAN';
      span.textContent = 'PDF text';
      this.container.append(span);
    }
    cancel() {}
  },
  getDocument(options) {
    const data = options.data;
    const job = {
      options, pages: [], destroyed: 0, cancelled: 0,
      async destroy() { this.destroyed++; },
      promise: data.loading || Promise.resolve({
        numPages: data.pages,
        async getPage(page) {
          job.pages.push(page);
          return {
            getViewport({scale}) { return { width: 600 * scale, height: 960 * scale, userUnit: 1 }; },
            streamTextContent() {},
            render({canvas, viewport}) {
              job.viewport = viewport;
              canvas.source = data;
              return {promise:data.rendering || Promise.resolve(), cancel() { job.cancelled++; }};
            }
          };
        }
      })
    };
    jobs.push(job);
    return job;
  }
};
const notifications = [];
const window = {
  dispatchEvent(event) {
    assert.equal(event.type, 'cw:paperview');
    notifications.push({...window.CodeWikiExamPdf.view()});
  }
};
// Substitute only the dynamic import so this suite never starts a real worker.
vm.runInNewContext(fs.readFileSync('js/exam-pdf.js', 'utf8').replace('import(', 'importPdf('), {
  window, document, Image, FileReader, ResizeObserver, URL: LocalURL,
  CustomEvent: class { constructor(type) { this.type = type; } },
  async importPdf(path) { imports.push(path); return pdfModule; }
}, {
  filename: 'exam-pdf.js',
  importModuleDynamically(path) { imports.push(path); throw new Error('Unexpected PDF.js import'); }
});
const reader = window.CodeWikiExamPdf;
const png = { name: '참고 자료.png', type: 'image/png' };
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
const turn = () => new Promise(setImmediate);
const pdf = data => ({ type: 'application/pdf', arrayBuffer: async () => data });
const defaults = {page:1, zoom:1, panX:0, panY:0};
function checkView(expected) {
  assert.deepEqual({...reader.view()}, expected);
}
function dimensions(width, height) {
  assert.equal(sheet.style.width, width + 'px');
  assert.equal(sheet.style.height, height + 'px');
}
function fire(type, props) {
  const event = {
    type, target: viewport, currentTarget: viewport, defaultPrevented: false,
    preventDefault() { this.defaultPrevented = true; }, ...props
  };
  viewport.listeners[type](event);
  return event;
}
function pointer(type, clientX, clientY, target = viewport, pointerId = 1) {
  return fire(type, {clientX, clientY, target, pointerId, pointerType:'mouse', isPrimary:true,
    button:0, buttons:type === 'pointerup' ? 0 : 1});
}
function expectPreview(result, pages, source, width, height) {
  assert.equal(result?.pages, pages);
  assert.ok(result.blob instanceof Blob && result.blob.type === 'image/png' && result.blob.size);
  assert.notEqual(result.blob, source);
  const last = encoded.at(-1);
  assert.equal(last.canvas.source, source);
  assert.deepEqual([last.width, last.height], [width, height]);
  assert.equal(last.canvas.width, 0);
  assert.equal(last.canvas.height, 0);
}
async function checkThumbnails() {
  const position = {page:1, zoom:1.25, panX:.5, panY:0};
  await reader.load(png, position);
  const active = displayed(png);
  checkView(position);
  const preview = await reader.thumbnail(jpeg);
  expectPreview(preview, 1, jpeg, 320, 200);
  assert.deepEqual(encoded.at(-1).canvas.rect, [0, 0, 320, 200]);
  const tiny = {...png, width: 42, height: 20};
  expectPreview(await reader.thumbnail(tiny), 1, tiny, 42, 20);
  assert.equal(await reader.thumbnail({...jpeg, error:true}), null);
  assert.equal(await reader.thumbnail({...jpeg, width:0}), null);
  assert.equal(await reader.thumbnail({type:'text/plain'}), null);
  encode = done => done(null);
  assert.equal(await reader.thumbnail(jpeg), null);
  encode = undefined;

  const stopped = new AbortController();
  stopped.abort();
  const before = files.size;
  assert.equal(await reader.thumbnail(jpeg, stopped.signal), null);
  assert.equal(files.size, before);
  const decoding = new AbortController();
  let resume;
  const slow = reader.thumbnail({...png, pending:new Promise(resolve => { resume = resolve; })}, decoding.signal);
  await turn();
  decoding.abort();
  const afterDecode = encoded.length;
  await turn();
  assert.equal(revoked.length, files.size - 1, 'aborting releases the preview URL even before decode finishes');
  resume();
  assert.equal(await slow, null);
  assert.equal(encoded.length, afterDecode);
  assert.deepEqual(imports, [], 'image previews do not load PDF.js');

  const data = {pages:7};
  const thumb = await reader.thumbnail(pdf(data), new AbortController().signal);
  expectPreview(thumb, 7, data, 200, 320);
  assert.deepEqual(jobs[0].pages, [1]);
  assert.equal(jobs[0].destroyed, 1);
  assert.equal(jobs[0].cancelled, 0);
  assert.equal(jobs[0].options.useWorkerFetch, false);
  assert.equal(jobs[0].viewport.height, 320);
  assert.match(pdfModule.GlobalWorkerOptions.workerSrc, /^https:\/\/example\.invalid\/js\/vendor\/pdfjs\/pdf\.worker\.min\.js/);
  assert.equal(displayed(png), active);
  assert.ok(!revoked.includes(active));
  checkView(position);
  reader.close();
  expectReleased();

  // A live reader and a thumbnail share only the library.
  await reader.load(pdf({pages:5}), {page:3, zoom:1.25});
  await turn();
  const visible = sheet.querySelector('canvas'), current = jobs.at(-1);
  assert.ok(visible);
  assert.deepEqual(current.pages, [3]);
  assert.equal(await reader.thumbnail(pdf({pages:0})), null);
  assert.equal(jobs.at(-1).destroyed, 1);
  for (const phase of ['reading', 'loading', 'rendering', 'encoding']) {
    const controller = new AbortController();
    let finish;
    const pending = new Promise(resolve => { finish = resolve; });
    const file = phase === 'reading' ? pdf(pending) : pdf({pages:4, [phase]:pending});
    if (phase === 'encoding') encode = done => pending.then(() => done(thumb.blob));
    const result = reader.thumbnail(file, controller.signal);
    await turn();
    const previewJob = jobs.at(-1);
    controller.abort();
    await turn();
    if (phase === 'reading') assert.ok(reads.at(-1).aborted);
    else {
      assert.equal(previewJob.destroyed, 1, phase);
      assert.equal(previewJob.cancelled, phase === 'rendering' ? 1 : 0, phase);
    }
    finish();
    assert.equal(await result, null, phase);
    assert.equal(current.destroyed, 0);
    assert.equal(sheet.querySelector('canvas'), visible);
    checkView({...defaults, page:3, zoom:1.25});
    encode = undefined;
  }
  assert.equal(imports.filter(path => path.includes('pdf.min.js')).length, 1);
  reader.close();
  assert.equal(current.destroyed, 1);
}

async function checkSavedViews() {
  const imagePosition = {page:1, zoom:1.5, panX:.5, panY:-.25};
  const pdfPosition = {page:2, zoom:2, panX:-.5, panY:.5};
  viewport.clientWidth = 824;
  viewport.clientHeight = 524;
  notifications.length = 0;
  await reader.load(png, {...imagePosition, page:7});
  checkView(imagePosition);
  dimensions(1200, 750);
  assert.equal(sheet.style.translate, '94px -28.25px');
  assert.equal(notifications.length, 0, 'restoring a view is silent');

  const image = sheet.querySelector('img');
  pointer('pointerdown', 400, 250, image);
  assert.ok(viewport.hasPointerCapture(1));
  assert.equal(document.activeElement, viewport);
  pointer('pointermove', 390, 260, viewport, 2);
  checkView(imagePosition);
  pointer('pointermove', 370, 280);
  assert.ok(reader.view().panX < imagePosition.panX && reader.view().panY > imagePosition.panY);
  pointer('pointermove', -2000, 2000);
  const saved = {...imagePosition, panX:-1, panY:1};
  checkView(saved);
  assert.equal(sheet.style.translate, '-188px 113px');
  assert.equal(notifications.length, 0, 'moving does not publish intermediate positions');
  pointer('pointerup', -2000, 2000);
  assert.ok(!viewport.hasPointerCapture(1));
  pointer('lostpointercapture', -2000, 2000);
  assert.deepEqual(notifications, [saved], 'a completed drag notifies once');
  pointer('pointermove', 410, 240);
  checkView(saved);

  // Opening a different file during a drag must also release the pointer.
  pointer('pointerdown', 400, 250, image);
  pointer('pointermove', 500, 200);
  await reader.load(jpeg);
  assert.ok(!viewport.hasPointerCapture(1));
  pointer('pointerup', 600, 100);
  assert.equal(notifications.length, 1, 'the previous file cannot publish after a switch');
  checkView(defaults);
  await reader.load(png, saved);
  checkView(saved);

  // A hidden dialog temporarily reports no usable height.
  viewport.clientHeight = 0;
  resize();
  checkView(saved);
  viewport.clientHeight = 524;
  resize();
  dimensions(1200, 750);
  checkView(saved);
  let finishImage;
  const decoding = reader.load({...png, pending:new Promise(resolve => { finishImage = resolve; })}, imagePosition);
  checkView(imagePosition);
  await reader.load(jpeg, saved);
  finishImage();
  await decoding;
  checkView(saved);

  // A reflow during a pending PDF render cannot revive the earlier drawing.
  viewport.clientWidth = 524;
  viewport.clientHeight = 724;
  let finishRender;
  const rendering = new Promise(resolve => { finishRender = resolve; });
  await reader.load(pdf({pages:4, rendering}), pdfPosition);
  await turn();
  fire('keydown', {key:'ArrowRight'});
  checkView(pdfPosition);
  viewport.clientHeight = 824;
  resize();
  finishRender();
  await turn();
  checkView(pdfPosition);
  dimensions(1000, 1600);
  assert.equal(sheet.children.length, 2);
  assert.equal(jobs.at(-1).cancelled, 1);
  assert.equal(notifications.length, 1, 'load and resize must not overwrite a saved view');

  const overlay = sheet.children.find(node => node.className === 'exam-text-layer');
  assert.equal(overlay.viewport, jobs.at(-1).viewport, 'text and canvas share the same viewport');
  const text = overlay.querySelector('span');
  assert.equal(pointer('pointerdown', 200, 200, text).defaultPrevented, false);
  assert.ok(!viewport.hasPointerCapture(1), 'PDF text remains selectable while zoomed');
  pointer('pointermove', 450, 300, text);
  pointer('pointerup', 450, 300, text);
  checkView(pdfPosition);
  assert.equal(notifications.length, 1);

  // The blank area of that same overlay still pans the entire page.
  pointer('pointerdown', 200, 200, overlay);
  pointer('pointermove', 319, 6);
  pointer('pointerup', 319, 6);
  checkView({...defaults, page:2, zoom:2});
  assert.equal(sheet.style.translate, '0px 0px');
  assert.equal(notifications.length, 2);
  pointer('pointerdown', 319, 6, overlay);
  pointer('pointermove', 200, 200);
  pointer('pointerup', 200, 200);
  checkView(pdfPosition);

  el('Less').onclick();
  await turn();
  checkView({...pdfPosition, zoom:1.75});
  assert.deepEqual(notifications.at(-1), {...pdfPosition, zoom:1.75});
  el('Next').onclick();
  await turn();
  const next = {...defaults, page:3, zoom:1.75};
  checkView(next);
  assert.deepEqual(notifications.at(-1), next, 'new pages open centered at the current zoom');
  assert.ok(fire('keydown', {key:'PageDown'}).defaultPrevented);
  await turn();
  checkView({...next, page:4});
  assert.ok(el('Next').disabled);
  assert.equal(fire('keydown', {key:'PageUp', ctrlKey:true}).defaultPrevented, false);
  checkView({...next, page:4});
  assert.ok(fire('keydown', {key:'PageUp'}).defaultPrevented);
  await turn();
  checkView(next);
  assert.deepEqual(jobs.at(-1).pages.slice(-3), [3, 4, 3]);

  // Old saved pixel offsets cannot displace a fitted page.
  await reader.load(pdf({pages:3}), {page:2, zoom:1.5, scrollTop:450, scrollLeft:80});
  await turn();
  checkView({...defaults, page:2, zoom:1.5});
  el('Fit').onclick();
  await turn();
  checkView({...defaults, page:2});
  dimensions(500, 800);
  viewport.clientHeight = 424;
  resize();
  await turn();
  dimensions(250, 400);
  viewport.clientHeight = 824;
  resize();
  await turn();
  dimensions(500, 800);
  await reader.load(pdf({pages:3}), {page:999, zoom:0, panX:-1, panY:Infinity});
  await turn();
  checkView({...defaults, page:3});
  await reader.load(pdf({pages:3}), {page:1.5, zoom:'2', panX:'0.4', panY:NaN});
  await turn();
  checkView(defaults);
  await reader.load(pdf({pages:3}), {zoom:2, panX:9, panY:Infinity});
  await turn();
  checkView({...defaults, zoom:2, panX:1});
  let finishOldPage;
  await reader.load(pdf({pages:4, rendering:new Promise(resolve => { finishOldPage = resolve; })}), pdfPosition);
  await turn();
  const previousAccount = jobs.at(-1);
  reader.close();
  assert.equal(previousAccount.cancelled, 1);
  assert.equal(previousAccount.destroyed, 1);
  await reader.load(png, {zoom:99});
  finishOldPage();
  await turn();
  displayed(png);
  checkView(defaults);
  reader.close();
  checkView(defaults);
  expectReleased();
}

async function checkReaderCleanup() {
  const saved = {...defaults, zoom:2, panX:.75};
  await reader.load({...png, error:true}, saved);
  assert.ok(status.textContent);
  checkView(saved);
  await reader.load(pdf({loading: Promise.resolve().then(() => {
    throw Object.assign(new Error(), {name:'PasswordException'});
  })}), saved);
  assert.match(status.textContent, /암호/);
  checkView(saved);
  const failed = jobs.at(-1);
  assert.equal(failed.destroyed, 1, 'failed PDFs release the worker without waiting for another file');

  let finish;
  const rendering = new Promise(resolve => { finish = resolve; });
  await reader.load(pdf({pages:3, rendering}), saved);
  await turn();
  const active = jobs.at(-1);
  viewport.clientHeight = 0;
  resize();
  assert.equal(active.cancelled, 1, 'a hidden reader cancels its pending render');
  finish();
  await turn();
  assert.equal(sheet.children.length, 0);
  viewport.clientHeight = 524;
  resize();
  await turn();
  assert.ok(sheet.querySelector('canvas'));
  checkView(saved);
  assert.ok(fire('keydown', {key:'ArrowRight'}).defaultPrevented);
  assert.equal(reader.view().page, saved.page);
  assert.ok(reader.view().panX < saved.panX);
  reader.close();
  assert.equal(active.destroyed, 1);
  assert.equal(failed.destroyed, 1);
  expectReleased();
}

(async () => {
  await reader.load(png);
  const first = displayed(png);
  dimensions(800, 500);
  assert.equal(el('Fit').textContent, '100%');
  assert.ok(!el('More').disabled && !el('Less').disabled);
  assert.equal(viewport.listeners.scroll, undefined);
  pointer('pointerdown', 400, 250);
  assert.ok(!viewport.hasPointerCapture(1), 'no drag when the page fits');
  el('More').onclick();
  dimensions(1000, 625);
  assert.equal(el('Fit').textContent, '125%');
  pointer('pointerdown', 400, 250);
  pointer('pointermove', 700, 80);
  pointer('pointercancel', 700, 80);
  assert.ok(!viewport.hasPointerCapture(1));
  checkView({...defaults, zoom:1.25, panX:1, panY:-1});
  el('Less').onclick();
  checkView(defaults);
  assert.equal(sheet.style.translate, '0px 0px');
  el('Less').onclick();
  dimensions(600, 375);
  el('Less').onclick();
  assert.ok(el('Less').disabled);
  el('Fit').onclick();
  dimensions(800, 500);
  viewport.clientHeight = 274;
  resize();
  dimensions(400, 250);
  viewport.clientHeight = 524;
  resize();
  dimensions(800, 500);
  viewport.clientWidth = 424;
  resize();
  dimensions(400, 250);
  assert.equal(displayed(png), first);
  assert.equal(files.size, 1, 'changing scale reuses the image');

  await reader.load(jpeg);
  displayed(jpeg);
  checkView(defaults);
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
  dimensions(400, 250);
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
  await checkThumbnails();
  await checkSavedViews();
  await checkReaderCleanup();
  console.log('PASS: full-page fit, zoom, pan, PDF text selection, paging, saved views, reader isolation, thumbnails and cleanup');
})().catch(error => { console.error(error); process.exitCode = 1; });
