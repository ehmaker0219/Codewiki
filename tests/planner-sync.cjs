const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { randomUUID, webcrypto } = require('node:crypto');

const source = name => fs.readFileSync('js/' + name + '.js', 'utf8');
const paperType = source('exam-checklist').match(/async function paperType\(file\) \{[\s\S]*?\n  \}/)[0];
const scripts = ['planner-resume', 'planner-sync-files', 'planner-sync'].map(source);
const pdf = name => ({id:randomUUID(), name, file:new Blob(['%PDF-', name], {type:'application/pdf'})});
const lists = (text, done = false) => ({active:0, lists:[{
  title:'과제 1', program:'report', draft:'초안', items:[{text, done}]
}]});
// Simulate JSONB's key reordering even for deeply nested values.
const jsonb = value => JSON.parse(JSON.stringify(value, (_, v) =>
  v && typeof v === 'object' && !Array.isArray(v) ?
    Object.fromEntries(Object.keys(v).sort().reverse().map(key => [key, v[key]])) : v));

function server() {
  const accounts = new Map(), sessions = new Map();
  function login(id) {
    if (!accounts.has(id)) accounts.set(id, {id, revision:0, state:null, chunks:new Map(), calls:[]});
    const token = randomUUID();
    sessions.set(token, accounts.get(id));
    return token;
  }
  async function rpc(name, args) {
    const account = sessions.get(args.p_token);
    if (!account) return {error:{code:'42501'}};
    const {revision, state, chunks, calls} = account;
    calls.push(name);
    const key = args.p_file + '/' + args.p_index;
    switch (name) {
      case 'cw_planner_read':
        return {data:args.p_known === revision ? {owner:account.id,revision} : {owner:account.id,revision, state:jsonb(state)}};
      case 'cw_planner_put_chunk':
        chunks.set(key, args.p_data);
        return {data:{ok:true}};
      case 'cw_planner_get_chunk':
        if (!state.files.some(f => f.id === args.p_file)) return {error:{code:'22023'}};
        return {data:{data:chunks.get(key)}};
      case 'cw_planner_save':
        if (args.p_expected !== revision) return {data:{ok:false, revision}};
        if (args.p_state.files.some(f => !chunks.has(f.id + '/0'))) return {error:{code:'22023'}};
        account.state = jsonb(args.p_state);
        return {data:{ok:true, revision:++account.revision}};
      default: throw Error('unknown RPC');
    }
  }
  return {login, rpc, accounts};
}

function device(cloud, id = 'student') {
  const owner = 'cw.exam.v1:' + id;
  const storage = new Map(), records = new Map(), timers = new Set();
  const localStorage = {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: key => storage.delete(key)
  };
  const window = {CodeWikiPlannerFiles:{
    async read(key) { return structuredClone(records.get(key) ?? {revision:null, files:[]}); },
    async write(key, expected, files) {
      if ((records.get(key)?.revision ?? null) !== expected) throw Object.assign(Error(), {code:'conflict'});
      const revision = randomUUID();
      records.set(key, {revision, files:structuredClone(files)});
      return revision;
    }
  }};
  const context = vm.createContext({
    window, localStorage, crypto:webcrypto, TextEncoder, Blob, atob, btoa, AbortSignal,
    setTimeout: handler => { timers.add(handler); return handler; },
    clearTimeout: handler => timers.delete(handler)
  });
  vm.runInContext(paperType + '\nwindow.CodeWikiExamChecklist = {paperType};', context);
  for (const script of scripts) vm.runInContext(script, context);
  const client = {rpc:cloud.rpc};
  const d = {
    client, token:cloud.login(id), changes:[], allow:true, records,
    lists:() => JSON.parse(localStorage.getItem(owner)),
    edit(value) { localStorage.setItem(owner, JSON.stringify(value)); d.sync?.schedule(); },
    async start() {
      d.sync = window.CodeWikiPlannerSync.create({
        owner, session:d.session, client, getToken:() => d.token, canImport:() => d.allow,
        status:state => { d.status = state; },
        validate:data => { if (!Array.isArray(data.lists) || !data.lists[data.active]) throw Error('bad list'); },
        changed:(snapshot, recovered) => d.changes.push({snapshot, recovered})
      });
      await d.sync.start();
    },
    async finish(refresh = false) {
      if (refresh) d.sync.schedule(true);
      for (let i = 0; i < 4 && d.sync.pending(); i++) await d.sync.flush();
      assert.ok(!d.sync.pending(), 'unexpected retries: ' + d.status);
      assert.equal(timers.size, 0);
    },
    async retry() {
      assert.equal(timers.size, 1);
      await [...timers][0]();
    }
  };
  d.session = window.CodeWikiPlannerResume.create(owner, () => assert.fail('storage failure'), () => d.sync?.schedule());
  return d;
}

