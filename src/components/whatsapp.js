import { SITE_CONFIG, buildWhatsAppLink, getWorkTypeOptions } from '../data/config.js';
import { createEl, setBackgroundInert, trapTabFocus } from '../utils/dom.js';

/**
 * Módulo de contacto por WhatsApp y formulario de cotización.
 * Sin estado mutable reasignado en tiempo de inicialización: todas las funciones
 * públicas resuelven los elementos del DOM bajo demanda de forma predecible.
 */

let currentPreparedMessage = SITE_CONFIG.defaultWhatsAppMessage;
let lastModalTrigger = null;

function openPendingModal(message, triggerEl = document.activeElement) {
  const modal = document.getElementById('wa-modal');
  const closeBtn = document.getElementById('wa-modal-close');
  const copyBtn = document.getElementById('wa-copy-btn');
  const previewEl = document.getElementById('wa-modal-preview');

  currentPreparedMessage = message;
  lastModalTrigger = triggerEl instanceof HTMLElement ? triggerEl : null;

  if (previewEl) {
    previewEl.textContent = message;
  }
  if (copyBtn) {
    copyBtn.textContent = 'Copiar mensaje';
  }
  if (modal) {
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-locked');
    setBackgroundInert(modal, true);
    closeBtn?.focus();
  }
}

function closePendingModal() {
  const modal = document.getElementById('wa-modal');
  if (!modal || !modal.classList.contains('is-open')) return;

  modal.classList.remove('is-open');
  modal.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('is-locked');
  setBackgroundInert(modal, false);

  if (lastModalTrigger && typeof lastModalTrigger.focus === 'function') {
    lastModalTrigger.focus();
  }
  lastModalTrigger = null;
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
 * Preselecciona un servicio en el formulario de cotización mediante su ID estable,
 * desplaza suavemente hacia la sección de contacto, muestra confirmación visual
 * accesible y enfoca el siguiente campo editable para que el usuario complete su solicitud.
 *
 * @param {string} serviceId
 */
export function selectServiceInQuoteForm(serviceId) {
  const form = document.getElementById('quote-form');
  const select = document.getElementById('work-type');
  const feedback = document.getElementById('quote-service-feedback');
  const contactSection = document.getElementById('contacto');

  if (!form || !select) return;

  const option = Array.from(select.options).find(
    (opt) => opt.dataset.serviceId === serviceId
  );

  if (option) {
    select.value = option.value;
    select.dispatchEvent(new Event('change', { bubbles: true }));

    if (feedback) {
      feedback.textContent = `Servicio seleccionado: ${option.textContent}. Complete sus datos para enviar la cotización.`;
      feedback.hidden = false;
    }
  }

  contactSection?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const nameInput = document.getElementById('client-name');
  const descInput = document.getElementById('project-desc');
  const targetInput = nameInput && !nameInput.value.trim() ? nameInput : descInput || select;

  window.setTimeout(() => {
    targetInput?.focus({ preventScroll: true });
  }, 350);
}

/**
 * Inicializa enlaces estáticos `.js-whatsapp-cta`, el diálogo de respaldo y el formulario.
 */
export function initWhatsAppSystem() {
  const modal = document.getElementById('wa-modal');
  const backdrop = document.getElementById('wa-modal-backdrop');
  const closeBtn = document.getElementById('wa-modal-close');
  const okBtn = document.getElementById('wa-modal-ok');
  const copyBtn = document.getElementById('wa-copy-btn');

  // Sincronizar enlaces directos de WhatsApp
  const ctas = document.querySelectorAll('.js-whatsapp-cta');
  ctas.forEach((cta) => {
    const customMsg = cta.dataset.waMessage || SITE_CONFIG.defaultWhatsAppMessage;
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

    const customMsg = btn.dataset.waMessage || SITE_CONFIG.defaultWhatsAppMessage;
    const { url, isConfigured, message } = buildWhatsAppLink(customMsg);

    if (!isConfigured || !url) {
      e.preventDefault();
      openPendingModal(message, btn);
    }
  });

  closeBtn?.addEventListener('click', closePendingModal);
  okBtn?.addEventListener('click', closePendingModal);
  backdrop?.addEventListener('click', closePendingModal);

  copyBtn?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(currentPreparedMessage);
      copyBtn.textContent = 'Mensaje copiado';
    } catch {
      copyBtn.textContent = 'Seleccione y copie el texto';
    }
  });

  document.addEventListener('keydown', (e) => {
    if (!modal?.classList.contains('is-open')) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closePendingModal();
      return;
    }
    trapTabFocus(e, modal);
  });

  initQuoteForm();
}

function populateWorkTypeSelect(selectEl) {
  if (!selectEl) return;

  const placeholder = createEl('option', {
    value: '',
    disabled: true,
    selected: true,
    text: 'Seleccione un servicio',
  });

  const optionNodes = getWorkTypeOptions().map((opt) =>
    createEl('option', {
      value: opt.label,
      text: opt.label,
      dataset: { serviceId: opt.id },
    })
  );

  selectEl.replaceChildren(placeholder, ...optionNodes);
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

  populateWorkTypeSelect(fields.workType);

  const validWorkLabels = new Set(getWorkTypeOptions().map((o) => o.label));

  const errors = {
    name: document.getElementById('error-name'),
    phone: document.getElementById('error-phone'),
    workType: document.getElementById('error-workType'),
    description: document.getElementById('error-description'),
  };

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

    const nameVal = fields.name?.value.trim() || '';
    const phoneVal = fields.phone?.value.trim() || '';
    const phoneDigits = phoneVal.replace(/[^\d]/g, '');
    const workVal = fields.workType?.value.trim() || '';
    const descVal = fields.description?.value.trim() || '';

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
