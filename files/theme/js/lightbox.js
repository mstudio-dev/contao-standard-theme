/**
 * lightbox.js — Eigene Contao-Lightbox ohne Abhängigkeiten, mit Wischen wie in einer Foto-App
 *
 * - Greift auf alle Contao-Links mit `data-lightbox` und Bildendung
 * - Gruppierung über den Wert von `data-lightbox` (z. B. lb925)
 * - Natives <dialog> mit showModal() (Fokusfalle, Esc, Hintergrund-Sperre)
 * - Wischen per PointerEvents mit `touch-action: pan-y pinch-zoom`
 */

const IMAGE_RE = /\.(jpe?g|png|webp|avif|gif|svg)(\?.*)?$/i;
const links = Array.from(document.querySelectorAll('a[data-lightbox]')).filter((a) =>
  IMAGE_RE.test(a.getAttribute('href') || '')
);

if (links.length > 0) {
  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const dialog = document.createElement('dialog');
  dialog.className = 'ms-lightbox';
  dialog.setAttribute('aria-label', 'Bildansicht');
  dialog.innerHTML = `
    <div class="ms-lightbox__stage">
      <div class="ms-lightbox__counter" aria-live="polite"></div>
      <button type="button" class="ms-lightbox__btn ms-lightbox__close" aria-label="Schließen">&times;</button>
      <button type="button" class="ms-lightbox__btn ms-lightbox__prev" aria-label="Vorheriges Bild">&#8249;</button>
      <figure class="ms-lightbox__figure">
        <img class="ms-lightbox__img" alt="">
        <figcaption class="ms-lightbox__caption"></figcaption>
      </figure>
      <button type="button" class="ms-lightbox__btn ms-lightbox__next" aria-label="Nächstes Bild">&#8250;</button>
    </div>
  `;
  document.body.appendChild(dialog);

  const stage = dialog.querySelector('.ms-lightbox__stage');
  const figure = dialog.querySelector('.ms-lightbox__figure');
  const img = dialog.querySelector('.ms-lightbox__img');
  const caption = dialog.querySelector('.ms-lightbox__caption');
  const counter = dialog.querySelector('.ms-lightbox__counter');
  const closeBtn = dialog.querySelector('.ms-lightbox__close');
  const prevBtn = dialog.querySelector('.ms-lightbox__prev');
  const nextBtn = dialog.querySelector('.ms-lightbox__next');

  let gruppe = [];
  let index = 0;
  let ausloeser = null;

  // Wisch-Status
  let activePointers = new Set();
  let swipePointerId = null;
  let startX = 0;
  let startY = 0;
  let startTime = 0;
  let currentX = 0;
  let swiping = false;
  let blockNextClick = false;
  let blockTimer = null;

  const resetImgStyles = () => {
    img.style.transition = '';
    img.style.translate = '';
    img.style.opacity = '';
  };

  const getCaption = (link) => {
    const fig = link.closest('figure');
    const figcap = fig?.querySelector('figcaption')?.textContent?.trim();
    if (figcap) return figcap;
    const title = link.getAttribute('title')?.trim();
    if (title) return title;
    const thumbAlt = link.querySelector('img')?.getAttribute('alt')?.trim();
    return thumbAlt || '';
  };

  const preload = (i) => {
    if (gruppe.length < 2) return;
    const target = gruppe[(i + gruppe.length) % gruppe.length];
    if (!target) return;
    const pre = new Image();
    pre.src = target.href;
  };

  const render = (richtung = 0) => {
    const link = gruppe[index];
    if (!link) return;

    const text = getCaption(link);
    const apply = () => {
      img.src = link.href;
      img.alt = text;
      caption.textContent = text;
      caption.hidden = !text;
      counter.textContent = gruppe.length > 1 ? `Bild ${index + 1} von ${gruppe.length}` : '';
      counter.hidden = gruppe.length <= 1;
      prevBtn.hidden = gruppe.length <= 1;
      nextBtn.hidden = gruppe.length <= 1;
      preload(index - 1);
      preload(index + 1);
    };

    if (richtung === 0 || reducedMotion()) {
      resetImgStyles();
      apply();
      return;
    }

    // Neues Bild mit 30 % Versatz von der anderen Seite herein
    img.style.transition = 'none';
    img.style.translate = `${richtung * 30}% 0`;
    img.style.opacity = '0';
    apply();
    // Reflow erzwingen
    void img.offsetWidth;
    img.style.transition = 'translate 0.22s ease-out, opacity 0.22s ease-out';
    img.style.translate = '0 0';
    img.style.opacity = '1';
  };

  const blaettern = (delta) => {
    if (gruppe.length <= 1) return;
    index = (index + delta + gruppe.length) % gruppe.length;
    render(delta);
  };

  const oeffnen = (link) => {
    const key = link.getAttribute('data-lightbox') || '';
    gruppe = key
      ? links.filter((l) => l.getAttribute('data-lightbox') === key)
      : [link];
    index = Math.max(0, gruppe.indexOf(link));
    ausloeser = link;
    render(0);
    dialog.showModal();
  };

  for (const link of links) {
    link.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0) {
        return;
      }
      event.preventDefault();
      oeffnen(link);
    });
  }

  closeBtn.addEventListener('click', () => dialog.close());
  prevBtn.addEventListener('click', () => blaettern(-1));
  nextBtn.addEventListener('click', () => blaettern(1));

  // Klick nach dem Wisch abfangen (Capture-Phase)
  dialog.addEventListener(
    'click',
    (event) => {
      if (blockNextClick) {
        blockNextClick = false;
        if (blockTimer) clearTimeout(blockTimer);
        event.stopImmediatePropagation();
        event.preventDefault();
        return;
      }
      if (event.target === dialog || event.target === stage) {
        dialog.close();
      }
    },
    true
  );

  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      blaettern(-1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      blaettern(1);
    }
  });

  dialog.addEventListener('close', () => {
    resetImgStyles();
    activePointers.clear();
    swipePointerId = null;
    swiping = false;
    if (ausloeser instanceof HTMLElement) {
      ausloeser.focus();
    }
  });

  // ── Touch-Wischen ────────────────────────────────────────────────────────
  const abortSwipe = () => {
    if (swiping) {
      img.style.transition = reducedMotion() ? 'none' : 'translate 0.2s ease-out';
      img.style.translate = '0 0';
    }
    swipePointerId = null;
    swiping = false;
  };

  figure.addEventListener('pointerdown', (event) => {
    blockNextClick = false;
    if (blockTimer) clearTimeout(blockTimer);
    if (event.pointerType !== 'touch' || gruppe.length <= 1) return;
    if (event.target instanceof Element && event.target.closest('button')) return;

    activePointers.add(event.pointerId);
    if (activePointers.size > 1) {
      abortSwipe();
      return;
    }

    swipePointerId = event.pointerId;
    startX = event.clientX;
    startY = event.clientY;
    currentX = 0;
    startTime = performance.now();
    swiping = false;
  });

  figure.addEventListener('pointermove', (event) => {
    if (event.pointerId !== swipePointerId || activePointers.size > 1) return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;

    if (!swiping) {
      if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 10) {
        abortSwipe();
        return;
      }
      if (Math.abs(dx) > 10) {
        swiping = true;
        img.style.transition = 'none';
      }
    }

    if (swiping) {
      currentX = dx;
      img.style.translate = `${dx}px 0`;
    }
  });

  const finishSwipe = (event) => {
    activePointers.delete(event.pointerId);
    if (event.pointerId !== swipePointerId) return;

    const wasSwiping = swiping;
    const dx = currentX;
    const dt = Math.max(1, performance.now() - startTime);
    const velocity = Math.abs(dx) / dt;
    const breite = img.getBoundingClientRect().width || window.innerWidth;

    swipePointerId = null;
    swiping = false;

    if (!wasSwiping) return;

    blockNextClick = true;
    blockTimer = window.setTimeout(() => {
      blockNextClick = false;
    }, 400);

    const weitGenug = Math.abs(dx) >= breite * 0.2;
    const schnellGenug = Math.abs(dx) > 40 && velocity > 0.5;

    if (weitGenug || schnellGenug) {
      const richtung = dx < 0 ? 1 : -1;
      if (reducedMotion()) {
        blaettern(richtung);
      } else {
        img.style.transition = 'translate 0.16s ease-in, opacity 0.16s ease-in';
        img.style.translate = `${-richtung * 40}% 0`;
        img.style.opacity = '0';
        window.setTimeout(() => blaettern(richtung), 160);
      }
    } else {
      img.style.transition = reducedMotion() ? 'none' : 'translate 0.2s ease-out';
      img.style.translate = '0 0';
    }
  };

  figure.addEventListener('pointerup', finishSwipe);
  figure.addEventListener('pointercancel', (event) => {
    activePointers.delete(event.pointerId);
    if (event.pointerId === swipePointerId) {
      abortSwipe();
    }
  });
}
