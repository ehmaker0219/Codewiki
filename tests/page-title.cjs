const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const appSource = fs.readFileSync('js/app.js', 'utf8');
const start = appSource.indexOf('const DEFAULT_PAGE_TITLE');
const end = appSource.indexOf('function isDocumentPending(doc)');
assert.ok(start > 0 && end > start, 'expected page-title helpers in js/app.js');

const ctx = {
  document: { title: '코드위키', getElementById: () => null },
  activeDocTabs: new Map(),
  activeDocModes: new Map(),
  window: {
    WIKI_DOCS: {},
    WIKI_CATEGORIES: [],
    WIKI_DOC_REDIRECTS: {},
    WIKI_DOC_REDIRECT_TABS: {},
    addEventListener() {}
  }
};
for (const name of ['data', 'class-notes', 'exam-reviews', 'error-guide', 'lesson-days', 'textbook', 'program-review', 'schedule-data', 'schedule-courses', 'schedule']) {
  vm.runInNewContext(fs.readFileSync(`js/${name}.js`, 'utf8'), ctx);
}
vm.runInNewContext(`${appSource.slice(start, end)}
window.CodeWikiApp = { setPageTitle, restorePageTitle, resolveDocumentPageTitle };`, ctx);

const { setPageTitle, restorePageTitle, resolveDocumentPageTitle } = ctx.window.CodeWikiApp;
const docs = ctx.window.WIKI_DOCS;

// 1. Document tab title resolution
assert.equal(resolveDocumentPageTitle(docs['welcome-abap']), '홈');
assert.equal(resolveDocumentPageTitle(docs['education-schedule']), '교육 일정');
assert.equal(resolveDocumentPageTitle(docs['sap-gui-programs']), 'ZBC400_F##');
assert.equal(resolveDocumentPageTitle(docs['sap-gui-programs'], 'zbc410'), 'ZBC410_F##');
assert.equal(resolveDocumentPageTitle(docs['sap-gui-programs'], 'zbc405'), 'ZBC405_F##');
assert.equal(resolveDocumentPageTitle(docs['screen-program-structure']), 'Screen Program 구조');
assert.equal(resolveDocumentPageTitle(docs['screen-program-structure'], 'structure'), 'Screen Program 구조');
assert.equal(resolveDocumentPageTitle(docs['screen-program-structure'], 'build'), 'Screen Program 만들기');
assert.equal(resolveDocumentPageTitle(docs['lesson-2026-11-26']), '2026-11-26 (목)');
assert.equal(resolveDocumentPageTitle(docs['bc430-08'], 'all'), 'View와 Maintenance View');
assert.equal(resolveDocumentPageTitle(docs['bc430-08'], 'l2'), 'View와 Maintenance View · Maintenance View (SM30)');
assert.equal(resolveDocumentPageTitle(docs['abap-textbook'], 'bc400'), '교재 목차 · BC400');
assert.equal(resolveDocumentPageTitle(docs['abap-textbook'], 'bc430'), '교재 목차 · BC430');
assert.equal(resolveDocumentPageTitle(docs['abap-textbook'], 'bc410'), '교재 목차 · BC410');
assert.equal(resolveDocumentPageTitle(docs['abap-textbook'], 'bc405'), '교재 목차 · BC405');
assert.equal(resolveDocumentPageTitle(docs['abap-textbook'], 'bc414'), '교재 목차 · BC414');
assert.equal(resolveDocumentPageTitle(docs['abap-sql-guide'], null, 'classic'), 'ABAP SQL · 구문법');
assert.equal(resolveDocumentPageTitle(docs['abap-sql-guide'], null, 'new'), 'ABAP SQL · 신문법');
assert.equal(resolveDocumentPageTitle(docs['abap-sql-guide'], null, 'practice'), 'ABAP SQL · 연습문제');
assert.equal(resolveDocumentPageTitle(docs['abap-thinking-flow'], 'overview'), 'Internal Table 구조');
assert.equal(resolveDocumentPageTitle(docs['abap-thinking-flow'], 'build-table'), 'Internal Table 만들기');
assert.equal(resolveDocumentPageTitle(docs['abap-thinking-flow'], 'flow'), '사고 흐름');
assert.equal(resolveDocumentPageTitle(docs['abap-thinking-flow'], 'decision-tree'), '데이터 삽입');
assert.equal(resolveDocumentPageTitle(docs['abap-error-guide'], 'all'), '에러 모음');
assert.equal(resolveDocumentPageTitle(docs['abap-error-guide'], 'dump'), '에러 모음 · Short Dump');
assert.equal(resolveDocumentPageTitle(docs['basic-session-review'], 'all'), '11/26 Basic Session');
assert.equal(resolveDocumentPageTitle(docs['basic-session-review'], 'highlights'), '11/26 Basic Session · 강사님 강조점');

