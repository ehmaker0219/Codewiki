/* Search the wiki's public learning material, never a user's personal notes.
 * Keep search-only goals separate from automatic checklist classification. */
(() => {
  'use strict';
  const { plain } = window.CodeWikiLearning;
  const compact = text => String(text).toLowerCase().replace(/[\s_-]/g, '');
  const words = text => String(text).toLowerCase().match(/[a-z0-9]+(?:[-_][a-z0-9]+)*|[가-힣]+/g) || [];
  // Keep the literal phrase as well as the content words in a student's sentence.
  // The same normalization is applied to task names and wiki text, never saved input.
  function stem(word) {
    return word.replace(/(?<=[가-힣]{2})(?:하기|하고|하려고|하려면|해주세요|해줘|하는|할|해서|해요)$/, '')
      .replace(/(?<=[가-힣])(?:에서|으로|을|를|에|로|이|가|은|는|의)$/, '');
  }
  const intentWords = value => words(value)
    .filter(word => !/^(?:을|를|이|가|은|는|에|로|에서|으로|만들기|만들고|하기|하고|싶어|싶어요|추가하기|적용하기|방법|하는|어떻게|해줘|주세요|뭐야|뭐예요|뭐에요|알려줘|알려주세요)$/.test(word))
    .map(stem);
  const phase = ['prepare','prepare','declare','init','check','query','query','calc','display',
    'declare','display','display','check','display','check','display'];
  // Keep lesson identifiers in the source index and link destination only.
  // ABAP terms such as OK_CODE, CL_SALV_TABLE and GETWA_NOT_ASSIGNED remain searchable.
  const exampleName = /\b(?:G[STVORX]?|L[STVORC]|T[STY]?|PA?|SO?|WA|[RIEC][STV]|ZZ)_\w+|SBOOK|SFLIGHT|SCARR|SPFLI|SAPLANE|SCUSTOM|SDYN_CONN|ZBC\d/i;
  // A Report can own Dynpros, but doesn't need a Module Pool or its start transaction.
  const poolSetup = /\b(?:Module Pool|Type M|Dialog Transaction|SE93)\b|Screen Program (?:생성 절차|전체 구조)|Report Program이랑 비유|Create a Dialog Program/i;
  const isDynpro = (scope, title) => scope === 'screen' && !poolSetup.test(title);
  const menuEnabled = ({docId, tab, mode}) => window.CodeWikiTelemetry?.isMenuEnabled?.(docId, tab, mode) !== false;
  const available = topic => !['wiki-auto', 'wiki-search'].includes(topic.source) || topic.links.some(menuEnabled);

  function scopeFor(doc, section) {
    const source = section.sourceDocId || doc.id;
    if (source === 'screen-elements' || source === 'bc405-05') return 'both';
    if (/^(bc410-|screen-program-structure)/.test(source) || /^(bc410|zbc410)$/i.test(section.tab)) return 'screen';
    if (/^(bc405-|unit-07$|basic-session-review$)/.test(source) || /^(bc405|zbc400|zbc405)$/i.test(section.tab)) return 'report';
    if (/Selection[ -]Screen|SELECT-OPTIONS|PARAMETERS|START-OF-SELECTION/i.test(section.title)) return 'report';
    if (/\b(?:Dynpro|PBO|PAI|Module Pool|Tabstrip|OK_CODE)\b|Screen Program/i.test(section.title)) return 'screen';
    return 'both';
  }

  // Stable across reordering, unlike sec-N or a position in the search results.
  function sectionKey(doc, section) {
    let hash = 2166136261;
    for (const char of [section.tab, section.mode, section.title].join('|')) {
      hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
    }
    return 'ref-' + doc.id + '-' + (hash >>> 0).toString(36);
  }

  function makeTopic(id, scope, link, label, stage, hint) {
    return {
      id, source: 'wiki-search', scope, dynpro: isDynpro(scope, link.term), label, displayLabel: label, wikiStage: stage,
      phase: phase[stage], links: [link], keywords: [exampleName.test(link.term) ? label : link.term],
      groups: [{ title: label, checks: { apply: label }, doc: [link.docId, link.tab, link.term, link.label] }],
      hint: { title: label, ...hint }
    };
  }

  function sectionTask(doc, section, scope, link) {
    // Never copy examples, exam solutions or a learner's search into a task.
    // A section without a dedicated recipe gives a focused review step.
    const error = doc.id === 'abap-error-guide';
    const unknownField = error && /^Field "[^"]+" is unknown\./i.test(section.title);
    const title = unknownField ? '변수 이름과 선언 확인하기' : plain(section.title);
    if (doc.programReview || doc.isDailyLesson || doc.isHome ||
        /^(?:abap-textbook|education-schedule)$/.test(doc.id) ||
        !title || title.length > 64 || /(?:준비 중|^Exercise |##)/i.test(title) || exampleName.test(title)) return;
    const code = section.blocks.some(block => block.type === 'code');
    const dictionary = /^bc430-/.test(doc.id);
    const query = /^(abap-sql-guide|unit-06)$/.test(doc.id);
    const declaration = /^(?:DATA|TYPES|PARAMETERS|SELECT-OPTIONS|SELECTION-SCREEN)\b|선언부/i.test(title);
    const stage = error ? 15 : dictionary ? 1 : query ? 6 : declaration ? 2 :
      scope === 'screen' ? 12 : code ? 7 : 0;
    const mode = doc.syntaxModes?.find(m => m.id === link.mode);
    const label = (mode ? mode.label + ' · ' : '') + (/하기$/.test(title) ? title : title + ' 확인하기');
    const instruction = unknownField ? '오류가 난 줄의 변수 이름이 선언부에 쓴 이름과 일치하는지 확인하세요.' :
      error ? '오류가 난 줄을 열고 연결된 문서의 원인과 수정할 부분을 대조하세요.' :
      dictionary ? '과제에 나온 객체 이름을 코드에서 더블클릭하고 문서의 속성과 비교하세요.' :
      query ? '연결된 문서에서 구문 순서를 확인하고 과제의 필드와 조회 조건에 맞춰 적용하세요.' :
      code ? '연결된 예제에서 필요한 구문을 찾고, 과제의 변수와 필드에 맞춰 적용하세요.' :
      '연결된 문서에서 이번 과제에 필요한 조건을 찾아 작업 전에 확인하세요.';
    return makeTopic(sectionKey(doc, section), scope, link, label, stage, {
      where: '코드위키 · ' + link.label, instruction
    });
  }

  function build(index, recipes, topicsFor, plannerNames) {
    const topics = [], actions = [], sources = [];
    const docs = new Map(index.map(({ doc }) => [doc.id, doc]));
    const titleOf = doc => plain(doc.unitMeta?.koTitle || doc.title);
    const bySection = new Map();
    for (const topic of recipes) {
      const aliases = plannerNames.find(entry => entry.id === topic.id)?.aliases || [];
      const values = [topic.displayLabel || topic.label, ...topic.keywords, ...aliases];
      actions.push({ topic, values, names: values.map(compact) });
      if (topic.source !== 'wiki-auto') continue;
      for (const {docId, term} of topic.links) bySection.set(docId + '|' + term, topic);
    }
    const detailed = new Set(recipes.map(topic => topic.replacesAction).filter(Boolean));
    for (const action of window.CodeWikiPlannerActions || []) {
      const {id, scope, stage, terms, label, where, instruction, syntax, docId, term, tab, mode} = action;
      const doc = docs.get(docId);
      if (!doc || doc.programReview) continue;
      const topic = makeTopic('action-' + id, scope, {docId, tab, mode, term, label: titleOf(doc)},
        label, stage, {title: action.title || label, where, instruction, syntax});
      topics.push(topic);
      // Keep saved one-step actions addressable when a lesson adds a complete checklist.
      if (detailed.has(id)) continue;
      actions.push({ topic, values: [...terms, label], names: [...terms, label].map(compact) });
    }
    for (const action of actions) action.parts = action.values.map(intentWords);

    for (const {doc, entries} of index) {
      const sections = new Map();
      const heading = [doc.title, ...(doc.aliases || []), ...(doc.tcodes || [])];
      for (const entry of entries) {
        const key = entry.sectionId;
        if (!sections.has(key)) sections.set(key, { headings: [], body: [] });
        const record = sections.get(key);
        if (entry.isSectionTitle || entry.entryKind === 'block-label' ||
            (entry.entryKind === 'table-cell' && entry.columnIndex === 0)) record.headings.push(entry.text);
        else record.body.push(entry.text);
      }
      if (!sections.has(null)) sections.set(null, { headings: [], body: [] });
      sections.get(null).headings.push(...heading);
      for (const [key, record] of sections) {
        const section = key ? doc.sections[Number(key.slice(4)) - 1] : {};
        if (!section) continue;
        const term = plain(section.title || doc.title);
        let topic = bySection.get(doc.id + '|' + term);
        const scope = topic?.scope || scopeFor(doc, section);
        const mode = doc.syntaxModes?.find(m => m.id === section.mode);
        const link = {docId: doc.id, sectionId: key, term, tab: section.tab,
          label: titleOf(doc) + (mode ? ' · ' + mode.label : ''),
          mode: section.mode === 'both' ? undefined : section.mode};
        for (const block of section.blocks || []) {
          const ex = block.example;
          if (ex) record.body.push(ex.placement, ex.requirements, ex.input, ex.expected);
        }
        if (section.blocks?.length && !topic && !/^(관련 문서|필기와 참고 자료)$/.test(section.title)) {
          topic = sectionTask(doc, section, scope, link);
          if (topic) topics.push(topic);
        }
        sources.push({ doc, section, link, topic, scope, key, term, record });
      }
    }

    // Normalizing every section's text is only needed for searching. Do it on
    // the first query instead of delaying each page load.
    let records = null;
    const searchRecords = () => records ||= sources.map(({ doc, section, link, topic, scope, key, term, record }) => {
      const headingText = record.headings.join(' ');
      const bodyText = record.body.join(' ');
      const fields = record.headings.flatMap(value => plain(value).split(/\s*[·,|/—]\s*/));
      // Keep searchable phrases from tables, section titles, code, and
      // examples. Do not offer variable names or exercise-specific values.
      const terms = new Set(fields.filter(value => value.length <= 36 && value.length > 1));
      for (const keyword of bodyText.match(/\b[A-Z][A-Z-]{2,}\b/g) || []) terms.add(keyword);
      return { doc, link, sourceDocId: section.sourceDocId, topic, scope, key, dynpro: isDynpro(scope, term),
        titles: record.headings.map(compact), titleWords: new Set(words(headingText).map(stem)),
        terms: [...terms].map(value => [value, compact(value)]),
        body: new Set(words(bodyText).map(stem)), content: record.body.map(compact).join('|') };
    });

    // Expand only one step through a named task or a matching wiki section.
    // Do not let one common term recursively pull in the whole course.
    function search(text, scope, primary) {
      const phrase = compact(text);
      primary = primary.filter(available);
      const empty = { tasks: primary, reading: [], related: [] };
      if (!phrase || !['screen','report'].includes(scope)) return empty;
      const tokens = [...new Set(intentWords(text))];
      if (!tokens.length) tokens.push(phrase);
      const sentence = /[가-힣]/.test(phrase);
      const identifier = /^[a-z0-9]+$/i.test(String(text).trim());
      const singleIdentifier = tokens.filter(word => /[a-z]/.test(word)).length === 1;
      const normalized = compact(tokens.join(''));
      const mentions = value => value.includes(phrase) ||
        (sentence && normalized.length >= 2 && value.includes(normalized));
      const fits = item => item.scope === 'both' || item.scope === scope || scope === 'report' && item.dynpro;
      const allowed = new Set(topicsFor(scope).filter(available));
      const direct = [], partial = [], context = [], synonyms = new Set();
      const fragments = new Set();
      // Keep the map and references readable without offering procedure steps
      // from the other Program Type for a "create Program" request.
      const requested = phrase.replace(/(?:을|를)?(?:만들기?|추가(?:하기)?|생성(?:하기)?)$/, '');
      const otherProgram = scope === 'report'
        ? /^(?:screenprogram|modulepool(?:program)?|모듈풀|typem)$/.test(requested)
        : /^(?:report(?:program)?|리포트(?:프로그램)?|selectionscreen|selectoptions|parameters)$/.test(requested);
      const suggestions = new Map();
      function offer(value, score) {
        const key = compact(value);
        if (key === phrase || key.length < 2 || value.length > 36 || /^(?:the |[0-9]+[.)]|\d+단계)/i.test(value) ||
            /^(?:관련문서|필기와참고자료|언제|예시|예제|사용법)$/.test(key) ||
            value.includes('(') !== value.includes(')') ||
            !/[가-힣a-z]/i.test(value) || /[<>{}#"]/.test(value) || exampleName.test(value)) return;
        if (!suggestions.has(key) || suggestions.get(key).score < score) suggestions.set(key, {value, score});
      }
      // A short fragment can start a word inside a phrase (e.g. BINARY SEAR).
      // A middle-of-word hit is still in the document list, but not a task alias.
      const startsWord = value => compact(value).startsWith(phrase) ||
        words(value).some(word => word.startsWith(phrase)) ||
        (/[가-힣]/.test(phrase) && compact(value).includes(phrase));
      for (const {topic, names, values, parts} of actions) {
        const extra = topic.source === 'wiki-search';
        if (extra ? !fits(topic) || !available(topic) : !allowed.has(topic)) continue;
        const exact = names.includes(phrase);
        const contains = values.some(startsWord);
        // These lessons mention each other's events and hidden buttons. Only offer
        // an action for its own intent or name, while still showing related readings.
        if (topic.docId === 'bc405-05' && !primary.includes(topic) && !exact && !contains) {
          allowed.delete(topic);
          continue;
        }
        // Match a complete action phrase even with the object placed between
        // its words. Never split an English compound like "Header Line".
        const intent = sentence && parts.some(group => {
          if (!group.length || !group.every(word => tokens.includes(word))) return false;
          if (group.length > 1) return true;
          return group[0].length > 1 && (/[가-힣]/.test(group[0]) || singleIdentifier);
        });
        const relevant = primary.includes(topic) || exact || contains || intent ||
          (tokens.length > 1 && tokens.every(word => parts.some(group => group.includes(word))));
        if (!relevant && !names.some(name => name.length >= 3 && phrase.startsWith(name) && /[가-힣]/.test(phrase[name.length]))) continue;
        // Keep incidental fragments searchable without turning e.g. 리 in 거리
        // into a unit conversion task. A whole word such as 줄 or 탭 is useful.
        if (phrase.length === 1 && !exact && !primary.includes(topic) && !parts.some(group => group.includes(phrase))) {
          fragments.add(topic);
        } else if (compact(topic.displayLabel || topic.label) === phrase ||
            extra && (exact || intent && parts.some(group => group.join('') === normalized))) direct.push(topic);
        else if (contains) partial.push(topic);
        else context.push(topic);
        for (let i = 0; i < names.length; i++) {
          const name = names[i];
          if (!name) continue;
          const own = name.includes(phrase);
          const priority = exact || primary.includes(topic) || intent;
          if (own || name.length >= 3) offer(values[i], (own ? 150 : 65) + (exact ? 16 : 0) +
            (priority ? 12 : 0) - name.length / 4);
          // Translate the action's alternative names into wiki vocabulary.
          if (priority && name.length >= 3 && !phrase.includes(name) &&
              (extra || topic.exactTerms || i === 1)) synonyms.add(name);
        }
      }
      // Include the map's authored vocabulary even when several branches share
      // the same reading destination, or a more specific branch ranks first.
      const mapHits = [];
      for (const item of window.CodeWikiPlannerConcepts?.all || []) {
        if (!fits(item) || !menuEnabled(item.link)) continue;
        const fields = [...item.keywords, item.label, item.link.term, item.link.label];
        if (!fields.some(value => value && mentions(compact(value)))) continue;
        mapHits.push(item);
        for (const value of item.keywords) {
          offer(value, startsWord(value) ? 128 : 49);
          if (compact(value) === phrase) continue;
          if (fields.some(field => field && compact(field) === phrase) && compact(value).length >= 4)
            synonyms.add(compact(value));
        }
      }
      // A Report can use both Selection Screen and Dynpro tabs, field layout,
      // etc. Prefer Selection Screen when only a loose match distinguishes them.
      if (scope === 'report') {
        const preference = t => Number(t.course === 'BC405' || t.scope === 'report');
        for (const tier of [partial, context]) tier.sort((a,b) => preference(b) - preference(a));
      }
      const tasks = new Set([...direct, ...primary, ...partial, ...context]);
      const expansions = [...synonyms];
      const hits = [];
      for (const record of searchRecords()) {
        const {scope: area, doc, titles, titleWords, body, link, content, topic} = record;
        if (!fits(record) || !menuEnabled(link) ||
            (record.sourceDocId && !menuEnabled({ ...link, docId: record.sourceDocId })) ||
            (doc.programReview && window.CodeWikiTelemetry?.isProgramReviewEnabled?.(doc.id) === false)) continue;
        const exact = titles.includes(phrase);
        const heading = titles.some(mentions);
        const covered = tokens.every(word => titleWords.has(word) || body.has(word));
        const inText = mentions(content);
        const literal = heading || covered || inText;
        const connected = topic && (tasks.has(topic) || fragments.has(topic));
        if (!literal && !connected && !expansions.some(name =>
          titles.some(t => t.includes(name)) || content.includes(name))) continue;
        const score = (exact ? 70 : heading ? 45 : literal ? 16 : 2) + (area === scope ? 6 : 0) +
          (covered ? 8 : 0) + (inText ? 6 : 0) + (connected ? 28 : 0) +
          tokens.filter(word => titleWords.has(word)).length * 7 +
          (link.mode === 'classic' ? 1 : 0) - (doc.isDailyLesson || doc.isHome || doc.id === 'abap-textbook' ? 18 : 0);
        hits.push({record, score, literal});
      }
      hits.sort((a,b) => b.score - a.score);
      const reading = [];
      const hasRecipe = tasks.size > 0;
      function taskMatch(record, headline) {
        if (phrase.length === 1) return words(record.link.term).some(word => stem(word) === phrase);
        if (!identifier) return !hasRecipe || headline;
        // An IF query can still find a page mentioning MODIFY, but the
        // MODIFY procedure should only be offered for a matching keyword.
        if (startsWord(record.link.term)) return true;
        if (hasRecipe) return false;
        for (const field of [record.titleWords, record.body]) {
          for (const word of field) if (word.startsWith(phrase)) return true;
        }
        return false;
      }
      for (const {record, score, literal} of hits) {
        const {doc, key, link, topic, terms, scope: area} = record;
        // Lists of associated readings are not limited to one hit per document.
        // Keep every matching section, respecting its tab and syntax mode.
        const headline = mentions(compact(link.term));
        if (literal && !otherProgram && topic && taskMatch(record, headline) &&
            (topic.source === 'wiki-search' || allowed.has(topic))) {
          tasks.add(topic);
        }
        if (literal && !doc.programReview) {
          for (const [value, name] of terms) {
            if (mentions(name)) offer(value, (startsWord(value) ? 90 : 40) + Math.min(40, score) - name.length / 3);
          }
          if (key && !doc.isDailyLesson && !doc.isHome && (headline || !hasRecipe && score >= 24)) {
            for (const value of link.term.split(/\s*[·,|/—]\s*/)) offer(value, 35 - value.length / 4);
          } else if (!key && record.titles.includes(phrase)) {
            for (const alias of doc.aliases || []) offer(alias, 50);
          }
        }
        reading.push({ id: 'read-' + doc.id + '-' + (key || 'title'), scope: area === 'both' ? scope : area, step: '참고',
          label: key ? link.term : plain(doc.subtitle || ''), link });
      }
      const related = [...suggestions.values()].sort((a,b) => b.score - a.score).map(entry => entry.value);
      return {tasks: [...tasks], reading: [...reading, ...mapHits], related};
    }
    return {topics, search};
  }

  window.CodeWikiPlannerWikiIndex = {build};
})();
