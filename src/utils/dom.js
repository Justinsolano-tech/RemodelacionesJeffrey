/**
 * UTILIDADES SEGURAS DE DOM Y ACCESIBILIDAD
 * =========================================
 * Construcción declarativa de nodos DOM sin inyección de cadenas HTML para prevenir XSS,
 * validación defensiva de atributos/URLs y gestión de bloqueo de fondo / focus trap.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

const URL_ATTRIBUTES = new Set(['href', 'src', 'poster', 'action', 'formaction']);

/**
 * Valida que una cadena destinada a un atributo de URL (`href`, `src`, `poster`, etc.)
 * no contenga esquemas ejecutables o peligrosos (`javascript:`, `vbscript:`, `data:text/html`).
 *
 * @param {string} rawUrl
 * @returns {boolean}
 */
export function isSafeAttributeUrl(rawUrl) {
  const trimmed = String(rawUrl).trim();
  if (!trimmed) return true;

  // Permitir rutas relativas al sitio, anclas internas y consultas
  if (
    trimmed.startsWith('/') ||
    trimmed.startsWith('#') ||
    trimmed.startsWith('./') ||
    trimmed.startsWith('../')
  ) {
    return !trimmed.startsWith('//');
  }

  // Verificar esquema explícito si existe ":"
  const schemeMatch = trimmed.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):/);
  if (!schemeMatch) {
    return true;
  }

  const scheme = schemeMatch[1].toLowerCase();
  return scheme === 'https' || scheme === 'http' || scheme === 'mailto' || scheme === 'tel';
}

/**
 * Normaliza texto ingresado por el usuario eliminando caracteres de control invisibles
 * o anulaciones bidireccionales Unicode sin alterar tildes, eñes ni puntuación normal.
 *
 * @param {string} input
 * @param {{ multiline?: boolean }} [options]
 * @returns {string}
 */
export function sanitizePlainText(input, { multiline = false } = {}) {
  const raw = String(input ?? '')
    // Eliminar controles ASCII excepto salto de línea/tabulación y controles bidi Unicode
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, '');

  if (multiline) {
    return raw
      .replace(/\r\n?/g, '\n')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  return raw.replace(/\s+/g, ' ').trim();
}

/**
 * Crea un elemento HTML de forma segura asignando texto mediante nodos de texto
 * y atributos validados (bloqueando manejadores inline `on*` y esquemas `javascript:`).
 *
 * @param {string} tag
 * @param {Record<string, any>} [props]
 * @param {Array<Node | string | null | undefined | false>} [children]
 * @returns {HTMLElement}
 */
export function createEl(tag, props = {}, children = []) {
  const el = document.createElement(tag);

  Object.entries(props).forEach(([key, value]) => {
    if (value === undefined || value === null || value === false) return;

    // Bloquear cualquier atributo de evento inline (onclick, onerror, onload, etc.)
    if (/^on/i.test(key)) {
      return;
    }

    if (key === 'className') {
      el.className = String(value);
    } else if (key === 'text') {
      el.textContent = String(value);
    } else if (key === 'dataset' && typeof value === 'object') {
      Object.entries(value).forEach(([dKey, dVal]) => {
        if (dVal !== undefined && dVal !== null) {
          el.dataset[dKey] = String(dVal);
        }
      });
    } else if (key === 'styleProps' && typeof value === 'object') {
      Object.entries(value).forEach(([propName, propVal]) => {
        if (propName.startsWith('--')) {
          el.style.setProperty(propName, String(propVal));
        }
      });
    } else if (typeof value === 'boolean') {
      if (value) el.setAttribute(key, '');
    } else {
      const attrName = key.toLowerCase();
      const strVal = String(value);
      if (URL_ATTRIBUTES.has(attrName) && !isSafeAttributeUrl(strVal)) {
        return;
      }
      el.setAttribute(key, strVal);
    }
  });

  children.forEach((child) => {
    if (child === null || child === undefined || child === false) return;
    if (child instanceof Node) {
      el.appendChild(child);
    } else {
      el.appendChild(document.createTextNode(String(child)));
    }
  });

  return el;
}

/**
 * Crea un elemento SVG seguro con rutas hijas.
 * @param {Record<string, string | number>} attrs
 * @param {Array<Record<string, string | number>>} paths
 * @returns {SVGSVGElement}
 */
export function createSvgIcon(attrs = {}, paths = []) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  Object.entries(attrs).forEach(([k, v]) => {
    if (/^on/i.test(k)) return;
    svg.setAttribute(k, String(v));
  });

  paths.forEach((pathAttrs) => {
    const p = document.createElementNS(SVG_NS, 'path');
    Object.entries(pathAttrs).forEach(([k, v]) => {
      if (/^on/i.test(k)) return;
      p.setAttribute(k, String(v));
    });
    svg.appendChild(p);
  });

  return svg;
}

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

/**
 * Aplica o libera el atributo `inert` sobre los hermanos directos en `document.body`
 * (por ejemplo cuando el menú móvil o un diálogo fallback está activo), impidiendo
 * que lectores de pantalla o el teclado accedan al contenido de fondo.
 */
let activeInertOwner = null;

export function setBackgroundInert(ownerElement, isActive) {
  if (!ownerElement) return;

  if (isActive) {
    activeInertOwner = ownerElement;
  } else if (activeInertOwner === ownerElement) {
    activeInertOwner = null;
  }

  Array.from(document.body.children).forEach((child) => {
    if (child === ownerElement || child.tagName === 'SCRIPT' || child.tagName === 'SVG') {
      return;
    }

    if (activeInertOwner && child !== activeInertOwner) {
      child.setAttribute('inert', '');
    } else {
      child.removeAttribute('inert');
    }
  });
}

/**
 * Mantiene el foco de teclado (`Tab` y `Shift+Tab`) dentro de un contenedor activo.
 * @param {KeyboardEvent} event
 * @param {HTMLElement} container
 */
export function trapTabFocus(event, container) {
  if (event.key !== 'Tab' || !container) return;

  const focusable = Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
    (el) => el.getClientRects().length > 0 || el === document.activeElement
  );

  if (!focusable.length) {
    event.preventDefault();
    return;
  }

  const first = focusable[0];
  const last = focusable[focusable.length - 1];

  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}
