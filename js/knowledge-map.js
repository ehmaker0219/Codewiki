/* Prezi-style thinking maps (Report Program & Screen Program): overview -> stage -> decision -> detailed document tab. */
(() => {
  const host = document.getElementById('knowledgeMapPage');
  const shell = document.getElementById('appShell');
  const reportData = window.CodeWikiReportMapData || { stages: [] };
  const screenData = window.CodeWikiScreenMapData || { stages: [] };
  const reportOverviewLabels = [
    '사용자에게 어떤 검색조건을 입력받을지 먼저 정해야 해요',
    '화면에 보여 줄 한 줄에 어떤 값이 들어갈지 설계해야 해요',
    '설계한 모양대로 Structure와 Internal Table을 선언해야 해요',
    '초기값·입력 검사·조회를 알맞은 Event에 나눠 넣어야 해요',
    '검색조건에 맞는 원본 데이터를 DB에서 먼저 가져와야 해요',
    '가져온 원본으로 합계·비율·등급 같은 값을 계산해야 해요',
    '계산 결과를 출력용 Internal Table에 반영해 완성해야 해요',
    '완성된 출력용 Table을 ALV 화면으로 보여 줘야 해요'
  ];
  const MAPS = {
    report: {
      key: 'report',
      hash: '#map',
      trigger: document.getElementById('openKnowledgeMapBtn'),
      data: reportData,
      stages: reportData.stages || [],
      overviewLabels: (reportData.stages || []).map((stage, i) => stage.overviewLabel || reportOverviewLabels[i] || stage.prompt || stage.title),
      placeholder: reportData.placeholder || '예: 기간 검색, Radio Button, JOIN, 합계 계산, MODIFY, ALV'
    },
    screen: {
      key: 'screen',
      hash: '#screen-map',
      trigger: document.getElementById('openScreenMapBtn'),
      data: screenData,
      stages: screenData.stages || [],
      overviewLabels: (screenData.stages || []).map(stage => stage.overviewLabel || stage.prompt || stage.title),
      placeholder: screenData.placeholder || '예: TOP Activate, OK_CODE, Layout F6, GUI Status, LOOP AT SCREEN, AT EXIT-COMMAND, 팝업'
    }
  };
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let allowed = false, userKey = '', mountedKey = '', activeKey = 'report', observer = null;
  let stageId = '', topicId = '', pendingId = '', intentQuery = '', drag = null, suppressClickUntil = 0;
  let camera = { x: 900, y: 600, zoom: 1 }, fitZoom = 1;
  let layout = { width: 1800, height: 1200, clusters: [], topics: [], clusterMap: new Map(), topicMap: new Map() };

  const routeKey = () => {
    const h = window.location.hash;
    if (h === '#map') return 'report';
    if (h === '#screen-map' && MAPS.screen.stages.length) return 'screen';
    return '';
  };
  const activeMap = () => MAPS[activeKey] || MAPS.report;
  const visible = () => allowed && Boolean(routeKey());
  const currentStage = () => activeMap().stages.find(item => item.id === stageId);
  const currentTopic = () => layout.topics.find(item => item.id === topicId);
  const frame = () => host?.querySelector('#kmapStage');
  const viewport = () => {
    const box = frame()?.getBoundingClientRect();
    return { width: Math.max(280, box?.width || 1100), height: Math.max(400, box?.height || 620) };
  };

  function buildLayout() {
    const stages = activeMap().stages;
    const { width } = viewport();
    const compact = width < 700;
    const columns = compact ? 2 : 4;
    layout = { width: compact ? 800 : 1800, height: compact ? 1200 : 700, clusters: [], topics: [], clusterMap: new Map(), topicMap: new Map() };
    stages.forEach((stage, i) => {
      const row = Math.floor(i / columns);
      const col = row % 2 ? columns - 1 - i % columns : i % columns;
      const x = compact ? 220 + col * 360 : 240 + col * 440;
      const y = compact ? 180 + row * 260 : 180 + row * 340;
      const clusterPoint = { id: stage.id, x, y };
      layout.clusters.push(clusterPoint);
      layout.clusterMap.set(stage.id, clusterPoint);
      stage.branches.forEach((branch, j) => {
        const topicPoint = {
          ...branch, id: stage.id + '/' + branch.id, stageId: stage.id,
          x: compact ? x : x + (j - (stage.branches.length - 1) / 2) * 220,
          y: compact ? y + 130 + j * 110 : y + 190
        };
        layout.topics.push(topicPoint);
        layout.topicMap.set(topicPoint.id, topicPoint);
      });
    });
    const size = viewport();
    fitZoom = Math.min((size.width - 48) / layout.width, (size.height - 155) / layout.height);
    frame()?.classList.toggle('is-compact', compact);
  }

  function docPrefix(doc) {
    if (!doc) return '';
    if (doc.unitMeta?.course && doc.unitMeta?.number) return doc.unitMeta.course + ' Unit ' + doc.unitMeta.number;
    return doc.title || '';
  }

  function documentLink(link) {
    const doc = window.WIKI_DOCS?.[link.docId];
    const tab = doc?.sectionTabs?.find(item => item.id === link.tab);
    if (!tab) return '';
    const href = doc.sidebarTabs ? '#doc/' + link.docId + '/' + link.tab : '#doc/' + link.docId;
    const textLabel = doc.sidebarTabs ? tab.label : docPrefix(doc) + ' · ' + tab.label;
    return '<a class="wiki-link kmap-focus-open" href="' + esc(href) +
      '" data-doc="' + esc(link.docId) + '" data-doc-tab="' + esc(link.tab) + '" data-doc-term="' + esc(link.term) +
      '" title="' + esc(link.label) + '">' + esc(textLabel) + '에서 자세히 보기 ↗</a>';
  }

  function normalizeText(value) {
    return String(value ?? '').toLowerCase().replace(/\s+/g, ' ').trim();
  }

  function findIntentMatches(rawQuery) {
    const { stages, overviewLabels } = activeMap();
    const tokens = normalizeText(rawQuery).split(' ').filter(Boolean);
    if (!tokens.length) return [];
    const results = [];
    stages.forEach((stage, index) => {
      const stageBase = normalizeText([stage.step, stage.title, stage.prompt, overviewLabels[index], ...(stage.keywords || [])].join(' '));
      const stageCompact = stageBase.replace(/\s+/g, '');
      let stageBranchMatched = false;
      stage.branches.forEach(branch => {
        const branchOwn = normalizeText([branch.label, branch.link?.label, ...(branch.keywords || [])].join(' '));
        const combined = stageBase + ' ' + branchOwn;
        const combinedCompact = combined.replace(/\s+/g, '');
        if (!tokens.every(tok => combined.includes(tok) || combinedCompact.includes(tok))) return;
        const ownHits = tokens.filter(tok => branchOwn.includes(tok) || branchOwn.replace(/\s+/g, '').includes(tok)).length;
        if (ownHits > 0) stageBranchMatched = true;
        results.push({
          kind: 'topic',
          stageId: stage.id,
          topicId: stage.id + '/' + branch.id,
          step: stage.step,
          context: stage.prompt || stage.title,
          label: branch.label,
          score: ownHits * 10 + (branchOwn.includes(tokens.join(' ')) ? 5 : 1)
        });
      });
      if (!stageBranchMatched && tokens.every(tok => stageBase.includes(tok) || stageCompact.includes(tok))) {
        results.push({
          kind: 'stage',
          stageId: stage.id,
          topicId: '',
          step: stage.step,
          context: stage.title,
          label: stage.prompt || overviewLabels[index] || stage.title,
          score: 8
        });
      }
    });
    return results.sort((a, b) => b.score - a.score || a.step.localeCompare(b.step)).slice(0, 6);
  }

  function renderIntentResults() {
    const slot = host?.querySelector('#kmapIntentResults');
    const clearBtn = host?.querySelector('#kmapIntentClear');
    const clean = intentQuery.trim();
    if (clearBtn) clearBtn.hidden = !clean;
    if (!slot) return;
    if (!clean) {
      slot.hidden = true;
      slot.innerHTML = '';
      return;
    }
    const matches = findIntentMatches(clean);
    slot.hidden = false;
    if (!matches.length) {
      slot.innerHTML = '<p class="kmap-intent-empty">일치하는 단계를 찾지 못했어요. 아래 8단계 질문에서 가장 가까운 작업을 골라 보세요.</p>';
      return;
    }
    slot.innerHTML = matches.map(item =>
      '<button type="button" class="kmap-intent-result" data-kmap-find-stage="' + esc(item.stageId) + '"' +
      (item.topicId ? ' data-kmap-find-topic="' + esc(item.topicId) + '"' : '') + '>' +
      '<span class="kmap-node-number">' + esc(item.step) + '</span>' +
      '<span class="kmap-intent-result-copy"><strong>' + esc(item.label) + '</strong>' +
      '<small>' + esc(item.context) + '</small></span>' +
      '<span class="kmap-intent-result-go" aria-hidden="true">지도에서 찾기 →</span></button>'
    ).join('');
  }

  function syncView() {
    const { stages, overviewLabels } = activeMap();
    const topic = currentTopic();
    host.dataset.kmapLevel = topic ? 'topic' : stageId ? 'stage' : 'overview';
    host.dataset.kmapKind = activeKey;
    host.querySelectorAll('[data-kmap-prompt-stage]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.kmapPromptStage === stageId));
    });
    host.querySelectorAll('[data-node-cluster]').forEach(node => {
      node.hidden = Boolean(topic || (stageId && node.dataset.kmapCluster !== stageId));
      node.setAttribute('aria-pressed', String(node.dataset.kmapCluster === stageId));
      const index = stages.findIndex(item => item.id === node.dataset.kmapCluster);
      node.querySelector('.kmap-node-label').textContent = stageId ? stages[index].title : overviewLabels[index];
    });
    host.querySelectorAll('[data-kmap-topic]').forEach(node => {
      node.hidden = node.dataset.stageId !== stageId || Boolean(topic && node.dataset.kmapTopic !== topicId);
      node.tabIndex = node.hidden ? -1 : 0;
      node.setAttribute('aria-pressed', String(node.dataset.kmapTopic === topicId));
    });
    host.querySelector('#kmapBreadcrumb').innerHTML =
      '<button type="button" class="kmap-crumb" data-kmap-action="overview">전체 흐름</button>' +
      (stageId ? '<span aria-hidden="true">›</span><button type="button" class="kmap-crumb" data-kmap-cluster="' +
        esc(stageId) + '">' + esc(currentStage().title) + '</button>' : '') +
      (topic ? '<span aria-hidden="true">›</span><span class="kmap-crumb is-current">' + esc(topic.label) + '</span>' : '');
    host.querySelector('[data-kmap-action="up"]').disabled = !stageId;
    host.querySelector('#kmapFocusSlot').innerHTML = topic
      ? '<div class="kmap-focus-card"><span class="kmap-focus-step">' + esc(currentStage().step + ' · ' + (currentStage().prompt || currentStage().title)) + '</span>' + documentLink(topic.link) + '</div>' : '';
    host.querySelector('#kmapHint').textContent = topic ? '자세한 설명은 연결된 문서로 이어져요'
      : stageId ? '해당 단계로 이동했어요 · 세부 카드를 눌러 더 들어가 보세요 (Esc로 뒤로)'
      : '위에서 하려는 작업을 고르거나 단계를 눌러 흐름 지도를 확대해 보세요';
  }

  function renderEdges() {
    const edges = host.querySelector('.kmap-edges');
    const lines = [];
    if (!stageId) {
      layout.clusters.slice(0, -1).forEach((node, i) => {
        const next = layout.clusters[i + 1];
        lines.push('<path class="kmap-flow-edge" d="M ' + node.x + ' ' + node.y + ' L ' + next.x + ' ' + next.y + '" />');
      });
    } else if (!topicId) {
      const center = layout.clusters.find(item => item.id === stageId);
      layout.topics.filter(item => item.stageId === stageId).forEach(node => {
        lines.push('<path class="kmap-spoke-edge" d="M ' + center.x + ' ' + center.y +
          ' Q ' + node.x + ' ' + center.y + ' ' + node.x + ' ' + node.y + '" />');
      });
    }
    edges.setAttribute('width', String(layout.width));
    edges.setAttribute('height', String(layout.height));
    edges.innerHTML = lines.join('');
  }

  function applyCamera(instant = false, measuredSize = null) {
    const size = measuredSize || viewport();
    const tx = size.width / 2 - camera.x * camera.zoom;
    const ty = (size.height + 45) / 2 - camera.y * camera.zoom;
    frame()?.classList.toggle('is-instant', instant);
    const edges = host?.querySelector('.kmap-edges');
    if (edges) edges.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + camera.zoom + ')';
    const place = (node, point, width, height) => {
      node.style.left = Math.round(tx + point.x * camera.zoom) + 'px';
      node.style.top = Math.round(ty + point.y * camera.zoom) + 'px';
      node.style.width = width + 'px';
      node.style.height = height + 'px';
    };
    const compact = size.width < 700;
    const branchCount = currentStage()?.branches.length || 0;
    const stageZoom = compact
      ? Math.min(1.15, (size.height - 195) / (230 + Math.max(0, branchCount - 1) * 110))
      : Math.min(1.35, (size.width - 80) / 660, (size.height - 150) / 270);
    const clusterWidth = stageId ? Math.min(310, size.width - 60) : Math.min(compact ? 156 : 232, (compact ? 360 : 440) * fitZoom - 12);
    const clusterHeight = stageId ? 96 : compact ? Math.min(96, 260 * fitZoom - 12) : Math.min(138, 340 * fitZoom - 12);
    const topicWidth = topicId ? Math.min(380, size.width - 60) : compact ? Math.min(260, size.width - 60) : Math.min(238, 220 * stageZoom - 12);
    const topicHeight = topicId ? 116 : compact ? Math.min(86, 110 * stageZoom - 10) : 112;
    host?.querySelectorAll('[data-node-cluster]').forEach(node => {
      const point = layout.clusterMap.get(node.dataset.kmapCluster);
      if (point) place(node, point, clusterWidth, clusterHeight);
    });
    host?.querySelectorAll('[data-kmap-topic]').forEach(node => {
      const point = layout.topicMap.get(node.dataset.kmapTopic);
      if (point) place(node, point, topicWidth, topicHeight);
    });
    const zoomLabel = host?.querySelector('#kmapZoomLabel');
    if (zoomLabel) zoomLabel.textContent = Math.round(camera.zoom / fitZoom * 100) + '%';
  }

  function focusView(nextStage = '', nextTopic = '', instant = false, keyboardFocus = false) {
    if (!allowed) return;
    const stages = activeMap().stages;
    if (nextStage && !stages.some(stage => stage.id === nextStage)) return;
    if (nextTopic && !layout.topics.some(topic => topic.id === nextTopic && topic.stageId === nextStage)) return;
    stageId = nextStage;
    topicId = nextTopic;
    drag = null;
    frame()?.classList.remove('is-dragging');
    const size = viewport();
    const center = layout.clusters.find(item => item.id === stageId);
    const compact = size.width < 700;
    const branchCount = currentStage()?.branches.length || 0;
    const stageZoom = compact
      ? Math.min(1.15, (size.height - 195) / (230 + (branchCount - 1) * 110))
      : Math.min(1.35, (size.width - 80) / 660, (size.height - 150) / 270);
    if (topicId) {
      const topic = currentTopic();
      camera = { x: topic.x, y: topic.y + 35, zoom: Math.max(fitZoom, stageZoom * 1.55) };
    } else if (center) {
      camera = { x: center.x, y: center.y + (compact ? (130 + (branchCount - 1) * 110) / 2 : 85), zoom: Math.max(fitZoom, stageZoom) };
    } else {
      camera = { x: layout.width / 2, y: layout.height / 2, zoom: fitZoom };
    }
    syncView();
    renderEdges();
    applyCamera(instant);
    if (keyboardFocus) {
      const selector = topicId ? '[data-kmap-topic="' + topicId + '"]' : stageId
        ? '[data-node-cluster][data-kmap-cluster="' + stageId + '"]' : '[data-kmap-action="overview"]';
      host.querySelector(selector)?.focus({ preventScroll: true });
    }
  }

  function up() {
    if (topicId) focusView(stageId, '', false, true);
    else if (stageId) focusView('', '', false, true);
  }

  function zoomBy(factor, clientX, clientY) {
    const rect = frame().getBoundingClientRect();
    const size = { width: Math.max(280, rect?.width || 1100), height: Math.max(400, rect?.height || 620) };
    const px = clientX === undefined ? size.width / 2 : clientX - rect.left;
    const py = clientY === undefined ? (size.height + 45) / 2 : clientY - rect.top;
    const next = Math.max(fitZoom, Math.min(3.5, camera.zoom * factor));
    const x = camera.x + (px - size.width / 2) / camera.zoom;
    const y = camera.y + (py - (size.height + 45) / 2) / camera.zoom;
    camera = { x: x - (px - size.width / 2) / next, y: y - (py - (size.height + 45) / 2) / next, zoom: next };
    applyCamera(true, size);
  }

  function mount() {
    const map = activeMap();
    const stages = map.stages;
    if (!host || !stages.length) return;
    observer?.disconnect();
    observer = null;
    mountedKey = map.key;
    host.setAttribute('aria-label', map.data.title || 'Report Program');
    host.innerHTML = '<header class="kmap-header"><h1>' + esc(map.data.title) +
      '</h1><p>지금 해야 할 작업을 고르거나 입력하면, 아래 흐름 지도에서 알맞은 단계로 바로 안내해 드려요.</p></header>' +
      '<section class="kmap-finder" aria-label="해야 할 작업으로 흐름 지도 찾기">' +
      '<div class="kmap-finder-head"><label for="kmapIntentInput" class="kmap-finder-title">지금 무엇을 해야 하나요?</label>' +
      '<div class="kmap-finder-input-wrap"><input id="kmapIntentInput" class="kmap-finder-input" type="search" autocomplete="off" placeholder="' + esc(map.placeholder) + '" value="' + esc(intentQuery) + '" />' +
      '<button type="button" id="kmapIntentClear" class="kmap-finder-clear" data-kmap-intent-clear aria-label="입력 지우기" hidden>지우기</button></div></div>' +
      '<div id="kmapIntentResults" class="kmap-intent-results" role="region" aria-label="흐름 지도 추천 위치" hidden></div>' +
      '<div class="kmap-intent-chips" role="group" aria-label="단계별 해야 할 일 선택">' +
      stages.map((stage, i) => '<button type="button" class="kmap-intent-chip" data-kmap-prompt-stage="' + esc(stage.id) + '" aria-pressed="false">' +
        '<span class="kmap-node-number">' + esc(stage.step) + '</span><span>' + esc(stage.prompt || map.overviewLabels[i] || stage.title) + '</span></button>').join('') +
      '</div></section>' +
      '<div id="kmapStage" class="kmap-stage" tabindex="0" aria-label="' + esc('확대하며 탐색하는 ' + (map.data.title || 'Report Program')) + '">' +
      '<div class="kmap-world"><svg class="kmap-edges" aria-hidden="true" focusable="false"></svg>' +
      stages.map(stage => '<button type="button" class="kmap-cluster" data-node-cluster data-kmap-cluster="' + esc(stage.id) +
        '" aria-pressed="false" aria-label="' + esc(stage.step + ' ' + stage.title + ' 확대') + '" title="단계 확대"><span class="kmap-node-number">' + esc(stage.step) +
        '</span><strong class="kmap-node-label">' + esc(stage.title) + '</strong></button>' +
        stage.branches.map(branch => '<button type="button" class="kmap-topic" data-stage-id="' + esc(stage.id) +
          '" data-kmap-topic="' + esc(stage.id + '/' + branch.id) + '" aria-pressed="false" tabindex="-1" hidden><strong class="kmap-node-label">' +
          esc(branch.label) + '</strong></button>').join('')).join('') + '</div>' +
      '<div class="kmap-toolbar"><nav id="kmapBreadcrumb" aria-label="지도 탐색 경로"></nav><div class="kmap-controls">' +
      '<button type="button" data-kmap-action="up" aria-label="한 단계 뒤로">←</button>' +
      '<button type="button" data-kmap-action="overview">전체 보기</button>' +
      '<button type="button" data-kmap-action="zoom-out" aria-label="축소">−</button><span id="kmapZoomLabel"></span>' +
      '<button type="button" data-kmap-action="zoom-in" aria-label="확대">+</button></div></div>' +
      '<div id="kmapFocusSlot"></div><p id="kmapHint"></p></div>';
    buildLayout();
    focusView(stageId, topicId, true);
    renderIntentResults();
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        if (!visible()) return;
        buildLayout();
        focusView(stageId, topicId, true);
      });
      observer.observe(frame());
    }
  }

  function syncTriggers(openKey) {
    Object.values(MAPS).forEach(map => {
      if (!map.trigger) return;
      const isCurrent = Boolean(openKey) && map.key === openKey;
      map.trigger.classList.toggle('active', isCurrent);
      if (isCurrent) map.trigger.setAttribute('aria-current', 'page');
      else map.trigger.removeAttribute('aria-current');
    });
  }

  function route() {
    const nextKey = allowed ? routeKey() : '';
    const open = Boolean(nextKey);
    const entering = open && (host?.hidden || activeKey !== nextKey);
    if (host) host.hidden = !open;
    shell?.classList.toggle('map-hidden', open);
    syncTriggers(nextKey);
    if (!open) { observer?.disconnect(); drag = null; return; }
    if (activeKey !== nextKey) {
      activeKey = nextKey;
      stageId = topicId = intentQuery = '';
      drag = null;
    }
    const map = activeMap();
    window.CodeWikiBoard?.closeIfActive?.();
    window.CodeWikiAdminMembers?.leave?.();
    window.CodeWikiStudy?.leave?.();
    window.CodeWikiMentoring?.leave?.();
    window.CodeWikiFoundation?.leave?.();
    window.CodeWikiFiStudy?.leave?.();
    window.CodeWikiObjectGame?.leave?.();
    window.CodeWikiApp?.clearDocumentSelection?.();
    window.CodeWikiApp?.setPageTitle?.(map.key === 'screen' ? 'Screen Program' : 'Report Program');
    document.getElementById('quizModeBtn')?.classList.add('hidden');
    if (mountedKey !== map.key) mount();
    else observer?.observe(frame());
    if (pendingId) {
      const target = pendingId; pendingId = '';
      const stage = map.stages.find(item => item.id === target);
      const topic = layout.topics.find(item => item.id === target);
      if (stage) focusView(stage.id);
      else if (topic) focusView(topic.stageId, topic.id);
    }
    if (entering) host?.scrollIntoView({ block: 'start', behavior: 'auto' });
  }

  function setUser(user) {
    const preview = user?.role === 'admin' && Boolean(window.CodeWikiAuth?.isAdminPreviewMode?.());
    const nextAllowed = Boolean(user && ((user.role === 'student' && user.status === 'approved') || preview));
    const nextKey = nextAllowed ? String(user.id) + ':' + preview : '';
    if (!nextAllowed || userKey !== nextKey) {
      observer?.disconnect(); observer = null;
      mountedKey = ''; stageId = topicId = pendingId = intentQuery = ''; drag = null; suppressClickUntil = 0;
      if (host) host.innerHTML = '';
    }
    allowed = nextAllowed; userKey = nextKey;
    Object.values(MAPS).forEach(map => {
      if (map.trigger) map.trigger.hidden = !allowed;
    });
    route();
  }

  host?.addEventListener('click', event => {
    if (!visible()) return;
    if (Date.now() < suppressClickUntil) { event.preventDefault(); return; }
    const clearBtn = event.target.closest('[data-kmap-intent-clear]');
    if (clearBtn) {
      intentQuery = '';
      const input = host.querySelector('#kmapIntentInput');
      if (input) { input.value = ''; input.focus({ preventScroll: true }); }
      renderIntentResults();
      return;
    }
    const found = event.target.closest('[data-kmap-find-stage]');
    if (found) {
      focusView(found.dataset.kmapFindStage, found.dataset.kmapFindTopic || '', false, true);
      frame()?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
      return;
    }
    const promptBtn = event.target.closest('[data-kmap-prompt-stage]');
    if (promptBtn) {
      const targetStage = promptBtn.dataset.kmapPromptStage;
      if (stageId === targetStage && !topicId) focusView('', '', false, false);
      else {
        focusView(targetStage, '', false, true);
        frame()?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
      }
      return;
    }
    const topic = event.target.closest('[data-kmap-topic]');
    if (topic) { focusView(topic.dataset.stageId, topic.dataset.kmapTopic, false, true); return; }
    const cluster = event.target.closest('[data-kmap-cluster]');
    if (cluster) { focusView(cluster.dataset.kmapCluster, '', false, true); return; }
    const action = event.target.closest('[data-kmap-action]')?.dataset.kmapAction;
    if (action === 'overview') focusView('', '', false, true);
    else if (action === 'up') up();
    else if (action === 'zoom-in') zoomBy(1.2);
    else if (action === 'zoom-out') zoomBy(1 / 1.2);
  });
  host?.addEventListener('input', event => {
    if (!visible() || !(event.target?.id === 'kmapIntentInput' || event.target?.getAttribute?.('id') === 'kmapIntentInput')) return;
    intentQuery = String(event.target.value || '');
    renderIntentResults();
  });
  host?.addEventListener('keydown', event => {
    if (!visible() || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target?.id === 'kmapIntentInput' || event.target?.getAttribute?.('id') === 'kmapIntentInput') {
      if (event.key === 'Enter') {
        if (event.isComposing || event.keyCode === 229) return;
        const firstMatch = findIntentMatches(intentQuery)[0];
        if (firstMatch) {
          event.preventDefault();
          focusView(firstMatch.stageId, firstMatch.topicId || '', false, true);
          frame()?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
        }
      } else if (event.key === 'Escape' && intentQuery) {
        event.preventDefault();
        intentQuery = '';
        event.target.value = '';
        renderIntentResults();
      }
      return;
    }
    if (event.key !== 'Escape') return;
    if (event.target.closest('input,textarea,select,[contenteditable="true"]')) return;
    if (stageId) { event.preventDefault(); up(); }
  });
  host?.addEventListener('wheel', event => {
    if (!visible() || !event.ctrlKey || !event.target.closest('#kmapStage')) return;
    event.preventDefault();
    zoomBy(Math.exp(-Math.max(-100, Math.min(100, event.deltaY)) * 0.003), event.clientX, event.clientY);
  }, { passive: false });
  host?.addEventListener('pointerdown', event => {
    if (!visible() || event.button !== 0 || event.target.closest('button,a') || !event.target.closest('#kmapStage')) return;
    drag = { id: event.pointerId, startX: event.clientX, startY: event.clientY, x: camera.x, y: camera.y, moved: false };
    frame()?.setPointerCapture?.(event.pointerId);
  });
  host?.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.startX, dy = event.clientY - drag.startY;
    if (Math.hypot(dx, dy) < 5 && !drag.moved) return;
    drag.moved = true;
    frame()?.classList.add('is-dragging');
    camera.x = Math.max(-layout.width, Math.min(layout.width * 2, drag.x - dx / camera.zoom));
    camera.y = Math.max(-layout.height, Math.min(layout.height * 2, drag.y - dy / camera.zoom));
    applyCamera(true);
  });
  function endDrag(event) {
    if (!drag || event.pointerId !== drag.id) return;
    if (drag.moved) suppressClickUntil = Date.now() + 250;
    if (frame()?.hasPointerCapture?.(event.pointerId)) frame().releasePointerCapture(event.pointerId);
    drag = null;
    frame()?.classList.remove('is-dragging');
  }
  host?.addEventListener('pointerup', endDrag);
  host?.addEventListener('pointercancel', endDrag);
  Object.values(MAPS).forEach(map => {
    map.trigger?.addEventListener('click', event => {
      if (!allowed) { event.preventDefault(); return; }
      if (window.location.hash === map.hash) { event.preventDefault(); focusView(); }
    });
  });
  window.addEventListener('hashchange', route);
  window.CodeWikiKnowledgeMap = {
    getStages: (mapKey = activeKey) => (MAPS[mapKey] || MAPS.report).stages,
    setUser,
    open(id, mapKey = 'report') {
      if (!allowed) return;
      const targetMap = MAPS[mapKey] || MAPS.report;
      pendingId = id || '';
      if (window.location.hash !== targetMap.hash) window.location.hash = targetMap.hash;
      else { route(); if (!id) focusView(); }
    },
    leave() {
      if (window.location.hash === '#map' || window.location.hash === '#screen-map') {
        history.replaceState(null, '', '#doc/' + (window.CodeWikiApp?.getCurrentDocId() || 'welcome-abap'));
      }
      route();
    }
  };
  setUser(window.CodeWikiAuth?.getCurrentUser?.() || null);
})();
