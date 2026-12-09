/**
 * UTILIDADES SEGURAS DE DOM Y ACCESIBILIDAD
 * =========================================
 * Construcción declarativa de nodos DOM sin inyección de cadenas HTML para prevenir XSS
 * y gestión de bloqueo de fondo / focus trap para diálogos modales accesibles.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Crea un elemento HTML de forma segura asignando texto mediante nodos de texto
 * y atributos mediante `setAttribute` o propiedades verificadas.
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
        el.style.setProperty(propName, String(propVal));
      });
    } else if (typeof value === 'boolean') {
      if (value) el.setAttribute(key, '');
    } else {
      el.setAttribute(key, String(value));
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
    svg.setAttribute(k, String(v));
  });

  paths.forEach((pathAttrs) => {
    const p = document.createElementNS(SVG_NS, 'path');
    Object.entries(pathAttrs).forEach(([k, v]) => {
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
 * Aplica o libera el atributo `inert` y `aria-hidden` sobre los hermanos directos
 * en `document.body` mientras un diálogo modal está abierto, impidiendo que lectores
 * de pantalla o el teclado accedan al contenido de fondo.
 */
let activeModalElement = null;

export function setBackgroundInert(modalElement, isActive) {
  if (!modalElement) return;

  if (isActive) {
    activeModalElement = modalElement;
  } else if (activeModalElement === modalElement) {
    activeModalElement = null;
  }

  Array.from(document.body.children).forEach((child) => {
    if (child === modalElement || child.tagName === 'SCRIPT' || child.tagName === 'SVG') {
      return;
    }

    if (activeModalElement && child !== activeModalElement) {
      child.setAttribute('inert', '');
    } else {
      child.removeAttribute('inert');
    }
  });
}

/**
 * Mantiene el foco de teclado (`Tab` y `Shift+Tab`) dentro de un contenedor modal.
 * @param {KeyboardEvent} event
 * @param {HTMLElement} container
 */
export function trapTabFocus(event, container) {
  if (event.key !== 'Tab' || !container) return;

  const focusable = Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
    (el) => el.offsetParent !== null || el === document.activeElement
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
