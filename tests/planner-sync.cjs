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
    client, token:cloud.login(id), changes:[], statuses:[], allow:true, storage,
    timerCount:() => timers.size,
    lists:() => JSON.parse(localStorage.getItem(owner)),
    edit(value) { localStorage.setItem(owner, JSON.stringify(value)); d.sync?.schedule(); },
    async start() {
      d.sync = window.CodeWikiPlannerSync.create({
        owner, session:d.session, client, getToken:() => d.token, canImport:() => d.allow,
        status:state => { d.status = state; d.statuses.push(state); },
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
  const screen = {active:0, program:'report', panel:{mode:'panel', pending:true}};
  first.edit(lists('선언'));
  first.session.put('screen', {...screen, query:'para'});
  await first.start();
  await first.finish();
  assert.equal(first.status, 'saved');
  assert.equal(account.revision, 1);
  assert.deepEqual(account.state, {lists:lists('선언'), screen, files:[], views:{}, selected:null});
  assert.equal(first.session.get('screen').query,'para');
  first.session.put('screen', {...screen, query:'unsent@example.com'});
  await first.finish();
  assert.equal(account.revision, 1, 'draft-only edits do not send a snapshot');

  await other.start();
  await other.finish();
  assert.deepEqual(other.lists(), first.lists());
  assert.deepEqual(structuredClone(other.session.get('screen')), screen);
  assert.equal(account.revision, 1, 'a restore must not echo to the server');
  other.edit(lists('선언', true));
  await other.finish();
  await first.finish(true);
  assert.deepEqual(first.lists(), lists('선언', true));
  assert.equal(first.session.get('screen').query,'unsent@example.com', 'restoring the same program keeps the local draft');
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
  accountWithFiles.state = {lists:lists('기존 목록'), screen:{...screen, query:'legacy draft'}, ...original};
  accountWithFiles.revision = 7;
  await legacy.start();
  await legacy.finish();
  assert.equal(accountWithFiles.revision, 7);
  assert.equal(legacy.session.get('screen').query,undefined,'ignore drafts from legacy clients');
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
  assert.deepEqual(Object.keys(upgraded.session.get('checklistCloud')).sort(), ['generation','lists','revision','rows','screen']);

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
  const newScreen = {...screen, panel:{...screen.panel, pending:false}};
  legacy.session.put('screen', {...newScreen, query:'LINE'});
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

  // A stale deletion must survive a concurrent edit to a different list.
  const afterDeletion = (rows, ...indices) => ({
    active:0, lists:rows, listGeneration:indices.length,
    deletions:{generation:indices.length, indices}
  });
  const deleting = device(cloud, 'delete'), editing = device(cloud, 'delete');
  const deleteAccount = cloud.accounts.get('delete');
  deleteAccount.checklistOnly = true;
  const originalLists = lists('첫 과제');
  originalLists.lists.push({...lists('둘째 과제').lists[0], title:'과제 2'});
  deleting.edit(originalLists);
  await deleting.start();
  await deleting.finish();
  await editing.start();
  await editing.finish();
  const edits = editing.lists();
  edits.active = 1;
  edits.lists[1].items[0].done = true;
  editing.edit(edits);
  await editing.finish();
  deleting.edit(afterDeletion(originalLists.lists.slice(1), 0));
  deleting.session.put('screen', {active:0, program:'report', listGeneration:1});
  await deleting.finish();
  assert.deepEqual(deleteAccount.state.lists, afterDeletion([edits.lists[1]], 0));
  assert.equal(deleteAccount.state.screen.listGeneration, 1);
  assert.ok(!deleting.statuses.includes('deletionConflict'));
  await editing.finish(true);
  assert.deepEqual(editing.lists(), deleting.lists());

  // A second deletion while another browser adds a list keeps only that
  // addition, without restoring the deleted task or publishing a placeholder.
  const added = editing.lists();
  added.lists.push(lists('새 과제').lists[0]);
  editing.edit(added);
  await editing.finish();
  deleting.edit(afterDeletion([{title:'과제 1', draft:'', items:[]}], 0, 0));
  await deleting.finish();
  assert.deepEqual(deleteAccount.state.lists, afterDeletion([added.lists[1]], 0, 0));
  await editing.finish(true);

  // A simultaneous edit of the actual deletion target requires confirmation.
  const sameTarget = editing.lists();
  sameTarget.lists[0].items[0].done = true;
  sameTarget.lists.push(lists('기타').lists[0]);
  editing.edit(sameTarget);
  await editing.finish();
  await deleting.finish(true);
  const editedTarget = editing.lists();
  editedTarget.lists[0].draft = '보존할 수정';
  editing.edit(editedTarget);
  await editing.finish();
  deleting.edit(afterDeletion(sameTarget.lists.slice(1), 0, 0, 0));
  await deleting.finish();
  assert.ok(deleting.statuses.includes('deletionConflict'));
  assert.deepEqual(deleteAccount.state.lists, editedTarget);
  assert.deepEqual(deleting.lists(), editedTarget);

  // A client upgraded in place can learn the old generation locally.
  const oldCheckpoint = {...deleting.session.get('checklistCloud')};
  delete oldCheckpoint.generation;
  deleting.session.put('checklistCloud', oldCheckpoint, true);
  const beforeUpgrade = deleteAccount.revision;
  deleting.sync.stop();
  await deleting.start();
  await deleting.finish();
  assert.equal(deleteAccount.revision, beforeUpgrade);
  assert.equal(deleting.session.get('checklistCloud').generation, 2);

  // Deleting the very last list must not add a fake blank recovery copy
  // when the same list was edited on the server in the meantime.
  const last = device(cloud, 'last');
  const lastAccount = cloud.accounts.get('last');
  lastAccount.checklistOnly = true;
  last.edit(lists('하나'));
  await last.start();
  await last.finish();
  lastAccount.state.lists = lists('다른 기기의 수정');
  lastAccount.revision++;
  last.edit({active:0, listGeneration:1, lists:[{title:'과제 1', draft:'', items:[]}]});
  await last.finish();
  assert.deepEqual(last.lists(), lists('다른 기기의 수정'));
  assert.ok(last.statuses.includes('deletionConflict'));
  assert.equal(lastAccount.revision, 2);

  // A newly entered draft or ALV progress must not count as an empty reset.
  for (const extra of [{draft:'새 초안'}, {alv:[
    {topic:'report-start', text:'Report Program 만들기', planner:true, done:true},
    {topic:'screen-report', text:'Screen 0100 준비', planner:true, done:false, setup:true, template:'alv'}
  ]}]) {
    const id = 'new-' + Object.keys(extra)[0];
    const a = device(cloud, id), b = device(cloud, id);
    a.edit(lists('삭제할 목록')); await a.start(); await a.finish();
    await b.start(); await b.finish();
    const other = b.lists();
    other.lists.push(lists('다른 기기에서 추가').lists[0]);
    b.edit(other); await b.finish();
    const replacement = {title:'과제 1', draft:'', items:[], program:'report', manualGoals:true, ...extra};
    a.edit(afterDeletion([replacement], 0)); await a.finish();
    assert.ok(a.statuses.includes('deletionConflict'));
    assert.deepEqual(a.lists().lists.at(-1), {...replacement, title:'복구본 · 과제 1'});
  }

  // Two assignments can differ only by a checkmark. Checking #1 is still
  // an edit even if #2 matches it and #3 changed on a different device.
  {
    const a = device(cloud, 'same-content'), b = device(cloud, 'same-content');
    const three = lists('체크');
    three.lists.push(lists('체크', true).lists[0], lists('별도 목록').lists[0]);
    a.edit(three); await a.start(); await a.finish();
    await b.start(); await b.finish();
    const other = b.lists();
    other.lists[2].draft = '다른 기기에서 수정';
    b.edit(other); await b.finish();
    three.lists[0].items[0].done = true;
    a.edit(three); await a.finish();
    assert.deepEqual(a.lists().lists, [...other.lists, {...three.lists[0], title:'복구본 · 과제 1'}]);
  }

  // After deleting #2, ticking #1 makes it identical to the previous #2.
  // A hash-based guess would delete #1, losing this device's edit entirely.
  for (const mode of ['recorded', 'legacy', 'stale']) {
    const id = 'matching-' + mode;
    const a = device(cloud, id), b = device(cloud, id);
    const pair = lists('같은 할 일');
    pair.lists.push(lists('같은 할 일', true).lists[0]);
    a.edit(pair);
    await a.start(); await a.finish();
    await b.start(); await b.finish();
    const theirs = b.lists();
    theirs.lists[1].draft = '다른 기기에서 수정한 둘째 목록';
    b.edit(theirs); await b.finish();
    const mine = afterDeletion([pair.lists[0]], 1);
    mine.lists[0].items[0].done = true;
    if (mode === 'legacy') delete mine.deletions;
    if (mode === 'stale') mine.deletions = {generation:0, indices:[0]};
    a.edit(mine); await a.finish();
    assert.ok(a.statuses.includes('deletionConflict'));
    const merged = a.lists().lists;
    assert.deepEqual(merged.slice(0, 2), theirs.lists);
    assert.equal(merged.length, 3);
    assert.match(merged[2].title, /^복구본/);
    assert.equal(merged[2].items[0].done, true);
    assert.equal(merged[2].draft, '초안');
    await b.finish(true);
    assert.deepEqual(b.lists(), a.lists());
  }

  // Reverse the arrival order: a remote deletion of #2 cannot make a new
  // local edit of #1 look unchanged simply because it matches the old #2.
  const toggle = device(cloud, 'reverse'), remove = device(cloud, 'reverse');
  const similar = lists('체크');
  similar.lists.push(lists('체크', true).lists[0]);
  toggle.edit(similar); await toggle.start(); await toggle.finish();
  await remove.start(); await remove.finish();
  remove.edit(afterDeletion([similar.lists[0]], 1)); await remove.finish();
  const completed = toggle.lists();
  completed.lists[0].items[0].done = true;
  toggle.edit(completed); await toggle.finish();
  assert.deepEqual(toggle.lists().lists.map(row => row.items[0].done), [false, true]);
  assert.match(toggle.lists().lists[1].title, /^복구본/);

  // Subsequent positions refer to the already shortened working copy.
  const offline = device(cloud, 'many'), online = device(cloud, 'many');
  const four = {active:0, lists:['A','B','C','D'].map(label => lists(label).lists[0])};
  offline.edit(four); await offline.start(); await offline.finish();
  await online.start(); await online.finish();
  const updated = online.lists();
  updated.lists[2].draft = 'C 수정';
  online.edit(updated); await online.finish();
  offline.edit(afterDeletion([four.lists[0], four.lists[2]], 1, 2));
  await offline.finish();
  assert.deepEqual(offline.lists().lists, [updated.lists[0], updated.lists[2]]);
  assert.ok(!offline.statuses.includes('deletionConflict'));

  // A permanent validation error is not an outage. Neither a flush nor a
  // focus event should resend the rejected payload, but edits can be saved.
  const large = device(cloud, 'large'), largeAccount = cloud.accounts.get('large');
  largeAccount.checklistOnly = true;
  await large.start();
  const tooLarge = lists('가'.repeat(700000));
  large.edit(tooLarge);
  await large.sync.flush();
  assert.equal(large.status, 'rejected');
  assert.equal(large.timerCount(), 0);
  assert.ok(large.sync.pending(), 'logout can still detect unsynced edits');
  assert.deepEqual(large.lists(), tooLarge);
  assert.ok(!largeAccount.calls.includes('cw_planner_save'));
  let attempts = 0;
  large.client.rpc = async (name, args) => {
    if (name === 'cw_planner_save') {
      attempts++;
      return {error:{code:'22023', message:'invalid planner snapshot'}};
    }
    return cloud.rpc(name, args);
  };
  large.edit(lists('서버 용량 초과'));
  await large.sync.flush();
  assert.equal(large.status, 'rejected');
  assert.equal(large.timerCount(), 0);
  await large.sync.flush();
  large.sync.schedule(true);
  await large.sync.flush();
  assert.equal(attempts, 1);
  assert.equal(large.timerCount(), 0);
  assert.equal(largeAccount.revision, 0);
  assert.ok(!large.statuses.includes('offline'));
  large.client.rpc = cloud.rpc;
  large.edit(lists('수정함'));
  await large.finish();
  assert.equal(large.status, 'saved');
  assert.deepEqual(largeAccount.state.lists, large.lists());
  large.client.rpc = async (name, args) => {
    if (name !== 'cw_planner_save') return cloud.rpc(name, args);
    large.edit(lists('요청 도중 수정'));
    large.client.rpc = cloud.rpc;
    return {error:{code:'22023'}};
  };
  large.edit(lists('서버에서 거절'));
  await large.finish();
  assert.deepEqual(largeAccount.state.lists, lists('요청 도중 수정'));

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
