const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = name => fs.readFileSync(name, 'utf8');
const flush = () => new Promise(resolve => setImmediate(resolve));

function element() {
  const classes = new Set();
  return {
    events: {}, isConnected: true, innerHTML: '', textContent: '',
    classList: { add: key => classes.add(key), remove: key => classes.delete(key), contains: key => classes.has(key) },
    addEventListener(type, fn) { this.events[type] = fn; },
    querySelector() { return null; }
  };
}
const host = element(), sidebar = element(), shell = element();
let results, status, form, reset;
Object.defineProperty(host, 'innerHTML', {
  get() { return this.html; },
  set(html) {
    this.html = html;
    if (results) results.isConnected = false;
    if (!html.includes('planner-log-filters')) return;
    results = element(); status = element(); form = element(); reset = element();
    form.reset = () => { form.elements = { days: { value: '30' }, result: { value: 'all' }, added: { value: 'all' }, phrase: { value: '' } }; };
    form.reset();
    form.querySelector = selector => selector === '[data-log-reset]' ? reset : null;
    this.querySelector = selector => ({
      '.planner-log-filters': form, '.planner-log-results': results, '.planner-log-status': status
    })[selector] || null;
  }
});
const calls = [];
let title = '';
const window = {
  location: { hash: '#admin/planner-searches' }, addEventListener() {},
  CodeWikiApp: { setPageTitle(next) { title = next; } },
  CodeWikiAuth: {
    getSessionToken: () => 'mock-admin',
    getSupabaseClient: () => ({ rpc: (name, args) => new Promise(resolve => calls.push({ name, args, resolve })) })
  }
};
const document = { getElementById: id => ({ adminMembersPage: host, openAdminPlannerSearchesBtn: sidebar, appShell: shell })[id] };
const ctx = { window, document, AbortController, setTimeout, clearTimeout };
for (const script of ['learning-tools', 'admin-planner-searches', 'admin-members']) {
  vm.runInNewContext(read(`js/${script}.js`), ctx);
}
const api = window.CodeWikiAdminMembers;
const row = (query, match_count, added_count) => ({ query, match_count, added_count, created_at: '2026-12-15T17:30:05Z' });
const empty = { total: 0, matched: 0, unmatched: 0, added: 0, rows: [] };
const submit = () => form.events.submit({ preventDefault() {} });

(async () => {
  const index = read('index.html');
  assert.match(index, /js\/admin-planner-searches\.js[\s\S]*js\/admin-members\.js/);
  assert.match(read('js/auth.js'), /href="#admin\/planner-searches" id="openAdminPlannerSearchesBtn"/);
  api.setUser({ role: 'student', id: 'student' });
  assert.equal(calls.length, 0);
  api.setUser({ role: 'admin', id: 'admin' });
  assert.equal(title, '코드플래너 검색');
  assert.ok(sidebar.classList.contains('active'));
  assert.doesNotMatch(host.innerHTML, /membersPresence/);
  const first = calls.shift();
  assert.equal(first.name, 'cw_admin_planner_searches');
  assert.deepEqual({ ...first.args }, { p_token: 'mock-admin', p_days: 30, p_result: 'all', p_added: 'all', p_query: '', p_limit: 50, p_offset: 0 });
  assert.match(status.textContent, /불러오는 중/);
  const rows = [row('<img onerror="alert()">', 0, 0), row('라디오 버튼', 2, 1), ...Array(48).fill(row('조건', 1, 0))];
  first.resolve({ data: { total: 51, matched: 50, unmatched: 1, added: 1, rows } });
  await flush();
  assert.match(results.innerHTML, /&lt;img/);
  assert.doesNotMatch(results.innerHTML, /<img/);
  assert.match(results.innerHTML, /실패[\s\S]*미추가[\s\S]*라디오 버튼[\s\S]*성공[\s\S]*추가<\/span> 1개/);
  assert.match(results.innerHTML, /미추가 50건/);
  assert.match(results.innerHTML, /02:30:05/);
  assert.match(results.innerHTML, /data-log-offset="50"/);
  results.events.click({ target: { closest: () => ({ dataset: { logOffset: '50' } }) } });
  const older = calls.shift();
  assert.equal(older.args.p_offset, 50);

  form.elements.days.value = '7'; form.elements.result.value = 'unmatched'; form.elements.added.value = 'no';
  form.elements.phrase.value = '  입력 조건  ';
  form.events.change({ target: { tagName: 'SELECT' } });
  const newer = calls.shift();
  assert.deepEqual({ ...newer.args }, { ...first.args, p_days: 7, p_result: 'unmatched', p_added: 'no', p_query: '입력 조건' });
  newer.resolve({ data: empty }); await flush();
  older.resolve({ data: { total: 51, matched: 50, unmatched: 1, added: 1, rows: [row('stale', 1, 0)] } }); await flush();
  assert.match(results.innerHTML, /검색 기록이 없습니다/);
  assert.doesNotMatch(results.innerHTML, /stale/);

  reset.events.click();
  const refreshed = calls.shift();
  assert.deepEqual({ ...refreshed.args }, { ...first.args });
  refreshed.resolve({ error: { code: 'PGRST202', message: 'private server detail' } }); await flush();
  assert.match(status.textContent, /아직 서버에 적용/);
  assert.doesNotMatch(status.textContent, /private/);
  assert.equal(results.innerHTML, '');
  submit();
  calls.shift().resolve({ error: { code: '42501' } }); await flush();
  assert.match(status.textContent, /관리자 계정/);
  submit();
  api.setUser(null);
  calls.shift().resolve({ data: { total: 1, matched: 1, unmatched: 0, added: 0, rows: [row('late', 1, 0)] } }); await flush();
  assert.equal(host.innerHTML, '');
  assert.equal(results.innerHTML, '');
  assert.equal(calls.length, 0);
  console.log('PASS: admin planner search route, permissions, KST, escaped text, outcomes, filters, paging, stale requests and logout');
})().catch(error => { console.error(error); process.exitCode = 1; });
