const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const stageIds = ['inputs', 'output', 'types', 'events', 'select', 'calculate', 'result', 'alv'];
const source = name => fs.readFileSync(`js/${name}.js`, 'utf8');
const model = vm.createContext({ window: {} });
for (const name of ['data', 'ui5-data', 'class-notes', 'exam-reviews', 'error-guide',
  'lesson-days', 'textbook', 'example-notes', 'decision-tree-data', 'decision-tree',
  'selection-tree-data', 'selection-tree', 'table-build-tree', 'learning-tools', 'report-map-data', 'screen-map-data']) {
  vm.runInContext(source(name), model, { filename: `js/${name}.js` });
}
const { WIKI_DOCS: docs, CodeWikiLearning: learning, CodeWikiReportMapData: data, CodeWikiScreenMapData: screenData } = model.window;
const index = learning.indexDocuments(Object.values(docs));
assert.equal(data.title, 'Report Program');
assert.deepEqual(Array.from(data.stages, stage => stage.id), stageIds,
  'the map covers the full Report process from inputs through ALV');

// The overview stays compact; every step and branch opens the existing teaching location.
let linkCount = 0;
for (const stage of data.stages) {
  assert.ok(stage.title && stage.step, `${stage.id}: short identifiable stage`);
  assert.ok(stage.branches.length > 0 && stage.branches.length <= 3, `${stage.id}: focused navigation choices`);
  assert.equal(new Set(stage.branches.map(branch => branch.id)).size, stage.branches.length,
    `${stage.id}: branch identities must be unique`);
  for (const item of [stage, ...stage.branches]) {
    assert.ok(item.link, `${stage.id}/${item.id}: no isolated map node`);
    for (const removed of ['steps', 'code', 'question', 'summary', 'next']) {
      assert.equal(Object.hasOwn(item, removed), false, `${stage.id}/${item.id}: lengthy ${removed} belongs in the linked document`);
    }
    const link = item.link;
    linkCount++;
    const label = `${stage.id}/${item.id}: ${link.docId} (${link.term})`;
    assert.equal(link.docId, 'abap-thinking-flow', `${label}: navigation stays in ABAP thought-flow subpages`);
    const doc = docs[link.docId];
    assert.ok(link.label && link.term && link.tab, `${label}: precise visible destination`);
    assert.ok(doc.sectionTabs?.some(tab => tab.id === link.tab), `${label}: tab exists`);
    const destination = learning.resolveLinkTarget(index, link.docId, link.term, { tabId: link.tab });
    assert.ok(destination?.sectionId, `${label}: reaches a section, not only the document top`);
    const section = doc.sections[Number(destination.sectionId.slice(4)) - 1];
    assert.ok(section, `${label}: resolved section exists`);
    assert.equal(destination.tabId, link.tab, `${label}: preserves the requested tab`);
  }
}
assert.ok(linkCount >= stageIds.length * 2);

// Search leads back to the map entry in the existing Report explanation.
const reportDoc = docs['abap-thinking-flow'];
const joinBranch = data.stages.find(stage => stage.id === 'select').branches.find(branch => branch.id === 'join');
for (const term of ['FOR ALL ENTRIES', 'GT_SPFLI', 'DELETE ADJACENT DUPLICATES']) assert.ok(joinBranch.keywords.includes(term));
const grid = data.stages.find(stage => stage.id === 'alv').branches.find(branch => branch.id === 'grid');
for (const term of ['Field Catalog', 'IT_FIELDCATALOG', 'LVC_FIELDCATALOG_MERGE', 'HOTSPOT_CLICK', 'BUTTON_CLICK', 'DOUBLE_CLICK', 'SET HANDLER',
  'CONTEXT_MENU_REQUEST', 'CL_CTMENU', 'LOAD_GUI_STATUS', 'GET_CURRENT_CELL', 'GET_SELECTED_CELLS', 'GET_SELECTED_ROWS',
  'GET_SUBTOTALS', 'SET_TOOLBAR_INTERACTIVE', 'SET_USER_COMMAND']) {
  assert.ok(grid.keywords.includes(term), `Report Grid search includes ${term}`);
}
const gridLink = grid.link;
const gridPoint = learning.resolveLinkTarget(index, reportDoc.id, gridLink.term, {tabId: gridLink.tab});
const gridSection = reportDoc.sections[Number(gridPoint.sectionId.slice(4)) - 1];
assert.match(JSON.stringify(gridSection.blocks[gridPoint.blockIndex]), /\[\[bc405-03\|ALV Grid Control\]\]/,
  'the Report map leads from Screen 0100 directly to the BC405 Grid example');
assert.match(JSON.stringify(gridSection.blocks[gridPoint.blockIndex]), /\[\[bc405-04\|IT_FIELDCATALOG\]\]/,
  'the same step links to the Field Catalog for column settings');
