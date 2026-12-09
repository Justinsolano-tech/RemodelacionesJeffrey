import { CATEGORY_DEFINITIONS, STAGE_DEFINITIONS } from '../data/config.js';
import {
  GALLERY_CATEGORIES,
  GALLERY_ITEMS,
  PROJECT_VIDEOS,
} from '../data/projects.js';
import { createEl } from '../utils/dom.js';
import { createModalController } from '../utils/modal.js';
import { openWhatsAppWithMessage } from './whatsapp.js';

export const GALLERY_INITIAL_LIMIT = 18;

/**
 * Inicializa o hidrata la galería filtrable accesible (`aria-pressed`),
 * el Lightbox sobre `<dialog>` nativo con navegación de teclado/táctil y restauración
 * de foco, y los recorridos en video con `preload="none"` y pausa mutua.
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

  function buildGalleryItemNode(item) {
    const aspectClass =
      item.aspect === 'portrait'
        ? 'is-portrait'
        : item.aspect === 'wide'
        ? 'is-wide'
        : '';

    const stageLabel = STAGE_DEFINITIONS[item.stage]?.label || '';
    const catLabel = CATEGORY_DEFINITIONS[item.category]?.label || 'Remodelación';
    const sizes =
      item.aspect === 'wide'
        ? '(min-width: 1120px) 620px, (min-width: 768px) 64vw, 94vw'
        : '(min-width: 1120px) 305px, (min-width: 768px) 32vw, 46vw';

    return createEl(
      'button',
      {
        type: 'button',
        className: `gallery-item ${aspectClass}`.trim(),
        dataset: { projectId: item.id },
        'aria-label': `Ampliar fotografía: ${item.title} (${catLabel})`,
      },
      [
        createEl('img', {
          src: item.thumb,
          srcset: item.srcset,
          sizes,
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
  }

  function syncCounterAndLoadMore(visibleCount, totalCount) {
    if (counterEl) {
      counterEl.textContent = `Mostrando ${visibleCount} de ${totalCount} fotografías reales`;
    }

    if (loadMoreWrap && loadMoreBtn) {
      const remaining = totalCount - visibleCount;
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

  function renderGallery() {
    currentFilteredList = GALLERY_ITEMS.filter((item) =>
      matchesFilter(item, activeCategory)
    );

    const visibleItems = showAll
      ? currentFilteredList
      : currentFilteredList.slice(0, GALLERY_INITIAL_LIMIT);

    const itemNodes = visibleItems.map((item) => buildGalleryItemNode(item));
    gridContainer.replaceChildren(...itemNodes);
    syncCounterAndLoadMore(visibleItems.length, currentFilteredList.length);
  }

  // Hidratación inicial: evitar reconstruir el DOM si el HTML ya viene pre-renderizado
  const hasPrerenderedFilters = filtersContainer.querySelectorAll('[data-filter]').length > 0;
  const hasPrerenderedItems = gridContainer.querySelectorAll('.gallery-item[data-project-id]').length > 0;

  if (!hasPrerenderedFilters) {
    renderFilters();
  }
  if (!hasPrerenderedItems) {
    renderGallery();
  } else {
    syncCounterAndLoadMore(
      gridContainer.querySelectorAll('.gallery-item').length,
      currentFilteredList.length
    );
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

  // Lightbox accesible sobre <dialog> nativo
  const lightbox = document.getElementById('lightbox');
  const lbClose = document.getElementById('lightbox-close');
  const lbPrev = document.getElementById('lightbox-prev');
  const lbNext = document.getElementById('lightbox-next');
  const lbImg = document.getElementById('lightbox-img');
  const lbTitle = document.getElementById('lightbox-title');
  const lbCategory = document.getElementById('lightbox-category');
  const lbCount = document.getElementById('lightbox-count');
  const lbQuoteBtn = document.getElementById('lightbox-quote-btn');

  const lightboxModal = createModalController(lightbox, {
    initialFocus: lbClose,
  });

  let activeTriggerEl = null;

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

  function openLightboxByProjectId(projectId, triggerEl) {
    const foundIndex = currentFilteredList.findIndex((item) => item.id === projectId);
    activeLightboxIndex = foundIndex >= 0 ? foundIndex : 0;
    activeTriggerEl = triggerEl instanceof HTMLElement ? triggerEl : document.activeElement;
    updateLightboxSlide();
    lightboxModal.open(activeTriggerEl);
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
    const projectId = card.dataset.projectId || '';
    openLightboxByProjectId(projectId, card);
  });

  lbClose?.addEventListener('click', () => lightboxModal.close({ restoreFocus: true }));
  lbPrev?.addEventListener('click', () => stepLightbox(-1));
  lbNext?.addEventListener('click', () => stepLightbox(1));

  lbQuoteBtn?.addEventListener('click', (e) => {
    e.preventDefault();
    const item = currentFilteredList[activeLightboxIndex];
    const triggerToRestore = activeTriggerEl;
    // Devolver foco si WhatsApp se abre en pestaña nueva; si abre el modal fallback, este tomará el foco
    lightboxModal.close({ restoreFocus: true });
    const msg = item
      ? `Hola, encontré Remodelaciones Jeffrey en su página web. Vi su proyecto "${item.title}" y me gustaría solicitar una cotización para un trabajo similar.`
      : undefined;
    openWhatsAppWithMessage(msg, triggerToRestore);
  });

  // Navegación con flechas izquierda/derecha cuando el Lightbox está abierto
  document.addEventListener('keydown', (e) => {
    if (!lightboxModal.isOpen()) return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepLightbox(-1);
      return;
    }
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepLightbox(1);
    }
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

  // Videos reales de acabados (preload="none" para ahorrar datos móviles + pausa mutua)
  if (videosGrid) {
    if (!videosGrid.querySelector('.video-card')) {
      const videoCards = PROJECT_VIDEOS.map((vid) => {
        const videoEl = createEl(
          'video',
          {
            controls: true,
            preload: 'none',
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
    }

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
}
