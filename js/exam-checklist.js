(() => {
  'use strict';
  const reader = document.getElementById('examReader');
  const el = name => (reader.ownerDocument || document).getElementById('exam' + name);
  const panel = el('Panel'), toggle = el('Toggle');
  const lists = el('Lists'), text = el('Text'), items = el('Items'), pending = el('Pending');
  const nameForm = el('NameForm'), name = el('Name');
  const steps = el('Plan');
  let popup = null, themeObserver = null;
  const ask = prompt => popup ? popup.confirm(prompt) : confirm(prompt);
  let editingItems = false, maintenance = false;
  const guide = window.CodeWikiExamGuidance;
  const topics = guide.byId;
  const programs = ['report', 'screen'];
  const programOf = list => programs.includes(list?.program) ? list.program : undefined;
  const allowedTopics = new Map(programs.map(program => [program,
    new Set(guide.topicsFor(program).map(topic => topic.id))]));
  const accepts = (program, id) => {
    const scope = topics.get(id)?.scope;
    return !program || scope === 'both' || scope === program || allowedTopics.get(program).has(id) ||
      (program === 'report' && topics.get(id)?.dynpro === true);
  };
  const phaseNames = new Map(guide.phases);
  const blank = title => ({ title, draft: '', items: [] });
  const initial = () => ({ active: 0, lists: [blank('과제 1')] });
  let key = '', state, saved, readVersion = 0;
  let storageWarning = '', cloud = null, syncStatus = '';
  const syncLabels = {syncing:'계정 동기화 중…', saved:'계정에 저장됨',
    offline:'기기에 저장 · 동기화 대기', quota:'일부 자료는 기기에만 저장'};
  let syncNotice, noticeTimer;
  function showSyncNotice(text) {
    if (noticeTimer) clearTimeout(noticeTimer);
    syncNotice?.remove();
    syncNotice = null;
    if (!text || !key || maintenance) return;
    const notice = document.createElement('div');
    notice.className = 'exam-sync-notice';
    notice.setAttribute('role', 'status');
    notice.textContent = text;
    const close = document.createElement('button');
    close.type = 'button';
    close.setAttribute('aria-label', '동기화 안내 닫기');
    close.textContent = '×';
    close.onclick = () => showSyncNotice('');
    notice.append(close);
    document.body.append(notice);
    syncNotice = notice;
    noticeTimer = setTimeout(() => showSyncNotice(''), 10000);
  }
  function syncMessage(status) {
    if (status === 'intro') {
      showSyncNotice('기존 체크리스트와 참고 자료를 내 계정에 자동 저장해요. 다른 기기에서도 이어 볼 수 있어요.');
      return;
    }
    if (status === 'offline' && syncStatus !== status && !syncNotice) {
      showSyncNotice('계정에 연결하지 못했어요. 기기에 저장한 뒤 자동으로 다시 시도해요.');
    }
    if (status === 'quota' && syncStatus !== status) {
      showSyncNotice('참고 자료는 계정당 50MB, 최대 128개까지 저장돼요. 초과한 자료는 이 기기에 남아 있어요.');
    }
    syncStatus = status;
    updateSaveLabel();
  }
  function updateSaveLabel() {
    el('Save').textContent = storageWarning ? '저장되지 않음' :
      syncLabels[syncStatus] || '이 브라우저에 자동 저장';
  }
  const current = () => state?.lists[state.active];
  const listContext = (source = state) => ({
    active: source.active, program: programOf(source.lists[source.active]), listGeneration: source.listGeneration
  });
  const sameList = view => view?.active === state.active && view.program === programOf(current()) &&
    view.listGeneration === state.listGeneration;
  const editingWarning = '다른 탭에서 목록을 변경했어요. 편집 중인 내용을 유지했어요.';

  function message(value = '') {
    el('Alert').textContent = value || storageWarning;
    el('Alert').hidden = !el('Alert').textContent;
  }

  function storageStatus(warning = '') {
    storageWarning = warning;
    updateSaveLabel();
    message();
  }

  function readLists(raw) {
    const data = JSON.parse(raw);
    if (!Array.isArray(data.lists) || !Number.isInteger(data.active) || !data.lists[data.active] ||
        !data.lists.every(list => typeof list.title === 'string' && typeof list.draft === 'string' &&
          Array.isArray(list.items) && list.items.every(item =>
            typeof item.text === 'string' && typeof item.done === 'boolean' &&
            (item.extra === undefined || (Array.isArray(item.extra) && item.extra.every(t =>
              typeof t.text === 'string' && typeof t.key === 'string' && /^extra-[\w-]+$/.test(t.key))))))) throw Error();
    // Older lists may already have finished the preparation in another
    // goal. Reconcile within each list without writing over its saved copy.
    for (const list of data.lists) {
      // A legacy list must not inherit the active list's Program during restore.
      const program = programOf(list) || null;
      // An untouched starter from an earlier version can use the new defaults.
      // Leave all saved work, including manually selected Screens, in place.
      const [first, screen] = list.items;
      if (program === 'report' && first?.planner && first.topic === 'report-start' &&
          !list.draft && list.items.every(item => !item.done && !item.completed && !item.extra?.length)) {
        if (list.items.length === 1) list.items.push(screenSetupItem());
        else if (list.items.length === 2 && screen.topic === 'screen-report' && screen.setup === true && !screen.template) {
          screen.template = 'alv';
        }
      }
      const goals = list.items.filter(item => hasGuide(item, program));
      if (goals.length < 2) continue;
      const done = completedChecks(goals, program);
      for (const goal of goals) copyChecks(goal, done, program);
    }
    return data;
  }

  // A failed save belongs to this account and tab. Never replace another
  // tab's copy, even when it changes while a recovered list is being edited.
  const recoveryPrefix = () => 'cw.exam.recovery.v1:' + encodeURIComponent(key) + ':';
  const copies = new Map();
  let recovered = new WeakMap(), copyKey = '', unsaved = false;
  function resetRecovery() {
    copyKey = '';
    unsaved = false;
    recovered = new WeakMap();
    copies.clear();
  }

  function recoveryStores() {
    const stores = [];
    try { stores.push([localStorage, false]); } catch {}
    try { if (window.sessionStorage) stores.push([window.sessionStorage, true]); } catch {}
    return stores;
  }

  function removeCopy(id, copy) {
    try {
      if (copy.store.getItem(id) === copy.raw) copy.store.removeItem(id);
    } catch { /* Keep the recovery copy if cleanup is blocked. */ }
  }

  function restoreCopies(store) {
    const prefix = recoveryPrefix();
    for (let i = 0; i < store.length; i++) {
      const id = store.key(i);
      if (!id?.startsWith(prefix)) continue;
      try {
        const raw = store.getItem(id);
        const copy = readLists(raw);
        copies.set(id, { store, raw });
        for (const list of copy.lists) {
          if (!list.title.startsWith('복구본 · ')) list.title = '복구본 · ' + list.title;
          recovered.set(list, JSON.stringify(list));
          state.lists.push(list);
        }
      } catch { /* Ignore a damaged copy without deleting it or hiding the main list. */ }
    }
  }

  function load(raw, keepSelection = false) {
    try {
      if (raw === undefined) raw = localStorage.getItem(key);
      const next = raw === null ? initial() : readLists(raw);
      // Search is independent of the list contents. It can follow edits to
      // this list, but must not silently start adding to a different one.
      if (keepSelection && !sameList(listContext(next))) {
        storageStatus(editingWarning);
        return false;
      }
      state = next;
      saved = raw;
      storageStatus();
    } catch {
      storageStatus('저장된 목록을 읽을 수 없어요. 브라우저 저장 설정을 확인해 주세요.');
      if (state) return false;
      state = initial();
    }
    resetRecovery();
    for (const [store] of recoveryStores()) {
      try { restoreCopies(store); } catch { /* The browser can block either store independently. */ }
    }
    if (copies.size) message([storageWarning, '저장하지 못한 내용은 목록의 ‘복구본’에서 확인하세요.'].filter(Boolean).join(' '));
    return true;
  }

  function preserveChanges(reason) {
    unsaved = true;
    const previous = saved ? readLists(saved).lists : initial().lists;
    const changed = state.lists.filter((list, i) =>
      JSON.stringify(list) !== (recovered.get(list) ?? JSON.stringify(previous[i])));
    if (changed.length) {
      const raw = JSON.stringify({ active: 0, lists: changed });
      for (const [store, temporary] of recoveryStores()) {
        try {
          copyKey ||= recoveryPrefix() + crypto.randomUUID();
          store.setItem(copyKey, raw);
          const old = copies.get(copyKey);
          if (old && old.store !== store) removeCopy(copyKey, old);
          copies.set(copyKey, { store, raw });
          storageStatus(reason + (temporary ? ' 이 탭에서만 새로고침 후 복구할 수 있어요.' :
            ' 새로고침하면 목록에서 복구본을 볼 수 있어요.'));
          return;
        } catch { /* Try tab storage if the browser's persistent storage is full. */ }
      }
    } else if (copies.has(copyKey)) {
      // The learner undid the unsaved edit. Do not restore that discarded text later.
      removeCopy(copyKey, copies.get(copyKey));
      copies.delete(copyKey);
    }
    storageStatus(reason + ' 닫기 전에 작성 내용을 복사해 두세요.');
  }

  function notifyPlan() {
    window.dispatchEvent(new CustomEvent('cw:planchange'));
  }

  function save(announce = true) {
    if (!key || !state) return;
    const lastWarning = storageWarning;
    try {
      if (localStorage.getItem(key) !== saved) {
        preserveChanges('다른 탭의 변경과 겹쳐 저장하지 못했어요.');
        return;
      }
      const raw = JSON.stringify(state);
      localStorage.setItem(key, raw);
      if (localStorage.getItem(key) !== raw) {
        preserveChanges('다른 탭의 변경과 겹쳐 저장하지 못했어요.');
        return;
      }
      saved = raw;
      cloud?.schedule();
      for (const [id, copy] of copies) removeCopy(id, copy);
      resetRecovery();
      storageStatus();
    } catch {
      preserveChanges('브라우저에 저장할 수 없어요.');
    } finally {
      if (announce || lastWarning !== storageWarning) notifyPlan();
    }
  }

  function progress() {
    const planner = window.CodeWikiPlanner;
    // A Program list has one set of steps and one progress denominator in both apps.
    const guided = !!(programOf(current()) && planner?.renderPanel);
    const showSteps = guided && !editingItems;
    const heading = editingItems ? '담은 할 일' : '체크리스트';
    el('Heading').textContent = heading;
    panel.setAttribute('aria-label', heading);
    el('Close').title = heading + ' 닫기';
    el('Close').setAttribute('aria-label', el('Close').title);
    el('Open').hidden = reader.open || editingItems;
    panel.classList.toggle('exam-guided', showSteps);
    steps.hidden = !showSteps;
    let all = current().items;
    if (showSteps) all = planner.renderPanel(steps, plan(), pending.checked);
    else if (guided && planner.orderedTasks) all = planner.orderedTasks(plan().items, current().program);
    const done = all.filter(item => item.done).length;
    el('Count').textContent = done + ' / ' + all.length + ' 완료';
    el('Progress').max = all.length || 1;
    el('Progress').value = done;
    el('Empty').textContent = !all.length ? '할 일을 직접 쓰거나 읽고 있는 문구를 드래그해 추가하세요.' :
      pending.checked && done === all.length ? '모두 완료했어요.' : '';
  }
  function endItemEdit() {
    if (!editingItems) return;
    editingItems = false;
    progress();
  }

  function itemHint(info) {
    const setup = current().items[1];
    return guide.hint({ ...info, alvSetup: setup?.template === 'alv' && isSetup(setup) });
  }

  function renderItems(focusIndex, field, expand = false) {
    const expanded = new Set(Array.from(items.children)
      .filter(row => row.querySelector('.exam-help').open)
      .map(row => Number(row.dataset.index)));
    const grouped = current().grouped === true;
    el('Original').setAttribute('aria-pressed', String(!grouped));
    el('Grouped').setAttribute('aria-pressed', String(grouped));
    items.replaceChildren();
    let previous, target;
    for (const info of guide.order(current(), pending.checked, programOf(current()))) {
      const { item, index: i, phase } = info;
      const row = document.createElement('li');
      row.dataset.index = i;
      if (grouped && phase !== previous) row.dataset.heading = phaseNames.get(phase);
      previous = phase;
      row.innerHTML = '<input type="checkbox"><button class="exam-task" title="내용 수정"></button>' +
        '<details class="exam-help"><summary></summary><div class="exam-body"></div></details>' +
        '<button class="exam-remove" title="항목 삭제">×</button>';
      const box = row.firstElementChild;
      box.checked = item.done;
      box.indeterminate = !item.done && guide.work(item, info.topic).count > 0;
      box.setAttribute('aria-label', item.text + ' 완료');
      row.querySelector('.exam-task').textContent = item.text;
      row.lastElementChild.setAttribute('aria-label', item.text + ' 삭제');
      if (isSetup(item)) {
        row.querySelector('.exam-task').title = '기본 생성 절차 펼치기';
        row.lastElementChild.hidden = true;
      }
      const details = row.querySelector('.exam-help');
      details.querySelector('summary').textContent = guide.summary(info);
      const body = details.querySelector('.exam-body');
      const fill = () => { body.innerHTML = itemHint(info); };
      details.ontoggle = () => {
        if (details.open && !body.hasChildNodes()) fill();
      };
      if (expanded.has(i) || (expand && focusIndex === i)) {
        fill();
        details.open = true;
        if (field && i === focusIndex) {
          const config = details.querySelector('.exam-config');
          if (config) config.open = true;
        }
      }
      items.append(row);
      if (i === focusIndex) target = row;
    }
    progress();
    if (target) {
      if (field) target.querySelector('[data-field="' + field + '"]')?.focus({ preventScroll: true });
      if (expand) target.querySelector('.exam-help').querySelector('summary').focus({ preventScroll: true });
      target.scrollIntoView({ block: expand ? 'start' : 'nearest' });
    }
  }

  function setOrder(grouped) {
    current().grouped = grouped;
    save(false);
    renderItems();
    items.parentElement.scrollTop = 0;
  }
  el('Original').onclick = () => setOrder(false);
  el('Grouped').onclick = () => setOrder(true);

  function render() {
    nameForm.hidden = true;
    lists.parentElement.hidden = false;
    lists.replaceChildren(...state.lists.map((list, i) => new Option(
      list.title + (programOf(list) ? (list.program === 'report' ? ' · Report' : ' · Module Pool') : ''), i)));
    lists.selectedIndex = state.active;
    text.value = current().draft;
    el('Submit').disabled = !text.value.trim();
    items.replaceChildren();
    renderItems();
    items.parentElement.scrollTop = 0;
  }

  function select(index) {
    state.active = index;
    window.CodeWikiPlanner?.restoreStep?.(null);
    editingItems = false;
    pending.checked = false;
    save();
    render();
    if (steps.hidden) text.focus();
    else lists.focus();
    remember();
  }

  function editName(create) {
    lists.parentElement.hidden = true;
    nameForm.hidden = false;
    nameForm.dataset.action = create ? 'new' : 'rename';
    name.value = create ? '과제 ' + (state.lists.length + 1) : current().title;
    name.select();
  }

  el('New').onclick = () => editName(true);
  el('Rename').onclick = () => editName(false);
  el('CancelName').onclick = () => { render(); lists.focus(); };
  lists.onchange = () => select(lists.selectedIndex);
  nameForm.onsubmit = e => {
    e.preventDefault();
    const title = name.value.trim();
    if (!title) return name.focus();
    if (nameForm.dataset.action === 'new') {
      state.lists.push(blank(title));
      select(state.lists.length - 1);
    } else {
      current().title = title;
      save();
      render();
      lists.focus();
    }
  };
  el('Delete').onclick = () => {
    if (!ask('‘' + current().title + '’ 목록과 모든 항목을 삭제할까요?')) return;
    // A shifted list or the new blank list can reuse the same index and Program.
    const nextGeneration = (state.listGeneration ?? 0) + 1;
    state.lists.splice(state.active, 1);
    if (!state.lists.length) state = initial();
    state.listGeneration = nextGeneration;
    select(Math.min(state.active, state.lists.length - 1));
  };

  text.oninput = () => {
    current().draft = text.value;
    el('Submit').disabled = !text.value.trim();
    save(false);
    remember();
  };
  text.onkeydown = e => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
      e.preventDefault();
      el('Add').requestSubmit();
    }
  };
  function append(lines) {
    const added = lines.map(text => ({ text, done: false }));
    if (inPlanner() || programOf(current())) {
      const shared = completedChecks(current().items);
      for (const item of added) copyChecks(item, shared);
    }
    current().items.push(...added);
    save();
    renderItems(current().items.length - 1);
  }
  el('Add').onsubmit = e => {
    e.preventDefault();
    const lines = text.value.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    if (!lines.length) return;
    text.value = current().draft = '';
    el('Submit').disabled = true;
    append(lines);
    text.focus();
  };

  function selectionWindow() {
    return reader.open && popup ? popup : window;
  }
  function selection() {
    const selected = selectionWindow().getSelection();
    const source = reader.open ? el('Sheet') : document.getElementById('articleContainer');
    if (!selected || selected.isCollapsed || !source?.contains(selected.anchorNode) || !source.contains(selected.focusNode)) return '';
    return selected.toString().replace(/\s+/g, ' ').trim();
  }
  function updateSelection() {
    if (!panel.hidden) el('Selection').hidden = !steps.hidden || !selection();
  }
  document.addEventListener('selectionchange', updateSelection);
  el('Selection').onmousedown = event => event.preventDefault();
  el('Selection').onclick = () => {
    const line = selection();
    if (line) append([line]);
    selectionWindow().getSelection().removeAllRanges();
  };

  pending.onchange = () => { renderItems(); remember(); };
  function syncTasks(row, item, topic) {
    const help = row.querySelector('.exam-help');
    const { count, tasks } = guide.work(item, topic);
    const completed = new Set(tasks.filter(t => t.done).map(t => t.key));
    row.firstElementChild.checked = item.done;
    row.firstElementChild.indeterminate = !item.done && count > 0;
    help.querySelector('summary').textContent = guide.summary({ item, topic });
    for (const group of help.querySelectorAll('.exam-step')) {
      const boxes = group.querySelectorAll('[data-task]');
      for (const box of boxes) box.checked = completed.has(box.dataset.task);
      const done = Array.from(boxes).filter(box => box.checked).length;
      group.querySelector('summary small').textContent = done + '/' + boxes.length;
    }
  }

  // Only deliberately shared prerequisites describe the same unit of work.
  // Retain progress per goal so removing one goal never removes another's checks.
  // Re-activate and import fields after each change. Clearing the previous
  // value in one Function Code branch doesn't handle any other branch.
  const commonScreen = new Set(['pool', 'o01', 'i01', 'create0100', 'transaction', 'command',
    'saveOk', 'screen', 'ok', 'before', 'after', 'modules', 'keep', 'clear', 'status',
    'carridVar', 'carridField', 'tabs', 'subScreens', 'tabLayout', 'fieldResult', 'output']);
  const commonOptions = new Set(['soCarr', 'noIntervals', 'whereIn']);
  function taskID(topic, task) {
    if (task === 'reportName') return 'report:reportName';
    const screen = window.CodeWikiExamWorkflows?.screenTaskID?.(topic, task);
    if (screen) return screen;
    if ((topic === 'screen' || topic.startsWith('screen-')) && commonScreen.has(task)) return 'dynpro:' + task;
    if ((topic === 'no-intervals' || topic === 'single-option') && commonOptions.has(task)) return 'criteria:' + task;
    return topic + ':' + task;
  }
  const isGoal = item => item?.planner === true && topics.has(item.topic);
  // The landing input stays literal. The exam panel retains its existing
  // automatic suggestions and manual overrides, including for saved lists.
  const isDirect = item => item?.planner === true && item.direct === true && !item.topic;
  let plannerWorkspace = null, otherPanel = null, switchingWorkspace = false;
  const inPlanner = () => window.CODEWIKI_PLANNER_STANDALONE ||
    (plannerWorkspace ?? (window.location?.hash === '#planner' || window.CodeWikiPlanner?.isActive?.()));
  const isSetup = item => {
    const list = current();
    if (!item || !programOf(list)) return false;
    return (item === list.items[0] && item.topic === list.program + '-start') ||
      (list.program === 'report' && item === list.items[1] && item.topic === 'screen-report' && item.setup === true);
  };
  function setupTopics() {
    const ids = new Set(current().items.filter(isSetup).map(item => item.topic));
    // The BC410 GUI Status / Title exercise repeats the default PBO and PAI steps.
    if (ids.has('screen-report')) ids.add('wiki-bc410-02-r83a9t');
    if (ids.has('screen-report') && current().items[1].template === 'alv') ids.add('screen-grid');
    return ids;
  }
  const isPlanned = (item, program = programOf(current())) => !!item && (isGoal(item) || isDirect(item) || !!program || inPlanner());
  const resolve = (item, program = programOf(current())) => guide.resolve(item, program);
  const topicOf = (item, program = programOf(current())) => isGoal(item) ? guide.topicFor(item.topic, program) :
    isDirect(item) ? undefined : resolve(item, program).topic;
  const hasGuide = (item, program) => isPlanned(item, program) && !!topicOf(item, program);
  function completedChecks(goals, program = programOf(current())) {
    const values = new Map();
    for (const item of goals) {
      if (!isPlanned(item, program)) continue;
      const topic = topicOf(item, program);
      if (!topic) continue;
      for (const task of guide.work(item, topic).tasks) {
        if (task.done) values.set(taskID(guide.checkTopic(topic, task.key).id, task.key), true);
      }
    }
    return values;
  }
  function copyChecks(item, values, program = programOf(current())) {
    const topic = topicOf(item, program);
    if (!topic || !values.size) return false;
    let changed = false;
    for (const task of guide.work(item, topic).tasks) {
      const checked = values.get(taskID(guide.checkTopic(topic, task.key).id, task.key));
      if (checked === undefined || checked === task.done) continue;
      guide.updateWork(item, topic, { key: task.key, checked });
      changed = true;
    }
    return changed;
  }

  function updateChecks(item, task, checked) {
    const topic = topicOf(item);
    const changed = new Set([item]);
    guide.updateWork(item, topic, task ? { key: task, checked } : { all: checked });
    if (hasGuide(item)) {
      const values = new Map(guide.work(item, topic).tasks.filter(t => !task || t.key === task)
        .map(t => [taskID(guide.checkTopic(topic, t.key).id, t.key), checked]));
      for (const other of current().items) {
        if (other !== item && hasGuide(other) && copyChecks(other, values)) changed.add(other);
      }
    }
    finishChecks(changed);
  }

  function setGoalTask(index, task, checked) {
    const item = goalAt(index);
    if (!item || typeof checked !== 'boolean') return false;
    const topic = topicOf(item);
    const direct = !topic && task === 'direct' && !item.extra?.length;
    if (!direct && !guide.work(item, topic).tasks.some(t => t.key === task)) return false;
    const merged = window.CodeWikiPlanner?.orderedTasks?.(plan().items, programOf(current()))
      .find(row => row.members.some(m => m.index === index && m.key === task));
    if (merged) return setTaskGroup(merged.members, checked);
    updateChecks(item, direct ? null : task, checked);
    return true;
  }

  // A consolidated step can cover several original checkboxes. Validate the
  // whole set first and notify all views only once, after every key is saved.
  function setTaskGroup(members, checked) {
    if (!members?.length || typeof checked !== 'boolean') return false;
    const updates = new Map();
    for (const { index, key: task } of members) {
      const item = goalAt(index);
      if (!item) return false;
      if (!updates.has(item)) {
        const topic = topicOf(item);
        const tasks = guide.work(item, topic).tasks;
        updates.set(item, { topic, tasks, keys: new Set() });
      }
      const update = updates.get(item);
      if (task === 'direct' ? update.tasks.length : !update.tasks.some(t => t.key === task)) return false;
      update.keys.add(task);
    }
    for (const [item, {topic, keys}] of updates) {
      for (const task of keys) {
        guide.updateWork(item, topic, task === 'direct' ? { all: checked } : { key: task, checked });
      }
    }
    finishChecks(new Set(updates.keys()));
    return true;
  }

  function finishChecks(changed) {
    save();
    // Preserve focus and any open snippets while updating related rows in place.
    if (pending.checked) {
      const visible = new Set(Array.from(items.children, row => current().items[row.dataset.index]));
      for (const target of changed) {
        if (visible.has(target) !== target.done) continue;
        renderItems();
        return;
      }
    }
    for (const row of items.children) {
      const target = current().items[row.dataset.index];
      if (changed.has(target)) syncTasks(row, target, topicOf(target));
    }
    progress();
  }

  function removeAt(index) {
    current().items.splice(index, 1);
    for (const row of Array.from(items.children)) {
      const i = Number(row.dataset.index);
      if (i === index) row.remove();
      else if (i > index) row.dataset.index = i - 1;
    }
    save();
    renderItems();
  }

  function refreshWork(row, item) {
    const info = { item, ...resolve(item) };
    const body = row.querySelector('.exam-body');
    body.innerHTML = itemHint(info);
    syncTasks(row, item, info.topic);
    save();
    progress();
  }
  items.onsubmit = event => {
    event.preventDefault();
    const form = event.target;
    const row = form.closest('li[data-index]');
    const item = current().items[row.dataset.index];
    const value = form.querySelector('input').value.trim();
    if (!value) return;
    const topic = topicOf(item);
    if (item.done) guide.updateWork(item, topic, { all: true });
    (item.extra ||= []).push({ key: 'extra-' + crypto.randomUUID(), text: value });
    item.done = false;
    refreshWork(row, item);
    row.querySelector('.exam-extra input').focus();
  };
  items.onchange = e => {
    const row = e.target.closest('li[data-index]');
    if (!row) return;
    const index = Number(row.dataset.index);
    const item = current().items[index];
    const field = e.target.dataset?.field;
    if (field === 'phase' || field === 'topic') {
      if (isGoal(item)) return;
      if (field === 'topic' && e.target.value && !accepts(programOf(current()), e.target.value)) return;
      if (isDirect(item) && field === 'topic' && e.target.value) {
        if (!topics.has(e.target.value) || current().items.some(i => isGoal(i) && i.topic === e.target.value)) {
          e.target.value = '';
          message('이미 담은 안내예요. 기존 할 일에서 확인하세요.');
          return;
        }
        const checks = completedChecks(current().items);
        // Carry manual checks into the new topic without completing its new steps.
        for (const task of guide.work(item).tasks) {
          if (task.custom && task.done) checks.set(taskID(e.target.value, task.key), true);
        }
        item.topic = e.target.value;
        delete item.direct;
        guide.updateWork(item, topicOf(item), { restore: true });
        copyChecks(item, checks);
        save();
        renderItems(index, null, true);
        return;
      }
      const before = topicOf(item);
      if (e.target.value) item[field] = e.target.value;
      else delete item[field];
      const after = topicOf(item);
      if (before !== after) guide.updateWork(item, after, { restore: true });
      save();
      renderItems(index, field);
      return;
    }
    if (e.target.type !== 'checkbox') return;
    const task = e.target.dataset?.task;
    const next = row.nextElementSibling || row.previousElementSibling;
    const single = task || (!topicOf(item) && !item.extra?.length ? 'direct' : null);
    if (single && isPlanned(item)) setGoalTask(index, single, e.target.checked);
    else updateChecks(item, task, e.target.checked);
    if (pending.checked && item.done) {
      (items.querySelector('[data-index="' + next?.dataset.index + '"] input') || pending).focus();
    }
  };
  const coversArticle = () => window.matchMedia?.('(max-width: 1119px)').matches;
  panel.onclick = e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const link = e.target.closest('a[data-doc]');
    if (!link && !e.target.closest('button[data-snippet]')) return;
    if (popup) {
      closeReference();
      if (link && !link.target) {
        e.preventDefault();
        window.CodeWikiApp?.openDocLink?.(link);
      }
      if (!link?.target) window.focus();
      return;
    }
    // On the planner route switchWorkspace captures the selected paper first.
    // A wiki link can point inside the current article without a hash change.
    if (plannerWorkspace) return;
    returnToWiki();
    if (coversArticle()) setDocked(false);
  };
  items.onclick = e => {
    const button = e.target.closest('button');
    if (!button) return;
    const row = button.closest('li');
    const index = Number(row.dataset.index);
    const item = current().items[index];
    if (button.closest('.exam-extra')) return;
    if (button.dataset.removeTask) {
      if (!ask('이 세부 작업을 삭제할까요?')) return;
      item.extra = item.extra.filter(t => t.key !== button.dataset.removeTask);
      const topic = topicOf(item);
      guide.updateWork(item, topic, { restore: true });
      refreshWork(row, item);
      if (pending.checked && item.done) renderItems();
      return;
    }
    if (isSetup(item)) {
      const details = row.querySelector('.exam-help');
      details.open = !details.open;
      return;
    }
    if (button.classList.contains('exam-remove')) {
      if (!ask('이 항목을 삭제할까요?\n' + item.text)) return;
      removeAt(index);
      return;
    }
    const input = document.createElement('input');
    input.type = 'text';
    input.value = item.text;
    input.setAttribute('aria-label', '항목 수정');
    input.onkeydown = event => {
      if (event.isComposing) return;
      if (event.key === 'Escape') input.value = item.text;
      if (['Enter', 'Escape'].includes(event.key)) {
        event.preventDefault();
        event.stopPropagation();
        input.blur();
        button.focus();
      }
    };
    input.onblur = () => {
      if (!row.isConnected || !key) return;
      const changed = input.value.trim() && item.text !== input.value.trim();
      const before = topicOf(item);
      item.text = input.value.trim() || item.text;
      const after = topicOf(item);
      if (before !== after) guide.updateWork(item, after, { restore: true });
      button.textContent = item.text;
      row.firstElementChild.setAttribute('aria-label', item.text + ' 완료');
      row.lastElementChild.setAttribute('aria-label', item.text + ' 삭제');
      input.replaceWith(button);
      save();
      if (changed) {
        const list = current();
        // Let a pending click on a neighbouring checkbox finish before regrouping.
        requestAnimationFrame(() => {
          if (state && current() === list && list.items[index] === item) renderItems(index);
        });
      }
    };
    button.replaceWith(input);
    input.select();
  };

  // Read only the signature. File names and OS-provided MIME types may be missing or wrong.
  async function paperType(file) {
    const head = String.fromCharCode(...new Uint8Array(await file.slice(0, 12).arrayBuffer()));
    if (head.startsWith('%PDF-')) return 'application/pdf';
    if (head.startsWith('\x89PNG\r\n\x1a\n')) return 'image/png';
    if (head.startsWith('\xff\xd8\xff')) return 'image/jpeg';
    if (head.startsWith('RIFF') && head.slice(8) === 'WEBP') return 'image/webp';
    if (/^GIF8[79]a/.test(head)) return 'image/gif';
    if (head.startsWith('BM')) return 'image/bmp';
    if (head.slice(4) === 'ftypavif') return 'image/avif';
    return '';
  }

  // Persist original files per account. Preview URLs and decoders belong to
  // the current document and must be dropped immediately when it is locked.
  const papers = [];
  let resume = null, revision = null, restoring = false, reloadRequested = false;
  let resumeWarning = '', restoreError = '', previewOnlyOpen = false;
  let paperId = 0, previewCount = 0;
  let shown = null, paperError = '', readingFiles = false, restoreHidden = false;
  // A change in what the user wants to view must not cancel a file save.
  let readerRevision = 0;
  const paperWarning = () => restoreError || paperError || resumeWarning;
  function paperInfo({ id, name, file, url, pages, failed }) {
    const kind = file.type === 'application/pdf' ? 'PDF' : file.type.slice(6).toUpperCase();
    return { id, name, kind, url, pages, failed };
  }
  function releasePreview(entry) {
    entry.preview?.abort();
    if (entry.url) URL.revokeObjectURL(entry.url);
  }
  async function renderPreview(entry, signal) {
    try {
      const result = await window.CodeWikiExamPdf.thumbnail(entry.file, signal);
      if (signal.aborted) return;
      if (result?.blob) {
        entry.url = URL.createObjectURL(result.blob);
        entry.pages = result.pages;
      } else entry.failed = true;
    } catch {
      entry.failed = true;
    } finally {
      previewCount--;
      if (!signal.aborted) window.dispatchEvent(new CustomEvent('cw:paperpreview', { detail: entry.id }));
      queuePreviews();
    }
  }
  function queuePreviews() {
    if (!window.CodeWikiExamPdf.thumbnail) return;
    // Limit concurrent PDF decoders even when the user selects many files.
    while (previewCount < 2) {
      const entry = papers.find(paper => !paper.preview);
      if (!entry) return;
      entry.preview = new AbortController();
      previewCount++;
      void renderPreview(entry, entry.preview.signal);
    }
  }
  function syncPapers() {
    const select = el('Files');
    select.replaceChildren(...papers.map(({ name }, i) => new Option((i + 1) + ' · ' + name, i)));
    select.hidden = papers.length < 2;
    select.selectedIndex = Math.max(0, papers.indexOf(shown));
    el('Filename').hidden = !select.hidden;
    el('Filename').textContent = shown?.name || '';
    el('Open').textContent = papers.length ? (shown ? '참고 자료 다시 보기' : '참고 자료 보기') : '참고 자료 열기';
    el('Replace').disabled = readingFiles;
    el('Open').disabled = el('RemoveFile').disabled = el('Back').disabled = readingFiles;
  }

  function saveView() {
    if (!shown || !reader.open) return;
    const next = window.CodeWikiExamPdf.view?.();
    // A background tab closing must not replace a newer position saved elsewhere.
    if (JSON.stringify(shown.view) === JSON.stringify(next)) return;
    shown.view = next;
    if (shown.view && shown.fileId) resume?.put('view:' + shown.fileId, shown.view);
  }
  window.addEventListener('cw:paperview', saveView);
  window.addEventListener('pagehide', saveView);
  function remember() {
    if (resume && !maintenance && !restoring && !switchingWorkspace) window.CodeWikiPlanner?.remember?.();
  }
  function savedScroll() {
    const last = programOf(current()) && resume?.get('screen');
    return last && sameList(last) && Number.isFinite(last.panel?.scroll) ? last.panel.scroll : 0;
  }
  function panelState() {
    // The basket editor is local to the input screen. Sync only checklist positions.
    const mode = reader.open ? (previewOnlyOpen ? 'preview' : 'reader') : !panel.hidden && !editingItems ? 'panel' : null;
    const scroll = panel.hidden || previewOnlyOpen || editingItems ? savedScroll() : items.parentElement.scrollTop;
    // Restore the position without launching a window on page load.
    return { mode: popup ? null : mode, pending: pending.checked, scroll };
  }
  function restorePanel(view) {
    if (!key || maintenance || !view || !inPlanner() || reader.open || popup) return;
    pending.checked = !!view.pending;
    editingItems = false;
    renderItems();
    if (view.mode === 'preview' && papers.length) openPaper(undefined, true);
    else if (view.mode === 'reader' && papers.length) openPaper();
    else if (view.mode === 'panel' || view.mode === 'reader') open(true);
    if (Number.isFinite(view.scroll)) items.parentElement.scrollTop = view.scroll;
  }
  // Keep the same Program checklist mounted. Only the reader and available
  // space differ between a wiki article and the planner.
  function switchWorkspace(planner) {
    if (!key || !!plannerWorkspace === planner) return;
    if (popup) {
      plannerWorkspace = planner;
      return;
    }
    const target = otherPanel;
    const source = panelState();
    otherPanel = { mode: source.mode, ...listContext(),
      docked: reader.open ? !restoreHidden : source.mode === 'panel', paperId: shown?.id };
    plannerWorkspace = planner;
    switchingWorkspace = true;
    try {
      returnToWiki();
      endItemEdit();
      const view = sameList(target) ? target : null;
      const guided = !!programOf(current());
      const keepOpen = guided && (source.mode === 'panel' || source.mode === 'reader');
      const dock = keepOpen || view?.docked;
      setDocked(Boolean(dock && (planner || !coversArticle())));
      if (planner && (view?.mode === 'reader' || view?.mode === 'preview')) {
        const index = papers.findIndex(entry => entry.id === view.paperId);
        if (index >= 0) openPaper(index, view.mode === 'preview');
        else if (view.mode === 'reader') setDocked(true);
      }
      items.parentElement.scrollTop = source.scroll;
    } finally {
      switchingWorkspace = false;
    }
  }
  if (items.parentElement) {
    items.parentElement.onscroll = () => {
      if (!panel.hidden && !(panel.ownerDocument || document).hidden && !previewOnlyOpen) remember();
    };
  }
  function applyPapers(snapshot) {
    if (!Array.isArray(snapshot.files)) throw Error('invalid-file-list');
    const previous = new Map(papers.map(entry => [entry.fileId, entry]));
    const next = snapshot.files.map(({ id, name, file }) => {
      if (!id || typeof id !== 'string' || typeof name !== 'string' || !(file instanceof Blob)) throw Error('invalid-file');
      return previous.get(id) || { id: ++paperId, fileId: id, name, file, view: resume.get('view:' + id) };
    });
    const index = papers.indexOf(shown);
    const removedCurrent = shown && !next.includes(shown);
    for (const paper of papers) if (!next.includes(paper)) releasePreview(paper);
    papers.splice(0, papers.length, ...next);
    revision = snapshot.revision;
    restoreError = '';
    if (removedCurrent) {
      shown = null;
      window.CodeWikiExamPdf.close();
      if (reader.open && papers.length) openPaper(Math.min(index, papers.length - 1));
      else if (reader.open) returnToWiki();
    }
    syncPapers();
    queuePreviews();
  }

  function finishFileOperation() {
    const initial = restoring;
    restoring = readingFiles = false;
    syncPapers();
    if (!initial || paperWarning()) message(paperWarning());
    notifyPlan();
    if (reloadRequested) {
      reloadRequested = false;
      void restorePapers();
    }
  }
  function restoreChecklistPosition() {
    const last = programOf(current()) && resume?.get('screen');
    const view = sameList(last) ? last : null;
    window.CodeWikiPlanner?.restoreStep?.(view);
    pending.checked = !!view?.panel?.pending;
    editingItems = false;
  }
  function importAccount(snapshot, recovered) {
    if (recovered) showSyncNotice('다른 기기의 목록을 불러왔어요. 이 기기에서 따로 수정한 목록은 복구본으로 보관했어요.');
    if (!load()) return;
    restoreChecklistPosition();
    render();
    if (restoring) return; // Initial restore applies the files and screen together.
    applyPapers(snapshot);
    window.CodeWikiPlanner?.resumeAccount?.();
    notifyPlan();
  }
  async function restorePapers(initial = false) {
    if (!resume) return;
    if (readingFiles) { reloadRequested = true; return; }
    const version = ++readVersion;
    const session = resume;
    restoring = initial;
    readingFiles = true;
    syncPapers();
    try {
      if (initial && cloud) await cloud.start();
      if (version !== readVersion || session !== resume) return;
      const snapshot = await session.read();
      if (version !== readVersion || session !== resume) return;
      if (initial || restoreError || snapshot.revision !== revision) applyPapers(snapshot);
    } catch {
      if (version !== readVersion || session !== resume) return;
      restoreError = '저장한 참고 자료를 불러오지 못했어요. 이 브라우저의 저장 권한을 확인해 주세요.';
    } finally {
      if (version === readVersion && session === resume) finishFileOperation();
    }
  }
  window.addEventListener('storage', event => {
    if (resume && event.key === resume.revisionKey && resume.get('revision') !== revision) void restorePapers();
  });
  function refreshPapers() {
    if (resume && !readingFiles && (restoreError || resume.get('revision') !== revision)) void restorePapers();
  }
  window.addEventListener('focus', refreshPapers);
  window.addEventListener('pageshow', refreshPapers);
  window.addEventListener('online', () => cloud?.schedule(true));
  window.addEventListener('focus', () => { if (!restoring && !maintenance) cloud?.schedule(true); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      saveView();
      void cloud?.flush();
    }
  });
  window.addEventListener('beforeunload', event => {
    if (key && ((readingFiles && !restoring) || storageWarning || resumeWarning)) {
      event.preventDefault();
      event.returnValue = '';
    }
  });

  function discardPapers() {
    readVersion++;
    restoring = reloadRequested = previewOnlyOpen = false;
    revision = null;
    readingFiles = false;
    restoreError = paperError = '';
    shown = null;
    papers.forEach(releasePreview);
    papers.length = 0;
    el('File').value = '';
    window.CodeWikiExamPdf.close();
    syncPapers();
  }

  function setReaderPreview(only) {
    previewOnlyOpen = only;
    reader.classList.toggle('exam-preview', only);
  }

  function openPaper(index, previewOnly = false) {
    if (index === undefined) {
      const selected = shown?.fileId || resume?.get('selected');
      index = Math.max(0, shown ? papers.indexOf(shown) : papers.findIndex(p => p.fileId === selected));
    }
    const paper = papers[index];
    if (!key || maintenance || !paper) return false;
    readerRevision++;
    if (!reader.open) {
      endItemEdit();
      const scroll = items.parentElement.scrollTop;
      restoreHidden = panel.hidden && !popup;
      if (popup && popup.innerWidth < 801) resizePopup(true);
      setReaderPreview(previewOnly);
      panel.hidden = false;
      reader.append(panel);
      el('Open').hidden = true;
      reader.showModal();
      items.parentElement.scrollTop = scroll;
      if (!previewOnly && steps.hidden) text.focus();
      else el('Resume').focus();
    }
    if (shown !== paper) {
      if (shown) saveView();
      shown = paper;
      if (paper.fileId) resume?.put('selected', paper.fileId);
      el('Selection').hidden = true;
      syncPapers();
      window.CodeWikiExamPdf.load(paper.file, paper.view);
      // load() applies defaults and ignores legacy scroll offsets before decoding.
      // Keep that baseline local so closing an untouched tab cannot overwrite another tab's view.
      paper.view = window.CodeWikiExamPdf.view?.() ?? paper.view;
    }
    remember();
    return true;
  }

  function returnToWiki() {
    readerRevision++;
    if (!reader.open) return;
    saveView();
    const scroll = items.parentElement.scrollTop;
    reader.close();
    setReaderPreview(false);
    reader.before(panel);
    if (popup && popup.innerWidth >= 801) resizePopup(false);
    el('Open').hidden = false;
    if (restoreHidden) panel.hidden = true;
    else {
      items.parentElement.scrollTop = scroll;
      if (!switchingWorkspace && !maintenance) el('Open').focus();
    }
    remember();
  }

  function closeReference() {
    if (!reader.open) return;
    // Starting a checklist can open both panes directly from the input screen.
    // Keep the checklist docked unless this was a file-picker preview.
    if (!previewOnlyOpen) {
      restoreHidden = false;
      setDocked(true);
    }
    returnToWiki();
  }

  function closePapers() {
    returnToWiki();
    discardPapers();
    message();
    notifyPlan();
  }

  async function deleteSavedPapers(entries) {
    if (!resume || readingFiles || !entries.length) return false;
    const version = ++readVersion;
    readingFiles = true;
    paperError = '';
    syncPapers();
    notifyPlan();
    try {
      const snapshot = await resume.commit([], new Set(entries.map(entry => entry.fileId)));
      if (version !== readVersion) return false;
      applyPapers(snapshot);
      return true;
    } catch {
      if (version === readVersion) paperError = '자료 삭제를 저장하지 못했어요. 기존 파일을 유지합니다.';
      return false;
    } finally {
      if (version === readVersion) finishFileOperation();
    }
  }
  function removePaper(index) {
    if (!key || !Number.isInteger(index) || !papers[index]) return false;
    if (resume) {
      if (!ask('‘' + papers[index].name + '’을 참고 자료에서 삭제할까요? 동기화된 모든 기기에 적용돼요.')) return false;
      return deleteSavedPapers([papers[index]]);
    }
    const [removed] = papers.splice(index, 1);
    releasePreview(removed);
    if (!papers.length) {
      closePapers();
      return true;
    }
    if (removed === shown) {
      shown = null;
      window.CodeWikiExamPdf.close();
      if (reader.open) openPaper(Math.min(index, papers.length - 1));
    }
    syncPapers();
    notifyPlan();
    return true;
  }

  async function addPapers(files, preview = false) {
    const batch = Array.from(files || []);
    if (!key || !batch.length || readingFiles) return 0;
    const version = ++readVersion;
    const requestedAt = readerRevision;
    const shouldPreview = () => preview && requestedAt === readerRevision;
    readingFiles = true;
    paperError = '';
    syncPapers();
    notifyPlan();
    const found = await Promise.all(batch.map(async file => {
      try {
        const type = await paperType(file);
        if (type) return { name: file.name || '참고 자료', file: file.type === type ? file : file.slice(0, file.size, type) };
      } catch { /* A single unreadable file must not discard the rest. */ }
      return null;
    }));
    if (version !== readVersion) return 0;
    if (resume) {
      try {
        // Files chosen in a popup must enter storage as Blobs of the owning window.
        const added = found.filter(Boolean).map(({ name, file }) =>
          ({ id: crypto.randomUUID(), name, file: new Blob([file], { type: file.type }) }));
        if (added.length) {
          const snapshot = await resume.commit(added);
          if (version !== readVersion) return 0;
          applyPapers(snapshot);
          if (shouldPreview()) openPaper(papers.findIndex(entry => entry.fileId === added[0].id));
        }
        const skipped = batch.length - added.length;
        if (skipped) paperError = '파일 ' + skipped + '개를 열 수 없어요. PDF 또는 이미지를 선택해 주세요.';
        return added.length;
      } catch (error) {
        if (version === readVersion) paperError = error?.name === 'QuotaExceededError'
          ? '기기 저장 공간이 부족해 새 파일을 저장하지 못했어요. 공간을 확보한 뒤 다시 선택해 주세요.'
          : '새 파일을 저장하지 못했어요. 브라우저 저장 권한을 확인하고 다시 선택해 주세요.';
        return 0;
      } finally {
        if (version === readVersion) finishFileOperation();
      }
    }
    readingFiles = false;
    const start = papers.length;
    for (const entry of found) if (entry) papers.push({ ...entry, id: ++paperId });
    const skipped = batch.length - (papers.length - start);
    if (skipped) paperError = '파일 ' + skipped + '개를 열 수 없어요. PDF 또는 이미지(PNG, JPG, WebP, GIF, BMP, AVIF)를 선택해 주세요.';
    message(paperError);
    syncPapers();
    if (shouldPreview() && papers.length > start) openPaper(start);
    notifyPlan();
    queuePreviews();
    return papers.length - start;
  }

  el('Open').onclick = () => papers.length ? openPaper() : el('File').click();
  el('Replace').onclick = () => el('File').click();
  el('Files').onchange = e => openPaper(e.target.selectedIndex);
  el('RemoveFile').onclick = () => removePaper(papers.indexOf(shown));
  el('Resume').onclick = closeReference;
  el('Back').onclick = () => {
    if (!resume) return closePapers();
    if (ask('참고 자료 ' + papers.length + '개를 모두 삭제할까요? 동기화된 모든 기기에 적용되며 체크리스트는 유지돼요.')) {
      return deleteSavedPapers(papers);
    }
  };
  reader.oncancel = e => { e.preventDefault(); closeReference(); };
  el('File').onchange = e => {
    const batch = Array.from(e.target.files);
    e.target.value = '';
    return addPapers(batch, true);
  };

  // One checklist, one account session. Move the live controls to a blank
  // same-origin window rather than starting a second copy of the sync client.
  const popupWidth = wide => Math.min(wide ? 1160 : 460, window.screen.availWidth);
  const popupWarning = '팝업을 열 수 없어 이 화면에 체크리스트를 열었어요.';
  let popupAnchor;
  function resizePopup(wide) {
    // Browsers that open a tab or prohibit resizing use the responsive layout.
    try { popup.resizeTo(popupWidth(wide), popup.outerHeight); } catch {}
  }
  function releasePopup() {
    if (el('Alert').textContent === popupWarning) message();
    if (!popup) return;
    const child = popup;
    popup = null;
    themeObserver?.disconnect();
    themeObserver = null;
    popupAnchor.replaceWith(panel, reader);
    popupAnchor = null;
    if (!child.closed) child.close();
  }
  function focusPopup() {
    if (!popup) return false;
    if (popup.closed) {
      open(false);
      return false;
    }
    // A file-picker preview may still be open when the planner starts.
    // Reveal the checklist in place without reloading the PDF or losing zoom.
    if (previewOnlyOpen) {
      setReaderPreview(false);
      items.parentElement.scrollTop = savedScroll();
      remember();
    }
    popup.focus();
    return true;
  }
  function launchPopup(wide) {
    if (typeof window.open !== 'function' || popup || reader.open || document.documentElement.hasAttribute('data-planner-locked')) return;
    const width = popupWidth(wide);
    const height = Math.min(860, window.screen.availHeight - 72);
    const left = Math.max(0, window.screenX + window.outerWidth - width - 16);
    const top = Math.max(0, window.screenY + 12);
    let child;
    try {
      child = window.open('', '_blank', `popup=yes,resizable=yes,width=${width},height=${height},left=${left},top=${top}`);
    } catch { /* Use the in-page checklist when the browser denies popup access. */ }
    if (!child || child.closed) {
      message(popupWarning);
      return;
    }
    popup = child;
    popupAnchor = document.createComment('checklist');
    panel.before(popupAnchor);
    try {
      const doc = child.document;
      doc.open();
      doc.write('<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body></body></html>');
      doc.close();
      doc.title = '체크리스트 · 코드플래너';
      doc.documentElement.className = 'exam-popup';
      const syncTheme = () => {
        doc.documentElement.dataset.theme = document.documentElement.dataset.theme || 'light';
        if (document.documentElement.hasAttribute('data-planner-locked')) open(false);
      };
      syncTheme();
      themeObserver = new window.MutationObserver(syncTheme);
      themeObserver.observe(document.documentElement, { attributes:true, attributeFilter:['data-theme', 'data-planner-locked'] });
      for (const link of document.querySelectorAll('link[rel="stylesheet"]')) {
        // Size the reader before the first PDF render, including offline.
        if (/\/css\/(?:style|theme|exam-checklist|planner)\.css$/.test(new URL(link.href).pathname)) {
          try {
            const style = doc.createElement('style');
            style.textContent = Array.from(link.sheet.cssRules, rule => rule.cssText).join('\n');
            doc.head.append(style);
            continue;
          } catch { /* A file:// sheet can be opaque. Load it by URL below. */ }
        } else if (link.getAttribute('href').startsWith('css/')) continue;
        const copy = doc.importNode(link, false);
        copy.href = link.href;
        doc.head.append(copy);
      }
      child.opener = null;
      doc.body.append(panel, reader);
      otherPanel = null;
      doc.addEventListener('selectionchange', updateSelection);
      child.addEventListener('pagehide', () => { if (popup === child) open(false); }, { once:true });
      child.addEventListener('resize', () => window.CodeWikiExamPdf.fitViewport?.());
      child.addEventListener('focus', () => {
        refreshLists();
        refreshPapers();
        if (!restoring && !maintenance) cloud?.schedule(true);
        if (document.hidden) void window.CodeWikiTelemetry?.syncNow?.(true);
      });
      // The original tab may be behind SAP or another browser tab.
      child.setInterval(() => {
        if (document.hidden && !doc.hidden) void window.CodeWikiTelemetry?.syncNow?.(true);
      }, 60000);
      child.focus();
    } catch {
      releasePopup();
      message(popupWarning);
    }
  }
  window.addEventListener('pagehide', () => { if (popup) open(false); });

  function setDocked(visible) {
    visible = visible && !maintenance;
    if (!visible) endItemEdit();
    panel.hidden = !visible;
    el('Selection').hidden = true;
    document.getElementById('appLayout').classList.toggle('exam-docked', visible && !popup);
    toggle.setAttribute('aria-expanded', String(visible));
  }
  function setMaintenance(locked) {
    if (maintenance === locked) return;
    maintenance = locked;
    panel.inert = locked;
    if (locked) {
      showSyncNotice('');
      // Move the checklist out of the modal before the site closes other dialogs.
      open(false);
    }
  }
  function open(visible) {
    if (!visible) returnToWiki();
    const restore = visible && panel.hidden && programOf(current());
    setDocked(visible);
    if (restore) items.parentElement.scrollTop = savedScroll();
    if (visible && steps.hidden) text.focus();
    else if (visible) lists.focus();
    else {
      releasePopup();
      if (!toggle.hidden && inPlanner() && !maintenance) toggle.focus();
    }
    remember();
  }
  function startChecklist() {
    if (!key || maintenance || restoring || window.CodeWikiTelemetry?.isMenuEnabled?.('page:planner') === false) return;
    if (focusPopup() && !editingItems) {
      // The header can open the checklist before a file is chosen.
      if (!reader.open && !shown && papers.length && !steps.hidden) openPaper();
      return;
    }
    editingItems = false;
    progress();
    launchPopup(papers.length && !steps.hidden);
    if (popup) setDocked(true);
    if (papers.length && !steps.hidden) openPaper();
    else open(true);
    items.parentElement.scrollTop = savedScroll();
    if (!steps.hidden) steps.querySelector('.cp-step.is-open .cp-step-toggle, .cp-finished')?.focus?.();
    remember();
  }
  toggle.onclick = () => {
    if (!key || restoring || maintenance || window.CodeWikiTelemetry?.isMenuEnabled?.('page:planner') === false || focusPopup()) return;
    if (panel.hidden && inPlanner() && programOf(current())) startChecklist();
    else {
      if (panel.hidden && inPlanner()) launchPopup(false);
      open(panel.hidden);
    }
  };
  el('Close').onclick = () => open(false);
  panel.onkeydown = e => {
    if (e.key !== 'Escape' || e.isComposing) return;
    e.preventDefault();
    if (!nameForm.hidden) el('CancelName').click();
    else if (reader.open) closeReference();
    else open(false);
  };
  // A suspended tab can miss several storage events. Always compare the
  // latest value, and never redraw over a draft or an unfinished edit.
  function refreshLists() {
    if (!key || unsaved) return;
    let raw;
    try { raw = localStorage.getItem(key); }
    catch {
      storageStatus('저장된 목록을 읽을 수 없어요. 브라우저 저장 설정을 확인해 주세요.');
      notifyPlan();
      return;
    }
    if (raw === saved) {
      if (storageWarning) {
        storageStatus();
        notifyPlan();
      }
      return;
    }
    const editing = (panel.ownerDocument || document).activeElement;
    if (!nameForm.hidden || text.value !== current().draft || (editing === text && text.value.trim()) ||
        (panel.contains(editing) && editing?.matches?.('input[type="text"]'))) {
      storageStatus(editingWarning);
      notifyPlan();
      return;
    }
    const searching = !!(document.activeElement?.classList?.contains?.('dp-search-input') && document.activeElement.value);
    const before = listContext();
    const scroll = items.parentElement.scrollTop;
    const loaded = load(raw, searching);
    notifyPlan();
    if (!loaded) return;
    const retained = sameList(before);
    if (!retained) {
      editingItems = pending.checked = false;
      window.CodeWikiPlanner?.restoreStep?.(null);
    }
    render();
    if (retained) items.parentElement.scrollTop = scroll;
  }
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) refreshLists();
  });
  window.addEventListener('focus', refreshLists);
  window.addEventListener('pageshow', refreshLists);

  function plan() {
    if (!key) return null;
    const list = current();
    const goals = [];
    list.items.forEach((item, index) => {
      if (!isPlanned(item)) return;
      const { text, done } = item;
      const resolved = topicOf(item);
      const { groups } = guide.work(item, resolved);
      const tasks = groups.flatMap(group => group.tasks.map(t =>
        ({ key: t.key, text: t.text, done: t.done, group: group.title })));
      if (!resolved && !tasks.length) tasks.push({ key: 'direct', text, done, group: '직접 추가' });
      goals.push({ topic: resolved?.id || 'direct-' + index, text, done, index, tasks, setup: isSetup(item),
        alvSetup: item.setup === true && item.template === 'alv' && resolved?.id === 'screen-report' });
    });
    return { ...listContext(), title: list.title, items: goals, setupTopics: [...setupTopics()],
      newListFor: programs.filter(needsNewList), warning: storageWarning || resumeWarning || restoreError || paperError };
  }

  // Never replace a learner's work when switching Program types. A fresh,
  // untouched default is the one case where a switch can reuse the list.
  function needsNewList(program) {
    const list = current();
    if (!programOf(list)) return list.items.some(item => item.topic && !accepts(program, item.topic));
    if (program === list.program) return false;
    return !!list.draft || list.items.some(item => !isSetup(item) || item.done || item.extra?.length ||
      guide.work(item, topicOf(item)).count > 0);
  }

  function goalItem(topic, label, shared = completedChecks(current().items)) {
    const text = typeof label === 'string' && label.trim() || topics.get(topic).label;
    const item = { text, topic, planner: true, done: false };
    copyChecks(item, shared);
    return item;
  }

  function screenSetupItem(shared = new Map(), includeGrid = true) {
    const item = { ...goalItem('screen-report', 'Screen 0100 준비', shared), setup: true };
    if (includeGrid) item.template = 'alv';
    return item;
  }

  function chooseProgram(program) {
    if (!key || !programs.includes(program)) return false;
    const previous = current();
    if (programOf(previous) === program && isSetup(previous.items[0])) return true;
    if (needsNewList(program)) {
      const next = blank('과제 ' + (state.lists.length + 1));
      // A list saved before Program selection may contain both kinds of goals.
      // Carry over compatible items independently, leaving the original intact.
      if (!programOf(previous)) {
        next.items = JSON.parse(JSON.stringify(previous.items.filter(item => !item.topic || accepts(program, item.topic))));
      }
      state.active = state.lists.push(next) - 1;
    } else if (programOf(previous)) {
      previous.items = previous.items.filter(item => !isSetup(item));
    }
    const list = current();
    editingItems = false;
    window.CodeWikiPlanner?.restoreStep?.(null);
    list.program = program;
    const id = program + '-start';
    const index = list.items.findIndex(item => item.topic === id);
    const setup = index < 0 ? goalItem(id) : list.items.splice(index, 1)[0];
    setup.planner = true;
    list.items.unshift(setup);
    if (program === 'report' && !list.items.some(item => item.topic === 'screen-report')) {
      list.items.splice(1, 0, screenSetupItem(completedChecks(list.items), !list.items.some(item => item.topic === 'screen-grid')));
    }
    pending.checked = false;
    save();
    render();
    return true;
  }

  // One "모두 담기" click produces one storage write and one panel refresh.
  function addGoals(choices, repeat = false) {
    if (!key) return [];
    const { items } = current();
    const program = programOf(current());
    const setup = setupTopics();
    const existing = new Set(items.filter(item => isPlanned(item)).map(item => topicOf(item)?.id));
    const selected = choices.filter(({id}) => {
      if (!topics.has(id) || !accepts(program, id)) return false;
      if (setup.has(id) || (existing.has(id) && !repeat)) return false;
      existing.add(id);
      return true;
    });
    if (!selected.length) return [];
    const shared = completedChecks(items);
    for (const {id, displayLabel, label} of selected) items.push(goalItem(id, displayLabel || label, shared));
    save();
    renderItems();
    return selected.map(t => t.id);
  }

  function addGoal(id, label, repeat = false) {
    return addGoals([{id, label}], repeat).length > 0;
  }

  function addText(value) {
    if (!key || typeof value !== 'string' || !value.trim()) return false;
    current().items.push({ text: value, planner: true, direct: true, done: false });
    save();
    renderItems();
    return true;
  }

  function goalAt(index) {
    const item = key && Number.isInteger(index) && current().items[index];
    return isPlanned(item) ? item : null;
  }

  window.CodeWikiExamChecklist = {
    addPapers, openPaper, removePaper, startChecklist, paperType,
    async flushAccount() {
      if (!cloud?.current()) return true;
      saveView();
      const active = cloud;
      let timeout;
      try {
        await Promise.race([active.flush(), new Promise(resolve => { timeout = setTimeout(resolve, 8000); })]);
        return !active.pending();
      } finally { clearTimeout(timeout); }
    },
    papers: () => papers.map(paperInfo),
    paperStatus: () => ({ busy: readingFiles, restoring, error: paperWarning(), accept: el('File').accept }),
    readScreen: () => resume?.get('screen'),
    saveScreen(view) {
      if (!resume || maintenance || restoring || !key || switchingWorkspace) return;
      const panel = panelState();
      if (!inPlanner()) {
        if (!programOf(current())) return;
        // A wiki edit changes the shared step, not the planner's search or reader.
        const previous = resume.get('screen');
        const saved = sameList(previous) ? previous : {};
        if (!popup) panel.mode = saved.panel?.mode ?? null;
        view = { ...saved, openPart: view.openPart, openTask: view.openTask };
      }
      resume.put('screen', { ...view, panel, ...listContext() });
    },
    restorePanel, switchWorkspace, setMaintenance,
    plan, chooseProgram, addGoal, addGoals, addText, taskID, setTaskGroup, setGoalTask,
    removeGoal(index) {
      if (!goalAt(index) || isSetup(goalAt(index))) return false;
      removeAt(index);
      return true;
    },
    showGoal(index) {
      if (popup && key && !maintenance) {
        focusPopup();
        closeReference();
      }
      if (!key || maintenance || reader.open || (index !== undefined && !goalAt(index))) return false;
      editingItems = index !== undefined && !!programOf(current());
      progress();
      open(true);
      if (index !== undefined) {
        if (current().items[index].done) pending.checked = false;
        renderItems(index, null, true);
      }
      return true;
    },
    setUser(user, client = window.CodeWikiAuth?.getSupabaseClient?.(), getToken = window.CodeWikiAuth?.getSessionToken) {
      const next = user?.id ? 'cw.exam.v1:' + user.id : '';
      if (key === next && (!cloud || cloud.current())) return;
      saveView();
      cloud?.stop();
      cloud = null;
      syncStatus = '';
      showSyncNotice('');
      resume = null;
      plannerWorkspace = otherPanel = null;
      resumeWarning = '';
      toggle.hidden = true;
      open(false);
      discardPapers();
      steps.replaceChildren();
      steps.onclick = steps.onchange = null;
      steps.hidden = true;
      panel.classList.toggle('exam-guided', false);
      editingItems = false;
      key = next;
      pending.checked = false;
      name.value = text.value = '';
      lists.replaceChildren();
      items.replaceChildren();
      resetRecovery();
      storageStatus();
      state = saved = null;
      window.CodeWikiPlanner?.restoreStep?.(null);
      if (key) {
        const session = window.CodeWikiPlannerResume?.create(key, () => {
          if (resume !== session) return;
          resumeWarning = '현재 작업 위치를 저장할 수 없어요. 브라우저 저장 공간과 권한을 확인해 주세요.';
          message(resumeWarning);
        }, () => { if (resume === session) cloud?.schedule(); });
        resume = session;
        load();
        cloud = window.CodeWikiPlannerSync?.create({
          owner:key, session, client, getToken, status:syncMessage,
          validate: lists => readLists(JSON.stringify(lists)),
          changed: importAccount,
          canImport: () => !maintenance && !unsaved && (restoring || (!readingFiles && nameForm.hidden &&
            !(panel.ownerDocument || document).activeElement?.matches?.('#examPanel input[type="text"], #examText') &&
            !document.activeElement?.matches?.('.dp-search-input:focus')))
        });
        restoreChecklistPosition();
        render();
        if (resume) void restorePapers(true);
        toggle.hidden = false;
      }
      notifyPlan();
    }
  };
})();