for (const term of ['C01 Include', 'ALV List에 Button 넣기', 'ALV Toolbar에 Button 추가하기', 'Context Menu']) {
  assert.ok(grid.keywords.includes(term));
  assert.ok(JSON.stringify(gridSection.blocks[gridPoint.blockIndex]).includes('[[bc405-05|' + term + ']]'));
}
const reportSectionIndex = reportDoc.sections.findIndex(section => section.title === 'Report 구조별 사고 프로세스');
assert.ok(reportSectionIndex >= 0);
const reportSection = reportDoc.sections[reportSectionIndex];
const mapEntry = reportSection.blocks.at(-1);
assert.equal(mapEntry.type, 'widget');
assert.equal(mapEntry.widgetId, 'knowledge-map-entry', 'the reverse link follows the Report process explanation');
assert.equal(mapEntry.title, 'Report Program 사고 흐름 한눈에 보기');
assert.equal(reportSection.tab, 'flow');
assert.ok(reportDoc.aliases.includes(mapEntry.title), 'the map entry is discoverable through the document aliases');
const mapHit = learning.search(index, mapEntry.title).find(hit => hit.doc.id === reportDoc.id);
assert.ok(mapHit, 'search finds the Report Program map entry');
assert.equal(mapHit.sectionId, `sec-${reportSectionIndex + 1}`);
assert.equal(mapHit.sectionTab, 'flow');
const mapPoint = learning.resolveLinkTarget(index, reportDoc.id, mapEntry.title, { tabId: 'flow' });
assert.equal(mapPoint.sectionId, `sec-${reportSectionIndex + 1}`);
assert.equal(mapPoint.blockIndex, reportSection.blocks.length - 1, 'keyword links point to the map entry itself');

// The existing parent menu opens the map; the separate disclosure control keeps its child tabs.
const indexHtml = fs.readFileSync('index.html', 'utf8');
const thinkingMenu = indexHtml.match(/<details\b[^>]*\bid="sbThinkingFlowItem"[^>]*>([\s\S]*?)<\/details>/)?.[1];
assert.ok(thinkingMenu, 'the existing thinking-flow menu remains');
const summary = thinkingMenu.match(/<summary\b[^>]*class="[^"]*sidebar-split-summary[^"]*"[^>]*>([\s\S]*?)<\/summary>/)?.[1];
assert.ok(summary, 'parent navigation and disclosure share a split summary');
const mapTitleAnchor = summary.match(/<a\b(?=[^>]*\bid="openKnowledgeMapBtn")(?=[^>]*\bhref="#map")[^>]*>([\s\S]*?)<\/a>/);
assert.ok(mapTitleAnchor, 'the parent title is a native link to the map');
assert.match(mapTitleAnchor[1], /<span>Report Program<\/span>/);
assert.match(summary.replace(mapTitleAnchor[0], ''), /class="sidebar-group-toggle"[\s\S]*class="sidebar-group-chevron"/,
  'collapse/expand remains separate from the map link');
assert.equal((indexHtml.match(/id="openKnowledgeMapBtn"/g) || []).length, 1, 'there is no duplicate concept-map menu');
assert.doesNotMatch(indexHtml, /<span>개념 지도<\/span>/);

// Screen Program map follows the exact same compact link-verified hierarchy and split sidebar summary.
const screenStageIds = ['setup', 'top', 'layout', 'interface', 'pbo', 'pai', 'navigation', 'activate'];
assert.equal(screenData.title, 'Screen Program');
assert.deepEqual(Array.from(screenData.stages, stage => stage.id), screenStageIds,
  'the Screen Program map covers all 8 action stages from setup through activate/errors');
const allowedScreenDocs = new Set(['screen-program-structure', 'bc410-01', 'bc410-02', 'bc410-03', 'bc410-04', 'bc410-05', 'bc410-06', 'abap-error-guide']);
let screenLinkCount = 0;
for (const stage of screenData.stages) {
  assert.ok(stage.title && stage.step && stage.prompt, `${stage.id}: short identifiable Screen stage`);
  for (const label of [stage.title, stage.prompt, stage.overviewLabel]) {
    assert.ok(label && !/[a-z]/i.test(label) && label.length <= 36, `${stage.id}: concise Korean map labels`);
  }
  assert.ok(stage.branches.length > 0 && stage.branches.length <= 3, `${stage.id}: focused Screen choices`);
  assert.equal(new Set(stage.branches.map(branch => branch.id)).size, stage.branches.length,
    `${stage.id}: Screen branch identities must be unique`);
  for (const item of [stage, ...stage.branches]) {
    assert.ok(item.link, `${stage.id}/${item.id}: no isolated Screen map node`);
    const link = item.link;
    screenLinkCount++;
    const label = `screen:${stage.id}/${item.id}: ${link.docId} (${link.term})`;
    assert.ok(allowedScreenDocs.has(link.docId), `${label}: stays within Screen Program / BC410 / Error docs`);
    const doc = docs[link.docId];
    assert.ok(doc && link.label && link.term && link.tab, `${label}: precise visible destination`);
    assert.ok(doc.sectionTabs?.some(tab => tab.id === link.tab), `${label}: tab exists`);
    const destination = learning.resolveLinkTarget(index, link.docId, link.term, { tabId: link.tab });
    assert.ok(destination?.sectionId, `${label}: reaches a section, not only the document top`);
    const section = doc.sections[Number(destination.sectionId.slice(4)) - 1];
    assert.ok(section, `${label}: resolved section exists`);
    assert.equal(destination.tabId, link.tab, `${label}: preserves the requested tab`);
  }
}
assert.ok(screenLinkCount >= screenStageIds.length * 4);
const screenMenu = indexHtml.match(/<details\b[^>]*\bid="sbScreenProgramItem"[^>]*>([\s\S]*?)<\/details>/)?.[1];
assert.ok(screenMenu, 'the Screen Program menu exists');
const screenSummary = screenMenu.match(/<summary\b[^>]*class="[^"]*sidebar-split-summary[^"]*"[^>]*>([\s\S]*?)<\/summary>/)?.[1];
assert.ok(screenSummary, 'Screen Program parent link and disclosure share a split summary');
const screenMapAnchor = screenSummary.match(/<a\b(?=[^>]*\bid="openScreenMapBtn")(?=[^>]*\bhref="#screen-map")[^>]*>([\s\S]*?)<\/a>/);
assert.ok(screenMapAnchor, 'the Screen Program parent title is a native link to #screen-map');
assert.match(screenMapAnchor[1], /<span>Screen Program<\/span>/);
assert.match(screenSummary.replace(screenMapAnchor[0], ''), /class="sidebar-group-toggle"[\s\S]*class="sidebar-group-chevron"/);
const screenBuildDoc = docs['screen-program-structure'];
const screenBuildSection = screenBuildDoc.sections.find(sec => sec.tab === 'build' && sec.title.includes('고정 루틴'));
assert.equal(screenBuildSection?.blocks.at(-1)?.widgetId, 'screen-map-entry', 'Screen Program build section links back to the Screen Program map');