for (const doc of Object.values(docs)) {
  if (doc.track === 'ui5') continue;
  const title = resolveDocumentPageTitle(doc);
  assert.ok(title && title !== '코드위키', `doc ${doc.id} must resolve to a specific tab title, got ${JSON.stringify(title)}`);
}

// 2. Transient overlay (login / maintenance) must restore active workspace tab title
assert.equal(setPageTitle('교육 일정'), '교육 일정');
assert.equal(ctx.document.title, '교육 일정');
assert.equal(setPageTitle('로그인', { remember: false }), '로그인');
assert.equal(ctx.document.title, '로그인');
assert.equal(restorePageTitle(), '교육 일정');
assert.equal(ctx.document.title, '교육 일정');
assert.equal(setPageTitle('   ', { remember: false }), '코드위키');
assert.equal(ctx.document.title, '코드위키');
assert.equal(restorePageTitle(), '교육 일정');

// 3. Schedule toggles browser tab title when entering/leaving 우리 반 생일 mode
const nodes = new Map(), listeners = {};
const node = id => nodes.get(id) || (nodes.set(id, { addEventListener(type, fn) { listeners[id + ':' + type] = fn; }, focus() {} }), nodes.get(id));
const container = { innerHTML: '', querySelector: node, querySelectorAll: () => [], scrollIntoView() {} };
ctx.window.CodeWikiSchedule.render(container);
assert.equal(ctx.document.title, '교육 일정');
listeners['#scheduleBirthdays:click']();
assert.equal(ctx.document.title, '교육 일정 · 우리 반 생일');
listeners['#scheduleBirthdays:click']();
assert.equal(ctx.document.title, '교육 일정');

// 4. Verify all full-page views and overlays wire setPageTitle
const expectedWiring = [
  ['js/board.js', /setPageTitle\?\.\("건의 게시판"\)/],
  ['js/knowledge-map.js', /setPageTitle\?\.\(map\.key === 'screen' \? 'Screen Program' : 'Report Program'\)/],
  ['js/study.js', /setPageTitle\?\.\('내 공부방'\)/],
  ['js/object-game.js', /setPageTitle\?\.\('DATA 미니게임'\)/],
  ['js/mentoring.js', /setPageTitle\?\.\('멘토링'\)/],
  ['js/foundation.js', /setPageTitle\?\.\('파운데이션'\)/],
  ['js/fi-study.js', /setPageTitle\?\.\('FI 공부'\)/],
  ['js/planner.js', /setPageTitle\?\.\('코드플래너'\)/],
  ['js/admin-members.js', /setPageTitle\?\.\(ADMIN_TAB_TITLES\[tab\]/],
  ['js/auth.js', /restorePageTitle\?\.\(\)/],
  ['js/telemetry.js', /setPageTitle\?\.\('점검 중'/]
];
for (const [file, pattern] of expectedWiring) {
  assert.match(fs.readFileSync(file, 'utf8'), pattern, `${file} must update browser tab title`);
}

console.log('PASS: dynamic browser tab titles verified across all documents, tabs, schedule modes, overlays, and views');
