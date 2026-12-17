const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { randomUUID, webcrypto } = require('node:crypto');

const source = name => fs.readFileSync('js/' + name + '.js', 'utf8');
const scripts = ['planner-resume', 'planner-sync'].map(source);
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
    if (!accounts.has(id)) accounts.set(id, {id, revision:0, state:null, calls:[]});
    const token = randomUUID();
    sessions.set(token, accounts.get(id));
    return token;
  }
  async function rpc(name, args) {
    const account = sessions.get(args.p_token);
    if (!account) return {error:{code:'42501'}};
    const {revision, state, calls} = account;
    calls.push(name);
    switch (name) {
      case 'cw_planner_read': {
        const data = {owner:account.id, revision};
        if (account.checklistOnly) data.checklist_only = true;
        if (args.p_known !== revision) {
          data.state = jsonb(account.checklistOnly && state ? {lists:state.lists, screen:state.screen} : state);
        }
        return {data};
      }
      case 'cw_planner_save':
        if (args.p_expected !== revision) return {data:{ok:false, revision}};
        if (account.checklistOnly) {
          if (Object.keys(args.p_state).sort().join(',') !== 'lists,screen') return {error:{code:'22023'}};
        } else {
          // Older servers require a manifest even for a checklist-only save.
          for (const key of ['files','selected','views']) if (!(key in args.p_state)) return {error:{code:'22023'}};
        }
        account.state = jsonb(args.p_state);
        return {data:{ok:true, revision:++account.revision, checklist_only:account.checklistOnly}};
      default: throw Error('unknown RPC');
    }
  }
  return {login, rpc, accounts};
}

