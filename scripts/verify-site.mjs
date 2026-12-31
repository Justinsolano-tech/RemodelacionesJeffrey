import fs from 'node:fs';
import path from 'node:path';
import { SITE_CONFIG, buildWhatsAppLink, getWorkTypeOptions } from '../src/data/config.js';
import { IMAGE_DIMENSIONS } from '../src/data/mediaMeta.js';
import {
  BEFORE_AFTER_PAIRS,
  GALLERY_ITEMS,
  PROJECT_VIDEOS,
} from '../src/data/projects.js';
import { renderRobotsTxt, renderSitemapXml } from '../src/prerender/renderStaticSections.js';
import { isSafeAttributeUrl, sanitizePlainText } from '../src/utils/dom.js';
import {
  GALLERY_INITIAL_LIMIT,
  buildBeforeAfterCardVNode,
  buildGalleryFilterVNodes,
  buildGalleryItemVNode,
  buildHeroThumbVNode,
  buildServiceCardVNode,
  buildVideoCardVNode,
  buildWorkTypeOptionVNodes,
  computeBalancedGalleryLimit,
} from '../src/utils/templates.js';
import { vnodeToHtml } from '../src/utils/vnode.js';
import { readImageDimensions } from './sync-media.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const DIST_DIR = path.join(ROOT, 'dist');

const errors = [];

function assert(condition, msg) {
  if (!condition) errors.push(msg);
}

