/* Prezi-style Report map: overview -> stage -> decision -> detailed document tab. */
(() => {
  const host = document.getElementById('knowledgeMapPage');
  const shell = document.getElementById('appShell');
  const trigger = document.getElementById('openKnowledgeMapBtn');
  const data = window.CodeWikiReportMapData || { stages: [] };
  const stages = data.stages || [];
  const overviewLabels = ['입력 받기', '출력 설계', '타입 선언', 'Event 배치', 'DB 조회', '데이터 계산', '결과 완성', 'ALV 표시'];
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let allowed = false, userKey = '', mounted = false, observer = null;
  let stageId = '', topicId = '', pendingId = '', drag = null, suppressClickUntil = 0;
  let camera = { x: 900, y: 600, zoom: 1 }, fitZoom = 1;
  let layout = { width: 1800, height: 1200, clusters: [], topics: [] };
  const visible = () => allowed && window.location.hash === '#map';
  const currentStage = () => stages.find(item => item.id === stageId);
  const currentTopic = () => layout.topics.find(item => item.id === topicId);
  const frame = () => host?.querySelector('#kmapStage');
  const viewport = () => {
    const box = frame()?.getBoundingClientRect();
    return { width: Math.max(280, box?.width || 1100), height: Math.max(400, box?.height || 620) };
  };

  function buildLayout() {
    const { width } = viewport();
    const compact = width < 700;
    const columns = compact ? 2 : 4;
    layout = { width: compact ? 800 : 1800, height: compact ? 1200 : 700, clusters: [], topics: [] };
    stages.forEach((stage, i) => {
      const row = Math.floor(i / columns);
      const col = row % 2 ? columns - 1 - i % columns : i % columns;
      const x = compact ? 220 + col * 360 : 240 + col * 440;
      const y = compact ? 180 + row * 260 : 180 + row * 340;
      layout.clusters.push({ id: stage.id, x, y });
      stage.branches.forEach((branch, j) => layout.topics.push({
        ...branch, id: stage.id + '/' + branch.id, stageId: stage.id,
        x: compact ? x : x + (j - (stage.branches.length - 1) / 2) * 220,
        y: compact ? y + 130 + j * 110 : y + 190
      }));
    });
    const size = viewport();
    fitZoom = Math.min((size.width - 48) / layout.width, (size.height - 155) / layout.height);
    frame()?.classList.toggle('is-compact', compact);
  }

  function documentLink(link) {
    const doc = window.WIKI_DOCS?.[link.docId];
    const tab = doc?.sectionTabs?.find(item => item.id === link.tab);
    if (!tab) return '';
    return '<a class="wiki-link kmap-focus-open" href="#doc/' + esc(link.docId) + '/' + esc(link.tab) +
      '" data-doc="' + esc(link.docId) + '" data-doc-tab="' + esc(link.tab) + '" data-doc-term="' + esc(link.term) +
      '" title="' + esc(link.label) + '">' + esc(tab.label) + '에서 자세히 보기 ↗</a>';
  }

  function syncView() {
    const topic = currentTopic();
    host.dataset.kmapLevel = topic ? 'topic' : stageId ? 'stage' : 'overview';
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
      ? '<div class="kmap-focus-card">' + documentLink(topic.link) + '</div>' : '';
    host.querySelector('#kmapHint').textContent = topic ? '자세한 설명은 하위 탭으로 이어져요'
      : stageId ? '판단을 누르면 한 단계 더 들어가요 · Esc로 뒤로'
      : '단계를 눌러 확대해 보세요 · 드래그로 이동';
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

  function applyCamera(instant = false) {
    const size = viewport();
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
    host?.querySelectorAll('[data-node-cluster]').forEach(node => {
      const point = layout.clusters.find(item => item.id === node.dataset.kmapCluster);
      if (point) place(node, point,
        stageId ? Math.min(240, size.width - 60) : Math.min(size.width < 700 ? 138 : 190, (size.width < 700 ? 360 : 440) * fitZoom - 12),
        stageId ? 90 : size.width < 700 ? Math.min(82, 260 * fitZoom - 12) : 124);
    });
    host?.querySelectorAll('[data-kmap-topic]').forEach(node => {
      const point = layout.topics.find(item => item.id === node.dataset.kmapTopic);
      if (point) place(node, point, topicId ? Math.min(320, size.width - 60) : size.width < 700 ? Math.min(240, size.width - 60) : 190, topicId ? 104 : size.width < 700 ? 86 : 100);
    });
    const zoomLabel = host?.querySelector('#kmapZoomLabel');
    if (zoomLabel) zoomLabel.textContent = Math.round(camera.zoom / fitZoom * 100) + '%';
  }

  function focusView(nextStage = '', nextTopic = '', instant = false, keyboardFocus = false) {
    if (!allowed) return;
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
    const size = viewport(), rect = frame().getBoundingClientRect();
    const px = clientX === undefined ? size.width / 2 : clientX - rect.left;
    const py = clientY === undefined ? (size.height + 45) / 2 : clientY - rect.top;
    const next = Math.max(fitZoom, Math.min(3.5, camera.zoom * factor));
    const x = camera.x + (px - size.width / 2) / camera.zoom;
    const y = camera.y + (py - (size.height + 45) / 2) / camera.zoom;
    camera = { x: x - (px - size.width / 2) / next, y: y - (py - (size.height + 45) / 2) / next, zoom: next };
    applyCamera(true);
  }

  function mount() {
    if (!host || !stages.length) return;
    mounted = true;
    host.innerHTML = '<header class="kmap-header"><h1>' + esc(data.title) +
      '</h1><p>전체 흐름 → 단계 → 세부 판단. 자세한 설명은 하위 탭으로 이어져요.</p></header>' +
      '<div id="kmapStage" class="kmap-stage" tabindex="0" aria-label="확대하며 탐색하는 ABAP 사고 흐름">' +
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
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        if (!visible()) return;
        buildLayout();
        focusView(stageId, topicId, true);
      });
      observer.observe(frame());
    }
  }

  function route() {
    const open = visible(), entering = open && host?.hidden;
    if (host) host.hidden = !open;
    shell?.classList.toggle('map-hidden', open);
    trigger?.classList.toggle('active', open);
    if (open) trigger?.setAttribute('aria-current', 'page');
    else trigger?.removeAttribute('aria-current');
    if (!open) { observer?.disconnect(); drag = null; return; }
    window.CodeWikiBoard?.closeIfActive?.();
    window.CodeWikiAdminMembers?.leave?.();
    window.CodeWikiStudy?.leave?.();
    window.CodeWikiMentoring?.leave?.();
    window.CodeWikiFoundation?.leave?.();
    window.CodeWikiObjectGame?.leave?.();
    window.CodeWikiApp?.clearDocumentSelection?.();
    document.getElementById('quizModeBtn')?.classList.add('hidden');
    if (!mounted) mount();
    else observer?.observe(frame());
    if (pendingId) {
      const target = pendingId; pendingId = '';
      const stage = stages.find(item => item.id === target);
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
      mounted = false; stageId = topicId = pendingId = ''; drag = null; suppressClickUntil = 0;
      if (host) host.innerHTML = '';
    }
    allowed = nextAllowed; userKey = nextKey;
    if (trigger) trigger.hidden = !allowed;
    route();
  }

  host?.addEventListener('click', event => {
    if (!visible()) return;
    if (Date.now() < suppressClickUntil) { event.preventDefault(); return; }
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
  host?.addEventListener('keydown', event => {
    if (!visible() || event.defaultPrevented || event.key !== 'Escape' || event.altKey || event.ctrlKey || event.metaKey) return;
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
  trigger?.addEventListener('click', event => {
    if (!allowed) { event.preventDefault(); return; }
    if (window.location.hash === '#map') { event.preventDefault(); focusView(); }
  });
  window.addEventListener('hashchange', route);
  window.CodeWikiKnowledgeMap = {
    getStages: () => stages,
    setUser,
    open(id) {
      if (!allowed) return;
      pendingId = id || '';
      if (window.location.hash !== '#map') window.location.hash = '#map';
      else { route(); if (!id) focusView(); }
    },
    leave() {
      if (window.location.hash === '#map') history.replaceState(null, '', '#doc/' + (window.CodeWikiApp?.getCurrentDocId() || 'welcome-abap'));
      route();
    }
  };
  setUser(window.CodeWikiAuth?.getCurrentUser?.() || null);
})();
