import { BEFORE_AFTER_PAIRS } from '../data/projects.js';
import { observeRevealElements } from '../utils/reveal.js';
import { BA_INITIAL_LIMIT, buildBeforeAfterCardVNode } from '../utils/templates.js';
import { vnodeToDom } from '../utils/vnode.js';

/**
 * Renderiza o hidrata los comparadores interactivos de Antes y Después
 * con nodos DOM seguros desde la plantilla compartida, `srcset` adaptable,
 * encuadre focal (`--focus-pos`), expansión progresiva accesible y captura local
 * de puntero (`setPointerCapture`).
 */
export function initBeforeAfter() {
  const container = document.getElementById('ba-grid');
  const moreWrap = document.getElementById('ba-more-wrap');
  const moreBtn = document.getElementById('ba-load-more');
  if (!container) return;

  if (!container.querySelector('[data-ba-slider]')) {
    const cards = BEFORE_AFTER_PAIRS.map((pair, idx) =>
      vnodeToDom(buildBeforeAfterCardVNode(pair, idx))
    );
    container.replaceChildren(...cards);
  }

  container.querySelectorAll('[data-ba-slider]').forEach((slider) => {
    attachSliderEvents(slider);
  });

  const extraCards = Array.from(container.querySelectorAll('.ba-card.is-extra'));
  let expanded = false;

  const syncMoreButton = () => {
    if (!moreWrap || !moreBtn) return;
    if (extraCards.length === 0) {
      moreWrap.hidden = true;
      return;
    }
    moreWrap.hidden = false;
    moreBtn.setAttribute('aria-expanded', String(expanded));
    const labelSpan = moreBtn.querySelector('span');
    if (labelSpan) {
      labelSpan.textContent = expanded
        ? `Mostrar menos transformaciones`
        : `Ver ${extraCards.length} transformaciones adicionales`;
    }
  };

  syncMoreButton();

  moreBtn?.addEventListener('click', () => {
    expanded = !expanded;
    extraCards.forEach((card) => {
      card.hidden = !expanded;
    });
    syncMoreButton();

    if (expanded) {
      observeRevealElements(container);
      const firstExtraRange = extraCards[0]?.querySelector('.ba-range');
      if (firstExtraRange instanceof HTMLElement) {
        firstExtraRange.focus({ preventScroll: true });
      }
    } else {
      const section = document.getElementById('antes-despues');
      section?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });

  observeRevealElements(container);
}

/**
 * Conecta eventos de teclado/rango y arrastre táctil o de ratón usando Pointer Capture
 * sobre el propio contenedor para evitar acumular listeners globales en `window`.
 * @param {HTMLElement} slider
 */
function attachSliderEvents(slider) {
  if (slider.dataset.baReady === 'true') return;
  slider.dataset.baReady = 'true';

  const range = slider.querySelector('.ba-range');
  if (!range) return;

  const updatePosition = (val) => {
    const clamped = Math.min(98, Math.max(2, Number(val)));
    slider.style.setProperty('--pos', `${clamped}%`);
    slider.classList.toggle('is-near-start', clamped < 22);
    slider.classList.toggle('is-near-end', clamped > 78);
  };

  range.addEventListener('input', (e) => {
    updatePosition(e.target.value);
  });

  let activePointerId = null;

  const setFromClientX = (clientX) => {
    const rect = slider.getBoundingClientRect();
    if (!rect.width) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    const clamped = Math.min(98, Math.max(2, pct));
    range.value = String(Math.round(clamped));
    updatePosition(clamped);
  };

  slider.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    activePointerId = e.pointerId;
    slider.classList.add('is-dragging');
    if (typeof slider.setPointerCapture === 'function') {
      try {
        slider.setPointerCapture(e.pointerId);
      } catch {
        // Ignorar si el puntero ya no está activo
      }
    }
    setFromClientX(e.clientX);
  });

  slider.addEventListener('pointermove', (e) => {
    if (activePointerId !== e.pointerId) return;
    setFromClientX(e.clientX);
  });

  const endPointer = (e) => {
    if (activePointerId !== e.pointerId) return;
    slider.classList.remove('is-dragging');
    if (
      typeof slider.hasPointerCapture === 'function' &&
      slider.hasPointerCapture(e.pointerId)
    ) {
      slider.releasePointerCapture(e.pointerId);
    }
    activePointerId = null;
  };

  slider.addEventListener('pointerup', endPointer);
  slider.addEventListener('pointercancel', endPointer);
}