// Small DOM harness: preserve rendered element identities, attributes and bubbling targets.
// No production account, network request, or browser storage is involved.
function createHarness(mapData = data) {
  const windowEvents = {}, documentEvents = {}, observers = [], pendingFrames = new Map();
  const scrolled = [], focused = [];
  const compactMinHeight = Number(fs.readFileSync('css/knowledge-map.css', 'utf8')
    .match(/\.kmap-stage\.is-compact\s*\{[^}]*min-height:\s*(\d+)px/)?.[1] || 0);
  let hashValue = '#doc/welcome-abap', frameId = 0, width = 1080, frameHeight = 640, preview = false, now = 1000;
  const location = {};
  Object.defineProperty(location, 'hash', { get: () => hashValue, set(value) {
    if (hashValue === value) return;
    hashValue = value;
    pendingFrames.set(++frameId, () => (windowEvents.hashchange || []).forEach(handler => handler({})));
  } });
  const decode = text => String(text).replace(/&(?:amp|lt|gt|quot|#39);/g,
    entity => ({ '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" })[entity]);
  let document;
  function element(tagName = 'div', attrs = {}) {
    const attributes = { ...attrs }, events = {}, children = [], classes = new Set((attrs.class || '').split(/\s+/).filter(Boolean));
    let html = '', ownText = '';
    const el = {
      tagName: tagName.toUpperCase(), children, parentElement: null, dataset: {}, events,
      hidden: Object.hasOwn(attrs, 'hidden'), disabled: Object.hasOwn(attrs, 'disabled'), tabIndex: Number(attrs.tabindex || 0),
      style: { setProperty(name, value) { this[name] = value; }, removeProperty(name) { delete this[name]; } },
      classList: {
        add(...names) { names.forEach(name => classes.add(name)); },
        remove(...names) { names.forEach(name => classes.delete(name)); },
        contains: name => classes.has(name),
        toggle(name, force) { const value = force === undefined ? !classes.has(name) : force;
          value ? classes.add(name) : classes.delete(name); return value; }
      },
      setAttribute(name, value) { attributes[name] = String(value);
        if (name === 'class') { classes.clear(); String(value).split(/\s+/).forEach(c => classes.add(c)); }
        if (name.startsWith('data-')) this.dataset[name.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = String(value); },
      getAttribute: name => attributes[name] ?? null,
      hasAttribute: name => Object.hasOwn(attributes, name),
      removeAttribute(name) { delete attributes[name]; },
      addEventListener(name, fn) { (events[name] ||= []).push(fn); },
      removeEventListener(name, fn) { events[name] = (events[name] || []).filter(handler => handler !== fn); },
      appendChild(child) { child.parentElement = this; children.push(child); return child; },
      contains(child) { return child === this || children.some(node => node.contains(child)); },
      matches(selector) {
        return selector.split(',').some(part => {
          const simple = part.trim();
          const tag = simple.match(/^[a-z][a-z0-9-]*/i)?.[0];
          if (tag && tag.toUpperCase() !== this.tagName) return false;
          for (const [, id] of simple.matchAll(/#([\w-]+)/g)) if (attributes.id !== id) return false;
          for (const [, name] of simple.matchAll(/\.([\w-]+)/g)) if (!classes.has(name)) return false;
          for (const [, name, value] of simple.matchAll(/\[([\w-]+)(?:="([^"]*)")?\]/g)) {
            if (!this.hasAttribute(name) || (value !== undefined && this.getAttribute(name) !== value)) return false;
          }
          return true;
        });
      },
      closest(selector) { return this.matches(selector) ? this : this.parentElement?.closest(selector) || null; },
      querySelectorAll(selector) {
        const result = [];
        for (const child of children) { if (child.matches(selector)) result.push(child); result.push(...child.querySelectorAll(selector)); }
        return result;
      },
      querySelector(selector) { return this.querySelectorAll(selector)[0] || null; },
      focus(options = {}) { document.activeElement = this; focused.push({ element: this, options: { ...options } }); },
      scrollIntoView(options = {}) { scrolled.push({ element: this, options: { ...options }, activeElement: document.activeElement }); },
      setPointerCapture() {}, releasePointerCapture() {},
      _appendText(value) { ownText += decode(value); },
      getBoundingClientRect() {
        const node = this.classList.contains('kmap-cluster') || this.classList.contains('kmap-topic');
        const boxWidth = node ? parseFloat(this.style.width) || 200 : width;
        const height = node ? parseFloat(this.style.height) || 100
          : Math.max(frameHeight, this.classList.contains('kmap-stage') && this.classList.contains('is-compact') ? compactMinHeight : 0);
        const left = 30 + (node ? (parseFloat(this.style.left) || 0) - boxWidth / 2 : 0);
        const top = 200 + (node ? (parseFloat(this.style.top) || 0) - height / 2 : 0);
        return { left, top, width: boxWidth, height, right: left + boxWidth, bottom: top + height, x: left, y: top };
      }
    };
    for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
    Object.defineProperties(el, {
      innerHTML: { get: () => html, set(value) {
        html = String(value); children.splice(0); ownText = '';
        const stack = [el];
        let lastIndex = 0;
        for (const token of html.matchAll(/<(\/?)([a-z][\w:-]*)\b([^>]*)>/gi)) {
          stack.forEach(node => node._appendText(html.slice(lastIndex, token.index)));
          lastIndex = token.index + token[0].length;
          const [, closing, tag, rawAttrs] = token;
          if (closing) { if (stack.length > 1) stack.pop(); continue; }
          const parsed = {};
          for (const [, key, quoted, unquoted] of rawAttrs.matchAll(/([\w:-]+)(?:="([^"]*)"|=([^\s>]+))?/g)) parsed[key] = decode(quoted ?? unquoted ?? '');
          const child = element(tag, parsed);
          stack.at(-1).appendChild(child);
          if (!/^(?:area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)$/i.test(tag) && !/\/\s*$/.test(rawAttrs)) stack.push(child);
        }
        stack.forEach(node => node._appendText(html.slice(lastIndex)));
      } },
      clientWidth: { get: () => el.getBoundingClientRect().width },
      clientHeight: { get: () => el.getBoundingClientRect().height },
      offsetWidth: { get: () => el.getBoundingClientRect().width },
      offsetHeight: { get: () => el.getBoundingClientRect().height },
      textContent: { get: () => ownText, set(value) { ownText = String(value); html = ''; children.splice(0); } }
    });
    return el;
  }
  const host = element('main', { id: 'knowledgeMapPage' }); host.hidden = true;
  const shell = element('div', { id: 'appShell' });
  const trigger = element('a', { id: 'openKnowledgeMapBtn', href: '#map' }); trigger.hidden = true;
  const screenTrigger = element('a', { id: 'openScreenMapBtn', href: '#screen-map' }); screenTrigger.hidden = true;
  const roots = [host, shell, trigger, screenTrigger];
  document = {
    activeElement: null,
    getElementById: id => roots.find(root => root.getAttribute('id') === id) || host.querySelector(`#${id}`),
    querySelector: selector => roots.find(root => root.matches(selector)) || host.querySelector(selector),
    querySelectorAll: selector => roots.filter(root => root.matches(selector)).concat(host.querySelectorAll(selector)),
    addEventListener(name, fn) { (documentEvents[name] ||= []).push(fn); },
    createElement: element,
    createElementNS(_namespace, name) { return element(name); }
  };
  const window = {
    CodeWikiReportMapData: mapData, CodeWikiScreenMapData: screenData, CodeWikiLearning: learning, WIKI_DOCS: docs, location,
    CodeWikiAuth: { isAdminPreviewMode: () => preview },
    CodeWikiApp: { getCurrentDocId: () => 'welcome-abap', getSearchIndex: () => index },
    scrollTo() {}, matchMedia: () => ({ matches: false }),
    addEventListener(name, fn) { (windowEvents[name] ||= []).push(fn); },
    removeEventListener(name, fn) { windowEvents[name] = (windowEvents[name] || []).filter(handler => handler !== fn); }
  };
  class ResizeObserver {
    constructor(callback) { this.callback = callback; this.observed = new Set(); observers.push(this); }
    observe(target) { this.observed.add(target); }
    disconnect() { this.observed.clear(); }
  }
  function requestAnimationFrame(callback) { pendingFrames.set(++frameId, callback); return frameId; }
  function flushFrames() { for (let attempt = 0; pendingFrames.size && attempt < 10; attempt++) {
    const frames = [...pendingFrames.values()]; pendingFrames.clear(); frames.forEach(callback => callback());
  } }
  window.requestAnimationFrame = requestAnimationFrame;
  window.cancelAnimationFrame = id => pendingFrames.delete(id);
  window.ResizeObserver = ResizeObserver;
  const ClockDate = class extends Date { static now() { return now; } };
  const ctx = vm.createContext({ window, document, ResizeObserver, requestAnimationFrame, Date: ClockDate,
    cancelAnimationFrame: window.cancelAnimationFrame,
    history: { replaceState(_state, _title, hash) { hashValue = hash; } },
    setTimeout: requestAnimationFrame, clearTimeout: window.cancelAnimationFrame });
  vm.runInContext(source('knowledge-map'), ctx, { filename: 'js/knowledge-map.js' });
  const api = window.CodeWikiKnowledgeMap;
  const fire = (events, name, event = {}) => { (events[name] || []).forEach(handler => handler(event)); flushFrames(); };
  return { api, window, document, windowEvents, documentEvents, host, shell, trigger, screenTrigger, observers, location, scrolled, focused,
    query: selector => host.querySelector(selector), all: selector => host.querySelectorAll(selector), flushFrames,
    fire, setPreview(value) { preview = value; }, advanceTime(value) { now += value; },
    resize(value, height = frameHeight) {
      width = value; frameHeight = height;
      // Applying compact CSS changes the measured height and triggers another browser observation.
      for (let attempt = 0; attempt < 3; attempt++) {
        const previousHeight = host.querySelector('#kmapStage')?.getBoundingClientRect().height;
        observers.filter(observer => observer.observed.size).forEach(observer => observer.callback([]));
        if (host.querySelector('#kmapStage')?.getBoundingClientRect().height === previousHeight) break;
      }
      flushFrames();
    },
    click(selector) {
      const target = host.querySelector(selector); assert.ok(target, selector + ' exists');
      fire(host.events, 'click', { target, preventDefault() {} });
    },
    interact(name, target, extra = {}) {
      let prevented = false;
      fire(host.events, name, { target, preventDefault() { prevented = true; }, ...extra });
      return prevented;
    }
  };
}

// The map moves through overview -> stage -> decision before opening a document.
const h = createHarness();
for (const method of ['open', 'leave', 'getStages', 'setUser']) assert.equal(typeof h.api[method], 'function');
assert.deepEqual(Array.from(h.api.getStages(), stage => stage.id), stageIds);
const level = () => h.host.dataset.kmapLevel;
const clusters = () => h.all('[data-node-cluster]');
const topics = () => h.all('[data-kmap-topic]');
const visibleTopics = () => topics().filter(node => !node.hidden);
const branchCount = data.stages.reduce((sum, stage) => sum + stage.branches.length, 0);

// Hash changes and direct API calls cannot bypass student approval or admin-preview checks.
for (const user of [null, { id: 'pending', role: 'student', status: 'pending' },
  { id: 'admin', role: 'admin', status: 'approved' }]) {
  h.api.setUser(user);
  h.location.hash = '#map';
  h.fire(h.windowEvents, 'hashchange');
  h.api.open('alv'); h.flushFrames();
  assert.equal(h.host.hidden, true);
  assert.equal(h.trigger.hidden, true);
  assert.equal(h.shell.classList.contains('map-hidden'), false);
}
h.api.setUser({ id: 'student', role: 'student', status: 'approved' });
h.api.open(); h.flushFrames();
assert.equal(h.host.hidden, false);
assert.equal(h.trigger.hidden, false);
assert.equal(h.shell.classList.contains('map-hidden'), true);
assert.equal(h.location.hash, '#map');
assert.equal(h.trigger.classList.contains('active'), true);
assert.equal(h.trigger.getAttribute('aria-current'), 'page', 'the parent title is current only while the map is open');
assert.equal(level(), 'overview');
assert.equal(clusters().length, 8);
assert.equal(topics().length, branchCount);
assert.equal(clusters().filter(node => !node.hidden).length, 8);
assert.equal(visibleTopics().length, 0);
assert.ok(topics().every(node => node.tabIndex === -1), 'hidden decisions are removed from keyboard navigation');
assert.equal(h.all('.kmap-flow-edge').length, 7);
assert.equal(h.query('#kmapFocusSlot').innerHTML, '');
assert.equal(h.query('[data-kmap-action="up"]').disabled, true);
assert.equal(h.all('pre, code, details, #kmapDetail, #kmapAnswerSlot').length, 0, 'long explanations and examples stay in the linked pages');

function camera() {
  const match = h.query('.kmap-edges').style.transform.match(/^translate\(([-\d.]+)px,\s*([-\d.]+)px\) scale\(([\d.]+)\)$/);
  assert.ok(match, 'vector edges carry a finite camera projection');
  const [tx, ty, zoom] = match.slice(1).map(Number);
  assert.ok([tx, ty, zoom].every(Number.isFinite));
  assert.ok(zoom > 0);
  return { tx, ty, zoom };
}
function assertPoint(node, x, y) {
  const cam = camera();
  assert.ok(Math.abs(parseFloat(node.style.left) - (cam.tx + x * cam.zoom)) < 1);
  assert.ok(Math.abs(parseFloat(node.style.top) - (cam.ty + y * cam.zoom)) < 1);
}
function assertProjection() {
  for (const node of [...clusters(), ...topics()]) {
    for (const property of ['left', 'top', 'width', 'height']) assert.ok(Number.isFinite(parseFloat(node.style[property])));
    assert.ok(parseFloat(node.style.width) > 0 && parseFloat(node.style.height) > 0, 'projected card dimensions remain positive');
    assert.doesNotMatch(node.style.transform || '', /scale/, 'node text stays at native font size');
  }
  assert.doesNotMatch(h.query('.kmap-world').style.transform || '', /scale/, 'parent text layer is never scaled');
  h.all('.kmap-flow-edge').forEach((path, i) => {
    const [x1, y1, x2, y2] = path.getAttribute('d').match(/-?\d+(?:\.\d+)?/g).map(Number);
    assertPoint(clusters()[i], x1, y1);
    assertPoint(clusters()[i + 1], x2, y2);
  });
  h.all('.kmap-spoke-edge').forEach((path, i) => {
    const [x1, y1, , , x2, y2] = path.getAttribute('d').match(/-?\d+(?:\.\d+)?/g).map(Number);
    assertPoint(clusters().find(node => !node.hidden), x1, y1);
    assertPoint(visibleTopics()[i], x2, y2);
  });
}
function assertOverviewBounds(nodes = clusters()) {
  const frame = h.query('#kmapStage').getBoundingClientRect();
  for (const [i, node] of nodes.entries()) {
    const x = parseFloat(node.style.left), y = parseFloat(node.style.top);
    const width = parseFloat(node.style.width), height = parseFloat(node.style.height);
    assert.ok(x - width / 2 >= -1 && x + width / 2 <= frame.width + 1, node.dataset.kmapCluster + ' fits horizontally');
    assert.ok(y - height / 2 >= -1 && y + height / 2 <= frame.height + 1, node.dataset.kmapCluster + ' fits vertically');
    for (const other of nodes.slice(i + 1)) {
      const separateX = Math.abs(x - parseFloat(other.style.left)) >= (width + parseFloat(other.style.width)) / 2;
      const separateY = Math.abs(y - parseFloat(other.style.top)) >= (height + parseFloat(other.style.height)) / 2;
      assert.ok(separateX || separateY, 'visible cards do not overlap at the current viewport size');
    }
  }
}
assertProjection();
assertOverviewBounds();
const overviewZoom = camera().zoom;

// Every branch can be reached by zooming into its stage; only the focused hierarchy is interactive.
for (const stage of data.stages) {
  h.click('[data-node-cluster][data-kmap-cluster="' + stage.id + '"]');
  assert.equal(level(), 'stage');
  assert.equal(clusters().filter(node => !node.hidden).length, 1);
  assert.equal(visibleTopics().length, stage.branches.length);
  assert.ok(visibleTopics().every(node => node.dataset.stageId === stage.id && node.tabIndex === 0));
  assert.ok(topics().filter(node => node.hidden).every(node => node.tabIndex === -1));
  assert.ok(h.query('#kmapBreadcrumb').textContent.includes(stage.title));
  assert.equal(h.all('.kmap-spoke-edge').length, stage.branches.length);
  assert.ok(camera().zoom > overviewZoom);
  const stageZoom = camera().zoom;
  assertProjection();
  for (const branch of stage.branches) {
    const id = stage.id + '/' + branch.id;
    h.click('[data-kmap-topic="' + id + '"]');
    assert.equal(level(), 'topic');
    assert.equal(visibleTopics().length, 1);
    assert.equal(visibleTopics()[0].dataset.kmapTopic, id);
    assert.equal(visibleTopics()[0].getAttribute('aria-pressed'), 'true');
    assert.equal(h.document.activeElement, visibleTopics()[0]);
    assert.ok(camera().zoom > stageZoom);
    const links = h.query('#kmapFocusSlot').querySelectorAll('a.wiki-link');
    assert.equal(links.length, 1, 'a focused decision provides one precise document destination');
    const anchor = links[0];
    assert.equal(anchor.dataset.doc, branch.link.docId);
    assert.equal(anchor.dataset.docTab, branch.link.tab);
    assert.equal(anchor.dataset.docTerm, branch.link.term);
    const panel = learning.resolveLinkTarget(index, branch.link.docId, branch.link.term, { tabId: branch.link.tab });
    assert.equal(anchor.getAttribute('href'), '#doc/' + branch.link.docId + '/' + branch.link.tab + '?section=' + panel.sectionId);
    assert.equal(h.interact('click', anchor), false, 'app.js handles exact document-section navigation');
    assert.equal(h.all('pre, code, details').length, 0);
    h.click('[data-kmap-action="up"]');
    assert.equal(level(), 'stage');
    assert.equal(h.query('#kmapFocusSlot').innerHTML, '');
  }
  h.click('[data-kmap-action="up"]');
  assert.equal(level(), 'overview');
  assert.equal(visibleTopics().length, 0);
  assert.equal(h.all('.kmap-flow-edge').length, 7);
}
assertProjection();

// Breadcrumb navigation and direct entry restore the same hierarchical state.
const first = data.stages[0], firstTopic = first.id + '/' + first.branches[0].id;
h.api.open(firstTopic); h.flushFrames();
assert.equal(level(), 'topic');
assert.equal(visibleTopics()[0].dataset.kmapTopic, firstTopic);
h.interact('click', h.query('#kmapBreadcrumb').querySelector('[data-kmap-cluster]'));
assert.equal(level(), 'stage');
h.api.open('calculate'); h.flushFrames();
assert.equal(level(), 'stage');
assert.ok(visibleTopics().every(node => node.dataset.stageId === 'calculate'));
h.click('[data-kmap-action="overview"]');
assert.equal(level(), 'overview');

// The Wiki maps are for reading. Task search lives in the matching CodePlanner scope.
function checkPlannerLink(scope) {
  const links = h.all('a.kmap-planner-link');
  assert.equal(links.length, 1);
  const [link] = links;
  assert.equal(link.getAttribute('href'), '#planner/' + scope, 'new tabs must retain the selected Program');
  assert.equal(link.dataset.plannerScope, scope);
  assert.ok(link.textContent.includes('코드플래너에서 찾기'));
  assert.equal(h.interact('click', link), false, 'the anchor still works without the planner API');
  const opened = [];
  h.window.CodeWikiPlanner = { open: program => opened.push(program) };
  const trigger = scope === 'report' ? h.trigger : h.screenTrigger;
  for (const input of [{ctrlKey: true}, {metaKey: true}, {shiftKey: true}, {altKey: true}, {defaultPrevented: true}, {button: 1}]) {
    assert.equal(h.interact('click', link, input), false);
    h.fire(trigger.events, 'click', {...input, preventDefault() { assert.fail('active map must allow native new-tab actions'); }});
  }
  assert.deepEqual(opened, []);
  assert.equal(h.interact('click', link.querySelector('svg'), {button: 0}), true);
  assert.deepEqual(opened, [scope]);
  delete h.window.CodeWikiPlanner;
  assert.equal(h.all('input, [data-kmap-prompt-stage], #kmapIntentResults').length, 0);
}
checkPlannerLink('report');
for (const id of ['inputs/select-options', 'select/join']) {
  h.api.open(id); h.flushFrames();
  assert.equal(level(), 'topic');
  assert.equal(visibleTopics()[0].dataset.kmapTopic, id);
  assert.ok(h.query('a.wiki-link'));
}
h.click('[data-kmap-action="overview"]');
assert.equal(level(), 'overview');

// Escape is local to the map and respects input fields, modifiers and already handled events.
h.api.open(firstTopic); h.flushFrames();
const frame = h.query('#kmapStage');
assert.equal(h.interact('keydown', frame, { key: 'Escape', defaultPrevented: true }), false);
assert.equal(level(), 'topic');
assert.equal(h.interact('keydown', frame, { key: 'Escape', ctrlKey: true }), false);
assert.equal(h.interact('keydown', { closest: () => ({}) }, { key: 'Escape' }), false);
assert.equal(level(), 'topic');
assert.equal(h.interact('keydown', frame, { key: 'Escape' }), true);
assert.equal(level(), 'stage');
assert.equal(h.interact('keydown', frame, { key: 'Escape' }), true);
assert.equal(level(), 'overview');
assert.equal(h.interact('keydown', frame, { key: 'Escape' }), false);
assert.equal((h.windowEvents.keydown || []).length, 0, 'search and modal Escape shortcuts are not captured globally');

// Normal wheel scrolling remains native; Ctrl+wheel zooms around the cursor.
let before = camera();
const pointer = { clientX: 470, clientY: 490 };
assert.equal(h.interact('wheel', frame, { ...pointer, deltaY: -100 }), false);
assert.deepEqual(camera(), before);
assert.equal(h.interact('wheel', frame, { ...pointer, deltaY: -100, ctrlKey: true }), true);
let after = camera();
assert.ok(after.zoom > before.zoom);
const rect = frame.getBoundingClientRect();
for (const [p, offset, a, b] of [[pointer.clientX, rect.left, before.tx, after.tx], [pointer.clientY, rect.top, before.ty, after.ty]]) {
  assert.ok(Math.abs((p - offset - a) / before.zoom - (p - offset - b) / after.zoom) < 0.001, 'zoom keeps the cursor world position');
}
h.click('[data-kmap-action="zoom-in"]');
assert.ok(camera().zoom > after.zoom);
h.click('[data-kmap-action="zoom-out"]');
assert.ok(Math.abs(camera().zoom - after.zoom) < 0.001);
assertProjection();

// Dragging empty canvas pans, while dragging a button does not steal its activation.
before = camera();
h.interact('pointerdown', clusters()[0], { button: 0, pointerId: 1, clientX: 400, clientY: 400 });
h.interact('pointermove', frame, { pointerId: 1, clientX: 445, clientY: 427 });
assert.deepEqual(camera(), before);
h.interact('pointerdown', frame, { button: 0, pointerId: 2, clientX: 400, clientY: 400 });
h.interact('pointermove', frame, { pointerId: 2, clientX: 445, clientY: 427 });
after = camera();
assert.ok(Math.abs(after.tx - before.tx - 45) < 0.001);
assert.ok(Math.abs(after.ty - before.ty - 27) < 0.001);
assertProjection();
h.interact('pointerup', frame, { pointerId: 2 });
assert.equal(h.interact('click', clusters()[0]), true, 'drag end suppresses the accidental click');
h.advanceTime(300);
h.api.open(); h.flushFrames();

// Narrow content panes can occur on desktop with the sidebar open, even when the
// browser is wider than the mobile media query. Check both short and tall frames.
for (const [width, height] of [[720, 480], [611.2, 480], [360, 480], [320, 640], [296, 480], [280, 480], [1080, 640]]) {
  h.api.open(); h.flushFrames();
  h.resize(width, height);
  assert.equal(level(), 'overview');
  assertProjection();
  assertOverviewBounds();
  if (width < 700) assert.ok(h.query('#kmapStage').getBoundingClientRect().height >= 600,
    'compact canvas gets sufficient height independently of the browser media-query width');
  h.api.open('inputs'); h.flushFrames();
  assert.equal(visibleTopics().length, 3);
  assertProjection();
  assertOverviewBounds([...clusters().filter(node => !node.hidden), ...visibleTopics()]);
}
h.api.open(); h.flushFrames();
h.api.open(firstTopic); h.flushFrames();
h.resize(360);
assert.equal(level(), 'topic', 'resize preserves the focused decision');
assert.equal(visibleTopics()[0].dataset.kmapTopic, firstTopic);
assertProjection();
h.resize(1080);

// Other routes stop the map; re-entry never duplicates handlers or active observers.
const listeners = Object.fromEntries(Object.entries(h.host.events).map(([name, handlers]) => [name, handlers.length]));
for (let attempt = 0; attempt < 3; attempt++) {
  h.api.leave();
  assert.equal(h.host.hidden, true);
  h.api.open('inputs'); h.flushFrames();
  assert.equal(level(), 'stage');
}
assert.deepEqual(Object.fromEntries(Object.entries(h.host.events).map(([name, handlers]) => [name, handlers.length])), listeners);
assert.equal(h.observers.filter(observer => observer.observed.size > 0).length, 1);
h.location.hash = '#doc/unit-05'; h.fire(h.windowEvents, 'hashchange');
assert.equal(h.host.hidden, true);
assert.equal(h.shell.classList.contains('map-hidden'), false);
assert.equal(h.trigger.classList.contains('active'), false);
assert.equal(h.trigger.hasAttribute('aria-current'), false, 'document routes clear the map parent current state');
assert.ok(h.observers.every(observer => observer.observed.size === 0));

// Changing accounts clears the previous user's focused topic and all unauthorized content.
h.api.open(firstTopic); h.flushFrames();
assert.equal(level(), 'topic');
h.api.setUser({ id: 'another-student', role: 'student', status: 'approved' });
assert.equal(level(), 'overview');
assert.equal(h.query('#kmapFocusSlot').innerHTML, '');
h.api.setUser(null);
assert.equal(h.host.hidden, true);
assert.equal(h.host.innerHTML, '');
assert.equal(h.trigger.hidden, true);
assert.equal(h.shell.classList.contains('map-hidden'), false);
h.setPreview(true);
h.api.setUser({ id: 'admin', role: 'admin', status: 'approved' });
h.api.open(); h.flushFrames();
assert.equal(h.host.hidden, false);
assert.equal(level(), 'overview');
h.setPreview(false);
h.api.setUser({ id: 'admin', role: 'admin', status: 'approved' });
assert.equal(h.host.hidden, true);

// Labels and the focused document-link attributes are escaped before rendering.
const hostile = JSON.parse(JSON.stringify(data));
const unsafeText = '<img src=x onerror="bad()">';
hostile.stages[0].title = unsafeText;
hostile.stages[0].branches[0].label = unsafeText;
hostile.stages[0].branches[0].link.label = unsafeText;
hostile.stages[0].branches[0].link.term = '" onmouseover="bad()';
const unsafe = createHarness(hostile);
unsafe.api.setUser({ id: 'safe', role: 'student', status: 'approved' });
unsafe.api.open(firstTopic); unsafe.flushFrames();
assert.ok(unsafe.host.innerHTML.includes('&lt;img'));
assert.equal(unsafe.all('script, img, [onerror], [onmouseover]').length, 0);
assert.equal(unsafe.query('a.wiki-link').dataset.docTerm, hostile.stages[0].branches[0].link.term);

// Screen Program map opens on #screen-map, supports scoped planner links, exact links, and seamless switching with #map.
h.api.setUser({ id: 'screen-student', role: 'student', status: 'approved' });
assert.equal(h.screenTrigger.hidden, false, 'approved student sees the Screen Program map trigger');
h.api.open('', 'screen'); h.flushFrames();
assert.equal(h.location.hash, '#screen-map');
assert.equal(h.host.hidden, false);
assert.equal(h.host.dataset.kmapKind, 'screen');
assert.equal(h.screenTrigger.classList.contains('active'), true);
assert.equal(h.trigger.classList.contains('active'), false);
assert.equal(h.all('[data-node-cluster]').length, screenStageIds.length);
checkPlannerLink('screen');
h.click('[data-kmap-cluster="pbo"]');
assert.equal(level(), 'stage');
assert.ok(visibleTopics().some(node => node.dataset.kmapTopic === 'pbo/loop-screen'));
h.click('[data-kmap-topic="pbo/loop-screen"]');
assert.equal(h.host.dataset.kmapLevel, 'topic');
const screenLink = h.query('a.wiki-link');
assert.equal(screenLink.dataset.doc, 'bc410-01');
assert.equal(screenLink.dataset.docTab, 'l4');
assert.equal(screenLink.dataset.docTerm, 'LOOP AT SCREEN');
assert.match(screenLink.getAttribute('href'), /^#doc\/bc410-01\/l4\?section=sec-\d+$/);
let reset = false;
h.fire(h.screenTrigger.events, 'click', {button: 0, preventDefault() { reset = true; }});
assert.equal(reset, true);
assert.equal(level(), 'overview', 'a plain click on the active map still resets the camera');
h.api.open('inputs', 'report'); h.flushFrames();
checkPlannerLink('report');
assert.equal(h.location.hash, '#map');
assert.equal(h.host.dataset.kmapKind, 'report');
assert.equal(h.trigger.classList.contains('active'), true);
assert.equal(h.screenTrigger.classList.contains('active'), false);
h.api.leave();
assert.equal(h.host.hidden, true);
assert.equal(h.shell.classList.contains('map-hidden'), false);
assert.equal(h.observers.filter(observer => observer.observed.size > 0).length, 0);

// Home-entry registration is additive even if another widget loads first.
const existingWidget = () => {};
const registry = { existing: existingWidget };
const widgetContext = vm.createContext({ window: { WIKI_WIDGETS: registry } });
vm.runInContext(source('visualizers'), widgetContext);
assert.equal(widgetContext.window.WIKI_WIDGETS, registry);
assert.equal(registry.existing, existingWidget);
assert.equal(typeof registry['knowledge-map-entry'], 'function');
assert.equal(typeof registry['screen-map-entry'], 'function');

console.log('PASS: Prezi Report map hierarchy, precise subpage links, native-size projection/non-overlap, cursor zoom/drag, local Escape, account/route isolation, escaping, searchable entry and scoped planner links');
