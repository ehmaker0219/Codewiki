/* Start with the required table and trace its type dependencies backwards. */
(function () {
  const paths = [
    {
      id: 'existing', label: '기존 Global Structure 사용',
      detail: '필요한 칼럼과 타입이 모두 맞으면 그대로 쓰자.',
      code: 'ZS_BOOKING_F##\nCUSTOMID  S_CUSTOMER\nFLDATE    S_DATE',
      declaration: 'DATA gt_data TYPE TABLE OF zs_booking_f##.',
      explanation: 'SE11에서 필요한 필드와 타입, Active 상태를 확인했어요. Data Element와 Domain을 새로 준비할 필요 없이 기존 Structure를 참조해요.',
      order: '기존 Structure의 필드·타입·Active 상태 확인 → Report에서 Internal Table 선언'
    },
    {
      id: 'global', label: '새 Global Structure',
      detail: '여러 Program에서 쓸 타입이면 SE11에서 만들자.',
      code: 'ZS_BOOKING_F##\nCUSTOMID  S_CUSTOMER\nFLDATE    S_DATE',
      declaration: 'DATA gt_data TYPE TABLE OF zs_booking_f##.',
      explanation: '필드마다 쓸 타입을 찾고, SE11에서 Global Structure를 완성해 Activate한 뒤 gt_data를 선언해요.',
      order: '필요한 Domain → Data Element → SE11에서 Global Structure 완성·Activate → Report에서 Internal Table 선언'
    },
    {
      id: 'local', label: 'Local Structure',
      detail: '이 Program에서 쓸 타입이면 TYPES로 선언하자.',
      code: 'TYPES: BEGIN OF ts_data,\n         customid TYPE sbook-customid,\n         fldate   TYPE sbook-fldate,\n       END OF ts_data.',
      declaration: 'TYPES: BEGIN OF ts_data,\n         customid TYPE sbook-customid,\n         fldate   TYPE sbook-fldate,\n       END OF ts_data.\n\nDATA gt_data TYPE TABLE OF ts_data.',
      explanation: '필드마다 쓸 타입을 찾고, Report에서 TYPES로 ts_data를 정의한 뒤 gt_data를 선언해요. Local Structure도 기존 Global Data Element를 쓸 수 있어요.',
      order: '필요한 필드 타입 준비 → Report에서 TYPES로 Local Structure 정의 → Internal Table 선언'
    }
  ];
  const escape = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[ch]));
  const guideLink = (title, label = title, tab = 'build-table') => `<a class="wiki-link" data-doc="abap-thinking-flow" data-doc-tab="${tab}" data-doc-term="${escape(title)}" href="#doc/abap-thinking-flow/${tab}">${escape(label)}</a>`;
  const dictionaryLink = term => `<a class="wiki-link" data-doc="bc430-02" data-doc-term="${escape(term)}" href="#doc/bc430-02">${escape(term)}</a>`;
  const down = '<div class="itbuild-down" aria-hidden="true"></div>';
  const continueMissing = '<div class="itbuild-from-right" aria-hidden="true"></div>' + down;
  function choice(id) {
    const path = paths.find(item => item.id === id);
    return `<div class="itbuild-branch" data-build-path="${id}"><button class="itbuild-choice" type="button" data-build-choice="${id}" aria-pressed="false"><span class="itbuild-choice-kind">${escape(path.label)}</span><span>${escape(path.detail)}</span><span class="itbuild-choice-action">이 경로 선택 ↗</span></button></div>`;
  }
  function mount(slot) {
    slot.innerHTML = `<div class="itbuild">
      <p class="itbuild-intro"><strong>만들고 싶은 것부터, 필요한 재료를 거슬러 찾아봐요.</strong><br>아래 Structure 경로를 누르면 이어서 확인할 내용과 선언 예제가 바뀌어요.</p>
      <div class="itbuild-node itbuild-question" data-stage="need"><span class="itbuild-step">1</span><strong>Internal Table이 필요하네?</strong><p>고객 ID와 비행일을 여러 행 담아야 하네.<br>그럼 한 행에 이 칼럼들을 묶을 <strong>Structure가 필요하겠다.</strong></p>${guideLink('계산용 Internal Table의 칼럼 고르기', '어떤 칼럼이 필요한지부터 막힌다면 →', 'data-calculation')}</div>
      ${down}
      <div class="itbuild-node itbuild-question" data-stage="structure"><span class="itbuild-step">2</span><strong>맞는 Global Structure가 이미 있나?</strong><p>SE11에서 필요한 칼럼과 각 칼럼의 타입을 확인해 보자.</p></div>
      <div class="itbuild-fork">
        <div class="itbuild-answer"><span class="itbuild-answer-label">있네</span>${choice('existing')}<p class="itbuild-caption">예: ZS_BOOKING_F##가 이미 만들어져 있고 CUSTOMID · FLDATE가 맞게 들어 있는 경우.<br>필드 타입도 준비되어 있으니 <strong>바로 Internal Table을 선언해요.</strong></p></div>
        <div class="itbuild-answer"><span class="itbuild-answer-label">없네</span><strong>그럼 Global로 새로 만들까, Local로 선언할까?</strong><div class="itbuild-new-choices">${choice('global')}${choice('local')}</div></div>
      </div>
      <div class="itbuild-missing-types">
        ${continueMissing}
        <p class="itbuild-structure-context"></p>
        <div class="itbuild-node itbuild-question" data-stage="element"><span class="itbuild-step">3</span><strong>Structure의 각 필드에 쓸 Data Element가 있나?</strong><p>필드의 의미와 필요한 타입에 맞는 ${dictionaryLink('Data Element')}를 찾아보자.<br>예를 들어 FLDATE는 날짜를 담아야 해요.</p></div>
        <div class="itbuild-fork">
          <div class="itbuild-answer"><span class="itbuild-answer-label">있네</span><strong>그 Data Element를 쓰자.</strong><p>예: <code>FLDATE → S_DATE</code><br>Global이면 Component Type에 지정하고,<br>Local이면 <code>fldate TYPE s_date</code>로 참조해요.</p><p class="itbuild-end">이 필드의 타입 준비 완료</p></div>
          <div class="itbuild-answer"><span class="itbuild-answer-label">없네</span><strong>새 Data Element를 준비해야겠네.</strong><p>SE11에서 새로 만들 거야.<br>그럼 Data Type·길이 등을 정할 <strong>Domain도 찾아봐야겠다.</strong></p></div>
        </div>
        ${continueMissing}
        <div class="itbuild-node itbuild-question" data-stage="domain"><span class="itbuild-step">4</span><strong>새 Data Element에 연결할 Domain이 있나?</strong><p>필요한 Data Type·길이·소수점·값 범위에 맞는 ${dictionaryLink('Domain')}인지 확인해요.</p></div>
        <div class="itbuild-fork">
          <div class="itbuild-answer"><span class="itbuild-answer-label">있네</span><strong>기존 Domain을 연결하면 되겠다.</strong><p>SE11에서 새 Data Element의 Domain에 지정하고, Field Label을 정한 뒤 Activate해요.</p></div>
          <div class="itbuild-answer"><span class="itbuild-answer-label">없네</span><strong>Domain부터 만들어야겠다.</strong><p>SE11에서 Data Type·길이 등을 정해 Activate해요.<br>그 Domain으로 Data Element를 만들고 Field Label을 정해 Activate해요.</p></div>
        </div>
        <details class="itbuild-alternative"><summary>Data Element · Domain을 꼭 새로 만들어야 하나요?</summary><p>항상 필요한 것은 아니에요. Local Structure에서는 <code>fldate TYPE d</code>처럼 Built-in Type을 직접 쓸 수 있고, <code>TYPE sbook-fldate</code>로 기존 DB 필드 타입도 참조할 수 있어요. SE11의 Structure에서도 Component에 Built-in Type을 직접 지정할 수 있어요.</p><p>새 Data Element도 Domain 없이 Built-in Type을 직접 지정할 수 있어요. 위 그림은 <strong>Data Element와 Domain을 연결하는 방식을 선택한 경우</strong>예요. Report의 TYPES는 Local Type을 정의하며, SE11의 Data Element·Domain 객체를 생성하는 문장이 아니에요.</p></details>
      </div>
      <section class="itbuild-result itbuild-node">
        <span class="itbuild-return">이제 필요한 타입을 찾았으니</span><strong>실제로 준비할 때는 반대 순서로 올라가요.</strong>
        <p class="itbuild-create-order"></p><p class="itbuild-caption">이미 있는 객체는 재사용하고, 없는 객체만 만들어요. SE11 작업은 개발할 때 해요.</p>
        <div class="itbuild-example"><strong>이 예약 예제의 Report 선언</strong><p>필드 타입은 기존 SBOOK의 CUSTOMID · FLDATE를 재사용해요. Global 경로의 ZS_BOOKING_F##에는 두 필드가 이 순서로 있어야 해요. ##은 본인 번호로 바꾸세요.</p><pre><code class="itbuild-final-code"></code></pre></div>
        <p class="itbuild-current" role="status" aria-live="polite" aria-atomic="true"></p>
        <p><strong>선언 직후 gt_data는 0행이에요.</strong> 타입을 준비한 것이고, 실제 예약 데이터는 아직 없어요.</p>
      </section>
      <div class="itbuild-next"><strong>그다음 Work Area 선언 → 조회해서 값 채우기</strong><pre><code>DATA gs_data LIKE LINE OF gt_data.</code></pre><p>${guideLink('조회해서 채우고 확인하기', 'SELECT로 gt_data를 채운 뒤')} LOOP … INTO gs_data로 한 행씩 읽어요.</p></div>
      <p class="itbuild-reuse">이 그림은 <strong>여러 필드를 가진 한 행</strong>을 만드는 예예요. 한 값만 담는 Internal Table은 Structure 없이 <code>DATA gt_numbers TYPE TABLE OF i.</code>로도 선언해요. 이미 있는 Table Type을 쓰면 <code>DATA gt_data TYPE tt_data.</code>처럼 TYPE만 써요. <a class="wiki-link" data-doc="unit-05" data-doc-term="Internal Table 타입과 변수 선언" href="#doc/unit-05">TYPE · TABLE OF · LINE OF 비교 →</a></p>
    </div>`;
    function select(id) {
      const path = paths.find(item => item.id === id);
      if (!path) return null;
      slot.querySelectorAll('[data-build-path]').forEach(node => node.classList.toggle('is-selected', node.dataset.buildPath === id));
      slot.querySelectorAll('[data-build-choice]').forEach(button => {
        const selected = button.dataset.buildChoice === id;
        button.setAttribute('aria-pressed', String(selected));
        button.querySelector('.itbuild-choice-action').textContent = selected ? '선택한 경로 ✓' : '이 경로 선택 ↗';
      });
      slot.querySelector('.itbuild-missing-types').hidden = id === 'existing';
      slot.querySelector('.itbuild-structure-context').textContent = id === 'local'
        ? 'Local Structure로 정했어. 이제 TYPES 안에 넣을 각 필드의 타입을 찾아보자.'
        : 'Global Structure로 정했어. 이제 SE11의 Components에 지정할 각 필드의 타입을 찾아보자.';
      slot.querySelector('.itbuild-final-code').textContent = path.declaration;
      slot.querySelector('.itbuild-create-order').textContent = path.order;
      slot.querySelector('.itbuild-current').textContent = `${path.label} 선택. ${path.explanation}`;
      return slot.querySelector('.itbuild-result');
    }
    // Replacing the slot handler avoids duplicate listeners on repeated mounts.
    slot.onclick = event => {
      const button = event.target.closest?.('[data-build-choice]');
      if (button && slot.contains(button)) select(button.dataset.buildChoice);
    };
    slot._selectDocScenario = select;
    select('global');
  }
  window.CodeWikiTableBuildTree = {paths, mount};
  window.WIKI_WIDGETS = window.WIKI_WIDGETS || {};
  window.WIKI_WIDGETS['internal-table-build-tree'] = mount;
  const block = window.WIKI_DOCS?.['abap-thinking-flow']?.sections?.flatMap(section => section.blocks || [])
    .find(item => item.widgetId === 'internal-table-build-tree');
  if (block) {
    block.scenarios = paths;
    block.guide = ['Internal Table에서 필요한 타입을 역으로 찾기', '기존 Global Structure 재사용 또는 새 Global/Local Structure',
      '각 필드의 Data Element 존재 확인', '새 Data Element에 연결할 Domain 존재 확인',
      '실제 생성 순서: 필요한 Domain → Data Element → Structure → Internal Table',
      'Data Element는 Domain 없이 Built-in Type을 직접 지정할 수도 있습니다.'];
  }
})();
