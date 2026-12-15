(() => {
  'use strict';
  const el = name => document.getElementById('exam' + name);
  const panel = el('Panel'), toggle = el('Toggle'), reader = el('Reader');
  const lists = el('Lists'), text = el('Text'), items = el('Items'), pending = el('Pending');
  const nameForm = el('NameForm'), name = el('Name');
  const guide = window.CodeWikiExamGuidance;
  const topics = new Map(guide.topics.map(topic => [topic.id, topic]));
  const phaseNames = new Map(guide.phases);
  const blank = title => ({ title, draft: '', items: [] });
  const initial = () => ({ active: 0, lists: [blank('문제 1')] });
  let key = '', state, saved, hasPaper = false, readVersion = 0;
  let storageWarning = '';
  const current = () => state.lists[state.active];

  function message(value = '') {
    el('Alert').textContent = value || storageWarning;
    el('Alert').hidden = !el('Alert').textContent;
  }

  function storageStatus(warning = '') {
    storageWarning = warning;
    el('Save').textContent = warning ? '저장되지 않음' : '이 브라우저에 자동 저장';
    message();
  }

  function load() {
    state = initial();
    saved = null;
    storageStatus();
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (!Array.isArray(data.lists) || !Number.isInteger(data.active) || !data.lists[data.active] ||
          !data.lists.every(list => typeof list.title === 'string' && typeof list.draft === 'string' &&
            Array.isArray(list.items) && list.items.every(item =>
              typeof item.text === 'string' && typeof item.done === 'boolean' &&
              (item.extra === undefined || (Array.isArray(item.extra) && item.extra.every(t =>
                typeof t.text === 'string' && /^extra-[\w-]+$/.test(t.key))))))) throw Error();
      // Older lists may already have finished the preparation in another
      // goal. Reconcile within each list without writing over its saved copy.
      for (const list of data.lists) {
        const goals = list.items.filter(isGoal);
        if (goals.length < 2) continue;
        const done = completedChecks(goals);
        for (const goal of goals) copyChecks(goal, done);
      }
      state = data;
      saved = raw;
    } catch {
      storageStatus('저장된 목록을 읽을 수 없어요. 브라우저 저장 설정을 확인해 주세요.');
    }
  }

  function notifyPlan() {
    window.dispatchEvent(new CustomEvent('cw:planchange'));
  }

  function save(announce = true) {
    const lastWarning = storageWarning;
    try {
      if (localStorage.getItem(key) !== saved) {
        storageStatus('다른 탭의 변경과 겹쳐 저장하지 못했어요. 작성 내용을 복사하고 새로고침해 주세요.');
        return;
      }
      const raw = JSON.stringify(state);
      localStorage.setItem(key, raw);
      saved = raw;
      storageStatus();
    } catch {
      storageStatus('브라우저에 저장할 수 없어요. 닫기 전에 작성 내용을 복사해 두세요.');
    } finally {
      if (announce || lastWarning !== storageWarning) notifyPlan();
    }
  }

  function progress() {
    const all = current().items;
    const done = all.filter(item => item.done).length;
    el('Count').textContent = done + ' / ' + all.length + ' 완료';
    el('Progress').max = all.length || 1;
    el('Progress').value = done;
    el('Empty').textContent = !all.length ? '할 일을 직접 쓰거나 읽고 있는 문구를 드래그해 추가하세요.' :
      pending.checked && done === all.length ? '모두 완료했어요.' : '';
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
    for (const info of guide.order(current(), pending.checked)) {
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

  function render() {
    nameForm.hidden = true;
    lists.parentElement.hidden = false;
    lists.replaceChildren(...state.lists.map((list, i) => new Option(list.title, i)));
    lists.selectedIndex = state.active;
    text.value = current().draft;
    el('Submit').disabled = !text.value.trim();
    items.replaceChildren();
    renderItems();
    items.parentElement.scrollTop = 0;
  }

  function select(index) {
    state.active = index;
    pending.checked = false;
    save();
    render();
    text.focus();
  }

  function editName(create) {
    lists.parentElement.hidden = true;
    nameForm.hidden = false;
    nameForm.dataset.action = create ? 'new' : 'rename';
    name.value = create ? '문제 ' + (state.lists.length + 1) : current().title;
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
    if (!confirm('‘' + current().title + '’ 목록과 모든 항목을 삭제할까요?')) return;
    state.lists.splice(state.active, 1);
    if (!state.lists.length) state = initial();
    select(Math.min(state.active, state.lists.length - 1));
  };

  text.oninput = () => {
    current().draft = text.value;
    el('Submit').disabled = !text.value.trim();
    save(false);
  };
  text.onkeydown = e => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
      e.preventDefault();
      el('Add').requestSubmit();
    }
  };
  function append(lines) {
    for (const line of lines) current().items.push({ text: line, done: false });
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
    const source = reader.open ? el('Sheet') : document.getElementById('articleContainer');
    if (!selected || selected.isCollapsed || !source?.contains(selected.anchorNode) || !source.contains(selected.focusNode)) return '';
    return selected.toString().replace(/\s+/g, ' ').trim();
  }
  document.addEventListener('selectionchange', () => {
    if (!panel.hidden) el('Selection').hidden = !selection();
  });
  el('Selection').onmousedown = event => event.preventDefault();
  el('Selection').onclick = () => {
    const line = selection();
    if (line) append([line]);
    window.getSelection().removeAllRanges();
  };

  pending.onchange = () => renderItems();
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
    if ((topic === 'screen' || topic.startsWith('screen-')) && commonScreen.has(task)) return 'dynpro:' + task;
    if ((topic === 'no-intervals' || topic === 'single-option') && commonOptions.has(task)) return 'criteria:' + task;
    return topic + ':' + task;
  }
  const isGoal = item => item?.planner === true && topics.has(item.topic);
  // Plain Enter submissions are independent, even when their words or
  // suggestions overlap. Only explicitly chosen guides share completion.
  const isDirect = item => item?.planner === true && item.direct === true && !item.topic;
  const isPlanned = item => isGoal(item) || isDirect(item);
  function completedChecks(goals) {
    const values = new Map();
    for (const item of goals) {
      for (const task of guide.work(item, topics.get(item.topic)).tasks) {
        if (task.done) values.set(taskID(item.topic, task.key), true);
      }
    }
    return values;
  }
  function copyChecks(item, values) {
    const topic = topics.get(item.topic);
    let changed = false;
    for (const task of guide.work(item, topic).tasks) {
      const checked = values.get(taskID(item.topic, task.key));
      if (checked === undefined || checked === task.done) continue;
      guide.updateWork(item, topic, { key: task.key, checked });
      changed = true;
    }
    return changed;
  }

  function updateChecks(item, task, checked) {
    const topic = guide.resolve(item).topic;
    const changed = new Set([item]);
    guide.updateWork(item, topic, task ? { key: task, checked } : { all: checked });
    if (isGoal(item)) {
      const values = new Map(guide.work(item, topic).tasks.filter(t => !task || t.key === task)
        .map(t => [taskID(item.topic, t.key), checked]));
      for (const other of current().items) {
        if (other !== item && isGoal(other) && copyChecks(other, values)) changed.add(other);
      }
    }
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
      if (changed.has(target)) syncTasks(row, target, guide.resolve(target).topic);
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
    const info = { item, ...guide.resolve(item) };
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
    const topic = guide.resolve(item).topic;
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
      if (isDirect(item) && field === 'topic' && e.target.value) {
        if (!topics.has(e.target.value) || current().items.some(i => isGoal(i) && i.topic === e.target.value)) {
          e.target.value = '';
          message('이미 담은 안내예요. 기존 할 일에서 확인하세요.');
          return;
        }
        const checks = completedChecks(current().items.filter(isGoal));
        // Carry manual checks into the new topic without completing its new steps.
        for (const task of guide.work(item).tasks) {
          if (task.custom && task.done) checks.set(taskID(e.target.value, task.key), true);
        }
        item.topic = e.target.value;
        delete item.direct;
        guide.updateWork(item, topics.get(item.topic), { restore: true });
        copyChecks(item, checks);
        save();
        renderItems(index, null, true);
        return;
      }
      const before = guide.resolve(item).topic;
      if (e.target.value) item[field] = e.target.value;
      else delete item[field];
      const after = guide.resolve(item).topic;
      if (before !== after) guide.updateWork(item, after, { restore: true });
      save();
      renderItems(index, field);
      return;
    }
    if (e.target.type !== 'checkbox') return;
    const task = e.target.dataset?.task;
    const next = row.nextElementSibling || row.previousElementSibling;
    updateChecks(item, task, e.target.checked);
    if (pending.checked && item.done) {
      (items.querySelector('[data-index="' + next?.dataset.index + '"] input') || pending).focus();
    }
  };
  items.onclick = e => {
    if (e.target.closest('.exam-links a') && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
      returnToWiki();
      return;
    }
    const button = e.target.closest('button');
    if (!button) return;
    const row = button.closest('li');
    const index = Number(row.dataset.index);
    const item = current().items[index];
    if (button.closest('.exam-extra')) return;
    if (button.dataset.removeTask) {
      if (!confirm('이 세부 작업을 삭제할까요?')) return;
      item.extra = item.extra.filter(t => t.key !== button.dataset.removeTask);
      const topic = guide.resolve(item).topic;
      guide.updateWork(item, topic, { restore: true });
      refreshWork(row, item);
      if (pending.checked && item.done) renderItems();
      return;
    }
    if (button.classList.contains('exam-remove')) {
      if (!confirm('이 항목을 삭제할까요?\n' + item.text)) return;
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
      const before = guide.resolve(item).topic;
      item.text = input.value.trim() || item.text;
      const after = guide.resolve(item).topic;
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

  function discardPaper() {
    readVersion++;
    window.CodeWikiExamPdf.close();
    el('Filename').textContent = '';
    hasPaper = false;
    el('Open').textContent = '시험지 열기';
  }

  function showPaper() {
    if (reader.open) return;
    reader.append(panel);
    el('Open').hidden = true;
    reader.showModal();
    text.focus();
  }

  function returnToWiki() {
    if (!reader.open) return;
    reader.close();
    reader.before(panel);
    el('Open').hidden = false;
    el('Open').focus();
  }

  el('Open').onclick = () => hasPaper ? showPaper() : el('File').click();
  el('Replace').onclick = () => el('File').click();
  el('Resume').onclick = returnToWiki;
  el('Back').onclick = () => { returnToWiki(); discardPaper(); };
  reader.oncancel = e => { e.preventDefault(); returnToWiki(); };
  el('File').onchange = async e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!key || !file) return;
    const version = ++readVersion;
    try {
      const type = await paperType(file);
      if (version !== readVersion) return;
      if (!type) throw Error();
      message();
      hasPaper = true;
      el('Filename').textContent = file.name;
      el('Open').textContent = '시험지 다시 보기';
      showPaper();
      el('Selection').hidden = true;
      window.CodeWikiExamPdf.load(file.type === type ? file : file.slice(0, file.size, type));
    } catch {
      if (version === readVersion) message('시험지를 열 수 없어요. PDF 또는 이미지(PNG, JPG, WebP, GIF, BMP, AVIF)를 선택해 주세요.');
    }
  };

  function open(visible) {
    if (!visible) {
      readVersion++;
      returnToWiki();
    }
    panel.hidden = !visible;
    el('Selection').hidden = true;
    document.getElementById('appLayout').classList.toggle('exam-docked', visible);
    toggle.setAttribute('aria-expanded', String(visible));
    if (visible) text.focus();
    else if (!toggle.hidden) toggle.focus();
  }
  toggle.onclick = () => { if (key) open(panel.hidden); };
  el('Close').onclick = () => open(false);
  panel.onkeydown = e => {
    if (e.key !== 'Escape' || e.isComposing) return;
    e.preventDefault();
    if (!nameForm.hidden) el('CancelName').click();
    else if (reader.open) returnToWiki();
    else open(false);
  };
  window.addEventListener('storage', event => {
    if (!key || event.key !== key || saved !== event.oldValue) return;
    if (storageWarning || !nameForm.hidden || panel.contains(document.activeElement)) {
      storageStatus('다른 탭에서 목록을 변경했어요. 입력 내용을 복사한 뒤 새로고침해 주세요.');
      notifyPlan();
      return;
    }
    load();
    render();
    notifyPlan();
  });

  function plan() {
    if (!key) return null;
    const list = current();
    const goals = [];
    list.items.forEach((item, index) => {
      if (!isPlanned(item)) return;
      const { topic, text, done } = item;
      const { groups } = guide.work(item, topics.get(topic));
      const tasks = groups.flatMap(group => group.tasks.map(t =>
        ({ key: t.key, text: t.text, done: t.done, group: group.title })));
      if (isDirect(item) && !tasks.length) tasks.push({ key: 'direct', text, done, group: '직접 추가' });
      goals.push({ topic: topic || 'direct-' + index, text, done, index, tasks });
    });
    return { active: state.active, title: list.title, items: goals, warning: storageWarning };
  }

  function addGoal(topic, label) {
    if (!key || !topics.has(topic) || current().items.some(i => isGoal(i) && i.topic === topic)) return false;
    const text = typeof label === 'string' && label.trim() || topics.get(topic).label;
    const item = { text, topic, planner: true, done: false };
    copyChecks(item, completedChecks(current().items.filter(isGoal)));
    current().items.push(item);
    save();
    renderItems();
    return true;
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
    plan, addGoal, addText, taskID,
    setGoalTask(index, task, checked) {
      const item = goalAt(index);
      if (!item || typeof checked !== 'boolean') return false;
      if (isDirect(item) && task === 'direct' && !item.extra?.length) {
        updateChecks(item, null, checked);
        return true;
      }
      if (!guide.work(item, topics.get(item.topic)).tasks.some(t => t.key === task)) return false;
      updateChecks(item, task, checked);
      return true;
    },
    removeGoal(index) {
      if (!goalAt(index)) return false;
      removeAt(index);
      return true;
    },
    showGoal(index) {
      if (!key || (index !== undefined && !goalAt(index))) return false;
      open(true);
      if (index !== undefined) {
        if (current().items[index].done) pending.checked = false;
        renderItems(index, null, true);
      }
      return true;
    },
    setUser(user) {
      const next = user?.id ? 'cw.exam.v1:' + user.id : '';
      if (key === next) return;
      toggle.hidden = true;
      open(false);
      discardPaper();
      key = next;
      pending.checked = false;
      name.value = text.value = '';
      lists.replaceChildren();
      items.replaceChildren();
      storageStatus();
      state = saved = null;
      if (key) {
        load();
        render();
        toggle.hidden = false;
      }
      notifyPlan();
    }
  };
})();
