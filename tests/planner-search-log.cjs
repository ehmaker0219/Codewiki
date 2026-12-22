// Real planner renderer + match engine, with in-memory checklist, session and RPC.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');
const load = name => fs.readFileSync('js/' + name + '.js', 'utf8');
for (const file of ['index.html', 'planner.html']) {
  assert.match(fs.readFileSync(file, 'utf8'), /js\/search-privacy\.js[\s\S]*js\/planner-search-log\.js[\s\S]*js\/planner\.js/);
}
const student = { id: 'student-a', status: 'approved', role: 'student' };
const calls = [], items = [], timers = [], personal = [];
let token = 'session-a', offline = false, program = 'screen';
const client = {
  async rpc(name, args) {
    assert.equal(name, 'cw_log_planner_search');
    calls.push(args);
    if (offline) throw Error('offline');
    return { data: { ok: true } };
  }
};
const window = {
  crypto: webcrypto, addEventListener() {},
  CodeWikiExamChecklist: {
    plan: () => ({ title: 'private title', items, program }),
    taskID: (topic, key) => topic + key,
    addText(value) { personal.push(value); return true; },
    addGoals(choices) {
      const added = [];
      for (const {id, label} of choices) {
        if (items.some(i => i.topic === id)) continue;
        items.push({ topic: id, text: label, tasks: [], index: items.length });
        added.push(id);
      }
      return added;
    }
  }
};
const ctx = vm.createContext({
  window, document: { querySelector: () => null },
  setTimeout: fn => timers.push(fn), clearTimeout() {}
});
for (const name of ['data', 'class-notes', 'exam-reviews', 'lesson-days', 'decision-tree-data',
  'selection-tree-data', 'learning-tools', 'exam-workflows', 'planner-topics', 'planner-wiki-sync',
  'exam-guidance', 'search-privacy', 'planner-search-log', 'planner']) vm.runInContext(load(name), ctx);
const slot = {
  querySelectorAll: () => [], querySelector: () => ({ focus() {} }),
  contains: e => !!e, getBoundingClientRect: () => ({top: 70})
};
const planner = window.CodeWikiPlanner;
const type = value => slot.oninput({ target: { classList: { contains: c => c === 'dp-search-input' }, value } });
const click = dataset => slot.onclick({ target: { closest: () => ({dataset}) } });
const submit = () => click({ action: 'find' });
const last = () => calls.at(-1);
const pause = () => new Promise(resolve => setImmediate(resolve));

