import {
  CATEGORY_DEFINITIONS,
  SITE_CONFIG,
  STAGE_DEFINITIONS,
  buildWhatsAppLink,
  getWorkTypeOptions,
  resolveImageAsset,
} from '../data/config.js';
import { GALLERY_CATEGORIES, GALLERY_ITEMS } from '../data/projects.js';
import { h, svg } from './vnode.js';

/**
 * PLANTILLAS DECLARATIVAS COMPARTIDAS (SSR EN BUILD + DOM SEGURO EN CLIENTE)
 * ==========================================================================
 * Fuente única de marcado para todas las secciones dinámicas del sitio.
 * Garantiza paridad 1:1 entre el HTML pre-renderizado por Vite y los nodos
 * construidos en el navegador sin usar `innerHTML`.
 */

export const GALLERY_INITIAL_LIMIT = 17;
export const BA_INITIAL_LIMIT = 6;

/**
 * Simula el empaquetado de `grid-auto-flow: dense` del CSS de la galería y elige
 * la cantidad inicial de ítems alrededor de `baseLimit` que forme un rectángulo
 * cerrado sin celdas huérfanas ni imágenes solas en la última fila.
 *
 * @param {Array<Record<string, any>>} items
 * @param {{ cols?: number, portraitSpansTwoRows?: boolean, baseLimit?: number }} [options]
 * @returns {number}
 */
export function computeBalancedGalleryLimit(
  items,
  { cols = 4, portraitSpansTwoRows = true, baseLimit = GALLERY_INITIAL_LIMIT } = {}
) {
  const total = items.length;
  if (total <= baseLimit) return total;

  function scoreCount(count) {
    const grid = [];
    for (let idx = 0; idx < count; idx++) {
      const it = items[idx];
      const w = Math.min(cols, it.aspect === 'wide' ? 2 : 1);
      const h = portraitSpansTwoRows && it.aspect === 'portrait' ? 2 : 1;

      for (let r = 0; ; r++) {
        let placed = false;
        for (let c = 0; c <= cols - w; c++) {
          let fits = true;
          for (let dr = 0; dr < h && fits; dr++) {
            for (let dc = 0; dc < w; dc++) {
              if (grid[r + dr]?.[c + dc]) {
                fits = false;
                break;
              }
            }
          }
          if (fits) {
            for (let dr = 0; dr < h; dr++) {
              if (!grid[r + dr]) grid[r + dr] = [];
              for (let dc = 0; dc < w; dc++) {
                grid[r + dr][c + dc] = true;
              }
            }
            placed = true;
            break;
          }
        }
        if (placed) break;
      }
    }

    let emptyCells = 0;
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < cols; c++) {
        if (!grid[r]?.[c]) emptyCells++;
      }
    }
    return emptyCells;
  }

  const minCandidate = Math.max(8, baseLimit - 5);
  const maxCandidate = Math.min(total - 1, baseLimit + 6);

  let bestCount = Math.min(baseLimit, total);
  let bestScore = Infinity;

  for (let n = minCandidate; n <= maxCandidate; n++) {
    const empty = scoreCount(n);
    // Priorizar 0 huecos (rectángulo perfecto) y cercanía a baseLimit
    const penalty = empty * 100 + Math.abs(n - baseLimit);
    if (penalty < bestScore) {
      bestScore = penalty;
      bestCount = n;
    }
  }

  return bestCount;
}

/**
 * Determina si una fotografía pertenece a un filtro de categoría o etapa.
 * @param {Record<string, any>} item
 * @param {string} categoryId
 * @returns {boolean}
 */
export function matchesGalleryFilter(item, categoryId) {
  if (categoryId === 'todos') return true;
  return item.category === categoryId || Boolean(item.tags && item.tags.includes(categoryId));
}

/**
 * Construye el descriptor de miniatura del selector interactivo del Hero.
 * @param {Record<string, any>} slide
 * @param {number} index
 */
