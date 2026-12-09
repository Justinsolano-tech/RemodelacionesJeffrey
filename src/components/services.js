import { SITE_CONFIG, resolveImageAsset } from '../data/config.js';
import { createEl } from '../utils/dom.js';
import { observeRevealElements } from './navigation.js';
import { openWhatsAppWithMessage, selectServiceInQuoteForm } from './whatsapp.js';

/**
 * Renderiza las tarjetas de los 5 servicios confirmados usando nodos DOM seguros,
 * miniaturas optimizadas con `srcset` y dimensiones intrínsecas, badges configurados
 * y acciones diferenciadas entre preseleccionar el formulario o consultar por WhatsApp.
 */
export function initServices() {
  const grid = document.getElementById('services-grid');
  if (!grid) return;

  const cards = SITE_CONFIG.services.map((service) => {
    const imgAsset = resolveImageAsset(service.image);

    const mediaChildren = [
      createEl('img', {
        src: imgAsset.thumb,
        srcset: imgAsset.srcset,
        sizes: '(min-width: 1080px) 420px, (min-width: 680px) 46vw, 92vw',
        width: imgAsset.thumbWidth,
        height: imgAsset.thumbHeight,
        alt: service.imageAlt,
        loading: 'lazy',
        decoding: 'async',
      }),
      createEl('span', {
        className: 'service-num',
        'aria-hidden': 'true',
        text: service.number,
      }),
    ];

    if (service.badge) {
      mediaChildren.push(
        createEl('span', {
          className: 'service-badge',
          text: service.badge,
        })
      );
    }

    const whatsappMsg = `Hola, encontré Remodelaciones Jeffrey en su página web y me gustaría solicitar información sobre un trabajo de ${service.title.toLowerCase()}.`;

    return createEl(
      'article',
      {
        className: 'service-card reveal',
        dataset: { serviceId: service.id },
      },
      [
        createEl('div', { className: 'service-media' }, mediaChildren),
        createEl('div', { className: 'service-body' }, [
          createEl('h3', { className: 'service-title', text: service.title }),
          createEl('p', { className: 'service-desc', text: service.description }),
          createEl('div', { className: 'service-footer' }, [
            createEl(
              'button',
              {
                type: 'button',
                className: 'service-action js-service-quote',
                dataset: { serviceId: service.id },
              },
              [
                createEl('span', { text: 'Solicitar cotización' }),
                createEl('span', { 'aria-hidden': 'true', text: '→' }),
              ]
            ),
            createEl(
              'button',
              {
                type: 'button',
                className: 'service-wa-direct js-service-wa-direct',
                'aria-label': `Consultar por ${service.title} directo en WhatsApp`,
                dataset: { waMessage: whatsappMsg },
              },
              [createEl('span', { text: 'WhatsApp directo' })]
            ),
          ]),
        ]),
      ]
    );
  });

  grid.replaceChildren(...cards);
  observeRevealElements(grid);

  grid.addEventListener('click', (e) => {
    const quoteBtn = e.target.closest('.js-service-quote');
    if (quoteBtn) {
      const serviceId = quoteBtn.dataset.serviceId;
      if (serviceId) {
        selectServiceInQuoteForm(serviceId);
      }
      return;
    }

    const directWaBtn = e.target.closest('.js-service-wa-direct');
    if (directWaBtn) {
      openWhatsAppWithMessage(directWaBtn.dataset.waMessage, directWaBtn);
    }
  });
}
