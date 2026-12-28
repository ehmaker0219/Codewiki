(() => {
  'use strict';
  const panel = document.getElementById('examPanel');
  const el = name => (panel.ownerDocument || document).getElementById('exam' + name);
  const lists = el('Lists'), text = el('Text'), items = el('Items'), pending = el('Pending');
  const nameForm = el('NameForm'), name = el('Name');
  const steps = el('Plan');
  const alvPanel = document.getElementById('alvPanel');
  const alvEl = name => (alvPanel?.ownerDocument || document).getElementById('alv' + name);
  let guideView = null;
  const ask = prompt => checklist.current ? checklist.current.confirm(prompt) : confirm(prompt);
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
  let key = '', state, saved;
  let resume = null, restoring = false, resumeWarning = '';
  let storageWarning = '', cloud = null, syncStatus = '';
  const syncLabels = {syncing:'계정 동기화 중…', saved:'계정에 저장됨',
    offline:'기기에 저장 · 동기화 대기', rejected:'기기에만 저장 · 용량과 형식 확인'};
  let syncNotice, noticeTimer;
  function showSyncNotice(text, reason) {
    if (noticeTimer) clearTimeout(noticeTimer);
    syncNotice?.remove();
    syncNotice = null;
    if (!text || !key || maintenance) return;
    const notice = document.createElement('div');
    notice.className = 'exam-sync-notice';
    if (reason) notice.dataset.reason = reason;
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
    if (!reason) noticeTimer = setTimeout(() => showSyncNotice(''), 10000);
  }
  function syncMessage(status) {
    if (status === 'intro') {
      showSyncNotice('체크리스트를 내 계정에 자동 저장해요. 다른 기기에서도 이어 볼 수 있어요.');
      return;
    }
    if (status === 'deletionConflict') {
      showSyncNotice('다른 기기의 변경과 겹쳐 삭제를 자동으로 반영하지 못했어요. 목록과 복구본을 확인하고 필요한 경우 다시 삭제해 주세요.', status);
      return;
    }
    if (status === 'rejected') {
      showSyncNotice('체크리스트가 이 기기에만 저장됐어요. 전체 용량(최대 2 MB)과 형식을 확인해 주세요. 내용을 수정하면 계정에 다시 저장해요.', status);
    }
    if (status === 'saved' && syncNotice?.dataset.reason === 'rejected') showSyncNotice('');
    if (status === 'offline' && syncStatus !== status && !syncNotice) {
      showSyncNotice('계정에 연결하지 못했어요. 기기에 저장한 뒤 자동으로 다시 시도해요.');
    }
    syncStatus = status;
    updateSaveLabel();
  }
  function updateSaveLabel() {
    el('Save').textContent = storageWarning ? '저장되지 않음' :
      syncLabels[syncStatus] || '이 브라우저에 자동 저장';
    if (guideView) alvEl('Save').textContent = el('Save').textContent;
  }
  const current = () => state?.lists[state.active];
  const listContext = (source = state) => ({
    active: source.active, program: programOf(source.lists[source.active]), listGeneration: source.listGeneration
  });
  // ALV always follows the Report walkthrough, even before the planner assigns
  // a Program. The planner's query and checklist still depend on its Program.
  const sameAssignment = view => view?.active === state.active && view.listGeneration === state.listGeneration;
  const sameList = view => sameAssignment(view) && view.program === programOf(current());
  const editingWarning = '다른 탭에서 목록을 변경했어요. 편집 중인 내용을 유지했어요.';

  function message(value = '') {
    el('Alert').textContent = value || storageWarning;
    el('Alert').hidden = !el('Alert').textContent;
    if (guideView) {
      const alert = alvEl('Alert');
      alert.textContent = storageWarning;
      alert.hidden = !storageWarning;
    }
  }

  function storageStatus(warning = '') {
    storageWarning = warning;
    updateSaveLabel();
    message();
  }

  // Keep each assignment's ALV walkthrough separate from its chosen goals.
  // Merely opening the guide never creates tasks or writes to the account.
  function alvItems(list) {
    return list.alv || [
      { topic: 'report-start', text: 'Report Program 만들기', planner: true, done: false },
      { topic: 'screen-report', text: 'Screen 0100 준비', planner: true, done: false, setup: true, template: 'alv' }
    ];
  }

  function separateDefaults(list, program) {
    if (!program || list.manualGoals) return;
    list.manualGoals = true;
    const [first, screen] = list.items;
    if (!first?.planner || first.topic !== program + '-start') return;
    const untouched = item => !item.done && !item.completed && !item.extra?.length;
    if (program === 'report' && screen?.topic === 'screen-report' && screen.setup === true) {
      if (screen.template === 'alv' && !list.alv) {
        list.alv = list.items.splice(0, 2);
        return;
      }
      // Older Screen-only plans retain their own steps if work has started.
      if (!untouched(screen)) return;
      list.items.splice(1, 1);
    }
    if (untouched(first) && first.text === topics.get(first.topic)?.label) list.items.shift();
  }

  const validItem = item => typeof item?.text === 'string' && typeof item.done === 'boolean' &&
    (item.extra === undefined || (Array.isArray(item.extra) && item.extra.every(t =>
      typeof t?.text === 'string' && typeof t.key === 'string' && /^extra-[\w-]+$/.test(t.key))));

  function readLists(raw) {
    const data = JSON.parse(raw);
    if (!Array.isArray(data.lists) || !Number.isInteger(data.active) || !data.lists[data.active] ||
        !data.lists.every(list => typeof list.title === 'string' && typeof list.draft === 'string' &&
          Array.isArray(list.items) && list.items.every(validItem))) throw Error();
    // Older lists may already have finished the preparation in another
    // goal. Reconcile within each list without writing over its saved copy.
    for (const list of data.lists) {
      // A legacy list must not inherit the active list's Program during restore.
      const program = programOf(list) || null;
      if (list.alv !== undefined && (!Array.isArray(list.alv) || list.alv.length !== 2 ||
          !list.alv.every(validItem) || list.alv[0].topic !== 'report-start' || list.alv[1].topic !== 'screen-report' ||
          list.alv[1].setup !== true || list.alv[1].template !== 'alv')) throw Error();
      separateDefaults(list, program);
      if (program === 'report') list.items.forEach(item => window.CodeWikiPlannerGoals?.splitReportSelection?.(item));
      // A completed ALV guide covers the steps saved at the time, not later additions.
      const walkthrough = list.alv?.[1];
      if (walkthrough?.done && Array.isArray(walkthrough.completed?.['screen-report'])) {
        guide.updateWork(walkthrough, topics.get('screen-report'), { restore: true });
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

  const popupTitle = () => el('Heading').textContent + ' · 코드플래너';
  function progress(goalIndex) {
    const planner = window.CodeWikiPlanner;
    // A Program list has one set of steps and one progress denominator in both apps.
    const guided = !!(programOf(current()) && planner?.renderPanel);
    const showSteps = guided && !editingItems;
    const heading = editingItems ? '담은 할 일' : '체크리스트';
    el('Delete').hidden = false;
    el('Heading').textContent = heading;
    if (checklist.current) checklist.current.document.title = popupTitle();
    panel.setAttribute('aria-label', heading);
    el('Close').title = heading + ' 닫기';
    el('Close').setAttribute('aria-label', el('Close').title);
    panel.classList.toggle('exam-guided', showSteps);
    steps.hidden = !showSteps;
    let all = current().items;
    if (showSteps) all = planner.renderPanel(steps, plan(), pending.checked, goalIndex);
    else if (guided && planner.orderedTasks) all = planner.orderedTasks(plan().items, current().program);
    showProgress(el, all, pending.checked);
  }
  function showProgress(get, all, remaining) {
    const done = all.filter(item => item.done).length;
    get('Count').textContent = done + ' / ' + all.length + ' 완료';
    get('Progress').max = all.length || 1;
    get('Progress').value = done;
    get('Empty').textContent = !all.length ? '할 일을 직접 쓰거나 읽고 있는 문구를 드래그해 추가하세요.' :
      remaining && done === all.length ? '모두 완료했어요.' : '';
  }
  function endItemEdit() {
    if (!editingItems) return;
    editingItems = false;
    progress();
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
      const details = row.querySelector('.exam-help');
      details.querySelector('summary').textContent = guide.summary(info);
      const body = details.querySelector('.exam-body');
      const fill = () => { body.innerHTML = guide.hint(info); };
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

  function fillLists(selector) {
    selector.replaceChildren(...state.lists.map((list, i) => new Option(
      list.title + (programOf(list) ? (list.program === 'report' ? ' · Report' : ' · Module Pool') : ''), i)));
    selector.selectedIndex = state.active;
  }
  function render() {
    nameForm.hidden = true;
    lists.parentElement.hidden = false;
    fillLists(lists);
    renderGuide(true);
    text.value = current().draft;
    el('Submit').disabled = !text.value.trim();
    items.replaceChildren();
    renderItems();
    items.parentElement.scrollTop = 0;
  }

  function select(index, focus = true) {
    state.active = index;
    window.CodeWikiPlanner?.restoreStep?.(null);
    editingItems = false;
    pending.checked = false;
    save();
    render();
    if (focus) (steps.hidden ? text : lists).focus();
    remember();
  }

  function bindListControls(get, secondary = false) {
    const lists = get('Lists'), nameForm = get('NameForm'), name = get('Name');
    function editName(create) {
      lists.parentElement.hidden = true;
      nameForm.hidden = false;
      nameForm.dataset.action = create ? 'new' : 'rename';
      name.value = create ? '과제 ' + (state.lists.length + 1) : current().title;
      name.select();
    }

    get('New').onclick = () => editName(true);
    get('Rename').onclick = () => editName(false);
    get('CancelName').onclick = () => { nameForm.hidden = true; lists.parentElement.hidden = false; lists.focus(); };
    lists.onchange = () => select(lists.selectedIndex, !secondary);
    nameForm.onsubmit = e => {
      e.preventDefault();
      const title = name.value.trim();
      if (!title) return name.focus();
      nameForm.hidden = true;
      lists.parentElement.hidden = false;
      if (nameForm.dataset.action === 'new') {
        state.lists.push(blank(title));
        select(state.lists.length - 1, !secondary);
      } else {
        current().title = title;
        save();
        render();
        lists.focus();
      }
    };
  }
  bindListControls(el);
  el('Delete').onclick = () => {
    if (!ask('‘' + current().title + '’ 목록과 모든 항목을 삭제할까요?')) return;
    // A shifted list or the new blank list can reuse the same index and Program.
    const nextGeneration = (state.listGeneration ?? 0) + 1;
    // Store positions only, never the deleted text. A generation gap (e.g.
    // an older client deleting a list) invalidates the previous sequence.
    const history = state.deletions;
    const indices = history?.generation === state.listGeneration && Array.isArray(history?.indices)
      ? history.indices.slice(-31) : [];
    indices.push(state.active);
    state.lists.splice(state.active, 1);
    if (!state.lists.length) state = initial();
    state.listGeneration = nextGeneration;
    state.deletions = { generation: nextGeneration, indices };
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

  function selection() {
    const selected = window.getSelection();
    const source = document.getElementById('articleContainer');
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
    window.getSelection().removeAllRanges();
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
  const menuLocked = () => window.CodeWikiTelemetry?.isMenuEnabled?.('page:planner') === false;
  const alvLocked = () => menuLocked() || window.CodeWikiTelemetry?.isMenuEnabled?.('page:alv') === false;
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
  function setTaskGroup(members, checked, view) {
    if (!key || !members?.length || typeof checked !== 'boolean') return false;
    const alv = view === 'alv' ? alvItems(current()) : null;
    const updates = new Map();
    for (const { index, key: task } of members) {
      if (!Number.isInteger(index)) return false;
      const item = alv ? alv[index] : goalAt(index);
      if (!item) return false;
      if (!updates.has(item)) {
        const topic = topicOf(item, alv ? 'report' : programOf(current()));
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
    if (alv) {
      current().alv = alv;
      save(false);
      if (guideView) renderGuide();
      else progress();
    } else finishChecks(new Set(updates.keys()));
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
    body.innerHTML = guide.hint(info);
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
  function handlePanelLink(e) {
    if (e.button > 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const link = e.target.closest('a[data-doc]');
    if (!link && !e.target.closest('a[data-snippet]')) return;
    if (e.currentTarget === alvPanel ? alvWindow.current : checklist.current) {
      if (link && !link.target) {
        e.preventDefault();
        window.CodeWikiApp?.openDocLink?.(link);
      }
      if (!link?.target) window.focus();
      return;
    }
    if (e.currentTarget === alvPanel) closeGuide();
    else open(false);
  };
  panel.onclick = handlePanelLink;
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

  function remember() {
    if (resume && !maintenance && !restoring && !switchingWorkspace) window.CodeWikiPlanner?.remember?.();
  }
  function savedScroll() {
    const last = resume?.get('screen');
    return last && sameList(last) && !last.panel?.alv && Number.isFinite(last.panel?.scroll) ? last.panel.scroll : 0;
  }
  function panelState() {
    // The basket editor is local to the input screen. Sync only checklist positions.
    const mode = !panel.hidden && !editingItems ? 'panel' : null;
    const scroll = mode ? items.parentElement.scrollTop : savedScroll();
    // Restore the position without launching a window on page load.
    return { mode: checklist.current ? null : mode, pending: pending.checked, scroll };
  }
  function restorePanel(view) {
    if (!key || maintenance || menuLocked() || !view || !inPlanner() || checklist.current) return;
    if (view.alv) return;
    pending.checked = !!view.pending;
    editingItems = false;
    renderItems();
    // Older versions could save an open checklist beside a document.
    if (view.mode === 'panel' || view.mode === 'reader') open(true);
    if (Number.isFinite(view.scroll)) items.parentElement.scrollTop = view.scroll;
  }
  // Keep the checklist and scroll position when moving between the wiki and planner.
  function switchWorkspace(planner) {
    if (!key || !!plannerWorkspace === planner) return;
    plannerWorkspace = planner;
    // Inline guidance belongs to the workspace that launched it. A separate
    // window can stay open while the learner follows a document link.
    if (!alvWindow.current) closeGuide();
    if (checklist.current) return;
    const target = otherPanel;
    const source = panelState();
    otherPanel = { scroll: source.scroll, docked: source.mode === 'panel', ...listContext() };
    switchingWorkspace = true;
    try {
      endItemEdit();
      const view = sameList(target) ? target : null;
      const guided = !!programOf(current());
      const keepOpen = guided && source.mode === 'panel';
      const dock = keepOpen || view?.docked;
      setPageVisible(Boolean(dock && planner));
      items.parentElement.scrollTop = planner && view?.docked ? view.scroll : source.scroll;
    } finally {
      switchingWorkspace = false;
    }
  }
  if (items.parentElement) {
    items.parentElement.onscroll = () => {
      if (!panel.hidden && !(panel.ownerDocument || document).hidden) remember();
    };
  }
  function restoreChecklistPosition() {
    const last = resume?.get('screen');
    const view = sameList(last) ? last : null;
    if (view?.panel?.alv) {
      window.CodeWikiPlanner?.restoreStep?.(null);
      pending.checked = editingItems = false;
      return;
    }
    window.CodeWikiPlanner?.restoreStep?.(view);
    pending.checked = !!view?.panel?.pending;
    editingItems = false;
  }
  function importAccount(recovered) {
    if (recovered) showSyncNotice('다른 기기의 목록을 불러왔어요. 이 기기에서 따로 수정한 목록은 복구본으로 보관했어요.');
    if (!load()) return;
    restoreChecklistPosition();
    render();
    if (restoring) return;
    window.CodeWikiPlanner?.resumeAccount?.();
    notifyPlan();
  }
  async function restoreAccount(active) {
    restoring = true;
    try {
      await active.start();
    } catch {
      if (cloud === active) syncMessage('offline');
    } finally {
      if (cloud === active) {
        restoring = false;
        notifyPlan();
        routeAlv();
      }
    }
  }
  window.addEventListener('online', () => cloud?.schedule(true));
  window.addEventListener('focus', () => { if (!restoring && !maintenance) cloud?.schedule(true); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) void cloud?.flush();
  });
  window.addEventListener('beforeunload', event => {
    if (key && (storageWarning || resumeWarning)) {
      event.preventDefault();
      event.returnValue = '';
    }
  });

  // One checklist, one account session. Move the live controls to a blank
  // same-origin window rather than starting a second copy of the sync client.
  const popupWarning = '팝업을 열 수 없어 이 화면에 표시했어요.';
  function createPopup(root, get, title, onClose) {
    let popupAnchor, popupObserver, popup = null;
    function warn(value = '') {
      const alert = get('Alert');
      alert.textContent = value || storageWarning;
      alert.hidden = !alert.textContent;
    }
    function releasePopup() {
      if (get('Alert').textContent === popupWarning) warn();
      if (!popup) return;
      const child = popup;
      popup = null;
      popupObserver?.disconnect();
      popupObserver = null;
      popupAnchor.replaceWith(root);
      popupAnchor = null;
      if (!child.closed) child.close();
    }
    function focusPopup() {
      if (!popup) return false;
      if (popup.closed) {
        onClose();
        return false;
      }
      popup.focus();
      // If focus did not restore a minimized window, move the same controls
      // (including any draft) into a fresh popup before closing the old one.
      if (popup.document.hidden) launchPopup();
      return true;
    }
    function launchPopup() {
      if (root.hidden || maintenance || (root === alvPanel ? alvLocked() : menuLocked()) || typeof window.open !== 'function' || document.documentElement.hasAttribute('data-planner-locked')) return;
      const width = Math.min(460, window.screen.availWidth);
      const height = Math.min(860, window.screen.availHeight - 72);
      const left = Math.max(0, window.screenX + window.outerWidth - width - 16 - (root === alvPanel ? width + 8 : 0));
      const top = Math.max(0, window.screenY + 12);
      let child;
      try {
        child = window.open('', '_blank', `popup=yes,resizable=yes,width=${width},height=${height},left=${left},top=${top}`);
      } catch { /* Use the in-page checklist when the browser denies popup access. */ }
      if (!child || child.closed) {
        if (!popup) warn(popupWarning);
        return;
      }
      let observer;
      try {
        const doc = child.document;
        doc.open();
        doc.write('<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body></body></html>');
        doc.close();
        doc.title = title();
        doc.documentElement.className = 'exam-popup';
        const syncTheme = () => {
          doc.documentElement.dataset.theme = document.documentElement.dataset.theme || 'light';
          if (popup === child && document.documentElement.hasAttribute('data-planner-locked')) onClose();
        };
        syncTheme();
        observer = new window.MutationObserver(syncTheme);
        observer.observe(document.documentElement, { attributes:true, attributeFilter:['data-theme', 'data-planner-locked'] });
        for (const link of document.querySelectorAll('link[rel="stylesheet"]')) {
          // Reuse the checklist styles even when the new window is offline.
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
        child.addEventListener('pagehide', () => { if (popup === child) onClose(); }, { once:true });
        child.addEventListener('focus', () => {
          refreshLists();
          if (!restoring && !maintenance) cloud?.schedule(true);
          if (document.hidden) void window.CodeWikiTelemetry?.syncNow?.(true);
        });
        // The original tab may be behind SAP or another browser tab.
        child.setInterval(() => {
          if (document.hidden && !doc.hidden) void window.CodeWikiTelemetry?.syncNow?.(true);
        }, 60000);
        const previous = popup;
        const position = get('Plan').parentElement.scrollTop;
        if (!previous) {
          popupAnchor = document.createComment('checklist');
          root.before(popupAnchor);
        }
        doc.body.append(root);
        popupObserver?.disconnect();
        popupObserver = observer;
        popup = child;
        if (root === panel) otherPanel = null;
        syncTaskPanels();
        get('Plan').parentElement.scrollTop = position;
        if (previous) previous.close();
        child.focus();
      } catch {
        observer?.disconnect();
        if (popup === child) { releasePopup(); syncTaskPanels(); }
        else {
          child.close();
          if (!popup) popupAnchor?.remove();
        }
        if (!popup) warn(popupWarning);
      }
    }
    return { get current() { return popup; }, release: releasePopup, focus: focusPopup, launch: launchPopup };
  }
  const checklist = createPopup(panel, el, popupTitle, () => open(false));
  const alvWindow = createPopup(alvPanel, alvEl, () => 'ALV 만들기 · 코드위키', closeGuide);
  el('Popup').onclick = checklist.launch;
  window.addEventListener('pagehide', () => {
    if (checklist.current) open(false);
    if (alvWindow.current) closeGuide();
  });
  const alvHash = '#alv';
  const wikiHome = '#doc/welcome-abap';
  let returnHash = wikiHome;
  function leaveAlvPage() {
    if (window.location?.hash === alvHash) {
      window.location.hash = window.CodeWikiApp?.returnDestination?.(returnHash) || returnHash;
    }
  }
  function routeAlv(event) {
    if (!alvPanel) return;
    if (window.location?.hash !== alvHash) {
      if (guideView && !alvWindow.current) closeGuide();
      return;
    }
    if (event?.oldURL) {
      const previous = new URL(event.oldURL).hash;
      returnHash = previous || wikiHome;
    }
    // A direct link can arrive before login and the account's saved progress.
    if (!key || restoring || maintenance) return;
    if (alvLocked()) {
      window.location.hash = wikiHome;
      return;
    }
    window.CodeWikiApp?.clearDocumentSelection?.();
    window.CodeWikiApp?.setPageTitle?.('ALV 만들기');
    document.getElementById('quizModeBtn')?.classList.add?.('hidden');
    if (alvWindow.current) {
      alvWindow.release();
      syncTaskPanels();
    }
    startAlv();
  }
  if (window.CodeWikiApp?.registerPage) window.CodeWikiApp.registerPage('alv', routeAlv);
  else window.addEventListener('hashchange', routeAlv);

  function setPageVisible(visible) {
    visible = visible && !maintenance && !menuLocked();
    if (!visible) endItemEdit();
    panel.hidden = !visible;
    el('Selection').hidden = true;
    syncTaskPanels();
  }
  function setMaintenance(locked) {
    if (maintenance === locked) return;
    maintenance = locked;
    panel.inert = locked;
    if (locked) {
      showSyncNotice('');
      closeGuide();
      open(false);
    } else routeAlv();
  }
  function open(visible) {
    if (visible && guideView && !alvWindow.current) closeGuide();
    const restore = visible && panel.hidden && programOf(current());
    setPageVisible(visible);
    if (restore) items.parentElement.scrollTop = savedScroll();
    if (visible && steps.hidden) text.focus();
    else if (visible) lists.focus();
    else {
      checklist.release();
      if (inPlanner() && !maintenance && !menuLocked()) document.querySelector?.('[data-action="start"]')?.focus?.({ preventScroll: true });
    }
    remember();
  }
  function startChecklist(goalIndex) {
    if (!key || maintenance || restoring || menuLocked()) return false;
    const targeted = goalIndex !== undefined;
    if (targeted && !goalAt(goalIndex)) return false;
    if (checklist.focus() && !editingItems && !targeted) return true;
    editingItems = false;
    if (targeted && current().items[goalIndex].done) pending.checked = false;
    progress(goalIndex);
    open(true);
    if (!targeted) items.parentElement.scrollTop = savedScroll();
    if (!steps.hidden) {
      const step = steps.querySelector('.cp-step.is-open .cp-step-toggle');
      (step || steps.querySelector('.cp-finished'))?.focus?.();
      if (targeted) step?.scrollIntoView?.({ block: 'start', container: 'nearest' });
    }
    remember();
    return true;
  }
  function editGoal(index) {
    if (!key || maintenance || restoring || menuLocked() ||
        (index !== undefined && !goalAt(index))) return false;
    checklist.focus();
    editingItems = index !== undefined && !!programOf(current());
    if (index !== undefined && current().items[index].done) pending.checked = false;
    progress();
    open(true);
    if (index !== undefined) renderItems(index, null, true);
    return true;
  }
  function syncTaskPanels() {
    const inline = !!guideView && !alvWindow.current;
    const active = inline || (!panel.hidden && !checklist.current);
    document.getElementById('appLayout').classList.toggle('task-page-active', active);
    document.getElementById('appShell')?.classList.toggle('alv-hidden', inline);
  }
  function closeGuide() {
    if (!guideView) return;
    alvWindow.release();
    guideView = null;
    alvPanel.hidden = true;
    alvEl('Plan').replaceChildren();
    alvEl('Plan').onclick = alvEl('Plan').onchange = null;
    alvEl('Lists').replaceChildren();
    alvEl('Name').value = '';
    syncTaskPanels();
  }
  function renderGuide(refresh = false) {
    if (!guideView) return;
    const slot = alvEl('Plan'), filter = alvEl('Pending');
    if (refresh) {
      fillLists(alvEl('Lists'));
      if (!sameAssignment(guideView.context)) {
        guideView.context = listContext();
        guideView.cursor = {openPart:null, openTask:null};
        filter.checked = false;
        alvEl('NameForm').hidden = true;
        alvEl('Lists').parentElement.hidden = false;
        slot.parentElement.scrollTop = 0;
      }
    }
    const tasks = window.CodeWikiPlanner.renderPanel(slot, plan('alv'), filter.checked, undefined, guideView.cursor);
    showProgress(alvEl, tasks, filter.checked);
  }
  function savedAlvPosition(view) {
    if (!sameAssignment(view)) return;
    if (view.alvPosition) return view.alvPosition;
    // Earlier versions stored the ALV cursor and filter in the checklist panel.
    if (view.panel?.alv) return {
      openPart: view.openPart, openTask: view.openTask,
      pending: view.panel.pending, scroll: view.panel.scroll
    };
  }
  function startAlv() {
    if (!key || !alvPanel || maintenance || restoring || alvLocked()) return false;
    if (alvWindow.focus() || guideView) return true;
    if (!panel.hidden && !checklist.current) open(false);
    const position = savedAlvPosition(resume?.get('screen'));
    const cursor = { openPart: position?.openPart ?? null, openTask: position?.openTask ?? null };
    guideView = { cursor, context: listContext(), trigger: document.activeElement };
    alvPanel.hidden = false;
    alvEl('NameForm').hidden = true;
    alvEl('Lists').parentElement.hidden = false;
    alvEl('Pending').checked = !!position?.pending;
    renderGuide(true);
    alvEl('Plan').parentElement.scrollTop = position?.scroll || 0;
    updateSaveLabel();
    alvEl('Alert').textContent = storageWarning;
    alvEl('Alert').hidden = !storageWarning;
    syncTaskPanels();
    alvEl('Close').focus();
    return true;
  }
  if (alvPanel) {
    bindListControls(alvEl, true);
    alvEl('Popup').onclick = () => {
      alvWindow.launch();
      if (alvWindow.current) leaveAlvPage();
    };
    alvEl('Close').onclick = () => {
      const trigger = guideView?.trigger;
      closeGuide();
      leaveAlvPage();
      if (trigger?.isConnected) trigger.focus?.({ preventScroll: true });
    };
    alvEl('Pending').onchange = () => { renderGuide(); remember(); };
    alvEl('Plan').parentElement.onscroll = () => {
      if (guideView && !(alvPanel.ownerDocument || document).hidden) remember();
    };
    alvPanel.onclick = handlePanelLink;
    alvPanel.onkeydown = event => {
      if (event.key !== 'Escape' || event.isComposing) return;
      event.preventDefault();
      if (!alvEl('NameForm').hidden) alvEl('CancelName').click();
      else alvEl('Close').click();
    };
  }
  el('Close').onclick = () => open(false);
  panel.onkeydown = e => {
    if (e.key !== 'Escape' || e.isComposing) return;
    e.preventDefault();
    if (!nameForm.hidden) el('CancelName').click();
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
    if (!nameForm.hidden || (guideView && !alvEl('NameForm').hidden) ||
        text.value !== current().draft || (editing === text && text.value.trim()) ||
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

  function plan(view) {
    if (!key) return null;
    const list = current();
    const alv = view === 'alv';
    const program = alv ? 'report' : programOf(list);
    const source = alv ? alvItems(list) : list.items;
    const goals = [];
    source.forEach((item, index) => {
      if (!isPlanned(item, program)) return;
      const { text, done } = item;
      const resolved = topicOf(item, program);
      const { groups } = guide.work(item, resolved);
      const tasks = groups.flatMap(group => group.tasks.map(t =>
        ({ key: t.key, text: t.text, done: t.done, group: group.title })));
      if (!resolved && !tasks.length) tasks.push({ key: 'direct', text, done, group: '직접 추가' });
      goals.push({ topic: resolved?.id || 'direct-' + index, text, done, index, tasks, setup: alv, alvSetup: alv });
    });
    return { ...listContext(), program, view, title: list.title, items: goals,
      prepared: Array.isArray(list.prepared) ? list.prepared.slice() : [],
      newListFor: programs.filter(needsNewList), warning: storageWarning || resumeWarning };
  }

  // Common preparation belongs to the assignment, outside the optional tasks
  // and the independent ALV walkthrough. Viewing a step never saves a check.
  function setPrepared(context, id, done) {
    if (!key || !sameList(context) || typeof done !== 'boolean' ||
        !window.CodeWikiPlannerSetup?.hasStep(context.program, id)) return false;
    const list = current();
    const checked = new Set(Array.isArray(list.prepared) ? list.prepared : []);
    if (done) checked.add(id);
    else checked.delete(id);
    if (checked.size) list.prepared = [...checked];
    else delete list.prepared;
    save();
    return true;
  }

  // Never replace a learner's work when switching Program types. A fresh,
  // untouched default is the one case where a switch can reuse the list.
  function needsNewList(program) {
    const list = current();
    if (!programOf(list)) return list.items.some(item => item.topic && !accepts(program, item.topic));
    if (program === list.program) return false;
    return !!list.draft || list.items.length > 0 || !!list.prepared?.length;
  }

  function goalItem(topic, label, shared = completedChecks(current().items)) {
    const text = typeof label === 'string' && label.trim() || topics.get(topic).label;
    const item = { text, topic, planner: true, done: false };
    copyChecks(item, shared);
    return item;
  }

  function chooseProgram(program) {
    if (!key || !programs.includes(program)) return false;
    const previous = current();
    if (programOf(previous) === program) return true;
    if (needsNewList(program)) {
      const next = blank('과제 ' + (state.lists.length + 1));
      // A list saved before Program selection may contain both kinds of goals.
      // Carry over compatible items independently, leaving the original intact.
      if (!programOf(previous)) {
        next.items = JSON.parse(JSON.stringify(previous.items.filter(item => !item.topic || accepts(program, item.topic))));
      }
      state.active = state.lists.push(next) - 1;
    }
    const list = current();
    editingItems = false;
    window.CodeWikiPlanner?.restoreStep?.(null);
    list.program = program;
    list.manualGoals = true;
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
    const existing = new Set(items.filter(item => isPlanned(item)).map(item => topicOf(item)?.id));
    const selected = choices.filter(({id}) => {
      if (!topics.has(id) || !accepts(program, id)) return false;
      if (existing.has(id) && !repeat) return false;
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

  // Keep the chosen Foundation steps even if the title matches a different guide.
  function addAction(value, steps) {
    if (!key || typeof value !== 'string' || !value.trim() || !Array.isArray(steps) || !steps.length) return false;
    const keys = new Set();
    const extra = [], completed = [];
    for (const step of steps) {
      if (typeof step?.key !== 'string' || !/^extra-fa-[\w-]+--\d+$/.test(step.key) || keys.has(step.key) ||
          typeof step.text !== 'string' || !step.text.trim()) return false;
      keys.add(step.key);
      extra.push({ key: step.key, text: step.text });
      if (step.done === true) completed.push(step.key);
    }
    const { items } = current();
    if (items.some(item => item.extra?.some(task => keys.has(task.key)))) return false;
    items.push({ text: value, planner: true, direct: true, extra,
      completed: { other: completed }, done: completed.length === extra.length });
    save();
    renderItems();
    return true;
  }

  function goalAt(index) {
    const item = key && Number.isInteger(index) && current().items[index];
    return isPlanned(item) ? item : null;
  }

  window.CodeWikiExamChecklist = {
    startChecklist, startAlv,
    async flushAccount() {
      if (!cloud?.current()) return true;
      const active = cloud;
      let timeout;
      try {
        await Promise.race([active.flush(), new Promise(resolve => { timeout = setTimeout(resolve, 8000); })]);
        return !active.pending();
      } finally { clearTimeout(timeout); }
    },
    isRestoring: () => restoring,
    readScreen: () => resume?.get('screen'),
    saveScreen(view) {
      if (!resume || maintenance || restoring || !key || switchingWorkspace) return;
      const panel = panelState();
      const last = resume.get('screen');
      if (!inPlanner()) {
        if (!guideView && !programOf(current())) return;
        // A wiki edit changes the shared step, not the planner's search.
        const saved = sameList(last) ? last : {};
        if (!checklist.current) panel.mode = saved.panel?.mode ?? null;
        view = { ...saved, openPart: view.openPart, openTask: view.openTask };
      }
      const alvPosition = guideView && sameAssignment(guideView.context) ? {
        ...guideView.cursor, pending: alvEl('Pending').checked,
        scroll: alvEl('Plan').parentElement.scrollTop
      } : savedAlvPosition(last);
      resume.put('screen', { ...view, panel, alvPosition, ...listContext() });
    },
    restorePanel, switchWorkspace, setMaintenance,
    refreshAccess() {
      if (!key || maintenance || menuLocked()) return;
      // Recheck the displayed steps in place, keeping each panel's cursor and filter.
      if (!panel.hidden && !steps.hidden && !editingItems) progress();
      if (guideView && !alvLocked()) renderGuide();
    },
    closeAlvForLock() {
      closeGuide();
      if (window.location?.hash === alvHash) window.location.hash = wikiHome;
    },
    closeForMenuLock() {
      this.closeAlvForLock();
      otherPanel = null;
      if (!panel.hidden) open(false);
    },
    plan, chooseProgram, setPrepared, addGoal, addGoals, addText, addAction, taskID, setTaskGroup, setGoalTask,
    removeGoal(index) {
      if (!goalAt(index)) return false;
      removeAt(index);
      return true;
    },
    editGoal,
    showGoal(index) {
      return key && programOf(current()) ? startChecklist(index) : editGoal(index);
    },
    setUser(user, client = window.CodeWikiAuth?.getSupabaseClient?.(), getToken = window.CodeWikiAuth?.getSessionToken) {
      const next = user?.id ? 'cw.exam.v1:' + user.id : '';
      if (key === next && (!cloud || cloud.current())) return;
      closeGuide();
      cloud?.stop();
      cloud = null;
      syncStatus = '';
      showSyncNotice('');
      resume = null;
      plannerWorkspace = otherPanel = null;
      returnHash = wikiHome;
      resumeWarning = '';
      open(false);
      restoring = false;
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
          canImport: () => !maintenance && !unsaved && (restoring || (nameForm.hidden &&
            (!guideView || alvEl('NameForm').hidden) &&
            !(panel.ownerDocument || document).activeElement?.matches?.('#examPanel input[type="text"], #examText') &&
            !document.activeElement?.matches?.('.dp-search-input:focus')))
        });
        restoreChecklistPosition();
        render();
        if (cloud) void restoreAccount(cloud);
        routeAlv();
      }
      notifyPlan();
    }
  };
})();
