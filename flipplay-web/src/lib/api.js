/**
 * Klien API terpusat FlipPlay.
 *
 * Semua request dari halaman melewati `apiRequest` sehingga:
 * - Base URL selalu dari `API_BASE_URL` (environment variable).
 * - Header `Accept: application/json` dan `Authorization: Bearer <token>`
 *   dipasang otomatis untuk request yang butuh autentikasi (`auth: true`).
 * - Body `FormData` dikirim apa adanya (tanpa set Content-Type manual).
 * - Error dinormalisasi menjadi `ApiError` (status, message, errors per field).
 * - 401 pada request ber-autentikasi → sesi dibersihkan, pesan "Sesi Anda telah
 *   berakhir" disimpan, lalu diarahkan ke halaman login.
 * - 403 pada request ber-autentikasi → pesan akses ditolak + diarahkan ke beranda.
 */
import { API_BASE_URL, REQUEST_TIMEOUT_MS } from './config.js';
import { clearSession, getToken, setFlash } from './session.js';

export class ApiError extends Error {
  constructor(message, { status = 0, errors = {}, data = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors && typeof errors === 'object' && !Array.isArray(errors) ? errors : {};
    this.data = data;
  }

  /** Pesan error validasi pertama untuk sebuah field (atau string kosong). */
  fieldError(field) {
    const list = this.errors?.[field];
    return Array.isArray(list) && list.length ? String(list[0]) : '';
  }

  get isNetworkError() {
    return this.status === 0;
  }
}

export const SESSION_EXPIRED_MESSAGE = 'Sesi Anda telah berakhir. Silakan login kembali.';
export const FORBIDDEN_MESSAGE = 'Akses ditolak. Creator Studio hanya dapat diakses oleh akun dengan role creator.';
export const NETWORK_ERROR_MESSAGE =
  'Tidak dapat terhubung ke server. Pastikan backend FlipPlay sudah berjalan, lalu coba lagi.';

/** Arahkan ke login dengan pesan flash; `next` diisi hanya untuk halaman studio. */
function redirectToLogin(message, { next = null } = {}) {
  clearSession();
  setFlash(message, 'warning');
  const target = new URL('/login.html', window.location.origin);
  const here = window.location.pathname.split('/').pop();
  const nextPage = next ?? (here === 'studio.html' ? 'studio.html' : null);
  if (nextPage) target.searchParams.set('next', nextPage);
  window.location.replace(target.toString());
}

function buildSignal(signal) {
  const hasTimeout = typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function';
  if (!hasTimeout) return signal;
  const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  if (!signal) return timeout;
  if (typeof AbortSignal.any === 'function') return AbortSignal.any([signal, timeout]);
  return signal;
}

/**
 * @param {string} path diawali garis miring, mis. "/media" atau "/studio/media/1"
 * @param {object} [options]
 * @param {string} [options.method]
 * @param {object|FormData|undefined} [options.body]
 * @param {boolean} [options.auth] true → kirim Bearer token + tangani 401/403 global
 * @param {Record<string,string>} [options.headers]
 * @param {AbortSignal} [options.signal]
 * @returns {Promise<{ data: any, status: number }>}
 */
export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, auth = false, headers = {}, signal } = options;
  const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;

  const finalHeaders = { Accept: 'application/json', ...headers };
  if (auth) {
    const token = getToken();
    if (token) finalHeaders.Authorization = `Bearer ${token}`;
  }

  let payload;
  if (body instanceof FormData) {
    payload = body; // browser yang menyusun Content-Type multipart + boundary
  } else if (body !== undefined) {
    finalHeaders['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers: finalHeaders,
      body: payload,
      signal: buildSignal(signal),
      cache: method === 'GET' ? 'no-store' : 'default',
    });
  } catch (error) {
    if (error?.name === 'AbortError') throw error; // dibatalkan pemanggil (mis. debounce pencarian)
    throw new ApiError(NETWORK_ERROR_MESSAGE, { status: 0 });
  }

  // Baca body sebagai teks dulu supaya respons kosong (204) / bukan JSON tidak membuat crash.
  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (response.ok) {
    return { data, status: response.status };
  }

  const fallbackMessage =
    response.status >= 500
      ? 'Terjadi kesalahan pada server FlipPlay. Silakan coba beberapa saat lagi.'
      : `Permintaan gagal (HTTP ${response.status}).`;
  const message = typeof data?.message === 'string' && data.message.trim() ? data.message : fallbackMessage;
  const errors = data?.errors && typeof data.errors === 'object' ? data.errors : {};
  const apiError = new ApiError(message, { status: response.status, errors, data });

  if (auth && response.status === 401) {
    redirectToLogin(SESSION_EXPIRED_MESSAGE);
    throw apiError;
  }

  if (auth && response.status === 403) {
    setFlash(FORBIDDEN_MESSAGE, 'error');
    window.location.replace('/index.html');
    throw apiError;
  }

  throw apiError;
}

export const api = {
  get: (path, options = {}) => apiRequest(path, { ...options, method: 'GET' }),
  post: (path, body, options = {}) => apiRequest(path, { ...options, method: 'POST', body }),
  put: (path, body, options = {}) => apiRequest(path, { ...options, method: 'PUT', body }),
  patch: (path, body, options = {}) => apiRequest(path, { ...options, method: 'PATCH', body }),
  delete: (path, options = {}) => apiRequest(path, { ...options, method: 'DELETE' }),
};
