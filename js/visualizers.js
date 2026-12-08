/* Register the home entry without discarding widgets loaded before this file. */
(function () {
  window.WIKI_WIDGETS = window.WIKI_WIDGETS || {};
  window.WIKI_WIDGETS['knowledge-map-entry'] = function (slot) {
      slot.innerHTML = `
        <div class="kmap-home-entry">
          <div class="kmap-home-entry-copy">
            <span class="kmap-home-entry-eyebrow">REPORT PROGRAM MAP</span>
            <strong class="kmap-home-entry-title">ABAP 사고 흐름</strong>
            <span class="kmap-home-entry-desc">사용자에게 검색조건을 입력받는 단계부터 DB 조회·계산·ALV 출력까지, Report Program을 어떤 순서로 짜야 하는지 한눈에 따라가 보세요.</span>
          </div>
          <a href="#map" class="kmap-home-entry-btn">ABAP 사고 흐름 열기 →</a>
        </div>
      `;
  };
})();