export function buildHeroThumbVNode(slide, index) {
  const asset = resolveImageAsset(slide.file);
  const isActive = index === 0;

  return h(
    'button',
    {
      type: 'button',
      className: `hero-thumb${isActive ? ' is-active' : ''}`,
      'aria-pressed': String(isActive),
      dataset: {
        heroSrc: asset.src,
        heroSrcset: asset.srcset,
        heroWidth: asset.width,
        heroHeight: asset.height,
        heroCaption: slide.caption,
        heroAlt: slide.heroAlt,
      },
      'aria-label': `Ver fotografía: ${slide.caption}`,
    },
    [
      h('img', {
        src: asset.thumb,
        width: asset.thumbWidth,
        height: asset.thumbHeight,
        alt: slide.thumbAlt,
        decoding: 'async',
      }),
    ]
  );
}

/**
 * Construye el descriptor de tarjeta de servicio comercial.
 * @param {Record<string, any>} service
 */
export function buildServiceCardVNode(service) {
  const asset = resolveImageAsset(service.image);
  const whatsappMsg = `Hola, encontré ${SITE_CONFIG.businessName} en su página web y me gustaría solicitar información sobre un trabajo de ${service.title.toLowerCase()}.`;
  const waLink = buildWhatsAppLink(whatsappMsg);

  const directActionNode =
    waLink.isConfigured && waLink.url
      ? h(
          'a',
          {
            href: waLink.url,
            target: '_blank',
            rel: 'noopener noreferrer',
            className: 'service-wa-direct js-whatsapp-cta',
            'aria-label': `Consultar por ${service.title} directo en WhatsApp`,
            dataset: { waMessage: whatsappMsg },
          },
          [h('span', { text: 'WhatsApp directo' })]
        )
      : h(
          'button',
          {
            type: 'button',
            className: 'service-wa-direct js-service-wa-direct',
            'aria-label': `Consultar por ${service.title} directo en WhatsApp`,
            dataset: { waMessage: whatsappMsg },
          },
          [h('span', { text: 'WhatsApp directo' })]
        );

  return h(
    'article',
    {
      className: 'service-card reveal',
      dataset: { serviceId: service.id },
    },
    [
      h('div', { className: 'service-media' }, [
        h('img', {
          src: asset.thumb,
          srcset: asset.srcset,
          sizes: '(min-width: 1080px) 420px, (min-width: 680px) 46vw, 92vw',
          width: asset.thumbWidth,
          height: asset.thumbHeight,
          alt: service.imageAlt,
          loading: 'lazy',
          decoding: 'async',
        }),
        h('span', {
          className: 'service-num',
          'aria-hidden': 'true',
          text: service.number,
        }),
        service.badge
          ? h('span', {
              className: 'service-badge',
              text: service.badge,
            })
          : null,
      ]),
      h('div', { className: 'service-body' }, [
        h('h3', { className: 'service-title', text: service.title }),
        h('p', { className: 'service-desc', text: service.description }),
        h('div', { className: 'service-footer' }, [
          h(
            'a',
            {
              href: '#contacto',
              className: 'service-action js-service-quote',
              dataset: { serviceId: service.id },
            },
            [
              h('span', { text: 'Solicitar cotización' }),
              h('span', { 'aria-hidden': 'true', text: '→' }),
            ]
          ),
          directActionNode,
        ]),
      ]),
    ]
  );
}

/**
 * Construye el descriptor de tarjeta comparadora de Antes y Después.
 * @param {Record<string, any>} pair
 * @param {number} [index=0]
 */
