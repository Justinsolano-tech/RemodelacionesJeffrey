import { BEFORE_AFTER_PAIRS } from '../data/projects.js';
import { createEl, createSvgIcon } from '../utils/dom.js';
import { observeRevealElements } from '../utils/reveal.js';

/**
 * Renderiza o hidrata los comparadores interactivos de Antes y Después
 * con nodos DOM seguros, `srcset` adaptable, dimensiones intrínsecas,
 * encuadre focal (`--focus-pos`) y captura local de puntero (`setPointerCapture`).
 */
export function initBeforeAfter() {
  const container = document.getElementById('ba-grid');
  if (!container) return;

  if (!container.querySelector('[data-ba-slider]')) {
    const cards = BEFORE_AFTER_PAIRS.map((pair) => {
      const afterImgProps = {
        src: pair.after.thumb,
        srcset: pair.after.srcset,
        sizes: '(min-width: 920px) 580px, 92vw',
        width: pair.after.width,
        height: pair.after.height,
        alt: pair.after.alt,
        className: 'ba-img',
        loading: 'lazy',
        decoding: 'async',
      };
      if (pair.after.focusPos) {
        afterImgProps.styleProps = { '--focus-pos': pair.after.focusPos };
      }

      const beforeImgProps = {
        src: pair.before.thumb,
        srcset: pair.before.srcset,
        sizes: '(min-width: 920px) 580px, 92vw',
        width: pair.before.width,
        height: pair.before.height,
        alt: pair.before.alt,
        className: 'ba-img',
        loading: 'lazy',
        decoding: 'async',
      };
      if (pair.before.focusPos) {
        beforeImgProps.styleProps = { '--focus-pos': pair.before.focusPos };
      }

      const slider = createEl(
        'div',
        {
          className: 'ba-slider',
          dataset: { baSlider: '' },
          styleProps: { '--pos': '50%' },
        },
        [
          createEl('div', { className: 'ba-after-layer' }, [createEl('img', afterImgProps)]),
          createEl('div', { className: 'ba-before-layer' }, [createEl('img', beforeImgProps)]),
          createEl('span', { className: 'ba-badge ba-badge-before', text: 'ANTES' }),
          createEl('span', { className: 'ba-badge ba-badge-after', text: 'DESPUÉS' }),
          createEl('div', { className: 'ba-divider', 'aria-hidden': 'true' }, [
            createEl('div', { className: 'ba-handle' }, [
              createSvgIcon(
                {
                  viewBox: '0 0 24 24',
                  width: 20,
                  height: 20,
                  fill: 'none',
                  stroke: 'currentColor',
                  'stroke-width': 2,
                  'stroke-linecap': 'round',
                  'stroke-linejoin': 'round',
                },
                [{ d: 'M8 9l-4 3 4 3M16 9l4 3-4 3' }]
              ),
            ]),
          ]),
          createEl('input', {
            type: 'range',
            min: 2,
            max: 98,
            value: 50,
            className: 'ba-range',
            'aria-label': `Comparar antes y después: ${pair.areaLabel}`,
          }),
        ]
      );

      return createEl('article', { className: 'ba-card reveal' }, [
        slider,
        createEl('div', { className: 'ba-info' }, [
          createEl('span', { className: 'ba-category', text: pair.category }),
          createEl('h3', { className: 'ba-card-title', text: pair.areaLabel }),
          createEl('p', { className: 'ba-card-desc', text: pair.description }),
        ]),
      ]);
    });

    container.replaceChildren(...cards);
  }

  container.querySelectorAll('[data-ba-slider]').forEach((slider) => {
    attachSliderEvents(slider);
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
