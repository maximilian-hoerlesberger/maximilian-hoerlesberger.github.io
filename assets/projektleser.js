(() => {
  'use strict';

  // Keep the landing image independent from the viewer and the full PDF.
  const base = new URL('./vendor/pdfjs-5.6.205/', document.currentScript.src);
  let library;
  async function loadPDF(url) {
    library ??= import(new URL('pdf.min.js', base).href);
    const pdfjs = await library;
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdf.worker.min.js', base).href;
    return pdfjs.getDocument({ url, isEvalSupported: false, useWasm: false }).promise;
  }
  const en = document.documentElement.lang === 'en';
  const strings = en ? {
    open: 'Enlarge', zoom: 'Change zoom level', busy: 'Loading page…',
    failure: 'Could not load this page.', read: 'Read it in the PDF', page: 'Page'
  } : {
    open: 'Vergrößern', zoom: 'Zoom ändern', busy: 'Seite wird geladen …',
    failure: 'Diese Seite konnte nicht geladen werden.', read: 'In der PDF lesen', page: 'Seite'
  };

  function init(root) {
    const find = (selector) => root.querySelector(selector);
    const view = find('.folio-view');
    const bar = find('.folio-tools');
    const pane = find('.folio-pane');
    const sheet = find('.folio-sheet');
    const poster = sheet.querySelector('img');
    const source = find('.pdf-source').href;
    const caption = find('h2').textContent;
    const select = find('select');
    const compactNumber = find('.compact-number');
    const prev = find('.view-prev');
    const next = find('.view-next');
    const contents = find('.reader-contents');
    const chapters = [...root.querySelectorAll('[data-page]')];
    const enlarge = find('.view-zoom');
    const zoomTools = find('.zoom-tools');
    const plus = find('.view-plus');
    const minus = find('.view-minus');
    const close = find('.view-close');
    const status = find('.folio-status');
    const first = Number(root.dataset.start);
    const count = select?.options.length || 1;
    const wide = Number(poster.getAttribute('width')) > Number(poster.getAttribute('height'));
    const dialog = document.createElement('dialog');
    const canZoom = typeof dialog.showModal === 'function';
    let page = first;
    let requested = first;
    let requestId = 0;
    let file, activeRender;
    let zoom = 1;
    let restoreFocus;
    const mark = document.createComment('document position');
    if (canZoom) {
      dialog.className = 'reader-dialog';
      dialog.setAttribute('aria-label', caption);
      document.body.append(dialog);
      if (!select) {
        find('.folio-files').prepend(enlarge);
        const title = document.createElement('strong');
        title.className = 'single-title';
        title.textContent = caption;
        bar.prepend(title);
      }
    } else {
      enlarge.hidden = true;
    }
    function sync(number) {
      if (!select) return;
      select.value = String(number);
      compactNumber.textContent = number + ' / ' + count;
      prev.disabled = number <= 1;
      next.disabled = number >= count;
      const section = chapters.filter(b => Number(b.dataset.page) <= number).pop();
      for (const button of chapters) {
        if (button === section) button.setAttribute('aria-current', 'location');
        else button.removeAttribute('aria-current');
      }
    }
    function message(text, visible = false) {
      status.classList.toggle('sr-only', !visible);
      status.textContent = text;
    }
    function scrollToStart(offset) {
      if (dialog.open) {
        pane.scrollTo(0, 0);
      } else if (offset > 0) {
        const bounds = sheet.getBoundingClientRect();
        const distance = bounds.top + bounds.height * offset - bar.offsetHeight - 28;
        window.scrollBy({top: distance, behavior: 'instant'});
      } else if (view.getBoundingClientRect().top < -2) {
        view.scrollIntoView({block: 'start', behavior: 'instant'});
      }
    }
    // Preserve the old page while rendering a new one. Fast navigation only
    // publishes the latest request and cancels work on superseded canvases.
    async function show(number, offset = 0) {
      if (number < 1 || number > count || (number === requested && number !== page)) return;
      if (number === page && requested === page) {
        scrollToStart(offset);
        return;
      }
      const id = ++requestId;
      activeRender?.cancel();
      requested = number;
      sync(number);
      view.setAttribute('aria-busy', 'true');
      const timer = setTimeout(() => {
        if (id === requestId) message(strings.busy, true);
      }, 250);
      try {
        let surface = poster;
        const label = select.options[number - 1].textContent;
        if (number !== first) {
          file ??= loadPDF(source);
          const pdf = await file;
          if (id !== requestId) return;
          const original = await pdf.getPage(number);
          if (id !== requestId) return;
          const natural = original.getViewport({ scale: 1 });
          const scale = (wide ? 2250 : 1850) / natural.width;
          const viewport = original.getViewport({scale});
          surface = document.createElement('canvas');
          surface.width = Math.ceil(viewport.width);
          surface.height = Math.ceil(viewport.height);
          surface.setAttribute('role', 'img');
          surface.setAttribute('aria-label', caption + ' · ' + strings.page + ' ' + label);
          const task = original.render({canvasContext: surface.getContext('2d', {alpha: false}), viewport});
          activeRender = task;
          await task.promise;
          if (id !== requestId) return;
          original.cleanup();
        }
        sheet.replaceChildren(surface);
        page = number;
        sheet.href = source + '#page=' + page;
        message(strings.page + ' ' + label);
        scrollToStart(offset);
      } catch (error) {
        if (id !== requestId) return;
        file = undefined;
        requested = page;
        sync(page);
        message(strings.failure + ' ', true);
        const link = document.createElement('a');
        link.href = source + '#page=' + number;
        link.target = '_blank';
        link.rel = 'noopener';
        link.textContent = strings.read;
        status.append(link);
      } finally {
        clearTimeout(timer);
        if (id === requestId) {
          activeRender = null;
          view.removeAttribute('aria-busy');
        }
      }
    }

    if (select) {
      sync(first);
      bar.hidden = false;
      if (contents) contents.hidden = false;
      prev.addEventListener('click', () => show(requested - 1));
      next.addEventListener('click', () => show(requested + 1));
      select.addEventListener('change', () => show(Number(select.value)));
      chapters.forEach(button => button.addEventListener('click', () =>
        show(Number(button.dataset.page), Number(button.dataset.offset))));
      view.addEventListener('keydown', (event) => {
        if (event.target === select || event.altKey || event.metaKey || event.ctrlKey) return;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          show(requested + (event.key === 'ArrowLeft' ? -1 : 1));
        }
      });
      let touch;
      sheet.addEventListener('touchstart', event => {
        touch = (event.touches.length === 1 && (!dialog.open || zoom === 1)) ? event.touches[0] : null;
      }, {passive: true});
      sheet.addEventListener('touchcancel', () => { touch = null; });
      sheet.addEventListener('touchend', event => {
        if (!touch || event.touches.length || window.visualViewport?.scale > 1) return;
        const end = event.changedTouches[0];
        const dx = end.clientX - touch.clientX;
        const dy = end.clientY - touch.clientY;
        touch = null;
        if (Math.abs(dx) > 52 && Math.abs(dx) > Math.abs(dy) * 2) {
          show(requested + (dx > 0 ? -1 : 1));
        }
      }, {passive: true});
    }
    if (!canZoom) return;
    const maxZoom = 3;
    function magnify(ratio, at) {
      const old = sheet.getBoundingClientRect();
      const bounds = pane.getBoundingClientRect();
      const x = at?.clientX || bounds.left + bounds.width / 2;
      const y = at?.clientY || bounds.top + bounds.height / 2;
      const rx = (x - old.left) / old.width;
      const ry = (y - old.top) / old.height;
      zoom = Math.min(maxZoom, Math.max(1, ratio));
      const fitWidth = Math.min(pane.clientWidth, wide ? 1720 : 1180);
      sheet.style.setProperty('--page-width', Math.round(fitWidth * zoom) + 'px');
      sheet.toggleAttribute('data-magnified', zoom > 1);
      const resized = sheet.getBoundingClientRect();
      pane.scrollLeft += resized.left + rx * resized.width - x;
      pane.scrollTop += resized.top + ry * resized.height - y;
      minus.disabled = zoom <= 1;
      plus.disabled = zoom >= maxZoom;
    }
    function resized() { if (dialog.open) magnify(zoom); }
    function open(trigger) {
      restoreFocus = trigger;
      view.before(mark);
      root.style.minHeight = root.offsetHeight + 'px';
      dialog.append(view);
      bar.hidden = false;
      enlarge.hidden = true;
      zoomTools.hidden = false;
      sheet.title = strings.zoom;
      dialog.showModal();
      close.focus({preventScroll: true});
      magnify(1);
      pane.scrollTo(0, 0);
      window.addEventListener('resize', resized);
    }
    dialog.addEventListener('close', () => {
      window.removeEventListener('resize', resized);
      mark.replaceWith(view);
      root.style.minHeight = '';
      zoomTools.hidden = true;
      enlarge.hidden = false;
      bar.hidden = !select;
      sheet.title = strings.open;
      sheet.style.removeProperty('--page-width');
      sheet.removeAttribute('data-magnified');
      restoreFocus.focus({preventScroll: true});
    });
    view.classList.add('is-interactive');
    sheet.title = strings.open;
    sheet.setAttribute('aria-haspopup','dialog');
    sheet.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (dialog.open) magnify(zoom > 1 ? 1 : (pane.clientWidth < 620 ? 2.5 : 1.5), event.detail ? event : null);
      else open(sheet);
    });
    enlarge.addEventListener('click', () => open(enlarge));
    plus.addEventListener('click', () => magnify(zoom + .5));
    minus.addEventListener('click', () => magnify(zoom - .5));
    close.addEventListener('click', () => dialog.close());
  }
  document.querySelectorAll('.folio').forEach(init);
})();
