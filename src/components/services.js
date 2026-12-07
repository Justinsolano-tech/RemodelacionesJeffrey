import { SITE_CONFIG } from '../data/config.js';
import { openWhatsAppWithMessage } from './whatsapp.js';

/**
 * Renderiza las tarjetas de los 5 servicios confirmados usando fotografías reales.
 */
export function initServices() {
  const grid = document.getElementById('services-grid');
  if (!grid) return;

  const workTypeSelect = document.getElementById('work-type');

  grid.innerHTML = SITE_CONFIG.services
    .map(
      (service) => `
      <article class="service-card reveal" data-service-id="${service.id}">
        <div class="service-media">
          <img
            src="${SITE_CONFIG.paths.originals}/${service.image}"
            alt="${service.imageAlt}"
            loading="lazy"
            decoding="async"
          />
          <span class="service-num" aria-hidden="true">${service.number}</span>
        </div>
        <div class="service-body">
          <h3 class="service-title">${service.title}</h3>
          <p class="service-desc">${service.description}</p>
          <div class="service-footer">
            <button
              type="button"
              class="service-action js-service-quote"
              data-service-title="${service.title}"
            >
              <span>Solicitar cotización</span>
              <span aria-hidden="true">&rarr;</span>
            </button>
          </div>
        </div>
      </article>
    `
    )
    .join('');

  grid.addEventListener('click', (e) => {
    const btn = e.target.closest('.js-service-quote');
    if (!btn) return;
    const title = btn.dataset.serviceTitle || 'Remodelación';

    // Preseleccionar en el formulario si el usuario prefiere llenarlo o abrir WhatsApp directo
    if (workTypeSelect) {
      const match = Array.from(workTypeSelect.options).find((opt) =>
        opt.value.toLowerCase().includes(title.toLowerCase().slice(0, 5))
      );
      if (match) workTypeSelect.value = match.value;
    }

    const msg = `Hola, encontré Remodelaciones Jeffrey en su página web y me gustaría solicitar información sobre un trabajo de ${title.toLowerCase()}.`;
    openWhatsAppWithMessage(msg);
  });
}
