/**
 * Helper error validasi form:
 * - Error per field ditempel ke elemen `[data-error-for="<field>"]`.
 * - Input di dalam `[data-field="<field>"]` diberi `aria-invalid="true"`.
 * - Error otomatis hilang saat pengguna mengubah field tersebut.
 */
function fields(root) {
  return root.querySelectorAll('[data-error-for]');
}

/** Hapus error untuk satu field. */
export function clearFieldError(root, field) {
  if (!field) return;
  const errorEl = root.querySelector(`[data-error-for="${field}"]`);
  if (errorEl) {
    errorEl.hidden = true;
    errorEl.textContent = '';
  }
  const wrapper = root.querySelector(`[data-field="${field}"]`);
  wrapper?.querySelectorAll('[aria-invalid="true"]').forEach((el) => el.removeAttribute('aria-invalid'));
}

/** Hapus semua error field di dalam root. */
export function clearAllFieldErrors(root) {
  fields(root).forEach((errorEl) => {
    errorEl.hidden = true;
    errorEl.textContent = '';
  });
  root.querySelectorAll('[aria-invalid="true"]').forEach((el) => el.removeAttribute('aria-invalid'));
}

/**
 * Tampilkan error untuk satu field.
 * @returns {boolean} true bila elemen error field ditemukan.
 */
export function setFieldError(root, field, message) {
  const errorEl = root.querySelector(`[data-error-for="${field}"]`);
  if (!errorEl) return false;

  errorEl.textContent = String(message);
  errorEl.hidden = false;

  const wrapper = root.querySelector(`[data-field="${field}"]`);
  wrapper?.querySelectorAll('input, select, textarea').forEach((el) => {
    el.setAttribute('aria-invalid', 'true');
  });
  return true;
}

/**
 * Petakan `errors` dari respons 422 Laravel ke field yang sesuai.
 * @returns {{ mapped: number, unmapped: string[] }}
 */
export function applyServerErrors(root, errors = {}) {
  let mapped = 0;
  const unmapped = [];

  Object.entries(errors || {}).forEach(([field, messages]) => {
    const message = Array.isArray(messages) ? messages[0] : messages;
    if (!message) return;
    if (setFieldError(root, field, message)) mapped += 1;
    else unmapped.push(String(message));
  });

  return { mapped, unmapped };
}

/** Error otomatis hilang begitu pengguna mengetik/mengubah field terkait. */
export function bindFieldClear(root) {
  const handler = (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const wrapper = target.closest('[data-field]');
    if (wrapper && root.contains(wrapper)) clearFieldError(root, wrapper.dataset.field);
  };
  root.addEventListener('input', handler);
  root.addEventListener('change', handler);
}

/** Fokus ke input pertama yang ditandai tidak valid (untuk aksesibilitas). */
export function focusFirstInvalid(root) {
  const invalid = root.querySelector('[aria-invalid="true"]:not([disabled])');
  if (invalid instanceof HTMLElement) {
    invalid.focus({ preventScroll: false });
    return true;
  }
  return false;
}