(async () => {
  planner.mountStandalone(slot, student, client, () => token);
  assert.doesNotMatch(slot.innerHTML, /cpSearchNotice|검색어.*30일/);
  const task = '  JOIN  결과를 확인하기  ';
  type(task);
  slot.onsubmit({ target: { classList: { contains: c => c === 'dp-search' } }, preventDefault() {} });
  assert.deepEqual(personal, [task]);
  assert.equal(calls.length, 0, 'Enter adds the original text locally even for a matching query');
  assert.doesNotMatch(slot.innerHTML, /JOIN  결과를 확인하기/);
  type('   '); submit();
  type('입력 중');
  type('결과없는검색어xyz');
  assert.equal(calls.length, 0, 'neither typing nor empty requests send drafts');
  submit(); submit();
  await click({action: 'browse'});
  assert.equal(calls.length, 1);
  assert.equal(last().p_match_count, 0);
  assert.equal(last().p_added_count, 0);
  assert.equal(last().p_query, '결과없는검색어xyz');
  await click({addTopic: 'screen-fields'});
  assert.equal(calls.length, 1, 'independent browsing does not count as a result');
  assert.match(slot.innerHTML, /data-action="close-catalog"/);
  await click({action: 'close-catalog'});
  assert.match(slot.innerHTML, /dp-search-input/);

  const query = '스크린 만들고 탭 2개 PAI로 전환하고 취소 시 확인 팝업';
  type(query);
  submit();
  const preview = last();
  assert.equal(preview.p_query, query);
  assert.equal(preview.p_match_count, Math.min(8, window.CodeWikiExamGuidance.matchAll(query, program).length));
  assert.equal(preview.p_added_count, 0);
  await click({addTopic: 'screen-tabs-pai'});
  assert.equal(last().p_search_id, preview.p_search_id);
  assert.equal(last().p_added_count, 1, 'adding from the landing page updates the same search');
  await click({addTopic: 'screen-confirm'});
  assert.equal(last().p_added_count, 2);
  if (preview.p_match_count > 2) await click({action: 'add-all'});
  assert.equal(last().p_added_count, preview.p_match_count);
  assert.equal(last().p_search_id, preview.p_search_id);
  await click({ action: 'clear-query' });
  type(query); submit();
  assert.notEqual(last().p_search_id, preview.p_search_id);
  assert.equal(last().p_added_count, 0, 'an existing checklist item is not a new addition');
  assert.deepEqual(Object.keys(last()).sort(), ['p_added_count','p_match_count','p_query','p_search_id','p_token']);
  assert.equal(last().p_token, token);
  assert.doesNotMatch(JSON.stringify(calls), /private title|student-a/);

  type('팝업 user@example.org 010-1234-5678 00000000-aaaa-bbbb-cccc-000000000000'); submit();
  assert.match(last().p_query, /^팝업 \[가림\] \[가림\] \[가림\]$/);
  for (const text of ['검색 password=example', 'password example', '{"password":"example"}',
    '토큰 example', 'sk-abcdefgh123456', '가'.repeat(2100)]) {
    type(text); submit();
    assert.equal(last().p_query, '[가림]');
  }
  type('가'.repeat(310)); submit();
  assert.equal(last().p_query.length, 300);

  const log = window.CodeWikiPlannerSearchLog;
  const results = Array.from({length: 15}, (_, i) => ({id: 'private-result-' + i}));
  const record = (...added) => log.record('정렬 user@example.org', results, added);
  log.reset();
  record();
  const broad = last();
  assert.equal(broad.p_match_count, 8);
  assert.equal(broad.p_added_count, 0);
  record(results[8].id, results[14].id, results[8].id, 'unrelated');
  assert.equal(last().p_added_count, 2, 'count unique additions from anywhere in the result list');
  assert.equal(last().p_search_id, broad.p_search_id);
  offline = true;
  record(...results.slice(0, 10).map(t => t.id));
  await pause();
  const capped = last();
  assert.equal(capped.p_match_count, 8);
  assert.equal(capped.p_added_count, 8);
  assert.equal(capped.p_query, '정렬 [가림]');
  assert.doesNotMatch(JSON.stringify(capped), /private-result|example\.org/);
  const sent = calls.length;
  record(results[11].id);
  assert.equal(calls.length, sent, 'no duplicate payload after both counts reach the RPC limit');
  assert.equal(timers.length, 1);
  offline = false;
  timers.shift()(); await pause();
  assert.deepEqual(last(), capped, 'retry keeps the same capped counts, masked query and search ID');
  log.reset();

  const before = calls.length;
  type('계정 변경 전'); token = 'session-b'; submit();
  planner.unmountStandalone();
  planner.mountStandalone(slot, {id: 'admin', role: 'admin'}, client, () => token);
  assert.doesNotMatch(slot.innerHTML, /계정 변경 전|검색어.*30일/);
  type('관리자'); submit();
  assert.equal(calls.length, before, 'admin and stale sessions are excluded');
  planner.unmountStandalone();

  window.CodeWikiAuth = {
    getSupabaseClient: () => client, getSessionToken: () => token, isAdminPreviewMode: () => false
  };
  planner.setUser({ ...student, id: 'student-b' });
  program = 'report';
  planner.mount(slot);
  offline = true;
  type('Exclude Ranges'); await click({action:'add-all'});
  await pause();
  assert.equal(last().p_token, token);
  assert.equal(last().p_added_count, 1, 'a logging failure does not block checklist creation');
  assert.equal(timers.length, 1);
  const failed = last();
  offline = false;
  timers.shift()(); await pause();
  assert.equal(last().p_search_id, failed.p_search_id, 'one retry with the same ID');
  offline = true;
  type('연결끊김'); submit(); await pause();
  planner.setUser(null);
  const atLogout = calls.length;
  timers.shift()(); await pause();
  assert.equal(calls.length, atLogout, 'pending retries do not survive logout');
  console.log('PASS: CodePlanner search submission, result attribution beyond eight, redaction, retry and session boundaries');
})().catch(error => { console.error(error); process.exitCode = 1; });