(async () => {
  const cloud = server();
  const first = device(cloud), other = device(cloud);
  const account = cloud.accounts.get('student');
  const original = pdf('과제.pdf'), second = pdf('추가.pdf');
  const screen = {active:0, program:'report', query:'para', panel:{mode:'reader', pending:true}};
  const view = {page:3, zoom:1.75, panX:0.3, panY:0.5};
  first.edit(lists('선언'));
  await first.session.commit([original, second]);
  first.session.put('screen', screen);
  first.session.put('selected', original.id);
  first.session.put('view:' + original.id, view);
  await first.start();
  await first.finish();
  assert.equal(first.status, 'saved');
  assert.equal(account.revision, 1);
  assert.deepEqual(account.state.lists, lists('선언'));
  assert.equal(account.calls.filter(name => name === 'cw_planner_put_chunk').length, 2);

  await other.start();
  await other.finish();
  assert.deepEqual(other.lists(), first.lists());
  assert.deepEqual(structuredClone(other.session.get('screen')), screen);
  assert.equal(other.session.get('selected'), original.id);
  assert.deepEqual(structuredClone(other.session.get('view:' + original.id)), view);
  const restored = await other.session.read();
  assert.deepEqual(restored.files.map(f => f.name), [original.name, second.name]);
  assert.equal(await restored.files[0].file.text(), await original.file.text());
  assert.equal(account.revision, 1, 'a restore must not echo to the server');

  other.edit(lists('선언', true));
  other.session.put('view:' + original.id, {...view, page:4});
  await other.session.commit([], new Set([second.id]));
  await other.finish();
  await first.finish(true);
  assert.deepEqual(first.lists(), lists('선언', true));
  assert.equal(first.session.get('view:' + original.id).page, 4);
  assert.deepEqual((await first.session.read()).files.map(f => f.id), [original.id]);
  assert.equal(account.calls.filter(name => name === 'cw_planner_put_chunk').length, 2);
  assert.equal(account.revision, 2);

  // Clearing IndexedDB independently of localStorage must not be treated
  // as the user choosing to remove every reference.
  first.records.clear();
  await first.finish(true);
  assert.deepEqual((await first.session.read()).files.map(f => f.id), [original.id]);
  assert.equal(account.revision, 2);

  // Session replacement during the actual download cannot install a
  // partial snapshot into either account, even after a successful response.
  const interrupted = device(cloud);
  interrupted.client.rpc = async (name, args) => {
    const result = await cloud.rpc(name, args);
    if (name === 'cw_planner_get_chunk') interrupted.token = cloud.login('new-student');
    return result;
  };
  await interrupted.start();
  assert.ok(!interrupted.sync.current());
  assert.equal(interrupted.records.size, 0);
  assert.equal(interrupted.lists(), null);
  assert.equal(interrupted.session.get('cloud'), null);
  assert.equal(interrupted.session.get('screen'), null);

  // A browser with older unsynced work must preserve both versions.
  const third = device(cloud);
  third.edit(lists('검증'));
  await third.start();
  await third.finish();
  assert.ok(third.changes.some(change => change.recovered));
  assert.deepEqual(third.lists().lists.map(list => list.items[0].text), ['선언', '검증']);
  assert.match(third.lists().lists[1].title, /^복구본/);
  assert.deepEqual(account.state.lists, third.lists());

  // An optimistic write collision, then a retry. The remaining copy must
  // never resurrect files deleted on another device.
  other.edit(lists('추가 작업'));
  await other.session.commit([], new Set([original.id]));
  await other.finish();
  assert.deepEqual(account.state.lists.lists.map(list => list.items[0].text), ['선언', '검증', '추가 작업']);
  assert.deepEqual(account.state.files, []);
  await first.finish(true);
  assert.equal((await first.session.read()).files.length, 0);
  assert.equal(first.session.get('selected'), null);
  assert.equal(first.session.get('view:' + original.id), null);
  assert.deepEqual(first.lists(), other.lists());

  // The active input has priority. When editing finishes, merge its final
  // text with the other device's list instead of overwriting the draft.
  const busy = device(cloud, 'editor'), publisher = device(cloud, 'editor');
  publisher.edit(lists('다른 기기'));
  await publisher.start();
  await publisher.finish();
  busy.allow = false;
  await busy.start();
  assert.equal(busy.lists(), null);
  assert.equal(busy.changes.length, 0);
  busy.edit(lists('저장 전 입력'));
  busy.allow = true;
  await busy.finish(true);
  assert.deepEqual(busy.lists().lists.map(list => list.items[0].text), ['다른 기기', '저장 전 입력']);

  const disconnected = device(cloud);
  disconnected.client.rpc = async () => { throw Error('offline'); };
  await disconnected.start();
  assert.equal(disconnected.status, 'offline');
  assert.equal(disconnected.lists(), null);
  disconnected.client.rpc = cloud.rpc;
  await disconnected.retry();
  await disconnected.finish();
  assert.deepEqual(disconnected.lists(), other.lists());
  assert.equal(disconnected.status, 'saved');

  // If the response disappears after the server commits, a fresh revision
  // check recognizes our own save and does not duplicate the list.
  const before = account.revision;
  disconnected.edit(lists('재시도'));
  disconnected.client.rpc = async (...args) => {
    const result = await cloud.rpc(...args);
    if (args[0] === 'cw_planner_save') throw Error('timeout');
    return result;
  };
  await disconnected.sync.flush();
  assert.equal(disconnected.status, 'offline');
  assert.equal(account.revision, before + 1);
  disconnected.client.rpc = cloud.rpc;
  await disconnected.retry();
  await disconnected.finish();
  assert.equal(account.revision, before + 1);
  assert.deepEqual(disconnected.lists(), lists('재시도'));

  // Two individually valid file collections can exceed the account cap
  // when merged. The extra original stays on its device, with a warning.
  const full = device(cloud, 'many'), legacy = device(cloud, 'many');
  const many = cloud.accounts.get('many');
  await full.session.commit([original]);
  await full.start();
  await full.finish();
  const existing = Array.from({length:128}, (_, i) => pdf(i + '.pdf'));
  await legacy.session.commit(existing);
  legacy.edit(lists('기존 목록'));
  await legacy.start();
  await legacy.finish();
  assert.equal(legacy.status, 'quota');
  assert.deepEqual(many.state.lists, legacy.lists());
  assert.equal(many.state.files.length, 128);
  assert.equal(many.state.files[0].id, original.id);
  assert.deepEqual((await legacy.session.read()).files.map(f => f.id), [original.id, ...existing.map(f => f.id)]);
  await legacy.session.commit([], new Set([original.id]));
  await legacy.finish();
  assert.equal(legacy.status, 'saved');
  assert.deepEqual(many.state.files.map(f => f.id), existing.map(f => f.id));

  // Replace the login during an upload. Do not publish the staged chunk
  // or send the contents of the old account to the new one.
  const replaced = device(cloud);
  await replaced.start();
  await replaced.finish();
  await replaced.session.commit([pdf('a.pdf'), pdf('b.pdf')]);
  account.calls.length = 0;
  const priorRevision = account.revision;
  replaced.client.rpc = async (...args) => {
    const result = await cloud.rpc(...args);
    replaced.token = cloud.login('new-student');
    return result;
  };
  await replaced.sync.flush();
  assert.ok(!replaced.sync.current());
  assert.equal(account.calls.filter(name => name === 'cw_planner_put_chunk').length, 1);
  assert.ok(!account.calls.includes('cw_planner_save'));
  assert.equal(account.revision, priorRevision);
  assert.deepEqual(account.state.files, []);
  replaced.edit(lists('이전 계정'));
  await replaced.finish(true);
  assert.equal(cloud.accounts.get('new-student').calls.length, 0);
  const stale = device(cloud, 'before-login');
  stale.edit(lists('이전 기기의 개인 목록'));
  stale.token = cloud.login('after-login');
  await stale.start();
  assert.deepEqual(cloud.accounts.get('after-login').calls, ['cw_planner_read']);
  assert.equal(cloud.accounts.get('after-login').state, null);
  assert.ok(!stale.sync.current());
  console.log('PASS: cross-device planner migration, PDF position, private session guard, recovery, deletions and offline retry');
})().catch(error => { console.error(error); process.exitCode = 1; });
