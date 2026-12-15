/* Search-level outcomes only. Mounting a new page discards the prior filters and results. */
(() => {
  const escape = window.CodeWikiLearning.escape;
  const pageSize = 50;
  const count = n => n.toLocaleString('ko-KR');
  const validCount = n => Number.isSafeInteger(n) && n >= 0;

  function renderResults(data, offset, formatTimestamp) {
    const { total, matched, unmatched, added, rows } = data;
    if (![total, matched, unmatched, added].every(validCount) || matched + unmatched !== total ||
        added > matched || !Array.isArray(rows) || rows.some(row =>
          typeof row.query !== 'string' || !validCount(row.match_count) ||
          !validCount(row.added_count) || row.added_count > row.match_count)) throw Error();

    const metrics = [
      ['검색', total, '조회 조건에 맞는 검색'],
      ['검색 성공', matched, '추천 결과 1개 이상'],
      ['검색 실패', unmatched, '추천 결과 없음'],
      ['체크리스트 추가', added, `미추가 ${count(total - added)}건`]
    ];
    const summary = `<div class="admin-kpi-grid planner-log-kpis">${metrics.map(([label, value, hint]) =>
      `<div class="admin-kpi-card"><span class="admin-kpi-label">${label}</span><strong class="admin-kpi-value">${count(value)}건</strong><span class="admin-kpi-sub">${hint}</span></div>`
    ).join('')}</div>`;
    if (!total) return summary + '<p class="members-reset-note">조회 조건에 맞는 검색 기록이 없습니다.</p>';
    const end = offset + rows.length;
    return summary + `<div class="admin-toolbar-row">
        <span class="members-reset-note">최근 검색순 · ${count(offset + 1)}–${count(end)} / ${count(total)}건</span>
        ${total > pageSize ? `<div class="admin-chip-group">
          <button type="button" class="toss-chip-btn" data-log-offset="${offset - pageSize}" ${offset === 0 ? 'disabled' : ''}>이전</button>
          <button type="button" class="toss-chip-btn" data-log-offset="${end}" ${end >= total ? 'disabled' : ''}>다음</button>
        </div>` : ''}
      </div>
      <div class="members-table-wrap">
        <table class="members-table planner-log-table" aria-label="코드플래너 검색 기록">
          <thead><tr><th scope="col">검색어</th><th scope="col">검색 결과</th><th scope="col">체크리스트</th><th scope="col">검색 시각 (KST)</th></tr></thead>
          <tbody>${rows.map(row => `<tr>
            <td><bdi>${escape(row.query)}</bdi></td>
            <td><span class="admin-status-pill ${row.match_count ? 'is-on' : 'is-danger'}">${row.match_count ? '성공' : '실패'}</span> ${row.match_count}개</td>
            <td>${row.added_count ? `<span class="admin-meta-pill">추가</span> ${row.added_count}개` : '<span class="admin-status-pill is-off">미추가</span>'}</td>
            <td class="members-time-cell">${escape(formatTimestamp(row.created_at))}</td>
          </tr>`).join('')}</tbody>
        </table>
      </div>`;
  }

  function errorMessage(code) {
    if (code === 'PGRST202' || code === '42883') return '코드플래너 검색 기록 기능이 아직 서버에 적용되지 않았습니다.';
    if (code === '42501') return '검색 기록을 보려면 관리자 계정으로 다시 로그인해 주세요.';
    return '검색 기록을 불러오지 못했습니다. 잠시 후 다시 조회해 주세요.';
  }

  function mount({ host, title, formatTimestamp, isCurrent, fetchPage }) {
    host.innerHTML = `<header class="members-heading"><div><h1>${escape(title)}</h1>
        <p>학생이 검색을 제출하거나 추천 결과 또는 전체 목록을 연 기록입니다. 한 검색에서 여러 기능을 담아도 추가 건수는 1건으로 집계합니다.</p>
      </div></header>
      <form class="members-filters planner-log-filters" autocomplete="off">
        <label>검색어<input name="phrase" type="search" maxlength="300" placeholder="검색어 일부 입력"></label>
        <label>기간<select name="days"><option value="30">최근 30일</option><option value="14">최근 14일</option><option value="7">최근 7일</option><option value="1">최근 24시간</option></select></label>
        <label>검색 결과<select name="result"><option value="all">전체</option><option value="matched">성공</option><option value="unmatched">실패</option></select></label>
        <label>체크리스트<select name="added"><option value="all">전체</option><option value="yes">추가</option><option value="no">미추가</option></select></label>
        <button class="toss-chip-btn active" type="submit">조회</button>
        <button class="toss-chip-btn" type="button" data-log-reset>초기화</button>
      </form>
      <p role="status" class="planner-log-status"></p>
      <section class="planner-log-results" aria-label="검색 통계와 기록"></section>`;
    const form = host.querySelector('.planner-log-filters');
    const results = host.querySelector('.planner-log-results');
    const status = host.querySelector('.planner-log-status');
    let request = 0, filters;
    const visible = () => results.isConnected && isCurrent();
    async function load(offset = 0) {
      if (!visible() || !validCount(offset)) return;
      const id = ++request;
      results.innerHTML = '';
      status.classList.remove('is-complete');
      status.textContent = '검색 기록을 불러오는 중…';
      try {
        const data = await fetchPage({ ...filters, p_limit: pageSize, p_offset: offset });
        if (!visible() || request !== id) return;
        // Records can leave the rolling date range between page requests.
        if (offset && offset >= data.total) return load();
        results.innerHTML = renderResults(data, offset, formatTimestamp);
        status.textContent = `조회한 검색 기록 ${count(data.total)}건`;
        status.classList.add('is-complete');
      } catch (error) {
        if (visible() && request === id) status.textContent = errorMessage(error?.code);
      }
    }
    function applyFilters() {
      const { days, result, added, phrase } = form.elements;
      filters = { p_days: Number(days.value), p_result: result.value, p_added: added.value, p_query: phrase.value.trim() };
      void load();
    }
    form.addEventListener('submit', event => { event.preventDefault(); applyFilters(); });
    form.addEventListener('change', event => { if (event.target.tagName === 'SELECT') applyFilters(); });
    form.querySelector('[data-log-reset]').addEventListener('click', () => { form.reset(); applyFilters(); });
    results.addEventListener('click', event => {
      const button = event.target.closest('[data-log-offset]');
      if (button && !button.disabled) void load(Number(button.dataset.logOffset));
    });
    applyFilters();
  }
  window.CodeWikiAdminPlannerSearches = { mount };
})();
