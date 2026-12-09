import {
  CATEGORY_DEFINITIONS,
  SITE_CONFIG,
  STAGE_DEFINITIONS,
  buildContextualWhatsAppMessage,
  buildWhatsAppLink,
  getWorkTypeOptions,
  resolveImageAsset,
} from '../data/config.js';
import {
  BEFORE_AFTER_PAIRS,
  GALLERY_CATEGORIES,
  GALLERY_ITEMS,
  PROJECT_VIDEOS,
} from '../data/projects.js';

const GALLERY_INITIAL_LIMIT = 18;

/**
 * Escapa texto plano y valores de atributo HTML de forma segura durante el build.
 * @param {unknown} value
 * @returns {string}
 */
export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderHeroThumbsHtml() {
  return SITE_CONFIG.heroSlides
    .map((slide, idx) => {
      const asset = resolveImageAsset(slide.file);
      const isActive = idx === 0;
      return `<button type="button" class="hero-thumb${isActive ? ' is-active' : ''}" aria-pressed="${isActive}" data-hero-src="${escapeHtml(asset.src)}" data-hero-srcset="${escapeHtml(asset.srcset)}" data-hero-width="${asset.width}" data-hero-height="${asset.height}" data-hero-caption="${escapeHtml(slide.caption)}" data-hero-alt="${escapeHtml(slide.heroAlt)}" aria-label="${escapeHtml(`Ver fotografía: ${slide.caption}`)}">
              <img src="${escapeHtml(asset.thumb)}" width="${asset.thumbWidth}" height="${asset.thumbHeight}" alt="${escapeHtml(slide.thumbAlt)}" decoding="async" />
            </button>`;
    })
    .join('\n            ');
}

export function renderServicesHtml() {
  return SITE_CONFIG.services
    .map((service) => {
      const asset = resolveImageAsset(service.image);
      const whatsappMsg = `Hola, encontré Remodelaciones Jeffrey en su página web y me gustaría solicitar información sobre un trabajo de ${service.title.toLowerCase()}.`;
      const waLink = buildWhatsAppLink(whatsappMsg);
      const badgeHtml = service.badge
        ? `\n              <span class="service-badge">${escapeHtml(service.badge)}</span>`
        : '';

      const directActionHtml =
        waLink.isConfigured && waLink.url
          ? `<a href="${escapeHtml(waLink.url)}" target="_blank" rel="noopener noreferrer" class="service-wa-direct js-whatsapp-cta" aria-label="${escapeHtml(`Consultar por ${service.title} directo en WhatsApp`)}" data-wa-message="${escapeHtml(whatsappMsg)}"><span>WhatsApp directo</span></a>`
          : `<button type="button" class="service-wa-direct js-service-wa-direct" aria-label="${escapeHtml(`Consultar por ${service.title} directo en WhatsApp`)}" data-wa-message="${escapeHtml(whatsappMsg)}"><span>WhatsApp directo</span></button>`;

      return `<article class="service-card reveal" data-service-id="${escapeHtml(service.id)}">
            <div class="service-media">
              <img src="${escapeHtml(asset.thumb)}" srcset="${escapeHtml(asset.srcset)}" sizes="(min-width: 1080px) 420px, (min-width: 680px) 46vw, 92vw" width="${asset.thumbWidth}" height="${asset.thumbHeight}" alt="${escapeHtml(service.imageAlt)}" loading="lazy" decoding="async" />
              <span class="service-num" aria-hidden="true">${escapeHtml(service.number)}</span>${badgeHtml}
            </div>
            <div class="service-body">
              <h3 class="service-title">${escapeHtml(service.title)}</h3>
              <p class="service-desc">${escapeHtml(service.description)}</p>
              <div class="service-footer">
                <a href="#contacto" class="service-action js-service-quote" data-service-id="${escapeHtml(service.id)}"><span>Solicitar cotización</span><span aria-hidden="true">→</span></a>
                ${directActionHtml}
              </div>
            </div>
          </article>`;
    })
    .join('\n          ');
}

