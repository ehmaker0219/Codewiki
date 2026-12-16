(() => {
  'use strict';
  const viewport = document.getElementById('examPdf');
  const el = id => (viewport.ownerDocument || document).getElementById('exam' + id);
  const sheet = el('Sheet'), status = el('PdfStatus');
  const number = el('Page');
  let pdfjs, pdfReady, loading, doc, rendering, layer, page = 1, zoom = 1;
  let photo = null, photoUrl = '';
  let generation = 0, drawId = 0, width = 0, height = 0;
  let panX = 0, panY = 0, limitX = 0, limitY = 0, drag = null;
  const bounded = value => Number.isFinite(value) ? Math.max(-1, Math.min(1, value)) : 0;
  const view = () => ({ page, zoom, panX, panY });
  const notifyView = () => window.dispatchEvent(new CustomEvent('cw:paperview'));

  // Pan the canvas and its text layer as one sheet. Relative positions remain
  // valid when the checklist changes the available space or the device rotates.
  function positionSheet() {
    sheet.style.translate = `${panX * limitX}px ${panY * limitY}px`;
  }
  function fitScale(w, h) {
    return Math.min(Math.max(1, width - 24) / w, Math.max(1, height - 24) / h) * zoom;
  }
  function sizeSheet(w, h) {
    sheet.style.width = w + 'px';
    sheet.style.height = h + 'px';
    limitX = Math.max(0, (w - width) / 2);
    limitY = Math.max(0, (h - height) / 2);
    if (limitX || limitY) viewport.dataset.pannable = '';
    else delete viewport.dataset.pannable;
    positionSheet();
  }
  function stopDrag() {
    if (!drag) return;
    const { id } = drag;
    drag = null;
    delete viewport.dataset.dragging;
    if (viewport.hasPointerCapture(id)) viewport.releasePointerCapture(id);
  }
  viewport.addEventListener('pointerdown', event => {
    if (drag || (!limitX && !limitY) || event.button !== 0 || event.isPrimary === false) return;
    // Leave PDF text selectable so a phrase can still be added to the list.
    if (event.pointerType !== 'touch' && event.target.closest('.exam-text-layer span')) return;
    event.preventDefault();
    viewport.focus({ preventScroll: true });
    viewport.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, panX, panY };
    viewport.dataset.dragging = '';
  });
  viewport.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    if (limitX) panX = bounded(drag.panX + (event.clientX - drag.x) / limitX);
    if (limitY) panY = bounded(drag.panY + (event.clientY - drag.y) / limitY);
    positionSheet();
  });
  function finishDrag(event) {
    if (!drag || drag.id !== event.pointerId) return;
    const moved = drag.panX !== panX || drag.panY !== panY;
    stopDrag();
    if (moved) notifyView();
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) viewport.addEventListener(type, finishDrag);

  // Share the local library, never a loading task or a page between views.
  function pdfLibrary() {
    if (!pdfReady) {
      const path = new URL('js/vendor/pdfjs/', document.baseURI);
      pdfReady = import(path + 'pdf.min.js?v=6.5.438').then(lib => {
        lib.GlobalWorkerOptions.workerSrc = path + 'pdf.worker.min.js?v=6.5.438';
        return lib;
      }).catch(error => {
        pdfReady = null;
        throw error;
      });
    }
    return pdfReady;
  }

  function readPdf(lib, data) {
    return lib.getDocument({ data, disableWorkerRendering: true, useWasm: false, useWorkerFetch: false });
  }

  async function thumbnail(file, signal) {
    if (!file || signal?.aborted) return null;
    let image, url, task, render, canvas, fileReader, cancel, result = null;
    const cancelled = new Promise(resolve => { cancel = resolve; });
    signal?.addEventListener('abort', cancel, { once: true });
    // decode(), import() and toBlob() can still finish after removal. Stop
    // waiting immediately and ignore any late resolution or rejection.
    async function wait(promise) {
      const value = await Promise.race([promise, cancelled]);
      if (signal?.aborted) throw signal.reason;
      return value;
    }
    function bytes() {
      if (!signal || typeof FileReader !== 'function') return file.arrayBuffer();
      return new Promise((resolve, reject) => {
        fileReader = new FileReader();
        fileReader.onload = () => resolve(fileReader.result);
        fileReader.onerror = fileReader.onabort = () => reject(fileReader.error);
        fileReader.readAsArrayBuffer(file);
      });
    }
    try {
      let first, w, h, pages = 1;
      if (file.type.startsWith('image/')) {
        image = new Image();
        url = URL.createObjectURL(file);
        image.src = url;
        await wait(image.decode());
        w = image.naturalWidth;
        h = image.naturalHeight;
      } else if (file.type === 'application/pdf') {
        const lib = await wait(pdfLibrary());
        task = readPdf(lib, await wait(bytes()));
        const pdf = await wait(task.promise);
        pages = pdf.numPages;
        if (!Number.isInteger(pages) || pages < 1) return null;
        first = await wait(pdf.getPage(1));
        const view = first.getViewport({ scale: 1 });
        w = view.width;
        h = view.height;
      } else return null;
      if (!(w > 0 && h > 0 && Number.isFinite(w) && Number.isFinite(h))) return null;
      const scale = Math.min(1, 320 / Math.max(w, h));
      canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.min(320, Math.ceil(w * scale)));
      canvas.height = Math.max(1, Math.min(320, Math.ceil(h * scale)));
      if (image) {
        canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      } else {
        render = first.render({ canvas, viewport: first.getViewport({ scale }) });
        await wait(render.promise);
        render = null;
      }
      const blob = await wait(new Promise(resolve => canvas.toBlob(resolve, 'image/png')));
      if (blob?.size) result = { blob, pages };
    } catch {
      return null;
    } finally {
      signal?.removeEventListener('abort', cancel);
      if (fileReader?.readyState === 1) fileReader.abort();
      render?.cancel();
      if (url) {
        image.removeAttribute?.('src');
        URL.revokeObjectURL(url);
      }
      if (canvas) canvas.width = canvas.height = 0;
      try { await task?.destroy(); } catch { /* already cancelled */ }
    }
    return signal?.aborted ? null : result;
  }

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
    el('Fit').textContent = Math.round(zoom * 100) + '%';
    el('Fit').ariaLabel = el('Fit').textContent + ' · 페이지 전체 맞춤';
  }

  function clearPage() {
    stopDrag();
    limitX = limitY = 0;
    delete viewport.dataset.pannable;
    drawId++;
    rendering?.cancel();
    layer?.cancel();
    rendering = layer = null;
    sheet.replaceChildren();
  }

  async function draw() {
    if (!doc && !photo) return;
    // A hidden dialog must also invalidate any unfinished PDF render.
    if (photo) stopDrag();
    else clearPage();
    controls();
    width = viewport.clientWidth;
    height = viewport.clientHeight;
    if (!width || !height) return;
    if (photo) {
      const scale = fitScale(photo.naturalWidth, photo.naturalHeight);
      sizeSheet(photo.naturalWidth * scale, photo.naturalHeight * scale);
      if (!photo.parentNode) sheet.append(photo);
      return;
    }
    const id = drawId;
    status.textContent = '참고 자료를 불러오는 중…';
    try {
      const source = await doc.getPage(page);
      if (id !== drawId) return;
      const original = source.getViewport({ scale: 1 });
      const scale = fitScale(original.width, original.height);
      const view = source.getViewport({ scale });
      const ratio = Math.min(2, Math.sqrt(12000000 / (view.width * view.height)), 8192 / Math.max(view.width, view.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(view.width * ratio);
      canvas.height = Math.ceil(view.height * ratio);
      sheet.style.setProperty('--total-scale-factor', scale * view.userUnit);
      rendering = source.render({ canvas, viewport: view, transform: [ratio, 0, 0, ratio, 0, 0] });
      await rendering.promise;
      if (id !== drawId) return;
      rendering = null;
      status.textContent = '';
      sizeSheet(view.width, view.height);
      sheet.append(canvas);
      const overlay = document.createElement('div');
      overlay.className = 'exam-text-layer';
      sheet.append(overlay);
      layer = new pdfjs.TextLayer({ textContentSource: source.streamTextContent(), container: overlay, viewport: view });
      await layer.render();
    } catch {
      if (id === drawId && !sheet.querySelector('canvas')) status.textContent = '이 쪽을 표시할 수 없어요. 다른 쪽을 선택하거나 파일을 확인해 주세요.';
    } finally {
      if (id === drawId) rendering = layer = null;
    }
  }

  function releaseSource() {
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    photoUrl = '';
    photo = null;
    loading?.destroy().catch(() => {});
    loading = doc = null;
  }

  function close() {
    generation++;
    panX = panY = 0;
    clearPage();
    releaseSource();
    width = height = 0;
    sheet.style.width = sheet.style.height = sheet.style.translate = '';
    page = zoom = 1;
    controls();
    status.textContent = '';
  }

  async function load(file, saved) {
    close();
    const isPhoto = file.type.startsWith('image/');
    if (!isPhoto && Number.isSafeInteger(saved?.page) && saved.page > 0) page = saved.page;
    if (Number.isFinite(saved?.zoom) && saved.zoom >= .5 && saved.zoom <= 3) zoom = saved.zoom;
    if (zoom > 1) {
      panX = bounded(saved?.panX);
      panY = bounded(saved?.panY);
    }
    const ticket = generation;
    status.textContent = '참고 자료를 여는 중…';
    if (isPhoto) {
      try {
        const image = new Image();
        image.alt = '참고 자료';
        image.draggable = false;
        photoUrl = URL.createObjectURL(file);
        image.src = photoUrl;
        await image.decode();
        if (generation !== ticket) return;
        photo = image;
        status.textContent = '';
        draw();
      } catch {
        if (generation !== ticket) return;
        releaseSource();
        status.textContent = '이미지를 열 수 없어요. 파일을 확인한 뒤 다시 선택해 주세요.';
      }
      return;
    }
    try {
      pdfjs = await pdfLibrary();
      if (generation !== ticket) return;
      const data = await file.arrayBuffer();
      if (generation !== ticket) return;
      loading = readPdf(pdfjs, data);
      const pdf = await loading.promise;
      if (generation !== ticket) return;
      if (!Number.isSafeInteger(pdf.numPages) || pdf.numPages < 1) throw Error();
      doc = pdf;
      page = Math.min(page, doc.numPages);
      draw();
    } catch (error) {
      if (generation !== ticket) return;
      releaseSource();
      status.textContent = error?.name === 'PasswordException' ? '암호가 없는 PDF를 선택해 주세요.' : 'PDF를 열 수 없어요. 파일을 확인한 뒤 다시 선택해 주세요.';
    }
  }

  function go(value) {
    if (!doc) return;
    const next = Math.min(doc.numPages, Math.max(1, Math.trunc(value) || page));
    if (page === next) { controls(); return; }
    page = next;
    panX = panY = 0;
    draw();
    notifyView();
  }
  function setZoom(value) {
    const next = Math.min(3, Math.max(.5, value));
    if ((!doc && !photo) || zoom === next) return;
    zoom = next;
    if (zoom <= 1) panX = panY = 0;
    draw();
    notifyView();
  }
  el('Prev').onclick = () => go(page - 1);
  el('Next').onclick = () => go(page + 1);
  number.onchange = () => go(number.valueAsNumber);
  number.onkeydown = e => { if (e.key === 'Enter') number.blur(); };
  el('Less').onclick = () => setZoom(zoom - .25);
  el('Fit').onclick = () => setZoom(1);
  el('More').onclick = () => setZoom(zoom + .25);
  viewport.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || drag) return;
    const key = event.key;
    const horizontal = key === 'ArrowLeft' || key === 'ArrowRight';
    // While drawing, limitX is temporarily zero even on a page that can pan.
    if (horizontal && zoom > 1 && doc && !sheet.querySelector('canvas')) return;
    if (key === 'PageDown' || key === 'PageUp' || (!limitX && horizontal)) {
      event.preventDefault();
      go(page + (key === 'PageDown' || key === 'ArrowRight' ? 1 : -1));
    } else if (horizontal) {
      event.preventDefault();
      panX = bounded(panX + (key === 'ArrowLeft' ? 48 : -48) / limitX);
      positionSheet();
      notifyView();
    } else if ((key === 'ArrowUp' || key === 'ArrowDown') && limitY) {
      event.preventDefault();
      panY = bounded(panY + (key === 'ArrowUp' ? 48 : -48) / limitY);
      positionSheet();
      notifyView();
    }
  });
  function fitViewport() {
    if (width !== viewport.clientWidth || height !== viewport.clientHeight) draw();
  }
  new ResizeObserver(fitViewport).observe(viewport);
  window.CodeWikiExamPdf = { load, close, thumbnail, view, fitViewport };
})();