function device(cloud, id = 'student') {
  const owner = 'cw.exam.v1:' + id;
  const storage = new Map(), timers = new Set();
  const localStorage = {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: key => storage.delete(key)
  };
  const window = {};
  const context = vm.createContext({
    window, localStorage, crypto:webcrypto, TextEncoder, AbortSignal,
    setTimeout: handler => { timers.add(handler); return handler; },
    clearTimeout: handler => timers.delete(handler)
  });
  for (const script of scripts) vm.runInContext(script, context);
  const client = {rpc:cloud.rpc};
  const d = {
    client, token:cloud.login(id), changes:[], allow:true, storage,
    lists:() => JSON.parse(localStorage.getItem(owner)),
    edit(value) { localStorage.setItem(owner, JSON.stringify(value)); d.sync?.schedule(); },
    async start() {
      d.sync = window.CodeWikiPlannerSync.create({
        owner, session:d.session, client, getToken:() => d.token, canImport:() => d.allow,
        status:state => { d.status = state; },
        validate:data => { if (!Array.isArray(data.lists) || !data.lists[data.active]) throw Error('bad list'); },
        changed:recovered => d.changes.push({recovered})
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
  const screen = {active:0, program:'report', query:'para', panel:{mode:'panel', pending:true}};
  first.edit(lists('선언'));
  first.session.put('screen', screen);
  await first.start();
  await first.finish();
  assert.equal(first.status, 'saved');
  assert.equal(account.revision, 1);
  assert.deepEqual(account.state, {lists:lists('선언'), screen, files:[], views:{}, selected:null});

  await other.start();
  await other.finish();
  assert.deepEqual(other.lists(), first.lists());
  assert.deepEqual(structuredClone(other.session.get('screen')), screen);
  assert.equal(account.revision, 1, 'a restore must not echo to the server');
  other.edit(lists('선언', true));
  await other.finish();
  await first.finish(true);
  assert.deepEqual(first.lists(), lists('선언', true));
  assert.equal(account.revision, 2);

  // Session replacement during a read cannot install a previous account's data.
  const interrupted = device(cloud);
  interrupted.client.rpc = async (name, args) => {
    const result = await cloud.rpc(name, args);
    interrupted.token = cloud.login('new-student');
    return result;
  };
  await interrupted.start();
  assert.ok(!interrupted.sync.current());
  assert.equal(interrupted.lists(), null);
  assert.equal(interrupted.session.get('checklistCloud'), null);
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

  // An optimistic write collision, then a retry.
  other.edit(lists('추가 작업'));
  await other.finish();
  assert.deepEqual(account.state.lists.lists.map(list => list.items[0].text), ['선언', '검증', '추가 작업']);
  await first.finish(true);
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

  // Old clients can still own files. Preserve their manifest, selection and
  // views on every account save without touching local files or moving bytes.
  const legacy = device(cloud, 'legacy');
  const accountWithFiles = cloud.accounts.get('legacy');
  const id = randomUUID(), otherId = randomUUID();
  const original = {
    selected:id, views:{[id]:{page:3, zoom:1.75, panX:0.3, panY:0.5}},
    files:[{id, name:'기존 자료.pdf', type:'application/pdf', size:8600}]
  };
  accountWithFiles.state = {lists:lists('기존 목록'), screen, ...original};
  accountWithFiles.revision = 7;
  await legacy.start();
  await legacy.finish();
  assert.equal(accountWithFiles.revision, 7);
  assert.ok(!JSON.stringify([...legacy.storage]).includes(id));
  assert.equal(legacy.session.get('selected'), null);
  assert.equal(legacy.session.get('view:' + id), null);
  assert.deepEqual(legacy.lists(), lists('기존 목록'));

  // First login after upgrading. The old checkpoint stores hashed views,
  // not the raw server data. A cold client must re-read even at the same
  // revision and not accidentally publish a stale local selection.
  const upgraded = device(cloud, 'legacy');
  const checkpoint = {...structuredClone(legacy.session.get('checklistCloud')), ...original, views:{[id]:'hash'}};
  upgraded.session.put('cloud', checkpoint);
  upgraded.session.put('selected', otherId);
  upgraded.session.put('view:' + id, {page:1});
  upgraded.session.put('screen', screen);
  upgraded.edit(lists('기존 목록', true));
  await upgraded.start();
  await upgraded.finish();
  assert.equal(accountWithFiles.revision, 8);
  assert.deepEqual(accountWithFiles.state, {lists:upgraded.lists(), screen, ...original});
  assert.equal(upgraded.session.get('selected'), otherId);
  assert.equal(upgraded.session.get('view:' + id).page, 1);
  assert.deepEqual(structuredClone(upgraded.session.get('cloud')), checkpoint);
  assert.deepEqual(Object.keys(upgraded.session.get('checklistCloud')).sort(), ['lists','revision','rows','screen']);

  // A different client replaced the attachment during a checklist edit.
  // On revision conflict, carry only the newly read remote manifest forward.
  const newer = {
    files:[{id:otherId, name:'다른 자료.png', type:'image/png', size:120}],
    selected:otherId, views:{[otherId]:{zoom:1.2}}
  };
  accountWithFiles.state = {...accountWithFiles.state, ...newer};
  accountWithFiles.revision++;
  upgraded.edit(lists('새 할 일'));
  await upgraded.finish();
  assert.equal(accountWithFiles.revision, 10);
  assert.deepEqual(accountWithFiles.state, {lists:upgraded.lists(), screen, ...newer});
  await legacy.finish(true);
  assert.deepEqual(legacy.lists(), upgraded.lists());
  // A page reload and a screen-only edit also preserve the remote state.
  legacy.sync.stop();
  await legacy.start();
  const newScreen = {...screen, query:'LINE'};
  legacy.session.put('screen', newScreen);
  await legacy.finish();
  assert.deepEqual(accountWithFiles.state, {lists:upgraded.lists(), screen:newScreen, ...newer});
  assert.ok(accountWithFiles.calls.every(name => ['cw_planner_read','cw_planner_save'].includes(name)));
  // Refuse to overwrite existing data on an incomplete response.
  const incomplete = device(cloud, 'legacy');
  incomplete.edit(lists('로컬'));
  incomplete.client.rpc = async () => ({data:{owner:'legacy', revision:11, state:{screen, lists:lists('기존')}}});
  await incomplete.start();
  assert.equal(incomplete.status, 'offline');
  assert.deepEqual(incomplete.lists(), lists('로컬'));
  incomplete.sync.stop();

  // The API can change during a session without a new revision. A refresh
  // with no state must drop the old manifest before the very next save.
  accountWithFiles.checklistOnly = true;
  legacy.edit(lists('변경 후 저장'));
  await legacy.finish(true);
  assert.equal(accountWithFiles.revision, 12);
  assert.deepEqual(accountWithFiles.state, {lists:legacy.lists(), screen:newScreen});
  // The other device receives only the checklist on a revision change.
  await upgraded.finish(true);
  assert.deepEqual(upgraded.lists(), legacy.lists());
  assert.equal(upgraded.session.get('selected'), otherId);
  upgraded.session.put('screen', screen);
  await upgraded.finish();
  assert.deepEqual(accountWithFiles.state, {lists:legacy.lists(), screen});

  // New and returning accounts use only checklist fields from first contact.
  const fresh = device(cloud, 'fresh'), returning = device(cloud, 'fresh');
  const freshAccount = cloud.accounts.get('fresh');
  freshAccount.checklistOnly = true;
  fresh.edit(lists('신규'));
  await fresh.start();
  await fresh.finish();
  assert.deepEqual(freshAccount.state, {lists:fresh.lists(), screen:null});
  await returning.start();
  await returning.finish();
  assert.deepEqual(returning.lists(), fresh.lists());
  returning.edit(lists('신규', true));
  await returning.finish();
  await fresh.finish(true);
  assert.deepEqual(fresh.lists(), lists('신규', true));
  assert.equal(freshAccount.revision, 2);

  // Replace the login while an older account is saving. The acknowledgement
  // must not be recorded under a different session, even if the save succeeds.
  const replaced = device(cloud);
  await replaced.start();
  await replaced.finish();
  const priorRevision = account.revision;
  replaced.client.rpc = async (...args) => {
    const result = await cloud.rpc(...args);
    replaced.token = cloud.login('new-student');
    return result;
  };
  replaced.edit(lists('이전 계정'));
  await replaced.sync.flush();
  assert.ok(!replaced.sync.current());
  assert.equal(account.revision, priorRevision + 1);
  assert.equal(replaced.session.get('checklistCloud').revision, priorRevision);
  await replaced.finish(true);
  assert.equal(cloud.accounts.get('new-student').calls.length, 0);
  const stale = device(cloud, 'before-login');
  stale.edit(lists('이전 기기의 개인 목록'));
  stale.token = cloud.login('after-login');
  await stale.start();
  assert.deepEqual(cloud.accounts.get('after-login').calls, ['cw_planner_read']);
  assert.equal(cloud.accounts.get('after-login').state, null);
  assert.ok(!stale.sync.current());
  console.log('PASS: cross-device checklist sync, server upgrade, legacy data preservation, private session guard, recovery and offline retry');
})().catch(error => { console.error(error); process.exitCode = 1; });
