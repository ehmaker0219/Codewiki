/* Pure helpers shared by rendering and regression tests. */
(() => {
  const HTML_TAG_RE = /<\/?[a-z][a-z0-9-]*(?:\s[^<>]*)?\/?>/gi;
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  const plain = value => String(value ?? '').replace(/\[\[([^|\]]+)(?:\|([^\]]+))?\]\]/g, (_, id, label) => label || id)
    .replace(/~~(.+?)~~/g, '$1').replace(/\{\{(.+?)\}\}/g, '$1')
    .replace(/<br\s*\/?>/gi, ' ').replace(HTML_TAG_RE, '').replace(/[`*]/g, '').replace(/\s+/g, ' ').trim();
  function indexBlockText(block, meta, pushEntry) {
    if (typeof block === 'string') return pushEntry(plain(block), meta);
    if (Array.isArray(block)) return block.forEach(value => indexBlockText(value, meta, pushEntry));
    if (!block || typeof block !== 'object') return;
    for (const [key, value] of Object.entries(block)) {
      if (['type','style','id','widgetId','sourceDocId','example','src','alt'].includes(key)) continue;
      if (key === 'planner' && block.type === 'practice' && value && typeof value === 'object') {
        const { phase, groupPrefix, ...searchable } = value;
        indexBlockText(searchable, meta, pushEntry);
      }
      else if (key === 'code') pushEntry(String(value), { ...meta, entryKind: 'code' });
      else if (key === 'scenarios' && block.type === 'widget' && Array.isArray(value)) {
        value.forEach(scenario => indexBlockText(scenario, {
          ...meta, ...(typeof scenario?.id === 'string' ? { scenarioId: scenario.id } : {})
        }, pushEntry));
      }
      else if (key === 'rows' && block.type === 'table' && Array.isArray(value)) {
        value.forEach((row, rowIndex) => {
          (Array.isArray(row) ? row : [row]).forEach((cell, columnIndex) => {
            indexBlockText(cell, { ...meta, rowIndex, columnIndex, entryKind: 'table-cell' }, pushEntry);
          });
        });
      } else {
        const entryKind = ['title','label','name'].includes(key) ? 'block-label' : key === 'headers' ? 'table-header' : meta.entryKind;
        indexBlockText(value, { ...meta, entryKind }, pushEntry);
      }
    }
  }
  function indexDocuments(documents) {
    return documents.filter(d => d.track !== 'ui5').map(doc => {
      const entries = [];
      const pushEntry = (raw, meta = {}) => {
        const text = String(raw ?? '').replace(/\s+/g, ' ').trim();
        if (!text) return;
        entries.push({ text, lower: text.toLowerCase(), sectionId: null, sectionTitle: null, sectionTab: null, sectionMode: null, isSectionTitle: false, isAuxSection: false, ...meta });
      };
      pushEntry(doc.summary);
      pushEntry(doc.subtitle);
      (doc.sections || []).forEach((s, sIdx) => {
        const sectionId = `sec-${sIdx + 1}`;
        const isAuxSection = s.title === '관련 문서' || s.title === '필기와 참고 자료';
        const base = { sectionId, sectionTitle: s.title || null, sectionTab: s.tab || null, sectionMode: s.mode || null, isAuxSection };
        pushEntry(s.title, { ...base, isSectionTitle: true });
        (s.aliases || []).forEach(alias => pushEntry(alias, { ...base, isSectionTitle: true, entryKind: 'section-alias' }));
        (s.blocks || []).forEach((block, blockIndex) => {
          indexBlockText(block, { ...base, blockIndex, entryKind: 'text' }, pushEntry);
        });
      });
      return {
        doc, title: doc.title.toLowerCase(),
        heading: [doc.title, ...(doc.aliases || []), ...(doc.tcodes || [])].join(' ').toLowerCase(),
        entries
      };
    });
  }

  // These titles name the teaching sections, not their positional IDs. A new
  // section can be inserted without silently redirecting a keyword elsewhere.
  const LINK_TOPIC_HINTS = {
    'unit-03': [
      [/^(?:=|DATA|TYPE|LIKE|VALUE|CONSTANTS|MOVE|CLEAR)$/, '변수 선언과 대입'],
      [/^(?:DATA TYPE|자료형)$/, '주요 기본 타입']
    ],
    'unit-04': [
      [/^CALL FUNCTION$/, 'Function Group과 Function Module'],
      [/^(?:CALL METHOD|TYPE REF TO)$/, 'Static 호출과 Instance 호출'],
      [/^(?:EXPORTING|IMPORTING)$/, '호출자와 함수의 방향']
    ],
    'unit-05': [
      [/^(?:APPEND|INSERT|READ TABLE(?:.*)?|LOOP(?: AT.*)?|MODIFY|DELETE|COLLECT)$/, '행 추가·조회·수정·삭제'],
      [/^(?:MOVE-CORRESPONDING)$/, 'Structure 간 MOVE-CORRESPONDING'],
      [/^(?:TYPE TABLE OF|LIKE TABLE OF|TYPE LINE OF|LIKE LINE OF|TABLE OF|LINE OF|TS_|GT_|GS_|변수 · TYPE 선언)$/, 'Internal Table 타입과 변수 선언'],
      [/^INTERNAL TABLE$/, 'Internal Table의 종류와 접근'],
      [/^WORK AREA$/, 'Internal Table 타입과 변수 선언'],
      [/^(?:SORT)$/, 'Internal Table 정렬'],
      [/^(?:CLEAR|REFRESH|FREE)$/, 'CLEAR·REFRESH·FREE']
    ],
    'unit-06': [
      [/^SELECT$/, 'SELECT 기본 구조와 호스트 변수'],
      [/^(?:SELECT SINGLE|UP TO 1 ROWS)$/, '한 행 조회와 정렬된 첫 행'],
      [/^(?:IN|BETWEEN|WHERE)$/, 'WHERE 조건과 NULL'],
      [/^(?:INSERT|UPDATE|MODIFY|DELETE)$/, 'INSERT·UPDATE·MODIFY·DELETE']
    ],
    'unit-07': [
      [/^(?:PARAMETERS?|SELECT-OPTIONS|FOR|참조 변수|파라미터 받기)$/, 'Classic ABAP Report와 Selection Screen']
    ],
    'bc430-02': [
      [/^DOMAIN$/, 'Domain — Technical Attribute와 SE11 절차'],
      [/^DATA ELEMENT$/, 'Data Element — Semantic Attribute와 SE11 절차']
    ],
    'bc430-08': [
      [/^VIEWS?$/, 'Creating Database Views — View 생성 · Join 규칙 · Dynamic Attachment']
    ]
  };
  const LINK_KEYWORD_PREFIXES = [
    'MOVE-CORRESPONDING', 'SELECT-OPTIONS', 'CALL FUNCTION', 'CALL METHOD',
    'READ TABLE', 'LOOP AT', 'TYPE RANGE OF', 'TYPE LINE OF', 'LIKE LINE OF',
    'TYPE TABLE OF', 'LIKE TABLE OF', 'FOR ALL ENTRIES'
  ];
  function linkTerm(value) {
    const raw = String(value ?? '').trim();
    return (/^[=+*/-]$/.test(raw) ? raw : plain(raw)).replace(/\s+/g, ' ').trim();
  }
  function termPattern(term) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
    // ABAP identifiers and compound keywords include hyphens and underscores.
    // SELECT must not match SELECT-OPTIONS; IF must not match ENDIF.
    const word = /^[A-Z0-9_]/i.test(term) ? '[A-Za-z0-9_-]' : '[=<>+*/-]';
    const end = /[A-Z0-9_]$/i.test(term) ? '[A-Za-z0-9_-]' : '[=<>+*/-]';
    return new RegExp(`(?:^|[^${word.slice(1, -1)}])(${escaped})(?=$|[^${end.slice(1, -1)}])`, 'i');
  }
  function blockLocation(hit) {
    return {
      ...(Number.isInteger(hit?.blockIndex) ? { blockIndex: hit.blockIndex } : {}),
      ...(Number.isInteger(hit?.rowIndex) ? { rowIndex: hit.rowIndex } : {}),
      ...(hit?.scenarioId ? { scenarioId: hit.scenarioId } : {})
    };
  }

  function resolveLinkTarget(index, docId, input, options = {}) {
    const indexed = index.find(entry => entry.doc.id === docId);
    const term = linkTerm(input);
    if (!indexed || !term) return null;
    // Search results already identify their section. Check its title before
    // using a positional hint, as sections can move between wiki updates.
    if (options.sectionId) {
      const exact = indexed.entries.find(e => e.isSectionTitle && e.sectionId === options.sectionId &&
        plain(e.sectionTitle) === plain(input));
      if (exact) return {
        sectionId: exact.sectionId, tabId: exact.sectionTab,
        modeId: exact.sectionMode === 'both' ? null : exact.sectionMode, term
      };
    }
    if (term.toLowerCase() === plain(indexed.doc.title).toLowerCase()) return null;
    const query = term.toUpperCase();
    const prefix = LINK_KEYWORD_PREFIXES.find(keyword => query.startsWith(keyword + ' ') || query.startsWith(keyword + '…'));
    const terms = [...new Set([term, prefix].filter(Boolean))];
    const patterns = terms.map(termPattern);
    const preferredTitle = LINK_TOPIC_HINTS[docId]?.find(([pattern]) => pattern.test(query))?.[1];
    const preferredSection = preferredTitle && indexed.entries.find(entry => entry.isSectionTitle && entry.sectionTitle === preferredTitle);
    const tabId = options.tabId && options.tabId !== 'all' ? options.tabId : null;
    const modeId = options.modeId && options.modeId !== 'both' ? options.modeId : null;
    let best = null;
    for (const entry of indexed.entries) {
      if (!entry.sectionId || entry.isAuxSection) continue;
      if (tabId && entry.sectionTab && entry.sectionTab !== tabId) continue;
      if (modeId && entry.sectionMode && entry.sectionMode !== 'both' && entry.sectionMode !== modeId) continue;
      const preferred = preferredSection?.sectionId === entry.sectionId;
      const match = patterns.map(pattern => pattern.exec(entry.text)).find(Boolean);
      if (!match && !(preferred && entry.isSectionTitle)) continue;
      let score = !match ? 0 : entry.isSectionTitle ? 100 : entry.entryKind === 'table-cell' ? 105 :
        entry.entryKind === 'block-label' ? 80 : entry.entryKind === 'code' ? 10 : entry.entryKind === 'table-header' ? 25 : 45;
      if (preferred) score += 150;
      if (match && entry.text.trim().toUpperCase().startsWith(match[1].toUpperCase())) score += 25;
      if (match && entry.entryKind === 'text' && entry.text.trim().toUpperCase().startsWith(match[1].toUpperCase())) score += 40;
      if (match && entry.text.trim().toUpperCase() === match[1].toUpperCase()) score += 15;
      if (match && entry.isSectionTitle && entry.text.toUpperCase().startsWith(match[1].toUpperCase()) &&
          /^\s+[A-Za-z가-힣]/.test(entry.text.slice(match[1].length))) score += 40;
      if (entry.entryKind === 'table-cell' && entry.columnIndex === 0) score += 10;
      if (entry.sectionTab === 'ex') score -= 25;
      if (!best || score > best.score) best = { entry, score };
    }
    if (!best) return null;
    const hit = best.entry;
    return {
      sectionId: hit.sectionId, tabId: hit.sectionTab || tabId,
      modeId: hit.sectionMode && hit.sectionMode !== 'both' ? hit.sectionMode : modeId,
      ...blockLocation(hit),
      term
    };
  }

  function search(index, input) {
    const q = input.trim().toLowerCase();
    if (!q) return [];
    const hits = searchTerm(index, q);
    // SE80 names carry a personal F-number. Only fall back to the catalog's
    // F## spelling for complete custom object names without a literal hit.
    if (hits.length || !/^(?:sapm)?[zy]\w*_f\d{2}(?:_\w+)?$/.test(q)) return hits;
    const matchedTerm = q.replace(/_f\d{2}(?=_|$)/, '_f##');
    return searchTerm(index.filter(entry => entry.doc.id === 'sap-gui-programs'), matchedTerm)
      .map(hit => ({ ...hit, matchedTerm }));
  }
  function searchTerm(index, q) {
    const wholeTerm = termPattern(q);
    return index.map(entry => {
      const hit =
        entry.entries.find(e => e.isSectionTitle && !e.isAuxSection && wholeTerm.test(e.text)) ||
        entry.entries.find(e => e.isSectionTitle && !e.isAuxSection && e.lower.includes(q)) ||
        entry.entries.find(e => e.sectionId && !e.isAuxSection && e.lower.includes(q)) ||
        entry.entries.find(e => e.sectionId && e.lower.includes(q)) ||
        entry.entries.find(e => e.lower.includes(q));
      const score = entry.title === q ? 4 : entry.heading.includes(q) ? 3 : hit ? 1 : 0;
      if (!score) return null;
      const value = hit?.text || entry.doc.subtitle || entry.doc.title;
      const at = Math.max(0, value.toLowerCase().indexOf(q));
      const start = Math.max(0, at - 32);
      const end = Math.max(start + 130, at + q.length + 25);
      return {
        doc: entry.doc,
        score,
        snippet: (start ? '…' : '') + value.slice(start, end) + (end < value.length ? '…' : ''),
        sectionId: hit?.sectionId || null,
        location: blockLocation(hit),
        sectionTitle: hit?.sectionTitle || null,
        sectionTab: hit?.sectionTab || null,
        sectionMode: hit?.sectionMode && hit.sectionMode !== 'both' ? hit.sectionMode : null
      };
    }).filter(Boolean).sort((a,b) => b.score-a.score || Number(a.doc.isDailyLesson || false)-Number(b.doc.isDailyLesson || false));
  }
  function highlight(text, query) {
    const q = query.toLowerCase();
    if (!q) return escape(text);
    let result = '', offset = 0, at;
    const lower = text.toLowerCase();
    while ((at = lower.indexOf(q, offset)) !== -1) {
      result += escape(text.slice(offset, at)) + '<mark>' + escape(text.slice(at, at+q.length)) + '</mark>';
      offset = at + q.length;
    }
    return result + escape(text.slice(offset));
  }
  const docLinksCache = new WeakMap();
  function extractDocLinks(doc) {
    if (!doc || typeof doc !== 'object') return [];
    const cached = docLinksCache.get(doc);
    if (cached && cached.sections === doc.sections) return cached.ids;
    const ids = [];
    for (const ref of JSON.stringify(doc.sections || []).matchAll(/\[\[([a-z0-9-]+)(?:\|[^\]]+)?\]\]/g)) {
      ids.push(ref[1]);
    }
    docLinksCache.set(doc, { sections: doc.sections, ids });
    return ids;
  }
  function relatedGroups(doc, backlinks, documents) {
    const topics = new Set([...(doc.sourceTopics || []), ...extractDocLinks(doc)]);
    const backlinkIds = new Set(backlinks.map(d => d.id));
    const isOverview = d => Boolean(d.isHome || d.id === 'learning-roadmap' || d.id === 'abap-textbook' || d.id === 'bc400-textbook' || d.id === 'bc430-textbook' || d.id === 'bc410-textbook' || d.id === 'sap-gui-programs' || d.id === 'abap-sql-guide' || d.id === 'screen-program-structure');
    const concepts = documents.filter(d => d.id !== doc.id && d.track !== 'ui5' && !d.isDailyLesson &&
      (topics.has(d.id) || backlinkIds.has(d.id)))
      .sort((a, b) => Number(isOverview(a)) - Number(isOverview(b)));
    const dates = documents.filter(d => d.isDailyLesson && (doc.lessonDates || []).includes(d.id.replace('lesson-','')));
    return {concepts, dates};
  }
  async function copyText(text) {
    if (typeof navigator !== 'undefined' && navigator?.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
    if (typeof document !== 'undefined' && typeof document.createElement === 'function' && document.body && typeof document.execCommand === 'function') {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.append(ta);
      ta.select?.();
      const ok = document.execCommand('copy');
      ta.remove();
      return Boolean(ok);
    }
    return false;
  }
  async function rpcWithTimeout(requestFactory, timeoutMs = 15000) {
    if (typeof AbortController !== 'function' || typeof setTimeout !== 'function') {
      return await requestFactory(undefined);
    }
    const controller = new AbortController();
    let timer;
    try {
      const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => {
          reject(Object.assign(new Error('request-timeout'), {code:'TIMEOUT'}));
          controller.abort();
        }, timeoutMs);
      });
      const request = requestFactory(controller.signal);
      return await Promise.race([
        typeof request?.abortSignal === 'function' ? request.abortSignal(controller.signal) : request,
        timeout
      ]);
    } finally {
      clearTimeout(timer);
    }
  }
  window.CodeWikiLearning = {escape, plain, indexDocuments, search, resolveLinkTarget, highlight, relatedGroups, copyText, rpcWithTimeout};
})();
