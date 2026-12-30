import '../style.css';
import { ApiError, api } from '../lib/api.js';
import {
  applyServerErrors,
  bindFieldClear,
  clearAllFieldErrors,
  focusFirstInvalid,
  setFieldError,
} from '../lib/forms.js';
import { redirectIfAuthed } from '../lib/guard.js';
import { setFlash } from '../lib/session.js';
import {
  clearBanner,
  consumeFlashAsBanner,
  initPasswordToggles,
  qs,
  renderBanner,
  setButtonLoading,
} from '../lib/ui.js';

const form = qs('#register-form');
const pageBanner = qs('#page-banner');
const formError = qs('#form-error');
const submitBtn = qs('#register-submit');
const nameInput = qs('#name');
const emailInput = qs('#email');
const passwordInput = qs('#password');
const confirmInput = qs('#password_confirmation');

let submitting = false;

/* Submit registrasi → POST /api/auth/register (role selalu user dari backend) */
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (submitting) return;

  clearAllFieldErrors(form);
  clearBanner(formError);

  const name = nameInput.value.trim();
  const email = emailInput.value.trim();
  const password = passwordInput.value;
  const confirmation = confirmInput.value;

  // Validasi klien: cek cepat sebelum request; aturan sebenarnya tetap di backend.
  const clientErrors = {};
  if (!name) clientErrors.name = 'Nama wajib diisi.';
  if (!email) clientErrors.email = 'Email wajib diisi.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) clientErrors.email = 'Format email tidak valid.';
  if (!password) clientErrors.password = 'Password wajib diisi.';
  else if (password.length < 8) clientErrors.password = 'Password minimal 8 karakter.';
  if (!confirmation) clientErrors.password_confirmation = 'Ulangi password wajib diisi.';
  else if (password && confirmation !== password) clientErrors.password_confirmation = 'Konfirmasi password tidak cocok.';

  if (Object.keys(clientErrors).length > 0) {
    Object.entries(clientErrors).forEach(([field, message]) => setFieldError(form, field, message));
    focusFirstInvalid(form);
    return;
  }

  submitting = true;
  setButtonLoading(submitBtn, true, 'Membuat akun…');

  try {
    // Field `role` sengaja tidak dikirim — backend selalu memberi role `user`.
    const { data } = await api.post('/auth/register', { name, email, password });
    const createdName = data?.data?.name || name;

    setFlash(`Akun ${createdName} berhasil dibuat. Silakan masuk dengan akun barumu.`, 'success');
    window.location.replace(`/login.html?email=${encodeURIComponent(email)}`);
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
          renderBanner(formError, unmapped[0] || error.message || 'Data pendaftaran tidak valid.', 'error');
        }
      } else {
        renderBanner(formError, error.message || 'Pendaftaran gagal. Silakan coba lagi.', 'error');
      }
    } else {
      renderBanner(formError, 'Terjadi kesalahan tak terduga. Silakan coba lagi.', 'error');
    }
  }
});

async function init() {
  initPasswordToggles();
  bindFieldClear(form);

  // Tampilkan pesan flash bila ada (mis. sesi berakhir saat membuka halaman daftar).
  consumeFlashAsBanner(pageBanner);

  // Jika masih punya sesi valid, tidak perlu mendaftar — arahkan ke halaman tujuan.
  await redirectIfAuthed();
}

init();
