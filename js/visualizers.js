/* Register the home entry without discarding widgets loaded before this file. */
(function () {
  window.WIKI_WIDGETS = window.WIKI_WIDGETS || {};
  window.WIKI_WIDGETS['knowledge-map-entry'] = function (slot) {
      slot.innerHTML = `
        <div class="kmap-home-entry">
          <div class="kmap-home-entry-copy">
            <span class="kmap-home-entry-eyebrow">REPORT PROGRAM MAP</span>
            <strong class="kmap-home-entry-title">ABAP 사고 흐름</strong>
            <span class="kmap-home-entry-desc">입력부터 ALV까지 사고 흐름을 보고, 필요한 하위 탭으로 바로 이동하세요.</span>
          </div>
          <a href="#map" class="kmap-home-entry-btn">ABAP 사고 흐름 열기 →</a>
        </div>
      `;
  };
})();
