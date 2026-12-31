import {
  SITE_CONFIG,
  buildContextualWhatsAppMessage,
  buildWhatsAppLink,
  getWorkTypeOptions,
} from '../data/config.js';
import { createEl, sanitizePlainText } from '../utils/dom.js';
import { createModalController } from '../utils/modal.js';
import { buildWorkTypeOptionVNodes } from '../utils/templates.js';
import { vnodeToDom } from '../utils/vnode.js';

/**
 * Módulo de contacto por WhatsApp y formulario de cotización.
 * Gestiona enlaces `.js-whatsapp-cta`, el `<dialog>` de respaldo si el número
 * estuviera en mantenimiento y el formulario validado con sanitización de texto.
 */

let currentPreparedMessage = SITE_CONFIG.defaultWhatsAppMessage;
let waModalController = null;

function getWaModalController() {
  if (waModalController) return waModalController;
  const modal = document.getElementById('wa-modal');
  const closeBtn = document.getElementById('wa-modal-close');
  waModalController = createModalController(modal, {
    initialFocus: closeBtn,
  });
  return waModalController;
}

function openPendingModal(message, triggerEl = document.activeElement) {
  const copyBtn = document.getElementById('wa-copy-btn');
  const previewEl = document.getElementById('wa-modal-preview');

  currentPreparedMessage = message;

  if (previewEl) {
    previewEl.textContent = message;
  }
  if (copyBtn) {
    copyBtn.textContent = 'Copiar mensaje';
  }

  getWaModalController().open(triggerEl);
}

function closePendingModal() {
  getWaModalController().close({ restoreFocus: true });
}

/**
 * Abre WhatsApp con un mensaje personalizado o muestra el diálogo alternativo
 * si el número no estuviera configurado. Seguro de invocar en cualquier momento.
 * @param {string} [customMessage]
 * @param {HTMLElement | null} [triggerEl]
 */
export function openWhatsAppWithMessage(customMessage, triggerEl = null) {
  const { url, isConfigured, message } = buildWhatsAppLink(customMessage);
  if (isConfigured && url) {
    window.open(url, '_blank', 'noopener,noreferrer');
  } else {
    openPendingModal(message, triggerEl || document.activeElement);
  }
}

/**
 * Enfoca un campo tras finalizar un desplazamiento suave, usando `scrollend`
 * cuando está disponible y un respaldo por temporizador.
 * @param {HTMLElement | null} targetInput
 */
function focusAfterSmoothScroll(targetInput) {
  if (!targetInput) return;

  let focused = false;
  const applyFocus = () => {
    if (focused) return;
    focused = true;
    window.removeEventListener('scrollend', applyFocus);
    targetInput.focus({ preventScroll: true });
  };

  if ('onscrollend' in window) {
    window.addEventListener('scrollend', applyFocus, { once: true });
    window.setTimeout(applyFocus, 850);
  } else {
    window.setTimeout(applyFocus, 500);
  }
}

/**
 * Preselecciona un servicio en el formulario de cotización mediante su ID estable,
 * desplaza suavemente hacia la sección de contacto, muestra confirmación visual
 * accesible con opción de continuar en el formulario o ir directo a WhatsApp,
 * y enfoca el siguiente campo editable.
 *
 * @param {string} serviceId
 */
