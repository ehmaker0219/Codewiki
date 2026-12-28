const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const context = vm.createContext({ window: {}, sessionStorage: { getItem: () => null } });
vm.runInContext(fs.readFileSync('js/data.js', 'utf8'), context);
vm.runInContext(fs.readFileSync('js/ui5-data.js', 'utf8'), context);
vm.runInContext(fs.readFileSync('js/class-notes.js', 'utf8'), context);
vm.runInContext(fs.readFileSync('js/exam-reviews.js', 'utf8'), context);
for (const name of ['error-guide','lesson-days','textbook','example-notes','learning-tools']) vm.runInContext(fs.readFileSync('js/'+name+'.js','utf8'),context);
// Keep backlink fixtures isolated from explicit related-document links in real pages.
const backlinkFixtures = {
  'test-nested-links': [{ type: 'nested', root: { title: 'DATA TYPE', children: [
    { title: 'DATA ELEMENT', items: [{ name: 'Data Browser', sub: 'TYPE REF TO' }] }
  ] } }],
  'test-title-links': [
    { type: 'flow', steps: [{ title: 'DATA TYPE', desc: '설명' }] },
    { type: 'compare', items: [{ title: 'DATA ELEMENT', points: [] }] },
    { type: 'practice', title: 'Data Browser', steps: [] },
    { type: 'callout', title: 'TYPE REF TO', body: '설명' },
    { type: 'flow', steps: [{ title: '예시', desc: '[[unit-05|`READ TABLE`]]' }] },
    { type: 'image', src: 'assets/guides/se09-display-request.png', caption: 'DATA TYPE 확인' },
    { type: 'gallery', title: '예시', items: [{ src: 'assets/guides/se11-view-types.png', caption: 'DATA ELEMENT 확인' }] }
  ],
  'test-non-links': [
    { type: 'code', label: 'DATA TYPE', code: 'DATA ELEMENT' },
    { type: 'nested', root: { title: '예시', sequence: ['DATA TYPE'], code: 'Data Browser', items: [{ name: '예시', snippet: 'TYPE REF TO' }] } },
    { type: 'flow', steps: [{ badge: 'DATA TYPE', title: '예시', desc: '설명' }] },
    { type: 'compare', items: [{ tag: 'DATA ELEMENT', title: '예시', points: [] }] },
    { type: 'practice', title: '예시', steps: [{ step: 'Data Browser', action: '예시' }] },
    { type: 'widget', widget: 'TYPE REF TO' },
    { type: 'text', paragraphs: ['<a href="https://example.com/DATA%20TYPE">DATA ELEMENT</a>'] }
  ]
};
for (const [id, blocks] of Object.entries(backlinkFixtures)) {
  context.window.WIKI_DOCS[id] = { id, title: id, track: 'abap', sections: [{ title: 'DATA TYPE', blocks }] };
}
const app = fs.readFileSync('js/app.js', 'utf8');
const setup = app.slice(app.indexOf('  let currentTrack'), app.indexOf('  const categoryNav'));
const helpers = app.slice(app.indexOf('  function escapeRegExp'), app.indexOf('  // 좌측 고정 사이드바'));
const access = app.slice(app.indexOf('  function isDocAccessible(doc)'), app.indexOf('  // Features share the document sidebar'));
vm.runInContext(setup + helpers + access + `
let parseCalls = 0;
const originalParse = parseInline;
parseInline = (...args) => { parseCalls++; return originalParse(...args); };
globalThis.api = { parseInline, computeBacklinks, aliases, aliasesIn, parseCalls: () => parseCalls };`, context);
const { parseInline, computeBacklinks, aliases, aliasesIn } = context.api;
// The quick lookup may only skip aliases that cannot match, and must keep priority order.
for (const doc of Object.values(context.window.WIKI_DOCS).filter(d => d.track !== 'ui5')) {
  const text = [doc.title, doc.summary, ...(doc.sections || []).map(s => s.title)].join(' · ');
  const candidates = aliasesIn(text);
  const matching = aliases.filter(entry => text.search(entry.regex) >= 0);
  assert.deepEqual(candidates.filter(entry => matching.includes(entry)), matching, `${doc.id}: every matching alias stays a candidate in order`);
}
assert.match(parseInline('CONVT_NO_NUMBER'), /data-doc="abap-error-guide"/, 'exact error names become diagnostic links');
assert.match(parseInline('ABAP Dictionary와 함수 모듈, SE38'), /data-doc="bc430-01"/);
assert.match(parseInline('함수 모듈'), /data-doc="unit-04"/);
assert.match(parseInline('`SE38`'), /data-doc="sap-tcode-reference"/);
assert.equal(parseInline('SE38', 'sap-tcode-reference'), 'SE38');
const external = '<a href="https://example.com/SE38">SE38</a>';
assert.equal(parseInline(external), external);
assert.equal((parseInline('[[bc430-01|ABAP Dictionary]]').match(/<a /g) || []).length, 1);
const compoundTargets = {
  'DATA TYPE': 'unit-03',
  'DATA ELEMENT': 'bc430-02',
  'Data Browser': 'sap-tcode-reference',
  'TYPE REF TO': 'unit-04'
};
for (const [term, target] of Object.entries(compoundTargets)) {
  for (const variant of new Set([term, term.toLowerCase(), term.toUpperCase()])) {
    const expected = `<a href="#doc/${target}" class="wiki-link" data-doc="${target}">${variant}</a>`;
    assert.equal(parseInline(variant), expected, `${variant} must link as one complete term`);
    assert.equal(parseInline(variant, target), variant, 'self references must not fall back to shorter aliases');
    assert.equal(parseInline('`' + variant + '`'), `<a href="#doc/${target}" class="wiki-link code-wiki-link" data-doc="${target}"><code>${variant}</code></a>`);
    assert.equal(parseInline('`' + variant + '`', target), `<code>${variant}</code>`);
  }
}
assert.equal(parseInline('Data Type'), '<a href="#doc/unit-03" class="wiki-link" data-doc="unit-03">Data Type</a>');
assert.equal((parseInline('DATA TYPE, DATA ELEMENT, Data Browser, TYPE REF TO').match(/<a /g) || []).length, 4);
assert.equal((parseInline('DATA TYPE', 'unit-02').match(/data-doc="unit-03"/g) || []).length, 1);
assert.equal((parseInline('DATA ELEMENTX').match(/data-doc="bc430-02"/g) || []).length, 0, 'aliases must end at a word boundary');
assert.equal(parseInline('DATA TYPEX').includes('>DATA TYPE<'), false, 'compound alias must end at a word boundary');
for (const term of ['View', 'Views', 'VIEW', 'view', 'Database view', 'Maintenance View', 'Help View']) {
  assert.equal(parseInline(term), `<a href="#doc/bc430-08" class="wiki-link" data-doc="bc430-08">${term}</a>`, 'View aliases link without splitting longer names');
  assert.equal(parseInline(term, 'bc430-08'), term, 'View self references stay unlinked');
}
for (const identifier of ['Review', 'Overview', 'VIEWNAME', 'z_view']) {
  assert.equal(parseInline(identifier), identifier, 'View must not match inside another word or identifier');
}
assert.match(parseInline('없는 View·Structure를 만들고', 'exam-2026-12-01'), /data-doc="bc430-08">View<\/a>·/, 'the exam preparation callout links bare View');
assert.equal((parseInline('DATA · TYPE').match(/data-doc="unit-03"/g) || []).length, 2, 'standalone syntax keeps its destination');
assert.equal(parseInline('`DATA lv TYPE i`'), '<code>DATA lv TYPE i</code>');
assert.equal(parseInline('[[unit-02|DATA TYPE]]'), '<a href="#doc/unit-02" class="wiki-link" data-doc="unit-02">DATA TYPE</a>');
assert.equal(parseInline('<code>DATA TYPE</code>'), '<code>DATA TYPE</code>');
assert.equal(parseInline('[[unit-05|`INSERT`]]'), '<a href="#doc/unit-05" class="wiki-link code-wiki-link" data-doc="unit-05"><code>INSERT</code></a>');
assert.equal(parseInline('[[unit-06|`INSERT`]]'), '<a href="#doc/unit-06" class="wiki-link code-wiki-link" data-doc="unit-06"><code>INSERT</code></a>', 'ambiguous keywords follow the explicit context, not a global alias');
assert.equal(parseInline('[[unit-05|`INSERT`]]', 'unit-05'), '<code>INSERT</code>', 'explicit code self-link keeps formatting without an anchor');
assert.ok(parseInline('[[unit-05|`<img src=x onerror=alert(1)>`]]').includes('&lt;img src=x onerror=alert(1)&gt;'), 'manual code labels are escaped');
const basis = '<span data-no-autolink>Internal Table<br><code>gt_flights</code></span>';
assert.equal(parseInline(basis), basis, 'basis labels keep their no-autolink opt-out');
const flowDoc = context.window.WIKI_DOCS['abap-thinking-flow'];
const processFlow = flowDoc.sections.filter(s => s.tab === 'flow').flatMap(s => s.blocks).find(b => b.type === 'flow');
const flowTargets = ['unit-07', 'unit-05', 'unit-06', 'unit-05'];
processFlow.steps.forEach((step, i) => assert.ok(parseInline(step.title, flowDoc.id).includes(`data-doc="${flowTargets[i]}"`), 'each process card title links to its topic'));
const flowHtml = processFlow.steps.map(step => parseInline(step.desc, flowDoc.id)).join('');
for (const [term, target] of Object.entries({ PARAMETERS:'unit-07', 'SELECT-OPTIONS':'unit-07', FOR:'unit-07', SELECT:'unit-06', LOOP:'unit-05', 'READ TABLE':'unit-05', INSERT:'unit-05', MODIFY:'unit-05', 'MOVE-CORRESPONDING':'unit-05' })) {
  assert.ok(flowHtml.includes(`data-doc="${target}"><code>${term}</code></a>`), `${term}: flow code pill links to its contextual document`);
}
assert.ok(!flowHtml.includes('`'), 'manual code links render without visible Markdown markers');
for (const [sourceTab, targetTab, label] of [
  ['decision-tree', 'data-calculation', '데이터 계산 · Decision Tree'],
  ['data-calculation', 'decision-tree', '데이터 삽입 · Decision Tree'],
  ['data-calculation', 'data-calculation', 'GS_DATA 사용 방식 · 읽기와 수정 반영'],
  ['decision-tree', 'selection-conditions', '검색조건을 어디에서 적용할까?']
]) {
  const strings = flowDoc.sections.filter(section => section.tab === sourceTab)
    .flatMap(section => section.blocks).flatMap(block => [...(block.paragraphs || []), block.body || '']);
  const rendered = strings.map(text => parseInline(text, flowDoc.id)).join('');
  assert.ok(rendered.includes(`href="#doc/abap-thinking-flow/${targetTab}" class="wiki-link" data-doc="abap-thinking-flow" data-doc-tab="${targetTab}">${label}</a>`),
    `${sourceTab}: the ${label} cross-section reference must render as a clickable link`);
}
assert.ok(flowHtml.includes('data-doc="unit-07">참조 변수</a>'), 'FOR operand links to Selection Screen rather than an object reference topic');
for (const [sourceTab, label, targetTab] of [['overview', 'Internal Table 만들기', 'build-table'], ['data-calculation', '계산용 Internal Table의 칼럼 고르기', 'data-calculation']]) {
  const paragraph = flowDoc.sections.filter(s => s.tab === sourceTab).flatMap(s => s.blocks)
    .filter(b => b.type === 'text').flatMap(b => b.paragraphs).find(p => p.includes(label));
  assert.ok(paragraph, `${sourceTab}: build guide reference exists`);
  const rendered = parseInline(paragraph, flowDoc.id);
  const buildLink = rendered.match(new RegExp(`<a\\b[^>]*data-doc-tab="${targetTab}"[^>]*>[\\s\\S]*?<\\/a>`, 'g')) || [];
  assert.equal(buildLink.length, 1, `${sourceTab}: the same-document build guide link stays clickable`);
  assert.ok(buildLink[0].includes(`href="#doc/abap-thinking-flow/${targetTab}"`), 'guide link keeps its same-document route');
  assert.ok(buildLink[0].includes('data-doc="abap-thinking-flow"'), 'build guide link uses the shared document dispatcher');
  assert.ok(buildLink[0].includes(label), 'the exact section label remains available to navigation');
}
assert.ok(computeBacklinks('unit-05').some(d => d.id === 'test-title-links'), 'explicit code links participate in backlinks');
assert.equal(parseInline('Program ZBC400_F##_HELLO'), 'Program ZBC400_F##_HELLO', '#-suffixed alias must not split longer identifiers');
assert.match(parseInline('Package ZBC400_F## 열기'), /data-doc="sap-gui-programs"/, 'standalone ZBC400_F## still links');
assert.equal(parseInline('Program ZBC410_F##_SCREEN'), 'Program ZBC410_F##_SCREEN', '#-suffixed ZBC410 alias must not split longer identifiers');
assert.match(parseInline('Package ZBC410_F## 생성'), /data-doc="sap-gui-programs"/, 'standalone ZBC410_F## links to program catalog');
assert.match(parseInline('Package ZBC405_F## 생성'), /data-doc="sap-gui-programs"/, 'standalone ZBC405_F## links to program catalog');
assert.equal(parseInline('Program SAPMZSCREEN_F##_01'), 'Program SAPMZSCREEN_F##_01', '#-suffixed SAPMZSCREEN alias must not split longer identifiers');
assert.match(parseInline('Module Pool SAPMZSCREEN_F## 열기'), /data-doc="screen-program-structure"/, 'standalone SAPMZSCREEN_F## links to Screen Program structure');
assert.equal(parseInline('Field Symbol <fs_row> & <script>x</script>'), 'Field Symbol &lt;fs_row&gt; &amp; &lt;script&gt;x&lt;/script&gt;', 'unknown angle-bracket syntax and raw script tags are escaped');
assert.equal(parseInline('<strong>굵게</strong><br><mark class="declaration-modifier">TABLE OF</mark>'), '<strong>굵게</strong><br><mark class="declaration-modifier">TABLE OF</mark>', 'whitelisted inline HTML stays intact');
for (const target of Object.values(compoundTargets)) {
  const sources = computeBacklinks(target).map(doc => doc.id);
  assert.ok(sources.includes('test-nested-links'), `${target}: nested visible links must have backlinks`);
  assert.ok(sources.includes('test-title-links'), `${target}: block titles must have backlinks`);
  assert.ok(!sources.includes('test-non-links'), `${target}: escaped content and metadata must not have backlinks`);
}
assert.ok(computeBacklinks('bc430-01').some(doc => doc.id === 'sap-tcode-reference'));
const callsAfterIndex = context.api.parseCalls();
for (const id of Object.keys(context.window.WIKI_DOCS)) computeBacklinks(id);
assert.equal(context.api.parseCalls(), callsAfterIndex, 'changing target documents must reuse the backlink index');
assert.ok(computeBacklinks('sap-tcode-reference').every(doc => doc.track !== 'ui5'));
const aliasOwners = new Map();
for (const doc of Object.values(context.window.WIKI_DOCS).filter(doc => doc.track !== 'ui5')) {
  for (const alias of [doc.title, ...(doc.aliases || [])]) {
    const key = alias.trim().toLowerCase();
    assert.ok(!aliasOwners.has(key) || aliasOwners.get(key) === doc.id, `${alias}: conflicting link destinations`);
    aliasOwners.set(key, doc.id);
  }
  for (const match of JSON.stringify(doc).matchAll(/\[\[([a-z0-9-]+)(?:\|[^\]]+)?\]\]/g)) {
    assert.ok(context.window.WIKI_DOCS[match[1]], `${doc.id}: missing ${match[1]}`);
  }
}
console.log('PASS: whole-term automatic/manual/code links, self-link exclusion, rendered backlinks, unambiguous destinations, cached index');
