/**
 * Penyimpanan sesi & pesan flash.
 *
 * - Token JWT + profil pengguna disimpan di localStorage.
 * - Pesan flash (mis. "Sesi Anda telah berakhir") disimpan di sessionStorage
 *   agar bertahan saat berpindah halaman, lalu dihapus setelah ditampilkan.
 *
 * Catatan keamanan: localStorage dipilih untuk kemudahan demo tugas.
 * Di produksi, pertimbangkan cookie HttpOnly + SameSite.
 */
const TOKEN_KEY = 'flipplay.token';
const USER_KEY = 'flipplay.user';
const FLASH_KEY = 'flipplay.flash';

function safeGet(storage, key) {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(storage, key, value) {
  try {
    storage.setItem(key, value);
  } catch {
    /* storage penuh / diblokir — abaikan */
  }
}

function safeRemove(storage, key) {
  try {
    storage.removeItem(key);
  } catch {
    /* abaikan */
  }
}

/* ------------------------------- Token & user ------------------------------ */

export function getToken() {
  const token = safeGet(localStorage, TOKEN_KEY);
  return token && token !== 'undefined' && token !== 'null' ? token : null;
}

export function getUser() {
  const raw = safeGet(localStorage, USER_KEY);
  if (!raw) return null;
  try {
    const user = JSON.parse(raw);
    return user && typeof user === 'object' ? user : null;
  } catch {
    return null;
  }
}

export function saveSession({ token, user }) {
  safeSet(localStorage, TOKEN_KEY, token);
  safeSet(localStorage, USER_KEY, JSON.stringify(user));
}

export function saveUser(user) {
  safeSet(localStorage, USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  safeRemove(localStorage, TOKEN_KEY);
  safeRemove(localStorage, USER_KEY);
}

export function isLoggedIn() {
  return Boolean(getToken() && getUser());
}

export function isCreator() {
  const user = getUser();
  return Boolean(getToken() && user && user.role === 'creator');
}

/* --------------------------------- Flash ---------------------------------- */

/**
 * @param {string} message
 * @param {'success'|'error'|'warning'|'info'} [type]
 */
export function setFlash(message, type = 'info') {
  safeSet(sessionStorage, FLASH_KEY, JSON.stringify({ message, type }));
}

/** Ambil pesan flash lalu langsung hapus (sekali tampil). */
export function consumeFlash() {
  const raw = safeGet(sessionStorage, FLASH_KEY);
  if (!raw) return null;
  safeRemove(sessionStorage, FLASH_KEY);
  try {
    const flash = JSON.parse(raw);
    if (flash && typeof flash.message === 'string' && flash.message.trim()) {
      return { message: flash.message, type: flash.type || 'info' };
    }
  } catch {
    /* format lama / rusak — abaikan */
  }
  return null;
}
