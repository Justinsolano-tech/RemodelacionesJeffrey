import { BEFORE_AFTER_PAIRS } from '../data/projects.js';

/**
 * Renderiza e inicializa los comparadores interactivos de Antes y Después
 * compatibles con mouse, pantallas táctiles (Pointer Events) y teclado.
 */
export function initBeforeAfter() {
  const container = document.getElementById('ba-grid');
  if (!container) return;

  container.innerHTML = BEFORE_AFTER_PAIRS.map(
    (pair) => `
      <article class="ba-card reveal">
        <div class="ba-slider" data-ba-slider style="--pos: 50%;">
          <div class="ba-after-layer">
            <img
              src="${pair.after.src}"
              alt="${pair.after.alt}"
              class="ba-img"
              loading="lazy"
              decoding="async"
            />
          </div>
          <div class="ba-before-layer">
            <img
              src="${pair.before.src}"
              alt="${pair.before.alt}"
              class="ba-img"
              loading="lazy"
              decoding="async"
            />
          </div>

          <span class="ba-badge ba-badge-before">ANTES</span>
          <span class="ba-badge ba-badge-after">DESPUÉS</span>

          <div class="ba-divider" aria-hidden="true">
            <div class="ba-handle">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M8 9l-4 3 4 3M16 9l4 3-4 3"/>
              </svg>
            </div>
          </div>

          <input
            type="range"
            min="2"
            max="98"
            value="50"
            class="ba-range"
            aria-label="Comparar antes y después: ${pair.areaLabel}"
          />
        </div>
        <div class="ba-info">
          <span class="ba-category">${pair.category}</span>
          <h3 class="ba-card-title">${pair.areaLabel}</h3>
          <p class="ba-card-desc">${pair.description}</p>
        </div>
      </article>
    `
  ).join('');

  const sliders = container.querySelectorAll('[data-ba-slider]');
  sliders.forEach((slider) => {
    const range = slider.querySelector('.ba-range');
    if (!range) return;

    const updatePosition = (val) => {
      const clamped = Math.min(98, Math.max(2, Number(val)));
      slider.style.setProperty('--pos', `${clamped}%`);
    };

    range.addEventListener('input', (e) => {
      updatePosition(e.target.value);
    });

    // Soporte fluido adicional de arrastre directo para todo tipo de punteros/touch
    let isDragging = false;

    const setFromClientX = (clientX) => {
      const rect = slider.getBoundingClientRect();
      if (!rect.width) return;
      const pct = ((clientX - rect.left) / rect.width) * 100;
      const clamped = Math.min(98, Math.max(2, pct));
      range.value = String(Math.round(clamped));
      updatePosition(clamped);
    };

    slider.addEventListener('pointerdown', (e) => {
      isDragging = true;
      setFromClientX(e.clientX);
    });

    window.addEventListener(
      'pointermove',
      (e) => {
        if (!isDragging) return;
        setFromClientX(e.clientX);
      },
      { passive: true }
    );

    window.addEventListener('pointerup', () => {
      isDragging = false;
    });

    window.addEventListener('pointercancel', () => {
      isDragging = false;
    });
  });
}
