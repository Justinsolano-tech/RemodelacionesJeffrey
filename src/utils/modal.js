import { setBackgroundInert, trapTabFocus } from './dom.js';

/**
 * CONTROLADOR ACCESIBLE PARA ELEMENTOS `<dialog>` NATIVOS
 * =======================================================
 * Aprovecha `HTMLDialogElement.showModal()` (top-layer, bloqueo nativo de fondo,
 * cierre con `Escape` y foco inicial) con respaldo seguro para entornos sin soporte
 * completo y restauración garantizada del foco al elemento disparador.
 *
 * @param {HTMLDialogElement | HTMLElement | null} dialogEl
 * @param {{
 *   initialFocus?: HTMLElement | null,
 *   onClose?: () => void
 * }} [options]
 */
export function createModalController(dialogEl, options = {}) {
  if (!dialogEl) {
    return {
      isOpen: () => false,
      open: () => {},
      close: () => {},
    };
  }

  const supportsNativeModal =
    typeof HTMLDialogElement !== 'undefined' &&
    dialogEl instanceof HTMLDialogElement &&
    typeof dialogEl.showModal === 'function';

  let lastTriggerEl = null;
  let shouldRestoreFocus = true;

  function syncClosedState() {
    dialogEl.classList.remove('is-open');
    document.body.classList.remove('is-locked');

    if (!supportsNativeModal) {
      dialogEl.removeAttribute('open');
      dialogEl.setAttribute('aria-hidden', 'true');
      setBackgroundInert(dialogEl, false);
    }

    if (
      shouldRestoreFocus &&
      lastTriggerEl &&
      typeof lastTriggerEl.focus === 'function' &&
      document.contains(lastTriggerEl)
    ) {
      lastTriggerEl.focus({ preventScroll: true });
    }

    lastTriggerEl = null;
    shouldRestoreFocus = true;
    options.onClose?.();
  }

  function isOpen() {
    if (supportsNativeModal) {
      return dialogEl.open;
    }
    return dialogEl.classList.contains('is-open');
  }

  function open(triggerEl = document.activeElement) {
    lastTriggerEl = triggerEl instanceof HTMLElement ? triggerEl : null;
    shouldRestoreFocus = true;

    if (supportsNativeModal) {
      if (!dialogEl.open) {
        dialogEl.showModal();
      }
      dialogEl.classList.add('is-open');
    } else {
      dialogEl.setAttribute('open', '');
      dialogEl.setAttribute('aria-hidden', 'false');
      dialogEl.classList.add('is-open');
      setBackgroundInert(dialogEl, true);
    }

    document.body.classList.add('is-locked');

    if (options.initialFocus && typeof options.initialFocus.focus === 'function') {
      options.initialFocus.focus({ preventScroll: true });
    }
  }

  function close({ restoreFocus = true } = {}) {
    if (!isOpen()) return;
    shouldRestoreFocus = restoreFocus;

    if (supportsNativeModal) {
      dialogEl.close();
    } else {
      syncClosedState();
    }
  }

  if (supportsNativeModal) {
    dialogEl.addEventListener('close', () => {
      syncClosedState();
    });

    // Cerrar al hacer clic fuera de la caja interna (directamente sobre el elemento <dialog>)
    dialogEl.addEventListener('click', (e) => {
      if (e.target === dialogEl) {
        close({ restoreFocus: true });
      }
    });
  } else {
    document.addEventListener('keydown', (e) => {
      if (!isOpen()) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        close({ restoreFocus: true });
        return;
      }
      trapTabFocus(e, dialogEl);
    });
  }

  return {
    isOpen,
    open,
    close,
  };
}