export function buildBeforeAfterCardVNode(pair, index = 0) {
  const isInitiallyCollapsed = index >= BA_INITIAL_LIMIT;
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
    styleProps: pair.after.focusPos ? { '--focus-pos': pair.after.focusPos } : undefined,
  };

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
    styleProps: pair.before.focusPos ? { '--focus-pos': pair.before.focusPos } : undefined,
  };

  return h(
    'article',
    {
      className: `ba-card reveal${isInitiallyCollapsed ? ' is-extra' : ''}`,
      hidden: isInitiallyCollapsed,
    },
    [
    h(
      'div',
      {
        className: 'ba-slider',
        dataset: { baSlider: '' },
        styleProps: { '--pos': '50%' },
      },
      [
        h('div', { className: 'ba-after-layer' }, [h('img', afterImgProps)]),
        h('div', { className: 'ba-before-layer' }, [h('img', beforeImgProps)]),
        h('span', { className: 'ba-badge ba-badge-before', text: 'ANTES' }),
        h('span', { className: 'ba-badge ba-badge-after', text: 'DESPUÉS' }),
        h('div', { className: 'ba-divider', 'aria-hidden': 'true' }, [
          h('div', { className: 'ba-handle' }, [
            svg(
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
        h('input', {
          type: 'range',
          min: 2,
          max: 98,
          value: 50,
          className: 'ba-range',
          'aria-label': `Comparar antes y después: ${pair.areaLabel}`,
        }),
      ]
    ),
    h('div', { className: 'ba-info' }, [
      h('span', { className: 'ba-category', text: pair.category }),
      h('h3', { className: 'ba-card-title', text: pair.areaLabel }),
      h('p', { className: 'ba-card-desc', text: pair.description }),
    ]),
    ]
  );
}

/**
 * Construye la lista de descriptores de botones de filtro de galería.
 * @param {string} [activeCategory='todos']
 */
export function buildGalleryFilterVNodes(activeCategory = 'todos') {
  const getCount = (categoryId) =>
    GALLERY_ITEMS.filter((item) => matchesGalleryFilter(item, categoryId)).length;

  return GALLERY_CATEGORIES.filter((cat) => {
    const count = getCount(cat.id);
    return !(cat.hideIfEmpty && count === 0);
  }).map((cat) => {
    const count = getCount(cat.id);
    const isActive = cat.id === activeCategory;
    return h(
      'button',
      {
        type: 'button',
        'aria-pressed': String(isActive),
        className: `filter-btn${isActive ? ' is-active' : ''}`,
        dataset: { filter: cat.id },
      },
      [
        cat.label,
        ' ',
        h('span', {
          className: 'filter-count',
          text: `(${count})`,
        }),
      ]
    );
  });
}

/**
 * Construye el descriptor de ítem fotográfico de la galería.
 * @param {Record<string, any>} item
 */
export function buildGalleryItemVNode(item) {
  const aspectClass =
    item.aspect === 'portrait'
      ? ' is-portrait'
      : item.aspect === 'wide'
      ? ' is-wide'
      : '';

  const stageLabel = STAGE_DEFINITIONS[item.stage]?.label || '';
  const catLabel = CATEGORY_DEFINITIONS[item.category]?.label || 'Remodelación';
  const sizes =
    item.aspect === 'wide'
      ? '(min-width: 1120px) 620px, (min-width: 768px) 64vw, 94vw'
      : '(min-width: 1120px) 305px, (min-width: 768px) 32vw, 46vw';

  return h(
    'button',
    {
      type: 'button',
      className: `gallery-item${aspectClass}`,
      dataset: { projectId: item.id },
      'aria-label': `Ampliar fotografía: ${item.title} (${catLabel})`,
    },
    [
      h('img', {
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
        ? h('span', {
            className: `gallery-stage-pill is-${item.stage}`,
            text: stageLabel,
          })
        : null,
      h('span', { className: 'gallery-item-overlay' }, [
        h('span', { className: 'gallery-item-cat', text: catLabel }),
        h('span', { className: 'gallery-item-title', text: item.title }),
      ]),
    ]
  );
}

/**
 * Construye el descriptor de tarjeta de recorrido en video.
 * @param {Record<string, any>} vid
 */
export function buildVideoCardVNode(vid) {
  return h('article', { className: 'video-card' }, [
    h('div', { className: 'video-player-wrap' }, [
      h(
        'video',
        {
          controls: true,
          preload: 'none',
          playsinline: true,
          poster: vid.poster,
          'aria-label': vid.title,
        },
        [
          h('source', { src: vid.src, type: 'video/mp4' }),
          'Su navegador no soporta reproducción de video HTML5.',
        ]
      ),
    ]),
    h('div', { className: 'video-meta' }, [
      h('h4', { text: vid.title }),
      h('p', { text: vid.subtitle }),
    ]),
  ]);
}

/**
 * Construye la lista de descriptores `<option>` para el selector de tipo de trabajo.
 */
export function buildWorkTypeOptionVNodes() {
  const placeholder = h('option', {
    value: '',
    disabled: true,
    selected: true,
    text: 'Seleccione un servicio',
  });

  const options = getWorkTypeOptions().map((opt) =>
    h('option', {
      value: opt.label,
      dataset: { serviceId: opt.id },
      text: opt.label,
    })
  );

  return [placeholder, ...options];
}