function assertPublicFileExists(relPath, label) {
  const cleanRel = relPath.replace(/^\//, '');
  const fullPath = path.join(PUBLIC_DIR, cleanRel);
  assert(fs.existsSync(fullPath), `[FALTANTE] ${label}: no existe ${relPath}`);
  return fullPath;
}

// 1. Validar que todas las imágenes referenciadas existan en original, thumb y coincidan con cabeceras binarias en mediaMeta
const referencedFiles = new Set([
  ...SITE_CONFIG.services.map((s) => s.image),
  ...SITE_CONFIG.heroSlides.map((s) => s.file),
  ...GALLERY_ITEMS.map((g) => g.file),
  ...BEFORE_AFTER_PAIRS.flatMap((p) => [p.before.file, p.after.file]),
]);

for (const file of referencedFiles) {
  const meta = IMAGE_DIMENSIONS[file];
  assert(Boolean(meta), `[DIMENSIONES] ${file} no está registrado en src/data/mediaMeta.js`);
  const origAbs = assertPublicFileExists(`${SITE_CONFIG.paths.originals}/${file}`, `Original ${file}`);
  const thumbAbs = assertPublicFileExists(`${SITE_CONFIG.paths.thumbnails}/${file}`, `Miniatura ${file}`);

  if (meta && fs.existsSync(origAbs) && fs.existsSync(thumbAbs)) {
    const actualOrig = readImageDimensions(origAbs);
    const actualThumb = readImageDimensions(thumbAbs);
    assert(
      actualOrig.w === meta.orig.w && actualOrig.h === meta.orig.h,
      `[DIMENSIONES] ${file} orig (${actualOrig.w}x${actualOrig.h}) no coincide con mediaMeta (${meta.orig.w}x${meta.orig.h})`
    );
    assert(
      actualThumb.w === meta.thumb.w && actualThumb.h === meta.thumb.h,
      `[DIMENSIONES] ${file} thumb (${actualThumb.w}x${actualThumb.h}) no coincide con mediaMeta (${meta.thumb.w}x${meta.thumb.h})`
    );
  }
}

// 2. Validar videos y sus posters
for (const vid of PROJECT_VIDEOS) {
  assertPublicFileExists(vid.src, `Video ${vid.id}`);
  assertPublicFileExists(vid.poster, `Poster ${vid.id}`);
}

// 3. Validar coherencia de teléfono, opciones del formulario y utilidades de seguridad
if (SITE_CONFIG.WHATSAPP_NUMBER) {
  assert(
    SITE_CONFIG.phoneE164 === `+${SITE_CONFIG.WHATSAPP_NUMBER}`,
    '[CONFIG] phoneE164 no coincide con WHATSAPP_NUMBER'
  );
  assert(
    SITE_CONFIG.phoneHref === `tel:+${SITE_CONFIG.WHATSAPP_NUMBER}`,
    '[CONFIG] phoneHref no coincide con WHATSAPP_NUMBER'
  );
  assert(
    SITE_CONFIG.phoneDisplay.replace(/[^\d]/g, '') === SITE_CONFIG.WHATSAPP_NUMBER,
    '[CONFIG] phoneDisplay contiene dígitos distintos a WHATSAPP_NUMBER'
  );
}
const workOptions = getWorkTypeOptions();
assert(
  workOptions.length === SITE_CONFIG.services.length + SITE_CONFIG.extraWorkTypeOptions.length,
  '[CONFIG] Desajuste en cantidad de opciones de tipo de trabajo'
);
assert(!isSafeAttributeUrl('javascript:alert(1)'), '[SEGURIDAD] isSafeAttributeUrl permitió javascript:');
assert(!isSafeAttributeUrl('data:text/html,<script>alert(1)</script>'), '[SEGURIDAD] isSafeAttributeUrl permitió data:text/html');
assert(!isSafeAttributeUrl('//evil.example.com'), '[SEGURIDAD] isSafeAttributeUrl permitió URL protocol-relative');
assert(
  isSafeAttributeUrl('/images/Trabajos/remodelaciones/remodelaciones-05-cielorraso-decorativo-acabado-madera.jpg'),
  '[SEGURIDAD] isSafeAttributeUrl bloqueó ruta local válida'
);
assert(isSafeAttributeUrl(`https://wa.me/${SITE_CONFIG.WHATSAPP_NUMBER}`), '[SEGURIDAD] isSafeAttributeUrl bloqueó https:// válido');
assert(isSafeAttributeUrl(SITE_CONFIG.phoneHref), '[SEGURIDAD] isSafeAttributeUrl bloqueó tel: válido');
assert(
  sanitizePlainText('  Andrés\u202E\u0007   Pérez  ') === 'Andrés Pérez',
  '[SEGURIDAD] sanitizePlainText no limpió controles invisibles correctamente'
);

// 4. Validar que ningún componente de cliente reintroduzca innerHTML o plantillas duplicadas
const clientComponentFiles = [
  'src/components/services.js',
  'src/components/beforeAfter.js',
  'src/components/gallery.js',
  'src/components/navigation.js',
  'src/components/whatsapp.js',
];
for (const rel of clientComponentFiles) {
  const srcCode = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  assert(!/\binnerHTML\b/.test(srcCode), `[SEGURIDAD] Uso prohibido de innerHTML detectado en ${rel}`);
  assert(
    srcCode.includes("from '../utils/templates.js'"),
    `[ARQUITECTURA] ${rel} debe consumir las plantillas compartidas de src/utils/templates.js`
  );
}

// 5. Validar sincronización de robots.txt y sitemap.xml con SITE_CONFIG
const robotsContent = fs.readFileSync(path.join(PUBLIC_DIR, 'robots.txt'), 'utf8');
const sitemapContent = fs.readFileSync(path.join(PUBLIC_DIR, 'sitemap.xml'), 'utf8');
assert(
  robotsContent.trim() === renderRobotsTxt().trim(),
  '[SEO] public/robots.txt no está sincronizado con SITE_CONFIG.siteUrl'
);
assert(
  sitemapContent.trim() === renderSitemapXml().trim(),
  '[SEO] public/sitemap.xml no está sincronizado con SITE_CONFIG.siteUrl'
);

// 6. Validar salida compilada en dist/ (index.html, 404.html, _headers, robots.txt, sitemap.xml) y paridad SSR/Cliente
const distIndex = path.join(DIST_DIR, 'index.html');
const dist404 = path.join(DIST_DIR, '404.html');
const distHeaders = path.join(DIST_DIR, '_headers');

if (fs.existsSync(distIndex)) {
  const html = fs.readFileSync(distIndex, 'utf8');
  const html404 = fs.existsSync(dist404) ? fs.readFileSync(dist404, 'utf8') : '';
  const headers = fs.existsSync(distHeaders) ? fs.readFileSync(distHeaders, 'utf8') : '';
  const baseUrl = SITE_CONFIG.siteUrl.replace(/\/+$/, '');
  const expectedDefaultWa = buildWhatsAppLink(SITE_CONFIG.defaultWhatsAppMessage);

  const count = (re) => (html.match(re) || []).length;

  assert(!html.includes('<!-- SSR:'), '[BUILD] Quedaron marcadores <!-- SSR:... --> sin reemplazar en dist/index.html');
  assert(!/__[A-Z0-9_]+__/.test(html), '[BUILD] Quedaron tokens __SITE_*__ sin reemplazar en dist/index.html');
  assert(!/__[A-Z0-9_]+__/.test(html404), '[BUILD] Quedaron tokens __*__ sin reemplazar en dist/404.html');

  // Validar que index.html y 404.html estén sincronizados con SITE_CONFIG
  assert(
    html.includes(`<link rel="canonical" href="${baseUrl}/" />`),
    '[SEO] canonical en dist/index.html no coincide con SITE_CONFIG.siteUrl'
  );
  assert(
    html.includes(`"telephone": "${SITE_CONFIG.phoneE164}"`),
    '[SEO] telephone en JSON-LD de dist/index.html no coincide con SITE_CONFIG.phoneE164'
  );
  assert(
    html.includes(`href="${SITE_CONFIG.phoneHref}"`) && html.includes(SITE_CONFIG.phoneDisplay),
    '[CONTACTO] enlaces tel: o phoneDisplay en dist/index.html no coinciden con SITE_CONFIG'
  );
  assert(Boolean(html404), '[BUILD] dist/404.html no fue generado');
  if (expectedDefaultWa.isConfigured && expectedDefaultWa.url) {
    assert(
      html404.includes(`href="${expectedDefaultWa.url}"`),
      '[BUILD] El enlace de WhatsApp en dist/404.html no coincide con SITE_CONFIG'
    );
  }

  // Validar paridad exacta entre los VNodes compartidos (usados en cliente) y el HTML compilado en SSR
  const sampleChecks = [
    ['Hero Thumb 0', vnodeToHtml(buildHeroThumbVNode(SITE_CONFIG.heroSlides[0], 0))],
    ['Service Card 0', vnodeToHtml(buildServiceCardVNode(SITE_CONFIG.services[0]))],
    ['Before/After Card 0', vnodeToHtml(buildBeforeAfterCardVNode(BEFORE_AFTER_PAIRS[0]))],
    ['Gallery Filter 0', vnodeToHtml(buildGalleryFilterVNodes('todos')[0])],
    ['Gallery Item 0', vnodeToHtml(buildGalleryItemVNode(GALLERY_ITEMS[0]))],
    ['Video Card 0', vnodeToHtml(buildVideoCardVNode(PROJECT_VIDEOS[0]))],
    ['WorkType Option 1', vnodeToHtml(buildWorkTypeOptionVNodes()[1])],
  ];
  for (const [label, expectedFragment] of sampleChecks) {
    assert(
      html.includes(expectedFragment),
      `[PARIDAD SSR/CLIENTE] El fragmento generado por la plantilla compartida (${label}) no coincide en dist/index.html`
    );
  }

  const expectedInitialGalleryCount = computeBalancedGalleryLimit(GALLERY_ITEMS, {
    cols: 4,
    portraitSpansTwoRows: true,
    baseLimit: GALLERY_INITIAL_LIMIT,
  });

  assert(count(/class="service-card\b/g) === SITE_CONFIG.services.length, '[BUILD] dist/index.html no contiene todas las tarjetas .service-card');
  assert(count(/data-ba-slider/g) === BEFORE_AFTER_PAIRS.length, '[BUILD] dist/index.html no contiene todos los comparadores Antes/Después');
  assert(
    count(/class="gallery-item(?:\s|")/g) === expectedInitialGalleryCount,
    `[BUILD] dist/index.html no contiene las ${expectedInitialGalleryCount} fotos iniciales equilibradas de galería`
  );
  assert(count(/class="filter-btn(?:\s|")/g) === 6, '[BUILD] dist/index.html no contiene los 6 botones de filtro activos');
  assert(count(/class="video-card(?:\s|")/g) === PROJECT_VIDEOS.length, '[BUILD] dist/index.html no contiene todas las tarjetas de video');
  assert(count(/<video[^>]*preload="none"/g) === PROJECT_VIDEOS.length, '[BUILD] Todos los videos deben tener preload="none"');
  assert(count(/<dialog\s+class="/g) === 2, '[BUILD] dist/index.html debe incluir los 2 elementos <dialog> nativos');
  assert(
    count(new RegExp(`href="https://wa\\.me/${SITE_CONFIG.WHATSAPP_NUMBER}\\?text=`, 'g')) >= 10,
    '[BUILD] Faltan enlaces directos wa.me en HTML estático'
  );
  assert(
    count(new RegExp(`href="${SITE_CONFIG.phoneHref.replace('+', '\\+')}"`, 'g')) >= 2,
    '[BUILD] Faltan enlaces directos tel: en HTML estático'
  );
  assert(headers.includes('Content-Security-Policy') && headers.includes('Cross-Origin-Opener-Policy'), '[BUILD] dist/_headers incompleto');

  // Validar que el orden de navegación coincida con el orden de <section id="...">
  const navOrder = [...html.matchAll(/href="#([^"]+)"\s+class="nav-link/g)].map((m) => m[1]);
  const secOrder = [...html.matchAll(/<section[^>]*\sid="([^"]+)"/g)].map((m) => m[1]);
  assert(
    JSON.stringify(navOrder) === JSON.stringify(secOrder),
    `[ESTRUCTURA] El orden del menú (${navOrder.join(',')}) no coincide con las secciones (${secOrder.join(',')})`
  );

  // Validar todas las rutas locales referenciadas en dist/index.html y dist/404.html
  const urls = new Set();
  for (const doc of [html, html404]) {
    for (const m of doc.matchAll(/(?:src|href|poster)="(\/[^"]+)"/g)) {
      if (m[1] !== '/') urls.add(m[1]);
    }
    for (const m of doc.matchAll(/(?:srcset|imagesrcset)="([^"]+)"/g)) {
      m[1].split(',').forEach((part) => {
        const u = part.trim().split(/\s+/)[0];
        if (u.startsWith('/')) urls.add(u);
      });
    }
  }

  for (const u of urls) {
    assert(fs.existsSync(path.join(DIST_DIR, u)), `[RUTA ROTA EN DIST] No existe dist${u}`);
  }

  console.log(
    `[OK] HTML estático y paridad SSR/Cliente validados: orden (${secOrder.join(' -> ')}), ${SITE_CONFIG.services.length} servicios, ${BEFORE_AFTER_PAIRS.length} comparadores, ${expectedInitialGalleryCount}/${GALLERY_ITEMS.length} fotos, ${PROJECT_VIDEOS.length} videos, 404.html sincronizado con SITE_CONFIG y ${urls.size} rutas en dist/ verificadas.`
  );
}

if (errors.length > 0) {
  console.error('Falló la verificación de integridad:\n' + errors.join('\n'));
  process.exit(1);
}

console.log(
  `[OK] Catálogo fuente y cabeceras binarias validados: ${referencedFiles.size} imágenes (original + miniatura + dimensiones) y ${PROJECT_VIDEOS.length} videos.`
);
