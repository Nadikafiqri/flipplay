/**
 * Route guard & aturan akses halaman (sisi klien).
 *
 * Catatan: guard ini hanya untuk kenyamanan navigasi (UX). Penentu keamanan
 * tetap backend — token & role diverifikasi ulang di setiap request protected
 * (401 tanpa token, 403 untuk role yang tidak berhak).
 */
import { api } from './api.js';
import { clearSession, getToken, getUser, isCreator, saveUser, setFlash } from './session.js';

/** Daftar halaman tujuan yang aman setelah login (mencegah open redirect). */
const ALLOWED_NEXT = new Set(['studio.html']);

/** Validasi parameter `?next=` — hanya halaman internal yang dikenal. */
export function resolveNext(next) {
  if (!next) return null;
  const page = String(next).split('?')[0].split('#')[0].replace(/^\/+/, '');
  return ALLOWED_NEXT.has(page) ? page : null;
}

function redirectToLogin({ next = null, message, type = 'warning' } = {}) {
  if (message) setFlash(message, type);
  const target = new URL('/login.html', window.location.origin);
  if (next) target.searchParams.set('next', next);
  window.location.replace(target.toString());
}

/**
 * Wajib punya token. Jika token tidak ada (mis. dihapus dari DevTools atau
 * sesi berakhir) → kembali ke login dengan pesan yang jelas.
 * @returns {boolean} true jika boleh lanjut render halaman.
 */
export function requireAuth(next = 'studio.html') {
  if (getToken()) return true;

  const hadSession = Boolean(getUser());
  clearSession();
  redirectToLogin({
    next,
    message: hadSession
      ? 'Sesi Anda telah berakhir. Silakan login kembali.'
      : 'Silakan masuk terlebih dahulu untuk mengakses halaman tersebut.',
  });
  return false;
}

/**
 * Wajib login DAN role creator. Role lain (user) → dialihkan ke beranda
 * dengan pesan akses ditolak. Guard awal yang anti-kedip ada di studio.html.
 */
export function requireCreator(next = 'studio.html') {
  if (!requireAuth(next)) return false;

  if (!isCreator()) {
    setFlash('Creator Studio hanya dapat diakses oleh akun dengan role creator.', 'error');
    window.location.replace('/index.html');
    return false;
  }
  return true;
}

/**
 * Untuk halaman login/register: jika masih punya sesi valid, verifikasi token
 * ke `GET /api/auth/me` lalu arahkan ke halaman tujuan.
 * - 401 → api.js sudah membersihkan sesi dan mengarahkan kembali ke login + pesan.
 * - Gagal jaringan → biarkan pengguna tetap di halaman login.
 * @returns {Promise<boolean>} true jika dialihkan / sedang dialihkan.
 */
export async function redirectIfAuthed() {
  if (!getToken()) return false;

  try {
    const { data } = await api.get('/auth/me', { auth: true });
    const user = data?.data ?? data;
    if (user && typeof user === 'object' && user.role) saveUser(user);

    const next = resolveNext(new URLSearchParams(window.location.search).get('next'));
    const target = next === 'studio.html' && isCreator() ? 'studio.html' : 'index.html';
    window.location.replace(`/${target}`);
    return true;
  } catch (error) {
    return error?.status === 401 || error?.status === 403;
  }
}