export function selectServiceInQuoteForm(serviceId) {
  const form = document.getElementById('quote-form');
  const select = document.getElementById('work-type');
  const feedback = document.getElementById('quote-service-feedback');
  const contactSection = document.getElementById('contacto');
  const formCard = form?.closest('.contact-form-card');

  if (!form || !select) return;

  const option = Array.from(select.options).find(
    (opt) => opt.dataset.serviceId === serviceId
  );

  if (option) {
    select.value = option.value;
    select.dispatchEvent(new Event('change', { bubbles: true }));

    if (formCard) {
      formCard.classList.remove('is-highlighted');
      void formCard.offsetWidth;
      formCard.classList.add('is-highlighted');
      window.setTimeout(() => {
        formCard.classList.remove('is-highlighted');
      }, 1800);
    }

    if (feedback) {
      const quickMsg = `Hola, encontré Remodelaciones Jeffrey en su página web y me gustaría cotizar un servicio de: ${option.textContent}.`;
      const quickBtn = createEl(
        'button',
        {
          type: 'button',
          className: 'feedback-quick-wa',
        },
        ['O consultar ya por WhatsApp →']
      );
      quickBtn.addEventListener('click', () => {
        openWhatsAppWithMessage(quickMsg, quickBtn);
      });

      feedback.replaceChildren(
        createEl('span', {
          text: `Servicio seleccionado: ${option.textContent}. Complete sus datos abajo para preparar su cotización detallada. `,
        }),
        quickBtn
      );
      feedback.hidden = false;
    }
  }

  contactSection?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const nameInput = document.getElementById('client-name');
  const descInput = document.getElementById('project-desc');
  const targetInput = nameInput && !nameInput.value.trim() ? nameInput : descInput || select;

  focusAfterSmoothScroll(targetInput);
}

/**
 * Resuelve el mensaje correspondiente a un CTA de WhatsApp combinando
 * `data-wa-message` explícito o `data-wa-context`.
 * @param {HTMLElement} cta
 */
function resolveCtaMessage(cta) {
  if (cta.dataset.waMessage) {
    return cta.dataset.waMessage;
  }
  return buildContextualWhatsAppMessage(cta.dataset.waContext);
}

/**
 * Inicializa enlaces estáticos `.js-whatsapp-cta`, el diálogo de respaldo y el formulario.
 */
export function initWhatsAppSystem() {
  const closeBtn = document.getElementById('wa-modal-close');
  const okBtn = document.getElementById('wa-modal-ok');
  const copyBtn = document.getElementById('wa-copy-btn');

  // Inicializar controlador del <dialog>
  getWaModalController();

  // Sincronizar enlaces directos de WhatsApp
  const ctas = document.querySelectorAll('.js-whatsapp-cta');
  ctas.forEach((cta) => {
    const customMsg = resolveCtaMessage(cta);
    const { url, isConfigured } = buildWhatsAppLink(customMsg);
    if (isConfigured && url) {
      cta.setAttribute('href', url);
      cta.setAttribute('target', '_blank');
      cta.setAttribute('rel', 'noopener noreferrer');
    } else {
      cta.setAttribute('href', '#contacto');
      cta.removeAttribute('target');
      cta.removeAttribute('rel');
    }
  });

  // Delegación para botones .js-whatsapp-cta cuando el número esté vacío
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.js-whatsapp-cta');
    if (!btn) return;

    const customMsg = resolveCtaMessage(btn);
    const { url, isConfigured, message } = buildWhatsAppLink(customMsg);

    if (!isConfigured || !url) {
      e.preventDefault();
      openPendingModal(message, btn);
    }
  });

  closeBtn?.addEventListener('click', closePendingModal);
  okBtn?.addEventListener('click', closePendingModal);

  copyBtn?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(currentPreparedMessage);
      copyBtn.textContent = 'Mensaje copiado';
    } catch {
      copyBtn.textContent = 'Seleccione y copie el texto';
    }
  });

  initQuoteForm();
}

function ensureWorkTypeOptions(selectEl) {
  if (!selectEl) return;

  const expected = getWorkTypeOptions();
  const existingOptions = Array.from(selectEl.querySelectorAll('option[data-service-id]'));

  const matchesPrerendered =
    existingOptions.length === expected.length &&
    existingOptions.every(
      (opt, idx) =>
        opt.dataset.serviceId === expected[idx].id && opt.value === expected[idx].label
    );

  if (matchesPrerendered) return;

  const optionNodes = buildWorkTypeOptionVNodes().map((vnode) =>
    vnodeToDom(vnode)
  );
  selectEl.replaceChildren(...optionNodes);
}

