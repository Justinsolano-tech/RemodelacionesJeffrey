import {
  GALLERY_CATEGORIES,
  GALLERY_ITEMS,
  PROJECT_VIDEOS,
} from '../data/projects.js';
import { openWhatsAppWithMessage } from './whatsapp.js';

const INITIAL_LIMIT = 18;

const CATEGORY_LABELS = {
  remodelaciones: 'Remodelaciones generales',
  pintura: 'Pintura',
  pisos: 'Pisos',
  banos: 'Baños',
  cocinas: 'Cocinas',
};

const STAGE_LABELS = {
  despues: 'Acabado final',
  antes: 'Antes / Proceso',
  proceso: 'En ejecución',
};

/**
 * Inicializa la galería filtrable, el Lightbox de alta resolución con teclado/swipe
 * y la subsección de videos reales.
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

    filtersContainer.innerHTML = visibleCategories
      .map((cat) => {
        const count = getCountForCategory(cat.id);
        const isActive = cat.id === activeCategory;
        return `
          <button
            type="button"
            role="tab"
            aria-selected="${isActive}"
            class="filter-btn ${isActive ? 'is-active' : ''}"
            data-filter="${cat.id}"
          >
            ${cat.label}
            <span class="filter-count">(${count})</span>
          </button>
        `;
      })
      .join('');
  }

  function renderGallery() {
    currentFilteredList = GALLERY_ITEMS.filter((item) =>
      matchesFilter(item, activeCategory)
    );

    const visibleItems = showAll
      ? currentFilteredList
      : currentFilteredList.slice(0, INITIAL_LIMIT);

    gridContainer.innerHTML = visibleItems
      .map((item, idx) => {
        const aspectClass =
          item.aspect === 'portrait'
            ? 'is-portrait'
            : item.aspect === 'wide'
            ? 'is-wide'
            : '';

        const stageLabel = STAGE_LABELS[item.stage] || '';
        const catLabel = CATEGORY_LABELS[item.category] || 'Remodelación';

        return `
          <button
            type="button"
            class="gallery-item ${aspectClass}"
            data-index="${idx}"
            aria-label="Ampliar fotografía: ${item.title}"
          >
            <img
              src="${item.thumb}"
              alt="${item.alt}"
              loading="lazy"
              decoding="async"
            />
            ${
              stageLabel
                ? `<span class="gallery-stage-pill is-${item.stage}">${stageLabel}</span>`
                : ''
            }
            <span class="gallery-item-overlay">
              <span class="gallery-item-cat">${catLabel}</span>
              <span class="gallery-item-title">${item.title}</span>
            </span>
          </button>
        `;
      })
      .join('');

    if (counterEl) {
      counterEl.textContent = `Mostrando ${visibleItems.length} de ${currentFilteredList.length} fotografías reales`;
    }

    if (loadMoreWrap && loadMoreBtn) {
      const remaining = currentFilteredList.length - visibleItems.length;
      if (remaining > 0) {
        loadMoreWrap.hidden = false;
        loadMoreBtn.querySelector('span').textContent = `Ver las ${remaining} fotografías restantes`;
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
  });

  loadMoreBtn?.addEventListener('click', () => {
    showAll = true;
    renderGallery();
  });

  // Lightbox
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
    if (lbTitle) lbTitle.textContent = item.title;
    if (lbCategory) {
      lbCategory.textContent = CATEGORY_LABELS[item.category] || 'Proyecto';
    }
    if (lbCount) {
      lbCount.textContent = `${activeLightboxIndex + 1} / ${currentFilteredList.length}`;
    }

    // Precargar siguiente imagen para navegación instantánea
    const nextIdx = (activeLightboxIndex + 1) % currentFilteredList.length;
    const preload = new Image();
    preload.src = currentFilteredList[nextIdx].src;
  }

  function openLightbox(index) {
    if (!lightbox) return;
    lastFocusedEl = document.activeElement;
    activeLightboxIndex = index;
    updateLightboxSlide();
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-locked');
    lbClose?.focus();
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-locked');
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      lastFocusedEl.focus();
    }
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
    openLightbox(idx);
  });

  lbClose?.addEventListener('click', closeLightbox);
  lbBackdrop?.addEventListener('click', closeLightbox);
  lbPrev?.addEventListener('click', () => stepLightbox(-1));
  lbNext?.addEventListener('click', () => stepLightbox(1));

  lbQuoteBtn?.addEventListener('click', (e) => {
    e.preventDefault();
    const item = currentFilteredList[activeLightboxIndex];
    closeLightbox();
    const msg = item
      ? `Hola, encontré Remodelaciones Jeffrey en su página web. Vi su proyecto "${item.title}" y me gustaría solicitar una cotización para un trabajo similar.`
      : undefined;
    openWhatsAppWithMessage(msg);
  });

  // Navegación por teclado en Lightbox
  document.addEventListener('keydown', (e) => {
    if (!lightbox?.classList.contains('is-open')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') stepLightbox(-1);
    if (e.key === 'ArrowRight') stepLightbox(1);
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

  // Videos reales de acabados
  if (videosGrid) {
    videosGrid.innerHTML = PROJECT_VIDEOS.map(
      (vid) => `
        <article class="video-card">
          <div class="video-player-wrap">
            <video
              controls
              preload="metadata"
              playsinline
              muted
              poster="${vid.poster}"
            >
              <source src="${vid.src}" type="video/mp4" />
              Su navegador no soporta reproducción de video HTML5.
            </video>
          </div>
          <div class="video-meta">
            <h4>${vid.title}</h4>
            <p>${vid.subtitle}</p>
          </div>
        </article>
      `
    ).join('');
  }

  renderFilters();
  renderGallery();
}
