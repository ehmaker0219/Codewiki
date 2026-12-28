const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

// Run the learning data and search modules in the order each entry point uses.
// The standalone page builds its own index. The wiki already has one.
const modules = new Set(['data', 'class-notes', 'exam-reviews', 'error-guide', 'lesson-days',
  'textbook', 'example-notes', 'learning-tools', 'table-build-tree', 'decision-tree-data',
  'decision-tree', 'selection-tree-data', 'selection-tree', 'exam-workflows', 'planner-topics',
  'planner-wiki-sync', 'planner-actions', 'planner-wiki-index', 'exam-guidance',
  'report-map-data', 'screen-map-data', 'planner-concepts']);

function load(page, { legacy = false, fixtures = false } = {}) {
  const html = fs.readFileSync(page, 'utf8');
  const names = Array.from(html.matchAll(/<script\b[^>]*\ssrc=["']js\/([\w-]+)\.js(?:\?[^"']*)?["']/g), m => m[1]);
  for (const name of ['planner-actions', 'planner-wiki-index', 'exam-guidance']) {
    assert.equal(names.filter(n => n === name).length, 1, page + ' loads ' + name + ' once');
    if (name !== 'exam-guidance') assert.ok(names.indexOf(name) < names.indexOf('exam-guidance'), page + ' ' + name);
  }
  const locked = new Set();
  const window = {
    CODEWIKI_PLANNER_STANDALONE: page === 'planner.html',
    CodeWikiTelemetry: { isProgramReviewEnabled: id => !locked.has(id) }
  };
  const context = vm.createContext({ window });
  let index;
  for (const name of names) {
    if (!modules.has(name) || legacy && ['planner-actions', 'planner-wiki-index'].includes(name)) continue;
    if (name === 'exam-guidance') {
      if (fixtures) addFixtures(window.WIKI_DOCS);
      index = window.CodeWikiLearning.indexDocuments(Object.values(window.WIKI_DOCS));
      if (page === 'index.html') window.CodeWikiApp = { getSearchIndex: () => index };
    }
    const file = 'js/' + name + '.js';
    vm.runInContext(fs.readFileSync(file, 'utf8'), context, { filename: file });
  }
  return { window, index, locked, guide: window.CodeWikiExamGuidance };
}

function addFixtures(docs) {
  docs['related-lesson'] = {
    id: 'related-lesson', title: '연관 검색 확인', track: 'abap',
    sections: Array.from({length: 14}, (_, i) => ({
      title: 'RelatedProbe ' + i, tab: 'tab' + i,
      blocks: [{ type: 'text', text: '한 문서 안에 여러 절이 있습니다.' }]
    }))
  };
  docs['related-lesson'].sections.push({
    title: 'RT_PROBE_MARKER 계산', blocks: [{type: 'text', text: '계산 예제'}]
  });
  // The same marker exists only in Report code and only in a Screen table cell.
  docs['bc405-probe'] = {
    id: 'bc405-probe', track: 'abap', title: 'ProbeReportNotes', aliases: ['ProbeReportAlias'],
    tcodes: ['ZPROBETCODE'], sections: [{
      title: 'ProbeInput', tab: 'l1', aliases: ['ProbeSectionAlias'],
      blocks: [{ type: 'code', code: 'DATA zz_probe_marker TYPE i.',
        example: { requirements: 'ProbeRequirement' } }]
    }]
  };
  docs['bc410-probe'] = {
    id: 'bc410-probe', track: 'abap', title: 'ProbeScreenNotes', sections: [{
      title: 'ProbeLayout', tab: 'l2',
      blocks: [{ type: 'table', headers: ['Name', 'Value'], rows: [['Field', 'zz_probe_marker']] }]
    }]
  };
}

const ids = tasks => Array.from(tasks, t => t.id);
const primary = load('index.html');
const legacy = load('index.html', { legacy: true }).guide;
const fallback = load('planner.html');
const { guide, index, window, locked } = primary;
for (const topic of guide.wikiSync.topics.filter(t => t.docId === 'bc405-05')) {
  const {docId, tab} = topic.links[0];
  const section = window.WIKI_DOCS[docId].sections.find(s => s.tab === tab);
  const practice = section.blocks.findIndex(b => b.type === 'practice');
  for (const {action} of Object.values(topic.wikiSteps)) {
    const target = window.CodeWikiLearning.resolveLinkTarget(index, docId, action, {tabId: tab});
    assert.equal(target?.tabId, tab, action);
    assert.equal(target?.blockIndex, practice, action);
  }
}
assert.ok(index.some(({doc}) => doc.isDailyLesson) && index.some(({doc}) => doc.id === 'abap-textbook'));
assert.ok(index.every(({doc}) => doc.track !== 'ui5'));

