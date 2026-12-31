# Remodelaciones Jeffrey — Sitio Web Comercial

Sitio web comercial desarrollado con **Vite**, **HTML5 semántico pre-renderizado en build**, **CSS3 modular** y **Vanilla JavaScript (ES6+)** para **Remodelaciones Jeffrey** (cobertura exclusiva en la Gran Área Metropolitana — GAM, Costa Rica).

## Estructura principal

- `index.html` y `404.html`: Estructura semántica, metadatos SEO, Open Graph, JSON-LD (`HomeAndConstructionBusiness`), diálogos nativos `<dialog>` y página 404 de marca.
- `vite.config.js` y `src/prerender/renderStaticSections.js`: Pre-renderizado estático en tiempo de compilación (servicios, comparadores Antes/Después, galería inicial, filtros, recorridos en video, selector de portada, opciones del formulario y enlaces reales `wa.me`) a partir de `src/data/` sin duplicar fuentes.
- `src/style.css` y `src/styles/`: Sistema de diseño arquitectónico modularizado por dominio (`base.css`, `navigation-hero.css`, `services-ba.css`, `gallery-about.css`, `contact-footer.css`, `modals-animations.css`) con tokens de color verificados para contraste WCAG 2.1 AA.
- `src/main.js`: Punto de entrada principal ES6+ que hidrata interacciones sin duplicar nodos pre-renderizados.
- `src/data/config.js`: Fuente única de verdad inmutable (`Object.freeze`) para datos del negocio, escenas del Hero, categorías oficiales, servicios confirmados, opciones del formulario y `WHATSAPP_NUMBER`.
- `src/data/mediaMeta.js`: Dimensiones intrínsecas (`width`/`height`) de originales y miniaturas para `srcset` y prevención de CLS.
- `src/data/projects.js`: Catálogo curado de fotografías reales, parejas verificadas de antes/después (con puntos focales `focusPos` para parejas de orientación mixta) y recorridos en video.
- `src/components/`: Módulos de interfaz (`navigation.js`, `services.js`, `beforeAfter.js`, `gallery.js`, `whatsapp.js`).
- `src/utils/`: Construcción segura y endurecida de nodos DOM (`dom.js`), controlador accesible de `<dialog>` (`modal.js`) y observador compartido de animaciones (`reveal.js`).
- `public/images/Trabajos/<categoria>/` y `public/images/optimized/thumbs/<categoria>/`: Fotografías originales, miniaturas optimizadas (`680px`) y videos activos organizados en subcarpetas por categoría (`remodelaciones/`, `pintura/`, `pisos/`, `banos/`, `cocinas/` y `videos/`) con nombres descriptivos SEO (`<categoria>-<nn>-<descripcion>.jpg`).
- `public/_headers`: Encabezados de seguridad HTTP (CSP, HSTS, COOP, CORP, `X-Frame-Options`, `Permissions-Policy`, `Referrer-Policy` y `X-Content-Type-Options`).
- `scripts/verify-site.mjs`: Script de verificación automatizada de activos, dimensiones, seguridad de URLs y HTML compilado.
- `media-archive/`: Respaldo local en el repositorio de las tomas repetidas y videos descartados para conservar el material fuente sin inflar el despliegue en `dist/`.

## Comandos

```bash
# Instalar dependencias
npm install

# Ejecutar servidor de desarrollo
npm run dev

# Generar automáticamente miniaturas faltantes (680px) y sincronizar src/data/mediaMeta.js
npm run media:sync

# Generar versión optimizada de producción en dist/
npm run build

# Verificar integridad de imágenes, rutas, seguridad y HTML compilado
npm run check

# Previsualizar el build de producción localmente
npm run preview
```

## Configuración de WhatsApp y Dominio

- **WhatsApp y Teléfono:** El número oficial (`50684981055`, formato visible y `tel:`) está centralizado únicamente en `src/data/config.js` (`SITE_CONFIG.WHATSAPP_NUMBER`, `phoneE164`, `phoneDisplay`, `phoneHref`) y se inyecta automáticamente en `index.html` y `404.html` durante `dev` y `build`. Si algún día se cambia, actualice `src/data/config.js` y ejecute `npm run build && npm run check`.
- **Dominio y HSTS:** Actualmente el sitio opera sobre `remodelacionesjeffrey.sronnyjose979.workers.dev`, por lo que `Strict-Transport-Security` en `public/_headers` se mantiene sin `includeSubDomains` ni `preload` para no afectar alcances compartidos. Cuando se conecte un dominio propio definitivo, actualice únicamente `SITE_CONFIG.siteUrl` en `src/data/config.js` y ejecute `npm run build` (lo cual sincroniza automáticamente `index.html`, `public/robots.txt` y `public/sitemap.xml`).
