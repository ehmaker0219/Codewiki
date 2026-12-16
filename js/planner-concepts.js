/* The maps own the descriptions and destinations. Concept hits are reading links,
 * independent of the recipes that can be added to a checklist. */
(() => {
  'use strict';
  const index = [];
  const compact = text => text.toLowerCase().replace(/[^가-힣a-z0-9=]/g, '');
  const words = text => text.toLowerCase().match(/[a-z0-9][a-z0-9_-]*|[가-힣]+|=/g) || [];
  const particle = /(?:에서|으로|하고|하려면|을|를|이|가|은|는|에|로|와|과|만|도|의)$/;
  const filler = /^(?:때|어떤|어떻게|싶어|싶어요|해요|방법|만들고)$/;
  const aliases = { 라디오버튼: 'radio button', 체크박스: 'checkbox', 탭스트립: 'tabstrip', 탭: 'tabstrip', 기간입력: '기간 입력' };

  function add(scope, stage, branch, parent) {
    const node = branch || stage;
    const item = {
      id: scope + '/' + stage.id + (branch ? '/' + branch.id : ''),
      scope, stageId: stage.id, step: stage.step, kind: branch ? 'branch' : 'stage',
      // The Screen map's setup and launch instructions are specific to Type M.
      dynpro: scope === 'screen' && stage.id !== 'setup' && branch?.id !== 'activate-all',
      label: node.label || node.title, context: stage.prompt, link: node.link
    };
    const fields = [item.label, node.prompt, node.overviewLabel, node.link.label, node.link.term].filter(Boolean);
    const keywords = node.keywords || [];
    item.keywords = keywords;
    const content = [...fields, ...keywords];
    const entry = {
      item, parent, keywords: new Set(keywords.map(compact)),
      phrases: content.map(compact), tokens: new Set(content.flatMap(words))
    };
    index.push(entry);
    return entry;
  }
  for (const [scope, map] of [['report', window.CodeWikiReportMapData], ['screen', window.CodeWikiScreenMapData]]) {
    for (const stage of map?.stages || []) {
      const parent = add(scope, stage);
      for (const branch of stage.branches) add(scope, stage, branch, parent);
    }
  }
  // Use the selected Program's introductory reading for the same starter
  // tasks the search field offers. Destinations still come from the maps.
  const byId = new Map(index.map(({ item }) => [item.id, item]));
  const starterReading = {
    'report-start': 'events', parameter: 'inputs/parameter', options: 'inputs/select-options',
    radio: 'inputs/radio', structure: 'types/field-type', required: 'events/validation',
    length: 'events/validation', salv: 'alv/display',
    'screen-start': 'setup', 'screen-fields': 'layout/layout-fields',
    'screen-report': 'top/top-activate',
    'screen-radio': 'layout/layout-fields', screen: 'pai/ok-code-case',
    'screen-validate': 'pai/field-check', 'screen-chain': 'pai/field-check',
    'screen-tabs': 'navigation/subscreen-tabstrip'
  };

  // Only Korean text allows substring matches. IN and SELECT must not match
  // INITIALIZATION and SELECT-OPTIONS via a shared prefix.
  function matches(entry, term) {
    return entry.tokens.has(term) || entry.keywords.has(term)
      || (/^[가-힣]/.test(term) && entry.phrases.some(field => field.includes(term)));
  }

  function search(query, scope = 'all') {
    const text = String(query || '').trim().replace(/라디오\s+버튼/g, '라디오버튼');
    const terms = [...new Set(words(text).map(token => token.replace(particle, ''))
      .filter(token => token && !filler.test(token))
      .flatMap(token => (Object.hasOwn(aliases, token) ? aliases[token] : token).split(/ |(?=배치|위치|전환|동작)/)))];
    const phrase = compact(text);
    const stripped = compact(terms.join(''));
    if (!phrase || !stripped) return [];
    const hits = [];
    const visible = item => item && (scope === 'all' || scope === item.scope || scope === 'report' && item.dynpro) &&
      window.CodeWikiTelemetry?.isMenuEnabled?.(item.link.docId, item.link.tab, item.link.mode) !== false;
    const radioScreen = /radio\s*button|라디오버튼/i.test(text) && /화면|표시|바뀌|변경|PAI|Layout/i.test(text);
    for (const entry of index) {
      const { item, keywords, phrases, parent } = entry;
      if (!visible(item)) continue;
      const exact = phrases.includes(phrase) || phrases.includes(stripped);
      let score = parent ? 2 : 0;
      let own = 0, coverage = 0;
      for (const term of terms) {
        if (matches(entry, term)) {
          own++;
          score += keywords.has(term) ? 3 : 2;
        } else if (parent && matches(parent, term)) score++;
        else continue;
        coverage++;
      }
      // A change to the displayed data is the Screen interaction, while a
      // simple Radio Button search should still find both programs.
      if (radioScreen && item.scope === 'screen' && keywords.has('radiobutton')) score += 4;
      if (exact || own) hits.push({ item, score, coverage: exact ? terms.length + 1 : coverage });
    }
    // Prefer a complete phrase or the most words covered. The parent supplies
    // context (e.g. 입력칸 + 배치), but cannot match all of its children alone.
    const starters = window.CodeWikiExamGuidance?.starterGoals?.(text, scope) || [];
    const preferred = starters.map(id => {
      const source = id.startsWith('screen') ? 'screen' : scope;
      const path = id === 'screen-report' && /^(?:pbo|pai|flowlogic)$/.test(phrase) ? 'activate/pbo-pai-cycle' :
        id === 'screen-report' && phrase === 'callscreen' ? 'navigation' : starterReading[id];
      return byId.get(source + '/' + path);
    }).filter(visible);
    const best = preferred.length ? terms.length + 1 : Math.max(...hits.map(hit => hit.coverage));
    const ranked = hits.filter(hit => hit.coverage === best).sort((a, b) => b.score - a.score).map(hit => hit.item);
    if (scope === 'report') {
      // Keep exact map keywords visible before secondary starter suggestions.
      if (preferred.length) return [...new Set([preferred[0], ...ranked, ...preferred.slice(1)])];
      // A branch can win by borrowing several words from its stage. Include
      // that overview beside it when the learner pasted a longer map caption.
      const first = ranked[0];
      if (first?.kind === 'branch' && best >= 3 && best <= terms.length) {
        const overview = hits.find(({ item, coverage }) =>
          item.kind === 'stage' && item.stageId === first.stageId && coverage >= 2);
        if (overview) ranked.splice(1, 0, overview.item);
      }
    }
    return [...new Set([...preferred, ...ranked])];
  }
  window.CodeWikiPlannerConcepts = { all: index.map(entry => entry.item), search };
})();