export function renderBeforeAfterHtml() {
  return BEFORE_AFTER_PAIRS.map((pair) => {
    const afterStyle = pair.after.focusPos
      ? ` style="--focus-pos: ${escapeHtml(pair.after.focusPos)};"`
      : '';
    const beforeStyle = pair.before.focusPos
      ? ` style="--focus-pos: ${escapeHtml(pair.before.focusPos)};"`
      : '';

    return `<article class="ba-card reveal">
            <div class="ba-slider" data-ba-slider="" style="--pos: 50%;">
              <div class="ba-after-layer">
                <img src="${escapeHtml(pair.after.thumb)}" srcset="${escapeHtml(pair.after.srcset)}" sizes="(min-width: 920px) 580px, 92vw" width="${pair.after.width}" height="${pair.after.height}" alt="${escapeHtml(pair.after.alt)}" class="ba-img" loading="lazy" decoding="async"${afterStyle} />
              </div>
              <div class="ba-before-layer">
                <img src="${escapeHtml(pair.before.thumb)}" srcset="${escapeHtml(pair.before.srcset)}" sizes="(min-width: 920px) 580px, 92vw" width="${pair.before.width}" height="${pair.before.height}" alt="${escapeHtml(pair.before.alt)}" class="ba-img" loading="lazy" decoding="async"${beforeStyle} />
              </div>
              <span class="ba-badge ba-badge-before">ANTES</span>
              <span class="ba-badge ba-badge-after">DESPUÉS</span>
              <div class="ba-divider" aria-hidden="true">
                <div class="ba-handle">
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 9l-4 3 4 3M16 9l4 3-4 3"></path></svg>
                </div>
              </div>
              <input type="range" min="2" max="98" value="50" class="ba-range" aria-label="${escapeHtml(`Comparar antes y después: ${pair.areaLabel}`)}" />
            </div>
            <div class="ba-info">
              <span class="ba-category">${escapeHtml(pair.category)}</span>
              <h3 class="ba-card-title">${escapeHtml(pair.areaLabel)}</h3>
              <p class="ba-card-desc">${escapeHtml(pair.description)}</p>
            </div>
          </article>`;
  }).join('\n          ');
}

function matchesGalleryFilter(item, categoryId) {
  if (categoryId === 'todos') return true;
  return item.category === categoryId || (item.tags && item.tags.includes(categoryId));
}

export function renderGalleryFiltersHtml() {
  return GALLERY_CATEGORIES.filter((cat) => {
    const count = GALLERY_ITEMS.filter((item) => matchesGalleryFilter(item, cat.id)).length;
    return !(cat.hideIfEmpty && count === 0);
  })
    .map((cat) => {
      const count = GALLERY_ITEMS.filter((item) => matchesGalleryFilter(item, cat.id)).length;
      const isActive = cat.id === 'todos';
      return `<button type="button" aria-pressed="${isActive}" class="filter-btn${isActive ? ' is-active' : ''}" data-filter="${escapeHtml(cat.id)}">${escapeHtml(cat.label)} <span class="filter-count">(${count})</span></button>`;
    })
    .join('\n            ');
}

export function renderGalleryInitialGridHtml() {
  const visibleItems = GALLERY_ITEMS.slice(0, GALLERY_INITIAL_LIMIT);
  return visibleItems
    .map((item) => {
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
      const stageHtml = stageLabel
        ? `\n              <span class="gallery-stage-pill is-${escapeHtml(item.stage)}">${escapeHtml(stageLabel)}</span>`
        : '';

      return `<button type="button" class="gallery-item${aspectClass}" data-project-id="${escapeHtml(item.id)}" aria-label="${escapeHtml(`Ampliar fotografía: ${item.title} (${catLabel})`)}">
              <img src="${escapeHtml(item.thumb)}" srcset="${escapeHtml(item.srcset)}" sizes="${escapeHtml(sizes)}" width="${item.thumbWidth}" height="${item.thumbHeight}" alt="${escapeHtml(item.alt)}" loading="lazy" decoding="async" />${stageHtml}
              <span class="gallery-item-overlay">
                <span class="gallery-item-cat">${escapeHtml(catLabel)}</span>
                <span class="gallery-item-title">${escapeHtml(item.title)}</span>
              </span>
            </button>`;
    })
    .join('\n          ');
}

