// Run the actual viewer with local object URLs and controllable image decoding.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

class Element {
  children = [];
  style = { setProperty() {} };
  textContent = '';
  scrollTop = 0;
  scrollLeft = 0;
  listeners = {};
  addEventListener(type, callback) { this.listeners[type] = callback; }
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
  TextLayer: class { async render() {} cancel() {} },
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
const notifications = [], timers = new Map();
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
  setTimeout(fn, delay) { timers.set(fn, delay); return fn; },
  clearTimeout(fn) { timers.delete(fn); },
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
  await reader.load(png);
  const active = displayed(png);
  el('More').onclick();
  viewport.scrollTop = 70;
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
  assert.equal(viewport.scrollTop, 70);
  assert.equal(reader.view().zoom, 1.25);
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
    assert.deepEqual({...reader.view()}, {page:3, zoom:1.25, scrollTop:0, scrollLeft:0});
    encode = undefined;
  }
  assert.equal(imports.filter(path => path.includes('pdf.min.js')).length, 1);
  reader.close();
  assert.equal(current.destroyed, 1);
}

async function checkSavedViews() {
  const defaults = {page:1, zoom:1, scrollTop:0, scrollLeft:0};
  const imagePosition = {page:1, zoom:1.5, scrollTop:120, scrollLeft:35};
  const pdfPosition = {page:2, zoom:2, scrollTop:450, scrollLeft:80};
  const check = (expected, rendered = true) => {
    assert.deepEqual({...reader.view()}, expected);
    if (rendered) {
      assert.equal(viewport.scrollTop, expected.scrollTop);
      assert.equal(viewport.scrollLeft, expected.scrollLeft);
    }
  };
  const scroll = (top, left) => {
    viewport.scrollTop = top;
    viewport.scrollLeft = left;
    viewport.listeners.scroll();
  };
  notifications.length = 0;
  await reader.load(png, {...imagePosition, page:7});
  check(imagePosition);
  viewport.listeners.scroll();
  assert.equal(timers.size, 0, 'restoring a view does not publish a new scroll');
  for (let i = 1; i <= 20; i++) scroll(120 + i, 35 + i);
  assert.equal(timers.size, 1, 'scroll bursts share one notification');
  assert.equal(notifications.length, 0);
  const [notify] = timers.keys();
  assert.equal(timers.get(notify), 150);
  notify();
  assert.deepEqual(notifications, [{...imagePosition, scrollTop:140, scrollLeft:55}]);
  scroll(150, 60);
  el('More').onclick();
  assert.equal(timers.size, 0, 'zoom immediately publishes the latest scroll');
  assert.deepEqual(notifications.at(-1), {page:1, zoom:1.75, scrollTop:150, scrollLeft:60});
  scroll(170, 70);
  const saved = reader.view();
  const [staleTimer] = timers.keys();
  await reader.load(jpeg);
  assert.equal(timers.size, 0);
  staleTimer();
  assert.equal(notifications.length, 2, 'the previous file cannot publish a view after a switch');
  check(defaults);
  await reader.load(png, saved);
  check({...saved});

  // Hidden dialogs report zero-sized layout and temporarily lose DOM offsets.
  viewport.clientWidth = 0;
  resize();
  scroll(0, 0);
  check({...saved}, false);
  viewport.clientWidth = 424;
  resize();
  check({...saved});
  let finishImage;
  const decoding = reader.load({...png, pending:new Promise(resolve => { finishImage = resolve; })}, imagePosition);
  check(imagePosition, false);
  await reader.load(jpeg, saved);
  finishImage();
  await decoding;
  check({...saved});

  let finishRender;
  const rendering = new Promise(resolve => { finishRender = resolve; });
  await reader.load(pdf({pages:4, rendering}), pdfPosition);
  await turn();
  scroll(0, 0);
  check(pdfPosition, false);
  viewport.clientWidth = 530;
  resize();
  finishRender();
  await turn();
  check(pdfPosition);
  assert.equal(notifications.length, 2, 'load and resize must not overwrite a saved view');
  viewport.clientWidth = 480;
  resize();
  check(pdfPosition, false);
  await turn();
  check(pdfPosition);
  el('Less').onclick();
  await turn();
  check({...pdfPosition, zoom:1.75});
  assert.deepEqual(notifications.at(-1), {...pdfPosition, zoom:1.75});
  scroll(460, 85);
  el('Next').onclick();
  await turn();
  const next = {...defaults, page:3, zoom:1.75};
  check(next);
  assert.deepEqual(notifications.at(-1), next, 'a new page starts at the top');
  assert.equal(timers.size, 0);

  await reader.load(pdf({pages:3}), {page:999, zoom:0, scrollTop:-1, scrollLeft:Infinity});
  await turn();
  check({...defaults, page:3});
  await reader.load(pdf({pages:3}), {page:1.5, zoom:'2', scrollTop:'40', scrollLeft:NaN});
  await turn();
  check(defaults);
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
  check(defaults);
  scroll(45, 10);
  reader.close();
  assert.equal(timers.size, 0);
  check(defaults);
  expectReleased();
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
  await checkThumbnails();
  await checkSavedViews();
  console.log('PASS: local images, fit/zoom, saved scroll, delayed notifications, reader isolation, thumbnails, abort and cleanup');
})().catch(error => { console.error(error); process.exitCode = 1; });
