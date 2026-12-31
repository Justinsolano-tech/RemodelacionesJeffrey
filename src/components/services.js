import { SITE_CONFIG } from '../data/config.js';
import { observeRevealElements } from '../utils/reveal.js';
import { buildServiceCardVNode } from '../utils/templates.js';
import { vnodeToDom } from '../utils/vnode.js';
import { openWhatsAppWithMessage, selectServiceInQuoteForm } from './whatsapp.js';

/**
 * Renderiza o hidrata las tarjetas de los 5 servicios confirmados.
 * Si el HTML ya viene pre-renderizado desde Vite, conserva los nodos existentes
 * sin duplicar contenido y conecta la delegación de eventos.
 */
export function initServices() {
  const grid = document.getElementById('services-grid');
  if (!grid) return;

  if (!grid.querySelector('.service-card')) {
    const cards = SITE_CONFIG.services.map((service) =>
      vnodeToDom(buildServiceCardVNode(service))
    );
    grid.replaceChildren(...cards);
  }

  observeRevealElements(grid);

  grid.addEventListener('click', (e) => {
    const quoteBtn = e.target.closest('.js-service-quote');
    if (quoteBtn) {
      e.preventDefault();
      const serviceId = quoteBtn.dataset.serviceId;
      if (serviceId) {
        selectServiceInQuoteForm(serviceId);
      }
      return;
    }

    const directWaBtn = e.target.closest('.js-service-wa-direct');
    if (directWaBtn) {
      e.preventDefault();
      openWhatsAppWithMessage(directWaBtn.dataset.waMessage, directWaBtn);
    }
  });
}
