import '../style.css';
import { ApiError, api } from '../lib/api.js';
import {
  applyServerErrors,
  bindFieldClear,
  clearAllFieldErrors,
  focusFirstInvalid,
  setFieldError,
} from '../lib/forms.js';
import { redirectIfAuthed, resolveNext } from '../lib/guard.js';
import { saveSession, setFlash } from '../lib/session.js';
import {
  clearBanner,
  consumeFlashAsBanner,
  initPasswordToggles,
  qs,
  qsa,
  renderBanner,
  setButtonLoading,
} from '../lib/ui.js';

const form = qs('#login-form');
const pageBanner = qs('#page-banner');
const formError = qs('#form-error');
const submitBtn = qs('#login-submit');
const emailInput = qs('#email');
const passwordInput = qs('#password');

let submitting = false;

/* Tombol isi cepat akun demo */
qsa('[data-fill-email]').forEach((button) => {
  button.addEventListener('click', () => {
    emailInput.value = button.dataset.fillEmail || '';
    passwordInput.value = button.dataset.fillPassword || '';
    clearAllFieldErrors(form);
    clearBanner(formError);
    passwordInput.focus();
  });
});

/* Submit login → POST /api/auth/login */
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (submitting) return;

  clearAllFieldErrors(form);
  clearBanner(formError);

  const email = emailInput.value.trim();
  const password = passwordInput.value;

  // Validasi klien ringan (pesan ramah); validasi otoritatif tetap dari backend.
  const clientErrors = {};
  if (!email) clientErrors.email = 'Email wajib diisi.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) clientErrors.email = 'Format email tidak valid.';
  if (!password) clientErrors.password = 'Password wajib diisi.';

  if (Object.keys(clientErrors).length > 0) {
    Object.entries(clientErrors).forEach(([field, message]) => setFieldError(form, field, message));
    focusFirstInvalid(form);
    return;
  }

  submitting = true;
  setButtonLoading(submitBtn, true, 'Memeriksa akun…');

  try {
    const { data } = await api.post('/auth/login', { email, password });
    if (!data?.token || !data?.user) {
      throw new ApiError('Respons login tidak lengkap. Silakan coba lagi.', { status: 0 });
    }

    // Token + profil (termasuk role) disimpan untuk request berikutnya.
    saveSession({ token: data.token, user: data.user });
    setFlash(`Selamat datang kembali, ${data.user.name}!`, 'success');

    // Halaman tujuan hanya dihormati bila aman & role-nya sesuai.
    const next = resolveNext(new URLSearchParams(window.location.search).get('next'));
    const target = next === 'studio.html' && data.user.role === 'creator' ? 'studio.html' : 'index.html';
    window.location.replace(`/${target}`);
  } catch (error) {
    submitting = false;
    setButtonLoading(submitBtn, false);

    if (error instanceof ApiError) {
      if (error.status === 422) {
        const { mapped, unmapped } = applyServerErrors(form, error.errors);
        if (mapped > 0) {
          focusFirstInvalid(form);
          if (unmapped.length > 0) renderBanner(formError, unmapped[0], 'error');
        } else {
          renderBanner(formError, unmapped[0] || error.message || 'Data login tidak valid.', 'error');
        }
      } else {
        renderBanner(formError, error.message || 'Gagal masuk. Silakan coba lagi.', 'error');
        if (error.status === 401) {
          passwordInput.focus();
          passwordInput.select();
        }
      }
    } else {
      renderBanner(formError, 'Terjadi kesalahan tak terduga. Silakan coba lagi.', 'error');
    }
  }
});

async function init() {
  initPasswordToggles();
  bindFieldClear(form);

  // Pesan flash dari halaman sebelumnya (sesi berakhir / daftar sukses).
  const flash = consumeFlashAsBanner(pageBanner);
  if (!flash) {
    const next = resolveNext(new URLSearchParams(window.location.search).get('next'));
    if (next === 'studio.html') {
      renderBanner(pageBanner, 'Masuk dengan akun creator untuk melanjutkan ke Creator Studio.', 'info');
    }
  }

  // Prefill email setelah registrasi (?email=...)
  const emailParam = new URLSearchParams(window.location.search).get('email');
  if (emailParam) emailInput.value = emailParam;

  // Kalau masih punya sesi valid, langsung arahkan ke halaman tujuan.
  await redirectIfAuthed();
}

init();