function initQuoteForm() {
  const form = document.getElementById('quote-form');
  if (!form) return;

  const limits = SITE_CONFIG.formLimits;

  const fields = {
    name: form.querySelector('#client-name'),
    phone: form.querySelector('#client-phone'),
    workType: form.querySelector('#work-type'),
    description: form.querySelector('#project-desc'),
  };

  ensureWorkTypeOptions(fields.workType);

  const validWorkLabels = new Set(getWorkTypeOptions().map((o) => o.label));

  const errors = {
    name: document.getElementById('error-name'),
    phone: document.getElementById('error-phone'),
    workType: document.getElementById('error-workType'),
    description: document.getElementById('error-description'),
  };

  const descCharCount = document.getElementById('desc-char-count');
  const updateDescCounter = () => {
    if (!descCharCount || !fields.description) return;
    const len = fields.description.value.length;
    descCharCount.textContent = `${len} / ${limits.descriptionMax}`;
    descCharCount.classList.toggle('is-near-limit', len >= limits.descriptionMax - 60);
  };
  updateDescCounter();
  fields.description?.addEventListener('input', updateDescCounter);

  function setError(key, msg) {
    const input = fields[key];
    const group = input?.closest('.form-group');
    if (msg) {
      group?.classList.add('has-error');
      input?.setAttribute('aria-invalid', 'true');
      if (errors[key]) errors[key].textContent = msg;
    } else {
      group?.classList.remove('has-error');
      input?.removeAttribute('aria-invalid');
      if (errors[key]) errors[key].textContent = '';
    }
  }

  Object.keys(fields).forEach((key) => {
    fields[key]?.addEventListener('input', () => setError(key, ''));
    fields[key]?.addEventListener('change', () => setError(key, ''));
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const nameVal = sanitizePlainText(fields.name?.value || '');
    const phoneVal = sanitizePlainText(fields.phone?.value || '');
    const phoneDigits = phoneVal.replace(/[^\d]/g, '');
    const workVal = sanitizePlainText(fields.workType?.value || '');
    const descVal = sanitizePlainText(fields.description?.value || '', { multiline: true });

    let firstInvalidKey = null;
    const markInvalid = (key, message) => {
      setError(key, message);
      if (!firstInvalidKey) firstInvalidKey = key;
    };

    if (nameVal.length < limits.nameMin) {
      markInvalid('name', 'Por favor ingrese su nombre.');
    } else if (nameVal.length > limits.nameMax) {
      markInvalid('name', `El nombre no debe superar los ${limits.nameMax} caracteres.`);
    } else {
      setError('name', '');
    }

    if (phoneDigits.length < limits.phoneMinDigits) {
      markInvalid('phone', 'Ingrese un número de teléfono válido (mínimo 8 dígitos).');
    } else if (
      phoneDigits.length > limits.phoneMaxDigits ||
      phoneVal.length > limits.phoneMaxChars
    ) {
      markInvalid('phone', 'El número telefónico ingresado es demasiado largo.');
    } else {
      setError('phone', '');
    }

    if (!workVal || !validWorkLabels.has(workVal)) {
      markInvalid('workType', 'Seleccione un tipo de trabajo válido.');
    } else {
      setError('workType', '');
    }

    if (descVal.length < limits.descriptionMin) {
      markInvalid('description', 'Describa brevemente el trabajo que desea realizar.');
    } else if (descVal.length > limits.descriptionMax) {
      markInvalid(
        'description',
        `La descripción no debe exceder los ${limits.descriptionMax} caracteres.`
      );
    } else {
      setError('description', '');
    }

    if (firstInvalidKey) {
      fields[firstInvalidKey]?.focus();
      return;
    }

    const composedMessage = [
      'Hola, encontré Remodelaciones Jeffrey en su página web y me gustaría solicitar una cotización:',
      '',
      `• Nombre: ${nameVal}`,
      `• Teléfono: ${phoneVal}`,
      `• Tipo de trabajo: ${workVal}`,
      `• Detalles del proyecto: ${descVal}`,
    ].join('\n');

    const submitBtn = form.querySelector('button[type="submit"]');
    openWhatsAppWithMessage(composedMessage, submitBtn);
  });
}