export function renderGalleryCounterText() {
  const shown = Math.min(GALLERY_INITIAL_LIMIT, GALLERY_ITEMS.length);
  return `Mostrando ${shown} de ${GALLERY_ITEMS.length} fotografías reales`;
}

export function renderGalleryLoadMoreText() {
  const remaining = Math.max(0, GALLERY_ITEMS.length - GALLERY_INITIAL_LIMIT);
  return remaining > 0
    ? `Ver las ${remaining} fotografías restantes`
    : 'Mostrar todas las fotografías';
}

export function renderVideosHtml() {
  return PROJECT_VIDEOS.map(
    (vid) => `<article class="video-card">
              <div class="video-player-wrap">
                <video controls preload="none" playsinline poster="${escapeHtml(vid.poster)}" aria-label="${escapeHtml(vid.title)}">
                  <source src="${escapeHtml(vid.src)}" type="video/mp4" />
                  Su navegador no soporta reproducción de video HTML5.
                </video>
              </div>
              <div class="video-meta">
                <h4>${escapeHtml(vid.title)}</h4>
                <p>${escapeHtml(vid.subtitle)}</p>
              </div>
            </article>`
  ).join('\n            ');
}

export function renderWorkTypeOptionsHtml() {
  const placeholder = `<option value="" disabled selected>Seleccione un servicio</option>`;
  const options = getWorkTypeOptions().map(
    (opt) =>
      `<option value="${escapeHtml(opt.label)}" data-service-id="${escapeHtml(opt.id)}">${escapeHtml(opt.label)}</option>`
  );
  return [placeholder, ...options].join('\n                    ');
}

/**
 * Sustituye los marcadores `<!-- SSR:* -->` y hidrata los `href` de los enlaces
 * `.js-whatsapp-cta` en `index.html` para que el sitio funcione incluso sin JavaScript.
 *
 * @param {string} html
 * @returns {string}
 */
export function injectPrerenderedContent(html) {
  let out = html
    .replace('<!-- SSR:HERO_THUMBS -->', renderHeroThumbsHtml())
    .replace('<!-- SSR:SERVICES_GRID -->', renderServicesHtml())
    .replace('<!-- SSR:BA_GRID -->', renderBeforeAfterHtml())
    .replace('<!-- SSR:GALLERY_FILTERS -->', renderGalleryFiltersHtml())
    .replace('<!-- SSR:GALLERY_COUNTER -->', escapeHtml(renderGalleryCounterText()))
    .replace('<!-- SSR:GALLERY_GRID -->', renderGalleryInitialGridHtml())
    .replace('<!-- SSR:GALLERY_LOAD_MORE_LABEL -->', escapeHtml(renderGalleryLoadMoreText()))
    .replace('<!-- SSR:VIDEOS_GRID -->', renderVideosHtml())
    .replace('<!-- SSR:WORK_TYPE_OPTIONS -->', renderWorkTypeOptionsHtml())
    .replace('<!-- SSR:CURRENT_YEAR -->', String(new Date().getFullYear()));

  // Hidratar href estático de WhatsApp en los CTAs para resiliencia sin JS
  out = out.replace(
    /<a\s+([^>]*class="[^"]*js-whatsapp-cta[^"]*"[^>]*)>/g,
    (fullMatch, attrs) => {
      // Si ya fue renderizado con target="_blank" (como en tarjetas de servicio), conservar
      if (/href="https:\/\/wa\.me\//.test(attrs)) {
        return fullMatch;
      }
      const contextMatch = attrs.match(/data-wa-context="([^"]*)"/);
      const context = contextMatch ? contextMatch[1] : '';
      const { url, isConfigured } = buildWhatsAppLink(buildContextualWhatsAppMessage(context));
      if (!isConfigured || !url) {
        return fullMatch;
      }
      const updatedAttrs = attrs.replace(
        /href="#contacto"/,
        `href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer"`
      );
      return `<a ${updatedAttrs}>`;
    }
  );

  return out;
}
