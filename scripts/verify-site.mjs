import fs from 'node:fs';
import path from 'node:path';
import { SITE_CONFIG, getWorkTypeOptions } from '../src/data/config.js';
import { IMAGE_DIMENSIONS } from '../src/data/mediaMeta.js';
import {
  BEFORE_AFTER_PAIRS,
  GALLERY_ITEMS,
  PROJECT_VIDEOS,
} from '../src/data/projects.js';
import { isSafeAttributeUrl, sanitizePlainText } from '../src/utils/dom.js';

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
}

// 1. Validar que todas las imágenes referenciadas existan en original, thumb y mediaMeta
const referencedFiles = new Set([
  ...SITE_CONFIG.services.map((s) => s.image),
  ...SITE_CONFIG.heroSlides.map((s) => s.file),
  ...GALLERY_ITEMS.map((g) => g.file),
  ...BEFORE_AFTER_PAIRS.flatMap((p) => [p.before.file, p.after.file]),
]);

for (const file of referencedFiles) {
  assert(Boolean(IMAGE_DIMENSIONS[file]), `[DIMENSIONES] ${file} no está registrado en src/data/mediaMeta.js`);
  assertPublicFileExists(`${SITE_CONFIG.paths.originals}/${file}`, `Original ${file}`);
  assertPublicFileExists(`${SITE_CONFIG.paths.thumbnails}/${file}`, `Miniatura ${file}`);
}

// 2. Validar videos y sus posters
for (const vid of PROJECT_VIDEOS) {
  assertPublicFileExists(vid.src, `Video ${vid.id}`);
  assertPublicFileExists(vid.poster, `Poster ${vid.id}`);
}

// 3. Validar coherencia de opciones del formulario y utilidades de seguridad
const workOptions = getWorkTypeOptions();
assert(
  workOptions.length === SITE_CONFIG.services.length + SITE_CONFIG.extraWorkTypeOptions.length,
  '[CONFIG] Desajuste en cantidad de opciones de tipo de trabajo'
);
assert(!isSafeAttributeUrl('javascript:alert(1)'), '[SEGURIDAD] isSafeAttributeUrl permitió javascript:');
assert(!isSafeAttributeUrl('data:text/html,<script>alert(1)</script>'), '[SEGURIDAD] isSafeAttributeUrl permitió data:text/html');
assert(!isSafeAttributeUrl('//evil.example.com'), '[SEGURIDAD] isSafeAttributeUrl permitió URL protocol-relative');
assert(isSafeAttributeUrl('/images/Trabajos/remodelaciones/remodelaciones-05-cielorraso-decorativo-acabado-madera.jpg'), '[SEGURIDAD] isSafeAttributeUrl bloqueó ruta local válida');
assert(isSafeAttributeUrl('https://wa.me/50684981055'), '[SEGURIDAD] isSafeAttributeUrl bloqueó https:// válido');
assert(isSafeAttributeUrl('tel:+50684981055'), '[SEGURIDAD] isSafeAttributeUrl bloqueó tel: válido');
assert(
  sanitizePlainText('  Andrés\u202E\u0007   Pérez  ') === 'Andrés Pérez',
  '[SEGURIDAD] sanitizePlainText no limpió controles invisibles correctamente'
);

// 4. Validar salida compilada en dist/
const distIndex = path.join(DIST_DIR, 'index.html');
const dist404 = path.join(DIST_DIR, '404.html');
const distHeaders = path.join(DIST_DIR, '_headers');

if (fs.existsSync(distIndex)) {
  const html = fs.readFileSync(distIndex, 'utf8');
  const html404 = fs.existsSync(dist404) ? fs.readFileSync(dist404, 'utf8') : '';
  const headers = fs.existsSync(distHeaders) ? fs.readFileSync(distHeaders, 'utf8') : '';

  const count = (re) => (html.match(re) || []).length;

  assert(!html.includes('<!-- SSR:'), '[BUILD] Quedaron marcadores <!-- SSR:... --> sin reemplazar en dist/index.html');
  assert(count(/class="service-card\b/g) === SITE_CONFIG.services.length, '[BUILD] dist/index.html no contiene todas las tarjetas .service-card');
  assert(count(/data-ba-slider/g) === BEFORE_AFTER_PAIRS.length, '[BUILD] dist/index.html no contiene todos los comparadores Antes/Después');
  assert(count(/class="gallery-item(?:\s|")/g) === 18, '[BUILD] dist/index.html no contiene las 18 fotos iniciales de galería');
  assert(count(/class="filter-btn(?:\s|")/g) === 6, '[BUILD] dist/index.html no contiene los 6 botones de filtro activos');
  assert(count(/class="video-card(?:\s|")/g) === PROJECT_VIDEOS.length, '[BUILD] dist/index.html no contiene todas las tarjetas de video');
  assert(count(/<video[^>]*preload="none"/g) === PROJECT_VIDEOS.length, '[BUILD] Todos los videos deben tener preload="none"');
  assert(count(/<dialog\s+class="/g) === 2, '[BUILD] dist/index.html debe incluir los 2 elementos <dialog> nativos');
  assert(count(/href="https:\/\/wa\.me\/50684981055\?text=/g) >= 11, '[BUILD] Faltan enlaces directos wa.me en HTML estático');
  assert(count(/href="tel:\+50684981055"/g) >= 2, '[BUILD] Faltan enlaces directos tel: en HTML estático');
  assert(Boolean(html404), '[BUILD] dist/404.html no fue generado');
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
    `[OK] HTML estático validado: orden de secciones (${secOrder.join(' -> ')}), ${SITE_CONFIG.services.length} servicios, ${BEFORE_AFTER_PAIRS.length} comparadores, 18 fotos iniciales (${GALLERY_ITEMS.length} totales en catálogo), ${PROJECT_VIDEOS.length} videos preload="none", 2 <dialog>, 404.html y ${urls.size} rutas en dist/ verificadas.`
  );
}

if (errors.length > 0) {
  console.error('Falló la verificación de integridad:\n' + errors.join('\n'));
  process.exit(1);
}

console.log(
  `[OK] Catálogo fuente validado: ${referencedFiles.size} imágenes (original + miniatura + dimensiones) y ${PROJECT_VIDEOS.length} videos.`
);
