(() => {
  'use strict';
  const el = id => document.getElementById('exam' + id);
  const viewport = el('Pdf'), sheet = el('Sheet'), status = el('PdfStatus');
  const number = el('Page');
  let pdfjs, loading, doc, rendering, layer, page = 1, zoom = 1;
  let photo = null, photoUrl = '';
  let generation = 0, drawId = 0, width = 0;

  function controls() {
    const pages = photo ? 1 : doc?.numPages;
    number.value = page;
    number.max = pages || 1;
    number.disabled = !doc;
    el('Pages').textContent = '/ ' + (pages || '–');
    el('Prev').disabled = !doc || page <= 1;
    el('Next').disabled = !doc || page >= doc.numPages;
    el('Less').disabled = !pages || zoom <= .5;
    el('More').disabled = !pages || zoom >= 3;
    el('Fit').disabled = !pages;
    el('Fit').textContent = zoom === 1 ? '너비 맞춤' : Math.round(zoom * 100) + '%';
  }

  function clearPage() {
    drawId++;
    rendering?.cancel();
    layer?.cancel();
    rendering = layer = null;
    sheet.replaceChildren();
  }

  async function draw() {
    if ((!doc && !photo) || !viewport.clientWidth) return;
    controls();
    width = viewport.clientWidth;
    const targetWidth = Math.max(1, width - 24) * zoom;
    if (photo) {
      sheet.style.width = targetWidth + 'px';
      if (!photo.parentNode) {
        sheet.append(photo);
        viewport.scrollTop = viewport.scrollLeft = 0;
      }
      return;
    }
    clearPage();
    const id = drawId;
    status.textContent = '시험지를 불러오는 중…';
    try {
      const source = await doc.getPage(page);
      if (id !== drawId) return;
      const scale = targetWidth / source.getViewport({ scale: 1 }).width;
      const view = source.getViewport({ scale });
      const ratio = Math.min(2, Math.sqrt(12000000 / (view.width * view.height)), 8192 / Math.max(view.width, view.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(view.width * ratio);
      canvas.height = Math.ceil(view.height * ratio);
      sheet.style.width = view.width + 'px';
      sheet.style.setProperty('--total-scale-factor', scale * view.userUnit);
      rendering = source.render({ canvas, viewport: view, transform: [ratio, 0, 0, ratio, 0, 0] });
      await rendering.promise;
      if (id !== drawId) return;
      rendering = null;
      status.textContent = '';
      sheet.append(canvas);
      viewport.scrollTop = viewport.scrollLeft = 0;
      const overlay = document.createElement('div');
      overlay.className = 'exam-text-layer';
      sheet.append(overlay);
      layer = new pdfjs.TextLayer({ textContentSource: source.streamTextContent(), container: overlay, viewport: view });
      await layer.render();
      if (id === drawId) layer = null;
    } catch {
      if (id === drawId && !sheet.querySelector('canvas')) status.textContent = '이 쪽을 표시할 수 없어요. 다른 쪽을 선택하거나 파일을 확인해 주세요.';
    }
  }

  function close() {
    generation++;
    clearPage();
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    photoUrl = '';
    photo = null;
    width = 0;
    sheet.style.width = '';
    loading?.destroy().catch(() => {});
    loading = doc = null;
    page = zoom = 1;
    controls();
    status.textContent = '';
  }

  async function load(file) {
    close();
    const ticket = generation;
    status.textContent = '시험지를 여는 중…';
    if (file.type.startsWith('image/')) {
      try {
        const image = new Image();
        image.alt = '시험지';
        photoUrl = URL.createObjectURL(file);
        image.src = photoUrl;
        await image.decode();
        if (generation !== ticket) return;
        photo = image;
        status.textContent = '';
        draw();
      } catch {
        if (generation !== ticket) return;
        close();
        status.textContent = '이미지를 열 수 없어요. 파일을 확인한 뒤 다시 선택해 주세요.';
      }
      return;
    }
    try {
      const path = new URL('js/vendor/pdfjs/', document.baseURI);
      pdfjs ||= await import(path + 'pdf.min.js?v=6.5.438');
      if (generation !== ticket) return;
      pdfjs.GlobalWorkerOptions.workerSrc = path + 'pdf.worker.min.js?v=6.5.438';
      const data = await file.arrayBuffer();
      if (generation !== ticket) return;
      loading = pdfjs.getDocument({ data, disableWorkerRendering: true, useWasm: false, useWorkerFetch: false });
      const pdf = await loading.promise;
      if (generation !== ticket) return;
      doc = pdf;
      draw();
    } catch (error) {
      if (generation !== ticket) return;
      status.textContent = error.name === 'PasswordException' ? '암호가 없는 PDF를 선택해 주세요.' : 'PDF를 열 수 없어요. 파일을 확인한 뒤 다시 선택해 주세요.';
    }
  }

  function go(value) {
    if (!doc) return;
    page = Math.min(doc.numPages, Math.max(1, Math.trunc(value) || page));
    draw();
  }
  el('Prev').onclick = () => go(page - 1);
  el('Next').onclick = () => go(page + 1);
  number.onchange = () => go(number.valueAsNumber);
  number.onkeydown = e => { if (e.key === 'Enter') number.blur(); };
  el('Less').onclick = () => { zoom -= .25; draw(); };
  el('Fit').onclick = () => { zoom = 1; draw(); };
  el('More').onclick = () => { zoom += .25; draw(); };
  new ResizeObserver(() => { if (viewport.clientWidth && width !== viewport.clientWidth) draw(); }).observe(viewport);
  window.CodeWikiExamPdf = { load, close };
})();
