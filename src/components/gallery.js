import { CATEGORY_DEFINITIONS } from '../data/config.js';
import { GALLERY_ITEMS, PROJECT_VIDEOS } from '../data/projects.js';
import { createModalController } from '../utils/modal.js';
import {
  GALLERY_INITIAL_LIMIT,
  buildGalleryFilterVNodes,
  buildGalleryItemVNode,
  buildVideoCardVNode,
  computeBalancedGalleryLimit,
  matchesGalleryFilter,
} from '../utils/templates.js';
import { vnodeToDom } from '../utils/vnode.js';
import { openWhatsAppWithMessage } from './whatsapp.js';

export { GALLERY_INITIAL_LIMIT };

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

  function renderFilters() {
    const buttons = buildGalleryFilterVNodes(activeCategory).map((vnode) =>
      vnodeToDom(vnode)
    );
    filtersContainer.replaceChildren(...buttons);
  }

  function getViewportGridProfile() {
    const width = window.innerWidth;
    if (width >= 1120) {
      return { cols: 4, portraitSpansTwoRows: true };
    }
    if (width >= 768) {
      return { cols: 3, portraitSpansTwoRows: true };
    }
    return { cols: 2, portraitSpansTwoRows: false };
  }

  function getBalancedCollapsedLimit(list) {
    const profile = getViewportGridProfile();
    return computeBalancedGalleryLimit(list, {
      ...profile,
      baseLimit: GALLERY_INITIAL_LIMIT,
    });
  }

  function syncCounterAndLoadMore(visibleCount, totalCount, collapsedLimit) {
    if (counterEl) {
      counterEl.textContent = `Mostrando ${visibleCount} de ${totalCount} fotografías reales`;
    }

    if (loadMoreWrap && loadMoreBtn) {
      const canCollapseOrExpand = totalCount > collapsedLimit;
      if (!canCollapseOrExpand) {
        loadMoreWrap.hidden = true;
        loadMoreBtn.setAttribute('aria-expanded', 'false');
        return;
      }

      loadMoreWrap.hidden = false;
      loadMoreBtn.setAttribute('aria-expanded', String(showAll));
      const remaining = Math.max(0, totalCount - visibleCount);
      const labelSpan = loadMoreBtn.querySelector('span');
      if (labelSpan) {
        labelSpan.textContent = showAll
          ? 'Mostrar menos fotografías'
          : `Ver las ${remaining} fotografías restantes`;
      }
    }
  }

  function renderGallery() {
    currentFilteredList = GALLERY_ITEMS.filter((item) =>
      matchesGalleryFilter(item, activeCategory)
    );

    const collapsedLimit = getBalancedCollapsedLimit(currentFilteredList);
    const visibleItems = showAll
      ? currentFilteredList
      : currentFilteredList.slice(0, collapsedLimit);

    const itemNodes = visibleItems.map((item) =>
      vnodeToDom(buildGalleryItemVNode(item))
    );
    gridContainer.replaceChildren(...itemNodes);
    syncCounterAndLoadMore(visibleItems.length, currentFilteredList.length, collapsedLimit);
  }

  // Hidratación inicial: conservar DOM pre-renderizado si ya coincide con el perfil de columnas actual
  let activeColProfileKey = `${getViewportGridProfile().cols}`;
  const hasPrerenderedFilters = filtersContainer.querySelectorAll('[data-filter]').length > 0;
  const prerenderedCount =
    gridContainer.querySelectorAll('.gallery-item[data-project-id]').length;
  const initialBalancedLimit = getBalancedCollapsedLimit(currentFilteredList);

  if (!hasPrerenderedFilters) {
    renderFilters();
  }
  if (prerenderedCount === 0 || prerenderedCount !== initialBalancedLimit) {
    renderGallery();
  } else {
    syncCounterAndLoadMore(
      prerenderedCount,
      currentFilteredList.length,
      initialBalancedLimit
    );
  }

  // Reequilibrar el corte inicial si cambia el número de columnas del breakpoint (ej. rotar tablet)
  window.addEventListener(
    'resize',
    () => {
      const nextKey = `${getViewportGridProfile().cols}`;
      if (nextKey === activeColProfileKey) return;
      activeColProfileKey = nextKey;
      if (!showAll) {
        renderGallery();
      }
    },
    { passive: true }
  );

  filtersContainer.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-filter]');
    if (!btn) return;
    const nextFilter = btn.dataset.filter;
    if (!nextFilter || nextFilter === activeCategory) return;

    activeCategory = nextFilter;
    showAll = false;
    renderFilters();
    renderGallery();

    // Preservar el foco y desplazar suavemente la píldora activa al centro en móvil
    const updatedBtn = filtersContainer.querySelector(`[data-filter="${CSS.escape(nextFilter)}"]`);
    if (updatedBtn instanceof HTMLElement) {
      updatedBtn.focus({ preventScroll: true });
      updatedBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  });

  loadMoreBtn?.addEventListener('click', () => {
    if (!showAll) {
      const previousCount = gridContainer.children.length;
      showAll = true;
      renderGallery();
      const nextFocusable = gridContainer.children[previousCount];
      if (nextFocusable instanceof HTMLElement) {
        nextFocusable.focus({ preventScroll: true });
      }
    } else {
      showAll = false;
      renderGallery();
      const gallerySection = document.getElementById('proyectos');
      gallerySection?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      loadMoreBtn.focus({ preventScroll: true });
    }
  });

  // Lightbox accesible sobre <dialog> nativo
  const lightbox = document.getElementById('lightbox');
  const lbClose = document.getElementById('lightbox-close');
  const lbPrev = document.getElementById('lightbox-prev');
  const lbNext = document.getElementById('lightbox-next');
  const lbImg = document.getElementById('lightbox-img');
  const lbFigure = document.getElementById('lightbox-figure');
  const lbTitle = document.getElementById('lightbox-title');
  const lbCategory = document.getElementById('lightbox-category');
  const lbCount = document.getElementById('lightbox-count');
  const lbQuoteBtn = document.getElementById('lightbox-quote-btn');

  const lightboxModal = createModalController(lightbox, {
    initialFocus: lbClose,
  });

  let activeTriggerEl = null;
  let activeLoadToken = 0;

  function updateLightboxSlide() {
    const item = currentFilteredList[activeLightboxIndex];
    if (!item || !lbImg) return;

    const loadToken = ++activeLoadToken;

    if (lbTitle) lbTitle.textContent = item.title;
    if (lbCategory) {
      lbCategory.textContent = CATEGORY_DEFINITIONS[item.category]?.label || 'Proyecto';
    }
    if (lbCount) {
      lbCount.textContent = `${activeLightboxIndex + 1} / ${currentFilteredList.length}`;
    }

    lbImg.alt = item.alt;
    lbImg.setAttribute('width', String(item.width));
    lbImg.setAttribute('height', String(item.height));

    // Mostrar estado de carga suave mientras decodifica la imagen de alta resolución
    lbFigure?.classList.add('is-loading');
    const loader = new Image();
    loader.onload = () => {
      if (loadToken !== activeLoadToken) return;
      lbImg.src = item.src;
      lbFigure?.classList.remove('is-loading');
    };
    loader.onerror = () => {
      if (loadToken !== activeLoadToken) return;
      lbImg.src = item.src;
      lbFigure?.classList.remove('is-loading');
    };
    loader.src = item.src;

    // Precargar imagen anterior y siguiente para navegación instantánea
    const len = currentFilteredList.length;
    if (len > 1) {
      const nextIdx = (activeLightboxIndex + 1) % len;
      const prevIdx = (activeLightboxIndex - 1 + len) % len;
      new Image().src = currentFilteredList[nextIdx].src;
      new Image().src = currentFilteredList[prevIdx].src;
    }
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
      const videoCards = PROJECT_VIDEOS.map((vid) =>
        vnodeToDom(buildVideoCardVNode(vid))
      );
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
