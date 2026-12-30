/**
 * Konfigurasi terpusat frontend FlipPlay.
 *
 * Base URL API TIDAK di-hardcode di halaman mana pun — semuanya membaca
 * `VITE_API_BASE_URL` dari `.env` (lihat `.env.example`), dengan fallback
 * ke server Laravel lokal agar proyek tetap jalan tanpa `.env`.
 */
const rawBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api';

/** Base URL API tanpa garis miring di akhir, contoh: http://127.0.0.1:8000/api */
export const API_BASE_URL = String(rawBaseUrl).replace(/\/+$/, '');

/** Alamat server asal (origin) — dipakai untuk membuka file statis di luar /api bila perlu. */
export const API_ORIGIN = (() => {
  try {
    return new URL(API_BASE_URL).origin;
  } catch {
    return 'http://127.0.0.1:8000';
  }
})();

export const APP_NAME = 'FlipPlay';

/** Batas waktu satu request (ms) sebelum dianggap gagal jaringan. */
export const REQUEST_TIMEOUT_MS = 20000;
