import {
  SITE_CONFIG,
  buildContextualWhatsAppMessage,
  buildWhatsAppLink,
} from '../data/config.js';
import {
  BEFORE_AFTER_PAIRS,
  GALLERY_ITEMS,
  PROJECT_VIDEOS,
} from '../data/projects.js';
import {
  BA_INITIAL_LIMIT,
  GALLERY_INITIAL_LIMIT,
  buildBeforeAfterCardVNode,
  buildGalleryFilterVNodes,
  buildGalleryItemVNode,
  buildHeroThumbVNode,
  buildServiceCardVNode,
  buildVideoCardVNode,
  buildWorkTypeOptionVNodes,
  computeBalancedGalleryLimit,
} from '../utils/templates.js';
import { escapeHtml, vnodeToHtml } from '../utils/vnode.js';

export { escapeHtml };

export function renderHeroThumbsHtml() {
  return SITE_CONFIG.heroSlides
    .map((slide, idx) => vnodeToHtml(buildHeroThumbVNode(slide, idx)))
    .join('\n            ');
}

export function renderServicesHtml() {
  return SITE_CONFIG.services
    .map((service) => vnodeToHtml(buildServiceCardVNode(service)))
    .join('\n          ');
}

export function renderBeforeAfterHtml() {
  return BEFORE_AFTER_PAIRS.map((pair, idx) =>
    vnodeToHtml(buildBeforeAfterCardVNode(pair, idx))
  ).join('\n          ');
}

export function renderBeforeAfterLoadMoreText() {
  const remaining = Math.max(0, BEFORE_AFTER_PAIRS.length - BA_INITIAL_LIMIT);
  return remaining > 0
    ? `Ver ${remaining} transformaciones adicionales`
    : 'Mostrar todas las transformaciones';
}

export function renderGalleryFiltersHtml() {
  return buildGalleryFilterVNodes('todos')
    .map((vnode) => vnodeToHtml(vnode))
    .join('\n            ');
}

function getSsrInitialGalleryCount() {
  return computeBalancedGalleryLimit(GALLERY_ITEMS, {
    cols: 4,
    portraitSpansTwoRows: true,
    baseLimit: GALLERY_INITIAL_LIMIT,
  });
}

export function renderGalleryInitialGridHtml() {
  const initialCount = getSsrInitialGalleryCount();
  return GALLERY_ITEMS.slice(0, initialCount)
    .map((item) => vnodeToHtml(buildGalleryItemVNode(item)))
    .join('\n          ');
}

export function renderGalleryCounterText() {
  const shown = getSsrInitialGalleryCount();
  return `Mostrando ${shown} de ${GALLERY_ITEMS.length} fotografías reales`;
}

export function renderGalleryLoadMoreText() {
  const remaining = Math.max(0, GALLERY_ITEMS.length - getSsrInitialGalleryCount());
  return remaining > 0
    ? `Ver las ${remaining} fotografías restantes`
    : 'Mostrar todas las fotografías';
}

export function renderVideosHtml() {
  return PROJECT_VIDEOS.map((vid) => vnodeToHtml(buildVideoCardVNode(vid))).join(
    '\n            '
  );
}

export function renderWorkTypeOptionsHtml() {
  return buildWorkTypeOptionVNodes()
    .map((vnode) => vnodeToHtml(vnode))
    .join('\n                    ');
}

/**
 * Genera el contenido estático de `robots.txt` sincronizado con `SITE_CONFIG.siteUrl`.
 * @returns {string}
 */
export function renderRobotsTxt() {
  const baseUrl = SITE_CONFIG.siteUrl.replace(/\/+$/, '');
  return `User-agent: *\nAllow: /\n\nSitemap: ${baseUrl}/sitemap.xml`;
}

/**
 * Genera el contenido estático de `sitemap.xml` sincronizado con `SITE_CONFIG.siteUrl`.
 * @returns {string}
 */
export function renderSitemapXml() {
  const baseUrl = SITE_CONFIG.siteUrl.replace(/\/+$/, '');
  const lastMod = SITE_CONFIG.sitemapLastMod || new Date().toISOString().slice(0, 10);
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    '  <url>',
    `    <loc>${escapeHtml(baseUrl)}/</loc>`,
    `    <lastmod>${escapeHtml(lastMod)}</lastmod>`,
    '    <changefreq>weekly</changefreq>',
    '    <priority>1.0</priority>',
    '  </url>',
    '</urlset>',
    '',
  ].join('\n');
}

/**
 * Sustituye tokens de negocio/dominio (`__SITE_*__`), marcadores de secciones
 * (`<!-- SSR:* -->`) y hidrata los enlaces `.js-whatsapp-cta` en `index.html` y `404.html`
 * a partir de `SITE_CONFIG` como única fuente de verdad.
 *
 * @param {string} html
 * @returns {string}
 */
export function injectPrerenderedContent(html) {
  const baseUrl = SITE_CONFIG.siteUrl.replace(/\/+$/, '');
  const defaultWa = buildWhatsAppLink(SITE_CONFIG.defaultWhatsAppMessage);
  const defaultWaHref = defaultWa.isConfigured && defaultWa.url ? defaultWa.url : '/#contacto';

  let out = html
    .replaceAll('__SITE_URL__', escapeHtml(baseUrl))
    .replaceAll('__PHONE_E164__', escapeHtml(SITE_CONFIG.phoneE164))
    .replaceAll('__PHONE_HREF__', escapeHtml(SITE_CONFIG.phoneHref))
    .replaceAll('__PHONE_DISPLAY__', escapeHtml(SITE_CONFIG.phoneDisplay))
    .replaceAll('__DEFAULT_WA_HREF__', escapeHtml(defaultWaHref))
    .replace('<!-- SSR:HERO_THUMBS -->', renderHeroThumbsHtml())
    .replace('<!-- SSR:SERVICES_GRID -->', renderServicesHtml())
    .replace('<!-- SSR:BA_GRID -->', renderBeforeAfterHtml())
    .replace('<!-- SSR:BA_LOAD_MORE_LABEL -->', escapeHtml(renderBeforeAfterLoadMoreText()))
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
        /href="\/?#contacto"/,
        `href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer"`
      );
      return `<a ${updatedAttrs}>`;
    }
  );

  return out;
}