for (const app of [primary, fallback]) {
  const g = app.guide;
  for (const mode of ['report', 'screen']) {
    assert.ok(g.suggest('버튼 비교', mode).reading.some(r => r.link.docId === 'screen-elements' && r.link.tab === 'pushbutton'));
    // Existing checklist IDs depend on the section title, even when new symptoms are added.
    const id = 'ref-abap-error-guide-1q33zow';
    const saved = { text: 'ALV Button 오류', topic: id, planner: true, done: false,
      completed: { [id]: ['apply'] }, extra: [{ key: 'extra-1', text: 'Breakpoint 확인' }] };
    const { topic } = g.resolve(saved, mode);
    assert.equal(topic?.id, id);
    assert.deepEqual(Array.from(g.work(saved, topic).tasks, t => [t.key, t.done]), [['apply', true], ['extra-1', false]]);
    const { docId, sectionId } = topic.links[0];
    for (const query of ['ALV Button 오류', 'ALV Context Menu 안 보임']) {
      assert.ok(g.suggest(query, mode).reading.some(r => r.link.docId === docId && r.link.sectionId === sectionId), query);
    }
  }
  assert.ok(g.suggest('ZBC405_PROCESS', 'report').reading.some(r => r.link.docId === 'sap-gui-programs' && r.link.tab === 'zbc405'));
  // A saved task and the source document retain their original identities.
  // Only the visible task, its hint and related queries use generic wording.
  const variable = g.byId.get('ref-abap-error-guide-1glwo1f');
  assert.ok(variable, 'the saved unknown-field task must still resolve');
  const saved = { text: '변수 이름', topic: variable.id, planner: true, completed: { [variable.id]: ['apply'] } };
  assert.equal(g.resolve(saved, 'report').topic, variable);
  const [check] = g.work(saved, variable).tasks;
  assert.ok(check.done);
  assert.match(variable.displayLabel, /변수 이름/);
  assert.doesNotMatch(JSON.stringify([variable.label, variable.displayLabel, variable.keywords,
    variable.groups[0].title, check, g.taskHint(variable, check, variable.wikiStage)]), /GV_CARRID/i);
  const [source] = variable.links;
  assert.match(source.term, /GV_CARRID/);
  const point = app.window.CodeWikiLearning.resolveLinkTarget(app.index, source.docId, source.term,
    { sectionId: source.sectionId, tabId: source.tab });
  assert.equal(point?.sectionId, source.sectionId);
  for (const scope of ['report', 'screen']) {
    for (const query of ['변수 이름', 'GV_CARRID', 'is unknown']) {
      const result = g.suggest(query, scope);
      assert.ok(result.tasks.includes(variable), scope + ' ' + query);
      assert.ok(result.reading.some(r => r.link.docId === source.docId && r.link.term === source.term));
      assert.doesNotMatch(result.related.join(' '), /GV_CARRID/i);
    }
  }
  // Header Line and other shared topics can follow the two Report actions.
  const line = g.suggest('line', 'report').tasks.slice(0, 2);
  assert.match(line[0].label, /구분선/);
  assert.match(line[1].label, /같은 줄/);
  assert.equal(g.suggest('ULINE', 'report').tasks[0].id, line[0].id);
  assert.equal(g.suggest('같은 줄', 'report').tasks[0].id, line[1].id);
  const reportLines = new Set(ids(line));
  for (const query of ['line', 'ULINE', '같은 줄']) {
    assert.ok(!g.suggest(query, 'screen').tasks.some(t => reportLines.has(t.id)), query);
  }
  for (const query of ['Header Line', 'LIKE LINE OF']) {
    assert.ok(!g.suggest(query, 'report').tasks.some(t => reportLines.has(t.id)), query);
  }
  for (const [query, scope, id, syntax] of [
    ['SORT', 'report', 'sort', /SORT .* BY /],
    ['sort', 'screen', 'sort', /SORT .* BY /],
    ['SET CURSOR FIELD', 'screen', 'set-cursor', /SET CURSOR FIELD/],
    ['LOWER CASE', 'report', 'lower-case', /LOWER CASE/],
    ['AS CHECKBOX', 'report', 'checkbox', /AS CHECKBOX/]
  ]) {
    const topic = g.suggest(query, scope).tasks[0];
    assert.equal(topic?.id, 'action-' + id, query);
    assert.equal(g.byId.get(topic.id), topic, query);
    const task = g.work({ planner: true }, topic).tasks[0];
    const hint = g.taskHint(topic, task, topic.wikiStage);
    assert.ok(hint.where && hint.instruction, query);
    assert.match(hint.syntax, syntax, query);
    if (topic.scope === 'report') assert.ok(!g.suggest(query, 'screen').tasks.includes(topic), query);
    if (topic.scope === 'screen') {
      assert.ok(topic.dynpro, query);
      assert.equal(g.suggest(query, 'report').tasks[0], topic, query);
    }
  }
  assert.equal(g.suggest('para', 'report').tasks[0].id, 'parameter');
  // Use the real wiki index too. A substring in a heading is still readable,
  // but doesn't turn 거리 into a request for unit conversion or IF into MODIFY.
  const fragment = g.suggest('리', 'report');
  assert.ok(fragment.reading.length && fragment.related.length);
  assert.ok(!fragment.tasks.some(t => t.id === 'api' || t.id === 'collect'));
  assert.equal(g.suggest('리포', 'report').tasks[0].id, 'report-start');
  assert.equal(g.suggest('표', 'report').tasks[0].id, 'salv');
  assert.ok(g.suggest('줄', 'report').tasks.includes(line[1]));
  assert.equal(g.suggest('탭', 'screen').tasks[0].id, 'screen-tabs');
  const condition = g.suggest('IF', 'report');
  assert.equal(condition.tasks[0].id, 'condition');
  assert.ok(!condition.tasks.some(t => /MODIF/i.test(t.links[0].term)));
  assert.ok(condition.reading.some(r => /MODIFY/i.test(r.link.term)));
  for (const id of ['no-intervals', 'single-option', 'collect']) {
    const topic = g.byId.get(id);
    assert.equal(g.suggest(topic.displayLabel || topic.label, 'report').tasks[0].id, id);
  }
  for (const query of ['Screen 생성', 'CALL SCREEN', 'PBO', 'PAI', 'ALV Grid', 'SET SCREEN', 'Tabstrip', 'Screen Program', 'Module Pool']) {
    const result = g.suggest(query, 'report');
    assert.ok(!result.tasks.some(t => t.id === 'screen-start' || t.scope === 'screen' && !t.dynpro), query);
    assert.ok(!result.reading.some(r => r.stageId === 'setup' || /Screen Program 생성 절차/.test(r.link.term)), query);
  }
  for (const [query, action] of [['Screen 생성', 'screen-report'], ['CALL SCREEN', 'screen-report'],
    ['Screen 100', 'screen-report'], ['Screen 0100 만들기', 'screen-report'], ['200번 화면', 'screen-report'],
    ['ALV', 'screen-grid'], ['Screen 0100에 ALV Grid 표시', 'screen-grid'], ['SALV', 'salv'],
    ['ALV Grid', 'screen-grid'], ['SET SCREEN', 'action-set-screen'], ['ON INPUT', 'action-on-input']]) {
    assert.equal(g.suggest(query, 'report').tasks[0]?.id, action, query);
  }
  assert.ok(g.suggest('ALV', 'report').tasks.some(t => t.id === 'salv'));
  // One searchable procedure per Field Catalog section, with its own saved progress.
  for (const [query, request, title, steps] of [
    ['REF_FIELD', 'ALV 열 순서를 바꾸고 싶어요', /직접 만들기/, 3],
    ['LVC_FIELDCATALOG_MERGE', 'ALV 열 제목 바꾸기', /Global Structure/, 4],
    ['HOTSPOT_CLICK', 'ALV 셀 클릭', /HOTSPOT_CLICK/, 3]
  ]) {
    const {tasks: [topic], reading} = g.suggest(query, 'report');
    assert.equal(topic?.source, 'wiki-auto', query);
    assert.match(topic.displayLabel, title);
    assert.equal(g.suggest(request, 'report').tasks[0]?.id, topic.id, request);
    if (query === 'REF_FIELD') {
      for (const phrasing of ['ALV 열을 숨기고 싶어', 'ALV 칼럼을 숨기고 싶어']) {
        assert.equal(g.suggest(phrasing, 'report').tasks[0]?.id, topic.id, phrasing);
      }
    }
    const [link] = topic.links;
    assert.equal(link.docId, 'bc405-04');
    assert.equal(link.tab, 'l4');
    assert.ok(reading.some(r => r.link.docId === link.docId && r.link.term === link.term), query);
    const saved = {planner: true, text: query, topic: topic.id, completed: {[topic.id]: ['s1']}};
    const checks = g.work(saved, g.resolve(saved, 'report').topic).tasks;
    assert.equal(checks.length, steps);
    assert.deepEqual(Array.from(checks.filter(t => t.done), t => t.key), ['s1']);
    assert.equal(topic.wikiPlacement[checks.at(-1).key].stage, 13, 'Grid setup runs in PBO');
  }
  for (const [label, count, queries] of [
    ['SUBMIT', 3, ['SUBMIT', '다른 Report를 호출하고 싶어', 'VIA SELECTION-SCREEN', 'AND RETURN']],
    ['ABAP Memory', 4, ['ABAP Memory', 'EXPORT TO MEMORY ID', 'IMPORT FROM MEMORY ID']],
    ['SHDB', 3, ['SHDB', 'New Recording', 'BDC 녹화']],
    ['BDCDATA', 4, ['CALL TRANSACTION', 'BDC_OKCODE', 'BDCDATA', 'T-Code 호출']]
  ]) {
    for (const query of queries) {
      const {tasks: [topic], reading} = g.suggest(query, 'report');
      assert.equal(topic?.docId, 'bc405-08', query);
      assert.ok(topic.displayLabel.startsWith(label), query);
      assert.equal(g.work({}, topic).tasks.length, count, query);
      assert.ok(reading.some(r => r.link.docId === topic.docId && r.link.tab === 'l1' && r.link.term === topic.links[0].term), query);
      assert.ok(!g.suggest(query, 'screen').tasks.includes(topic), query);
    }
  }
  for (const scope of ['report', 'screen']) {
    // DB inserts and Internal Table inserts are distinct actions.
    const insert = g.suggest('DB INSERT', scope).tasks[0];
    assert.equal(insert?.docId, 'bc414-01');
    assert.equal(insert.links[0].tab, 'l1');
    assert.equal(g.work({}, insert).tasks.length, 3);
    assert.match(insert.wikiSteps.s2.code, /ACCEPTING DUPLICATE KEYS/);
    assert.ok(g.wikiSync.branches.some(branch => branch.topic === insert ||
      branch.label === 'BC414' && branch.children.some(child => child.topic === insert)));
    for (const phrase of ['INSERT FROM TABLE', 'ACCEPTING DUPLICATE KEYS', 'DB Table에 여러 행 추가']) {
      assert.equal(g.suggest(phrase, scope).tasks[0], insert, scope + ' ' + phrase);
    }
    for (const [phrase, start, code] of [['DB UPDATE', 'UPDATE', /UPDATE zcarrier_##/], ['DB MODIFY', 'MODIFY', /MODIFY zcarrier_##/],
      ['DB DELETE', 'DELETE', /DELETE FROM zcarrier_##/]]) {
      const topic = g.suggest(phrase, scope).tasks[0];
      assert.equal(topic?.docId, 'bc414-01', scope + ' ' + phrase);
      assert.ok((topic.displayLabel || topic.label).startsWith(start), phrase);
      assert.equal(g.work({}, topic).tasks.length, 3);
      assert.match(topic.wikiSteps.s2.code, code);
    }
    assert.equal(g.suggest('INSERT INTO TABLE', scope).tasks[0].id, 'action-insert');
    for (const [tab, length, phrases] of [
      ['l1', 6, ['DOUBLE_CLICK', '더블클릭', 'Event Handler']],
      ['l2', 17, ['List에 Button을 넣고 싶어', '리스트 안에 버튼 넣기', '행마다 상세 버튼', 'ALV Grid 안에 버튼 넣기',
        '버튼을 List에 넣기', 'BUTTON_CLICK', 'LVC_T_STYL', 'ITAB_BTN', 'STYLEFNAME', 'Invoice Detail',
        'SET HANDLER lcl_event_handler=>on_button_click FOR go_alv.']],
      ['l3', 7, ['Toolbar에 Button 추가', 'ALV 상단에 버튼', 'List 상단에 Button 추가', '툴바에 버튼', 'MT_TOOLBAR', 'E_UCOMM',
        'SET HANDLER on_toolbar', 'SET HANDELR에 lcl_event_handler=>on_usercommand for go_alv.']],
      ['l4', 5, ['Context Menu 추가', 'ALV 우클릭', '마우스 오른쪽 버튼', 'CL_CTMENU', 'LOAD_GUI_STATUS', 'CONTEXT_MENU_REQUEST',
        'SET HANDLER lcl_event_handler=>on_context_menu_request FOR go_alv_grid.']]
    ]) {
      for (const phrase of phrases) {
        const [topic] = g.suggest(phrase, scope).tasks;
        assert.equal(topic?.docId, 'bc405-05', scope + ' ' + phrase);
        assert.equal(topic.links[0].tab, tab, phrase);
        assert.equal(g.work({}, topic).tasks.length, length);
      }
    }
    assert.deepEqual(Array.from(g.suggest('ALV 버튼', scope).tasks.slice(0,2), t => t.links[0].tab), ['l2', 'l3']);
    const events = q => Array.from(g.suggest(q, scope).tasks.filter(t => t.docId === 'bc405-05'), t => t.links[0].tab).sort();
    assert.deepEqual(events('SET HANDLER'), ['l1','l2','l3','l4']);
    assert.deepEqual(events('C01 Include'), ['l1','l2','l3','l4']);
    assert.deepEqual(events('LCL_EVENT_HANDLER'), ['l1','l2','l3','l4']);
    const savedEntries = g.topicFor('action-for-all-entries', scope);
    const savedCheck = g.work({planner: true}, savedEntries).tasks[0];
    assert.equal(savedCheck.key, 'apply');
    const savedHint = g.taskHint(savedEntries, savedCheck, savedEntries.wikiStage);
    assert.match(savedHint.instruction, /비어 있지|초기값이 아닌|IS NOT INITIAL/i);
    assert.match(savedHint.syntax, /FOR ALL ENTRIES IN .*\s+WHERE /);
    for (const phrase of ['FOR ALL ENTRIES', 'FAE', '목록의 키로 조회', '반복 조회 줄이기']) {
      const results = g.suggest(phrase, scope);
      const [topic] = results.tasks;
      assert.equal(topic?.docId, 'bc405-07', scope + ' ' + phrase);
      assert.ok(!results.tasks.includes(savedEntries));
      assert.equal(topic.links[0].tab, 'l1');
      assert.equal(g.work({}, topic).tasks.length, 3);
    }
    assert.equal(g.suggest('DELETE ADJACENT DUPLICATES', scope).tasks[0].id, 'action-delete-adjacent');
    assert.ok(g.suggest('FOR ALL ENTRIES', scope).reading.some(r => r.link.docId === 'bc405-07' && r.link.tab === 'l1'));
    for (const method of ['GET_SELECTED_CELLS', 'GET_SELECTED_CELLS_ID', 'GET_SELECTED_ROWS', 'SET_TOOLBAR_INTERACTIVE']) {
      const result = g.suggest(method, scope);
      assert.ok(!result.tasks.some(t => t.id === 'select'));
      assert.ok(result.reading.some(r => r.link.docId === 'bc405-05' && r.link.term.includes('Grid Method')));
    }
    assert.deepEqual(events('SET HANDLER: lcl_event_handler=>on_toolbar FOR go_alv, lcl_event_handler=>on_button_click FOR go_alv.'), ['l2','l3']);
    for (const query of ['실행 버튼', '툴바 버튼 없애기', 'IT_TOOLBAR_EXCLUDING', 'NO_TOOLBAR']) {
      assert.ok(!g.suggest(query, scope).tasks.some(t => t.docId === 'bc405-05'), query);
    }
  }
  for (const query of ['go_container', 'go_alv_grid', 'INIT_CONTROL_PROCESSING', 'MY_CONTROL_AREA', 'CONTAINER_NAME', 'I_PARENT', 'I_STRUCTURE_NAME']) {
    assert.equal(g.suggest(query, 'report').tasks[0]?.id, 'screen-grid', query);
  }
  const f4 = g.suggest('F4IF_INT_TABLE_VALUE_REQUEST', 'report').tasks;
  for (const id of ['bc405-02','bc410-04']) assert.ok(f4.some(t => t.docId === id));
  assert.equal(g.suggest('SSCRFIELDS-UCOMM', 'report').tasks[0]?.docId, 'bc405-02');
  assert.equal(g.suggest('POV', 'screen').tasks[0]?.docId, 'bc410-04');
  assert.equal(g.resolve({text:'ALV'}, 'report').topic.id, 'salv', 'search priority must not alter saved tasks');
  for (const query of ['PBO', 'PAI', 'CALL SCREEN', 'Tabstrip']) {
    const result = g.suggest(query, 'report');
    assert.ok(result.reading.some(r => r.scope === 'screen' && /^bc410-/.test(r.link.docId)), query);
  }
  const tabs = g.suggest('탭', 'report').tasks;
  assert.equal(tabs[0].course, 'BC405');
  assert.ok(tabs.some(t => t.id === 'screen-tabs'));
  assert.ok(g.suggest('CALL SCREEN', 'screen').tasks.every(t => t.id !== 'screen-report'));
  for (const [query, scope] of [['Module Pool 만들기', 'report'], ['Module Pool Program', 'report'],
    ['Report Program 만들기', 'screen'], ['Selection Screen 만들기', 'screen']]) {
    assert.equal(g.suggest(query, scope).tasks.length, 0, query);
  }
  assert.equal(g.suggest('SAP Memory', 'report').tasks[0].id, 'action-memory-id');
  assert.ok(g.suggest('SCREEN-INPUT', 'screen').reading.some(r => r.link.docId === 'bc410-01'));
  assert.ok(g.suggest('SCREEN-INPUT', 'report').reading.some(r => r.link.docId === 'bc405-02'));

  const actions = app.window.CodeWikiPlannerActions;
  assert.equal(new Set(ids(actions)).size, actions.length, 'action IDs must be unique');
  for (const action of actions) {
    const topic = g.byId.get('action-' + action.id);
    assert.ok(topic?.links.length, action.id);
    assert.equal(topic.displayLabel, action.label, 'retain the searchable task name');
    const [task] = g.work({planner:true}, topic).tasks;
    const { title } = g.taskHint(topic, task, action.stage);
    assert.equal(title, action.title || action.label);
    assert.ok(title.length <= 32, title);
    for (const link of topic.links) {
      const point = app.window.CodeWikiLearning.resolveLinkTarget(app.index, link.docId, link.term,
        { tabId: link.tab, modeId: link.mode });
      assert.ok(point?.sectionId, action.id + ' → ' + link.term);
      if (link.tab) assert.equal(point.tabId, link.tab, action.id);
      if (link.mode) assert.equal(point.modeId, link.mode, action.id);
      assert.ok(g.documentLink(link).includes('data-doc="' + link.docId + '"'), action.id);
    }
  }
  for (const [query, scope, keyword] of [
    ['기준 필드별로 조회 결과 묶기', 'report', 'GROUP BY'],
    ['Internal Table 정렬하기', 'screen', 'SORT'],
    ['SAP Memory에서 입력 기본값 가져오기', 'report', 'Default 값'],
    ['SAP Memory에서 기본값 읽기', 'screen', 'Default 값']
  ]) {
    const [topic] = g.suggest(query, scope).tasks;
    assert.equal(topic.displayLabel, query);
    assert.ok(topic.hint.title.includes(keyword), topic.hint.title);
  }
}

// Searching can add actions without changing automatic classification or Enter.
for (const query of ['line', 'Header Line', '같은 줄', 'para', '라디오 버튼', 'Screen Program',
  ...window.CodeWikiPlannerActions.map(action => action.terms[0])]) {
  for (const scope of ['report', 'screen', 'all']) {
    const original = ids(legacy.matchAll(query, scope));
    guide.suggest(query, scope);
    assert.deepEqual(ids(guide.matchAll(query, scope)), original, query + ' / ' + scope);
    assert.equal(guide.resolve({ text: query, direct: true }, scope).topic, undefined, query);
  }
}

const review = window.WIKI_DOCS['basic-session-review'];
const reviewHit = () => guide.suggest(review.title, 'report').reading.find(r => r.link.docId === review.id);
const link = reviewHit()?.link;
assert.ok(link, 'an available review is searchable');
locked.add(review.id);
assert.equal(reviewHit(), undefined, 'a newly locked review disappears without rebuilding the index');
assert.equal(guide.documentLink(link), '');
assert.ok(!guide.suggest(review.title, 'report').tasks.some(t => t.links.some(l => l.docId === review.id)));
locked.delete(review.id);
assert.ok(reviewHit());

// A menu can be hidden after the learner has already opened the planner.
// Both direct actions and section/map hits must respect the same live flag.
const cursor = guide.byId.get('action-set-cursor');
const gui = guide.topics.find(t => t.course === 'BC410' && t.keywords.includes('GUI Title'));
const menu = ({docId, tab, mode}) => [docId, tab, mode].join('/');
const disabled = new Set([menu(cursor.links[0]), ...gui.links.map(menu), 'bc405-08/l1/', 'bc414-01/l1/']);
window.CodeWikiTelemetry.isMenuEnabled = (docId, tab, mode) => !disabled.has(menu({docId, tab, mode}));
for (const scope of ['report', 'screen']) {
  for (const query of ['SET CURSOR FIELD', 'GUI Title', 'SUBMIT', 'ACCEPTING DUPLICATE KEYS']) {
    const result = guide.suggest(query, scope);
    assert.ok(!result.tasks.includes(cursor) && !result.tasks.includes(gui), query);
    // A shared setup can still have other readable links. A locked lesson cannot be its only source.
    assert.ok(!result.tasks.some(t => t.links.length && t.links.every(link => disabled.has(menu(link)))), query);
    assert.ok(!result.reading.some(r => disabled.has(menu(r.link))), query);
    assert.ok(!window.CodeWikiPlannerConcepts.search(query, scope).some(r => disabled.has(menu(r.link))), query);
  }
}
disabled.clear();
assert.ok(guide.suggest('SET CURSOR FIELD', 'report').tasks.includes(cursor));
assert.ok(guide.suggest('GUI Title', 'report').tasks.includes(gui));

const fixture = load('index.html', { fixtures: true }).guide;
const sample = fixture.suggest('RT_PROBE', 'report');
assert.ok(sample.reading.some(r => r.link.term.includes('RT_PROBE_MARKER')));
assert.doesNotMatch([...sample.tasks.map(t => t.displayLabel), ...sample.related].join(' '), /RT_PROBE_MARKER/i);
const allRelated = fixture.suggest('relatedpro', 'report');
for (let i = 0; i < 14; i++) {
  assert.ok(allRelated.related.includes('RelatedProbe ' + i), 'partial name ' + i);
  assert.ok(allRelated.tasks.some(t => t.links[0].term === 'RelatedProbe ' + i));
  assert.ok(allRelated.reading.some(r => r.link.docId === 'related-lesson' && r.link.tab === 'tab' + i));
}
for (const [text, expected] of [
  ['line', ['ULINE', 'BEGIN OF LINE', 'Header Line']],
  ['para', ['PARAMETERS']], ['이진 탐색', ['BINARY SEARCH']],
  ['정렬', ['SORT']], ['소문자', ['LOWER CASE']]
]) {
  const result = guide.suggest(text, 'report');
  for (const word of expected) assert.ok(result.related.includes(word), text + ' → ' + word);
  assert.equal(new Set(result.related).size, result.related.length, 'duplicate search terms');
}
assert.ok(guide.suggest('이진 탐색', 'report').reading.some(x => x.link.docId === 'abap-sql-guide'));
for (const [q, id, scope = 'report'] of [
  ['데이터를 정렬하고 싶어요', 'action-sort'],
  ['Internal Table 정렬', 'action-sort'],
  ['소문자를 입력하고 싶어요', 'action-lower-case'],
  ['중복 행을 제거하고 싶어', 'action-delete-adjacent'],
  ['커서를 이동하고 싶어요', 'action-set-cursor', 'screen'],
  ['한 줄에 입력칸 두 개 배치', guide.suggest('같은 줄', 'report').tasks[0].id]
]) {
  const result = guide.suggest(q, scope);
  assert.equal(result.tasks[0]?.id, id, q);
  assert.ok(result.related.length && result.reading.length, q);
}
const sql = guide.suggest('SELECT SINGLE', 'report');
assert.ok(!sql.tasks.some(t => t.keywords.includes('CTS')), 'no false CTS match across word boundaries');
const variants = sql.tasks.filter(t => t.links[0].docId === 'abap-sql-guide' && t.links[0].term.includes('SELECT SINGLE vs'));
assert.deepEqual(Array.from(variants, t => t.links[0].mode).sort(), ['classic', 'new']);
assert.notEqual(variants[0].displayLabel, variants[1].displayLabel);
const removed = guide.suggest('Using ALV Functionality', 'report');
assert.ok(!removed.reading.some(t => t.link.docId === 'bc405-03' && t.link.term.includes('Using ALV Functionality')));
// A new textbook entry is searchable before its lesson becomes a checklist.
const pending = guide.suggest('Working with Cluster Tables', 'report');
assert.ok(pending.reading.some(t => t.link.docId === 'bc414-09' && t.link.tab === 'l1'));
assert.ok(!pending.tasks.some(t => t.links.some(l => l.docId === 'bc414-09')));
assert.ok(!pending.tasks.some(t => t.label.includes('준비 중')));
const syntax = guide.suggest('SELECT-OPTIONS 검사', 'report').reading.find(t =>
  t.link.docId === 'abap-useful-syntax' && t.link.term.startsWith('SELECT-OPTIONS 검사'));
assert.match(guide.documentLink(syntax.link), /data-doc-section="sec-\d+"/);
for (const {doc, entries} of index) {
  for (const entry of entries.filter(e => e.isSectionTitle && e.entryKind !== 'section-alias')) {
    const { sectionTitle, sectionId } = entry;
    const point = window.CodeWikiLearning.resolveLinkTarget(index, doc.id, window.CodeWikiLearning.plain(sectionTitle), {sectionId});
    assert.equal(point?.sectionId, sectionId, doc.id + ' ' + sectionTitle);
  }
}
for (const term of ['ProbeReportNotes', 'ProbeReportAlias', 'ZPROBETCODE', 'ProbeInput',
  'ProbeSectionAlias', 'ProbeRequirement']) {
  assert.ok(fixture.suggest(term, 'report').reading.some(r => r.link.docId === 'bc405-probe'), term);
  assert.ok(!fixture.suggest(term, 'screen').reading.some(r => r.link.docId === 'bc405-probe'), term);
}
for (const [scope, docId, tab] of [
  ['report', 'bc405-probe', 'l1'], ['report', 'bc410-probe', 'l2'], ['screen', 'bc410-probe', 'l2']
]) {
  const { tasks, reading } = fixture.suggest('ZZ_PROBE_MARKER', scope);
  assert.ok(reading.some(r => r.link.docId === docId), scope);
  if (scope === 'screen') {
    assert.ok(!reading.some(r => r.link.docId === 'bc405-probe'));
    assert.ok(!tasks.some(t => t.links.some(l => l.docId === 'bc405-probe')));
  }
  const topic = tasks.find(t => t.links.some(l => l.docId === docId && l.tab === tab));
  assert.ok(topic, scope + ' should include the matching section as a task');
  assert.equal(topic.dynpro, docId === 'bc410-probe');
  assert.doesNotMatch(JSON.stringify(topic), /zz_probe_marker/i, 'example content is searchable only');
  assert.equal(fixture.byId.get(topic.id), topic);
  const resolved = fixture.resolve({ text: topic.label, topic: topic.id }, scope).topic;
  assert.equal(resolved.id, topic.id);
  if (scope === 'report' && topic.dynpro) {
    assert.ok(resolved.groups.some(group => group.checks.callScreen));
    assert.ok(resolved.groups.every(group => !group.checks.pool && !group.checks.transaction));
  } else assert.equal(resolved, topic);
}
// Exercise the actual search renderer as well as the index. Opening another
// result must not turn the search into a new query or create a checklist item.
function exerciseCards(page) {
  const { window, guide } = load(page, {fixtures: true});
  window.addEventListener = () => {};
  const plan = { title: '연습', program: 'report', items: [] };
  window.CodeWikiExamChecklist = {
    taskID: (id, key) => id + ':' + key, plan: () => plan
  };
  const context = vm.createContext({window, document: {
    getElementById: () => null, querySelector: () => null
  }, setTimeout: () => 0});
  for (const name of ['alv-template', 'planner-alv', 'planner-quick-guide', 'planner']) {
    const file = 'js/' + name + '.js';
    vm.runInContext(fs.readFileSync(file, 'utf8'), context, {filename: file});
  }
  let copied;
  window.CodeWikiLearning.copyText = async raw => { copied = raw; return true; };
  const box = { innerHTML: '', querySelector: () => null, querySelectorAll: () => [] };
  const slot = {
    querySelector: selector => selector === '.dp-search-results' ? box : null,
    querySelectorAll: () => [], contains: () => true,
    set innerHTML(html) { box.innerHTML = html; }
  };
  window.CodeWikiPlanner.mountStandalone(slot, { id: 'local', status: 'approved', role: 'student' });
  const search = value => slot.oninput({ target: { value, classList: { contains: name => name === 'dp-search-input' } } });
  const click = dataset => slot.onclick({ target: { closest: s => s === 'button' ? { dataset } : null } });
  const active = () => {
    const parts = box.innerHTML.split('class="cp-quick" aria-label="작업 순서"');
    assert.equal(parts.length, 2, 'exactly one expanded card');
    const html = parts[1].split('</section>')[0];
    assert.match(html, /aria-expanded="true"[\s\S]*<ol>[\s\S]*cp-quick-number/);
    return html;
  };
  search('line');
  assert.match(active(), /구분선 그리기[\s\S]*REPORT 아래 선언부[\s\S]*SELECTION-SCREEN ULINE\./);
  click({copyStep: active().match(/data-copy-step="(\d+)"/)[1]});
  assert.equal(copied, 'SELECTION-SCREEN ULINE.');
  click({card: '1'});
  assert.match(active(), /같은 줄에 배치하기[\s\S]*BEGIN OF LINE[\s\S]*END OF LINE/);
  click({card: '1'});
  assert.doesNotMatch(box.innerHTML, /aria-expanded="true"/);

  window.CodeWikiFoundation = {plannerCode: id => '<span>' + id + '</span>'};
  search('fi');
  assert.match(active(), /코드 옆 열에 Domain의 Fixed Value 설명 표시하기[\s\S]*domain-report-top[\s\S]*data-add-topic="domain"/);
  click({action: 'compare-code'});
  assert.match(active(), /원래 코드로[\s\S]*domain-screen/);
  assert.doesNotMatch(box.innerHTML, /data-add-topic/);
  click({action: 'original-code'});
  const count = () => box.innerHTML.match(/data-card="/g).length;
  const initial = count();
  click({more: 'documents'});
  assert.equal(count(), initial + 6);
  const reading = box.innerHTML.split('cp-reading')[1].match(/data-card="(\d+)"/)[1];
  click({card: reading});
  assert.match(active(), /class="wiki-link"/);
  assert.doesNotMatch(active(), /data-add-topic/);
  click({more: 'tasks'});
  assert.ok(active().includes('data-card="' + reading + '"'));
  assert.doesNotMatch(box.innerHTML, /dp-match-card/);

  for (const [value, excerpt] of [['BAPI', 'BAPI Explorer'], ['F8', '실행'], ['CONVT_NO_NUMBER', '대입·계산']]) {
    search(value);
    assert.ok(active().includes(excerpt), value);
    assert.doesNotMatch(active(), /요 확인하기<svg/);
  }
  search('para');
  assert.match(active(), /PARAMETERS &lt;입력값&gt;/);
  search('nonexistent-query-xyz-987654');
  assert.match(box.innerHTML, /입력한 그대로/);
  assert.doesNotMatch(box.innerHTML, /class="cp-quick"/);
  search('');
  assert.match(box.innerHTML, /직접 찾기/);
  assert.deepEqual(plan.items, []);

  const quick = window.CodeWikiPlannerQuickGuide;
  for (const scope of ['report', 'screen']) {
    for (const topic of guide.topicsFor(scope)) {
      const preview = quick.fromTopic(topic, scope, window.CodeWikiPlanner.orderedTasks, topic.label);
      assert.ok(preview?.steps.length, scope + ' ' + topic.id);
      for (const step of preview.steps) {
        assert.ok(step.where && (step.instruction || step.syntax || step.snippet), topic.id);
      }
    }
  }
  const link = {docId: 'bc405-probe', sectionId: 'sec-1', label: 'ProbeReportNotes', tab: 'l1'};
  assert.equal(quick.fromReading({link}, 'report').steps.find(s => s.syntax).syntax, 'DATA zz_probe_marker TYPE i.');
  const daily = Object.values(window.WIKI_DOCS).find(d => d.isDailyLesson && d.sections?.[0]?.sourceDocId);
  const section = daily.sections[0];
  const mirrored = {link: {docId: daily.id, sectionId: 'sec-1', term: section.title}};
  assert.ok(quick.fromReading(mirrored, 'report'));
  window.CodeWikiTelemetry.isMenuEnabled = id => !['bc405-probe', section.sourceDocId].includes(id);
  assert.equal(quick.fromReading({link}, 'report'), null);
  assert.equal(quick.fromReading(mirrored, 'report'), null);
  assert.ok(!guide.suggest(section.title, 'report').reading.some(r => r.link.docId === daily.id && r.link.sectionId === 'sec-1'));
}
for (const page of ['index.html', 'planner.html']) exerciseCards(page);

console.log(`PASS: planner search across ${index.length} wiki documents, ${window.CodeWikiPlannerActions.length} action links, Program scopes, review locks and automatic classification`);
