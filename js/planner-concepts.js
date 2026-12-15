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
      label: node.label || node.title, context: stage.prompt, link: node.link
    };
    const fields = [item.label, node.prompt, node.overviewLabel, node.link.label, node.link.term].filter(Boolean);
    const keywords = node.keywords || [];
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
    const radioScreen = /radio\s*button|라디오버튼/i.test(text) && /화면|표시|바뀌|변경|PAI|Layout/i.test(text);
    for (const entry of index) {
      const { item, keywords, phrases, parent } = entry;
      if (scope !== 'all' && scope !== item.scope) continue;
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
    const best = Math.max(...hits.map(hit => hit.coverage));
    return hits.filter(hit => hit.coverage === best).sort((a, b) => b.score - a.score).map(hit => hit.item);
  }
  window.CodeWikiPlannerConcepts = { all: index.map(entry => entry.item), search };
})();
