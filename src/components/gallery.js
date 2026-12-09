import { CATEGORY_DEFINITIONS, STAGE_DEFINITIONS } from '../data/config.js';
import {
  GALLERY_CATEGORIES,
  GALLERY_ITEMS,
  PROJECT_VIDEOS,
} from '../data/projects.js';
import { createEl, setBackgroundInert, trapTabFocus } from '../utils/dom.js';
import { openWhatsAppWithMessage } from './whatsapp.js';

const INITIAL_LIMIT = 18;

/**
 * Inicializa la galería filtrable accesible (`aria-pressed`), el Lightbox modal
 * con focus trap y restauración de foco, y la subsección de videos reales con audio
 * habilitado y pausa automática de otros reproductores activos.
 */
export function initGallery() {
  const filtersContainer = document.getElementById('gallery-filters');
  const gridContainer = document.getElementById('gallery-grid');
  const counterEl = document.getElementById('gallery-counter');
  const loadMoreWrap = document.getElementById('gallery-more-wrap');
  const loadMoreBtn = document.getElementById('gallery-load-more');
  const videosGrid = document.getElementById('videos-grid');

  if (!gridContainer || !filtersContainer) return;

  let activeCategory = 'todos';
  let showAll = false;
  let currentFilteredList = [...GALLERY_ITEMS];
  let activeLightboxIndex = 0;

  function matchesFilter(item, categoryId) {
    if (categoryId === 'todos') return true;
    return item.category === categoryId || (item.tags && item.tags.includes(categoryId));
  }

  function getCountForCategory(categoryId) {
    return GALLERY_ITEMS.filter((item) => matchesFilter(item, categoryId)).length;
  }

  function renderFilters() {
    const visibleCategories = GALLERY_CATEGORIES.filter((cat) => {
      const count = getCountForCategory(cat.id);
      return !(cat.hideIfEmpty && count === 0);
    });

    const buttons = visibleCategories.map((cat) => {
      const count = getCountForCategory(cat.id);
      const isActive = cat.id === activeCategory;
      return createEl(
        'button',
        {
          type: 'button',
          'aria-pressed': String(isActive),
          className: `filter-btn ${isActive ? 'is-active' : ''}`.trim(),
          dataset: { filter: cat.id },
        },
        [
          cat.label,
          ' ',
          createEl('span', {
            className: 'filter-count',
            text: `(${count})`,
          }),
        ]
      );
    });

    filtersContainer.replaceChildren(...buttons);
  }

  function renderGallery() {
    currentFilteredList = GALLERY_ITEMS.filter((item) =>
      matchesFilter(item, activeCategory)
    );

    const visibleItems = showAll
      ? currentFilteredList
      : currentFilteredList.slice(0, INITIAL_LIMIT);

    const itemNodes = visibleItems.map((item, idx) => {
      const aspectClass =
        item.aspect === 'portrait'
          ? 'is-portrait'
          : item.aspect === 'wide'
          ? 'is-wide'
          : '';

      const stageLabel = STAGE_DEFINITIONS[item.stage]?.label || '';
      const catLabel = CATEGORY_DEFINITIONS[item.category]?.label || 'Remodelación';

      return createEl(
        'button',
        {
          type: 'button',
          className: `gallery-item ${aspectClass}`.trim(),
          dataset: { index: idx },
          'aria-label': `Ampliar fotografía: ${item.title} (${catLabel})`,
        },
        [
          createEl('img', {
            src: item.thumb,
            width: item.thumbWidth,
            height: item.thumbHeight,
            alt: item.alt,
            loading: 'lazy',
            decoding: 'async',
          }),
          stageLabel
            ? createEl('span', {
                className: `gallery-stage-pill is-${item.stage}`,
                text: stageLabel,
              })
            : null,
          createEl('span', { className: 'gallery-item-overlay' }, [
            createEl('span', { className: 'gallery-item-cat', text: catLabel }),
            createEl('span', { className: 'gallery-item-title', text: item.title }),
          ]),
        ]
      );
    });

    gridContainer.replaceChildren(...itemNodes);

    if (counterEl) {
      counterEl.textContent = `Mostrando ${visibleItems.length} de ${currentFilteredList.length} fotografías reales`;
    }

    if (loadMoreWrap && loadMoreBtn) {
      const remaining = currentFilteredList.length - visibleItems.length;
      if (remaining > 0) {
        loadMoreWrap.hidden = false;
        const labelSpan = loadMoreBtn.querySelector('span');
        if (labelSpan) {
          labelSpan.textContent = `Ver las ${remaining} fotografías restantes`;
        }
      } else {
        loadMoreWrap.hidden = true;
      }
    }
  }

  filtersContainer.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-filter]');
    if (!btn) return;
    const nextFilter = btn.dataset.filter;
    if (!nextFilter || nextFilter === activeCategory) return;

    activeCategory = nextFilter;
    showAll = false;
    renderFilters();
    renderGallery();

    // Preservar el foco en el botón recién actualizado para usuarios de teclado
    const updatedBtn = filtersContainer.querySelector(`[data-filter="${CSS.escape(nextFilter)}"]`);
    updatedBtn?.focus();
  });

  loadMoreBtn?.addEventListener('click', () => {
    const previousCount = gridContainer.children.length;
    showAll = true;
    renderGallery();
    const nextFocusable = gridContainer.children[previousCount];
    if (nextFocusable instanceof HTMLElement) {
      nextFocusable.focus();
    }
  });

  // Lightbox accesible con bloqueo de fondo (inert) y focus trap
  const lightbox = document.getElementById('lightbox');
  const lbBackdrop = document.getElementById('lightbox-backdrop');
  const lbClose = document.getElementById('lightbox-close');
  const lbPrev = document.getElementById('lightbox-prev');
  const lbNext = document.getElementById('lightbox-next');
  const lbImg = document.getElementById('lightbox-img');
  const lbTitle = document.getElementById('lightbox-title');
  const lbCategory = document.getElementById('lightbox-category');
  const lbCount = document.getElementById('lightbox-count');
  const lbQuoteBtn = document.getElementById('lightbox-quote-btn');

  let lastFocusedEl = null;

  function updateLightboxSlide() {
    const item = currentFilteredList[activeLightboxIndex];
    if (!item || !lbImg) return;

    lbImg.src = item.src;
    lbImg.alt = item.alt;
    lbImg.setAttribute('width', String(item.width));
    lbImg.setAttribute('height', String(item.height));

    if (lbTitle) lbTitle.textContent = item.title;
    if (lbCategory) {
      lbCategory.textContent = CATEGORY_DEFINITIONS[item.category]?.label || 'Proyecto';
    }
    if (lbCount) {
      lbCount.textContent = `${activeLightboxIndex + 1} / ${currentFilteredList.length}`;
    }

    // Precargar siguiente imagen de alta resolución para navegación instantánea
    const nextIdx = (activeLightboxIndex + 1) % currentFilteredList.length;
    const preload = new Image();
    preload.src = currentFilteredList[nextIdx].src;
  }

  function openLightbox(index, triggerEl) {
    if (!lightbox) return;
    lastFocusedEl = triggerEl instanceof HTMLElement ? triggerEl : document.activeElement;
    activeLightboxIndex = index;
    updateLightboxSlide();
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-locked');
    setBackgroundInert(lightbox, true);
    lbClose?.focus();
  }

  function closeLightbox({ restoreFocus = true } = {}) {
    if (!lightbox || !lightbox.classList.contains('is-open')) return;
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-locked');
    setBackgroundInert(lightbox, false);

    if (restoreFocus && lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      lastFocusedEl.focus();
    }
    lastFocusedEl = null;
  }

  function stepLightbox(delta) {
    const len = currentFilteredList.length;
    if (!len) return;
    activeLightboxIndex = (activeLightboxIndex + delta + len) % len;
    updateLightboxSlide();
  }

  gridContainer.addEventListener('click', (e) => {
    const card = e.target.closest('.gallery-item');
    if (!card) return;
    const idx = Number(card.dataset.index || 0);
    openLightbox(idx, card);
  });

  lbClose?.addEventListener('click', () => closeLightbox({ restoreFocus: true }));
  lbBackdrop?.addEventListener('click', () => closeLightbox({ restoreFocus: true }));
  lbPrev?.addEventListener('click', () => stepLightbox(-1));
  lbNext?.addEventListener('click', () => stepLightbox(1));

  lbQuoteBtn?.addEventListener('click', (e) => {
    e.preventDefault();
    const item = currentFilteredList[activeLightboxIndex];
    const triggerToRestore = lastFocusedEl;
    closeLightbox({ restoreFocus: false });
    const msg = item
      ? `Hola, encontré Remodelaciones Jeffrey en su página web. Vi su proyecto "${item.title}" y me gustaría solicitar una cotización para un trabajo similar.`
      : undefined;
    openWhatsAppWithMessage(msg, triggerToRestore);
  });

  // Navegación por teclado y trampa de foco en Lightbox
  document.addEventListener('keydown', (e) => {
    if (!lightbox?.classList.contains('is-open')) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeLightbox({ restoreFocus: true });
      return;
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepLightbox(-1);
      return;
    }
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepLightbox(1);
      return;
    }
    trapTabFocus(e, lightbox);
  });

  // Gestos táctiles (swipe) en Lightbox móvil
  let touchStartX = 0;
  lightbox?.addEventListener(
    'touchstart',
    (e) => {
      touchStartX = e.changedTouches[0].screenX;
    },
    { passive: true }
  );

  lightbox?.addEventListener(
    'touchend',
    (e) => {
      const diff = e.changedTouches[0].screenX - touchStartX;
      if (Math.abs(diff) > 45) {
        stepLightbox(diff > 0 ? -1 : 1);
      }
    },
    { passive: true }
  );

  // Videos reales de acabados (con pista de audio activa bajo demanda y pausa mutua)
  if (videosGrid) {
    const videoCards = PROJECT_VIDEOS.map((vid) => {
      const videoEl = createEl(
        'video',
        {
          controls: true,
          preload: 'metadata',
          playsinline: true,
          poster: vid.poster,
          'aria-label': vid.title,
        },
        [
          createEl('source', { src: vid.src, type: 'video/mp4' }),
          'Su navegador no soporta reproducción de video HTML5.',
        ]
      );

      return createEl('article', { className: 'video-card' }, [
        createEl('div', { className: 'video-player-wrap' }, [videoEl]),
        createEl('div', { className: 'video-meta' }, [
          createEl('h4', { text: vid.title }),
          createEl('p', { text: vid.subtitle }),
        ]),
      ]);
    });

    videosGrid.replaceChildren(...videoCards);

    // Pausar otros videos cuando comienza la reproducción de uno nuevo
    const videoEls = videosGrid.querySelectorAll('video');
    videoEls.forEach((vidEl) => {
      vidEl.addEventListener('play', () => {
        videoEls.forEach((other) => {
          if (other !== vidEl && !other.paused) {
            other.pause();
          }
        });
      });
    });
  }

  renderFilters();
  renderGallery();
}
