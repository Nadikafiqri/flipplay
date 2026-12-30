/**
 * Komponen UI bersama FlipPlay:
 * ikon, format data media, sampul otomatis, navbar sadar-role, toast, banner,
 * loading tombol, dialog konfirmasi, dan helper DOM kecil.
 */
import { api } from './api.js';
import { clearSession, consumeFlash, getToken, getUser, setFlash } from './session.js';

/* ========================================================================== */
/* DOM & escaping                                                             */
/* ========================================================================== */

export const qs = (selector, root = document) => root.querySelector(selector);
export const qsa = (selector, root = document) => Array.from(root.querySelectorAll(selector));

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => {
    switch (ch) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      default:
        return '&#39;';
    }
  });
}

/* ========================================================================== */
/* Ikon (inline SVG, mewarisi currentColor)                                   */
/* ========================================================================== */

const ICON_PATHS = {
  star: '<path d="M10 1.9l2.43 4.93 5.44.79-3.94 3.84.93 5.42L10 14.32l-4.86 2.56.93-5.42L2.13 7.62l5.44-.79L10 1.9z" fill="currentColor" stroke="none"/>',
  search: '<circle cx="9" cy="9" r="6.2"/><path d="m17.5 17.5-3.8-3.8"/>',
  x: '<path d="M5 5l10 10M15 5 5 15"/>',
  menu: '<path d="M3.5 6h13M3.5 10h13M3.5 14h13"/>',
  plus: '<path d="M10 4v12M4 10h12"/>',
  pencil: '<path d="M13.6 3.9a1.7 1.7 0 0 1 2.4 2.4L7.2 15.1 3.6 16.3l1.2-3.6L13.6 3.9z"/><path d="m12.2 5.4 2.4 2.4"/>',
  trash: '<path d="M4 6h12M8.2 6V4.6c0-.4.3-.6.6-.6h2.4c.3 0 .6.2.6.6V6M5.6 6l.7 9.3c.1.6.6 1.1 1.2 1.1h5c.6 0 1.1-.5 1.2-1.1L14.4 6"/><path d="M8.4 9v4.2M11.6 9v4.2"/>',
  refresh: '<path d="M16.2 8.2A6.5 6.5 0 0 0 4.4 8.6M3.8 11.8a6.5 6.5 0 0 0 11.8-.4"/><path d="M16.6 4.6v3.8h-3.8M3.4 15.4v-3.8h3.8"/>',
  logout: '<path d="M12.2 6V4.6c0-.8-.7-1.4-1.5-1.4H5.1c-.8 0-1.5.6-1.5 1.4v10.8c0 .8.7 1.4 1.5 1.4h5.6c.8 0 1.5-.6 1.5-1.4V14"/><path d="M8.6 10h8.2M14 7.2l2.8 2.8-2.8 2.8"/>',
  upload: '<path d="M10 13V3.8M6.4 7.2 10 3.6l3.6 3.6"/><path d="M3.6 12.6v2.2c0 .9.7 1.6 1.6 1.6h9.6c.9 0 1.6-.7 1.6-1.6v-2.2"/>',
  check: '<path d="m4.4 10.4 3.6 3.6 7.6-8"/>',
  alert: '<path d="M10 3.2 2.6 16.2h14.8L10 3.2z"/><path d="M10 8v3.6M10 14.1v.1"/>',
  info: '<circle cx="10" cy="10" r="7"/><path d="M10 9v4.4M10 6.4v.1"/>',
  image: '<rect x="3" y="4" width="14" height="12" rx="2.4"/><circle cx="7.3" cy="8.2" r="1.3"/><path d="m3.6 14 3.8-3.6 2.8 2.6 2.5-2.2 3.7 3.2"/>',
  arrowRight: '<path d="M4 10h12M11.6 5.6 16 10l-4.4 4.4"/>',
  sparkles: '<path d="M10 2.8l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5 1.5-4z"/><path d="M15.6 12.6l.7 1.9 1.9.7-1.9.7-.7 1.9-.7-1.9-1.9-.7 1.9-.7.7-1.9z"/>',
  eye: '<path d="M2.4 10s2.8-5 7.6-5 7.6 5 7.6 5-2.8 5-7.6 5-7.6-5-7.6-5z"/><circle cx="10" cy="10" r="2.3"/>',
  eyeOff: '<path d="M3.2 3.2l13.6 13.6"/><path d="M8.3 5.3c.5-.2 1.1-.3 1.7-.3 4.8 0 7.6 5 7.6 5a13 13 0 0 1-2.2 2.7M5.7 6.6A12.6 12.6 0 0 0 2.4 10s2.8 5 7.6 5c1.1 0 2.1-.2 3-.6"/><path d="M8.4 8.4a2.3 2.3 0 0 0 3.2 3.2"/>',
  external: '<path d="M11.4 3.6h5v5M16.4 3.6l-7 7"/><path d="M8.6 5H5.2c-.9 0-1.6.7-1.6 1.6v8.2c0 .9.7 1.6 1.6 1.6h8.2c.9 0 1.6-.7 1.6-1.6v-3.4"/>',
  link: '<path d="M8.5 11.5a3.4 3.4 0 0 0 4.8 0l2.5-2.5a3.4 3.4 0 0 0-4.8-4.8l-1 1"/><path d="M11.5 8.5a3.4 3.4 0 0 0-4.8 0l-2.5 2.5a3.4 3.4 0 0 0 4.8 4.8l1-1"/>',
  film: '<rect x="3" y="4" width="14" height="12" rx="2.2"/><path d="M7 4v12M13 4v12M3 8h4M13 8h4M3 12h4M13 12h4"/>',
  book: '<path d="M10 5.2C8.7 4.2 6.9 3.8 4 4v10.8c2.9-.2 4.7.2 6 1.2 1.3-1 3.1-1.4 6-1.2V4c-2.9-.2-4.7.2-6 1.2z"/><path d="M10 5.2v10.8"/>',
  shield: '<path d="M10 2.8 4.2 5v4.4c0 3.5 2.3 6.2 5.8 7.8 3.5-1.6 5.8-4.3 5.8-7.8V5L10 2.8z"/><path d="m7.4 9.8 1.8 1.8 3.4-3.6"/>',
  clock: '<circle cx="10" cy="10" r="7"/><path d="M10 6v4.2l2.8 1.6"/>',
};

export function icon(name, className = 'size-4') {
  const path = ICON_PATHS[name] || ICON_PATHS.info;
  return `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" class="${className}" aria-hidden="true">${path}</svg>`;
}

/* ========================================================================== */
/* Metadata media                                                             */
/* ========================================================================== */

export const MEDIA_TYPES = [
  { value: 'anime', label: 'Anime' },
  { value: 'manga', label: 'Manga' },
  { value: 'drama', label: 'Drama' },
  { value: 'light_novel', label: 'Light Novel' },
];

export const TYPE_META = {
  anime: {
    label: 'Anime',
    chip: 'bg-sky text-[#2b5266]',
    cover: 'from-sky via-[#c9ddeb] to-lilac',
    dot: 'bg-ocean',
  },
  drama: {
    label: 'Drama',
    chip: 'bg-[#f8dcd1] text-[#8a4130]',
    cover: 'from-[#f7d9cc] via-cream to-[#dbe7f1]',
    dot: 'bg-salmon',
  },
  manga: {
    label: 'Manga',
    chip: 'bg-lilac text-[#56417a]',
    cover: 'from-lilac via-[#ded5f2] to-canvas',
    dot: 'bg-plum',
  },
  light_novel: {
    label: 'Light Novel',
    chip: 'bg-mint text-[#3c5837]',
    cover: 'from-mint via-[#ebf3ea] to-sky',
    dot: 'bg-moss',
  },
};

export const STATUS_META = {
  ongoing: { label: 'Sedang berjalan', chip: 'bg-mint text-[#3c5837]' },
  completed: { label: 'Tamat', chip: 'bg-sky text-[#2b5266]' },
  hiatus: { label: 'Hiatus', chip: 'bg-[#f8dcd1] text-[#8a4130]' },
};

export function typeMeta(type) {
  return TYPE_META[type] || TYPE_META.anime;
}

export function typeLabel(type) {
  return typeMeta(type).label;
}

export function statusMeta(status) {
  return STATUS_META[status] || null;
}

export function formatRating(rating) {
  const n = Number(rating);
  return Number.isFinite(n) ? n.toFixed(1) : '–';
}

export function formatDate(value) {
  if (!value) return '–';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '–';
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

export function formatFileSize(bytes) {
  if (!Number.isFinite(bytes)) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Ambil array item dari respons list Laravel (`{ data: [...] }`). */
export function extractList(payload) {
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload)) return payload;
  return [];
}

/** Satu baris ringkas: tahun · episode/chapter/volume. */
export function mediaMetaLine(item) {
  const parts = [];
  if (item.year) parts.push(String(item.year));
  if (item.type === 'anime' || item.type === 'drama') {
    if (item.episodes) parts.push(`${item.episodes} episode`);
  } else if (item.type === 'manga') {
    if (item.chapters) parts.push(`${item.chapters} chapter`);
  } else if (item.type === 'light_novel') {
    if (item.volumes) parts.push(`${item.volumes} volume`);
  }
  return parts.join(' · ');
}

/** Baris detail untuk modal / panel detail. */
export function detailRows(item) {
  const rows = [];
  const push = (label, value) => {
    if (value !== null && value !== undefined && String(value).trim() !== '') rows.push({ label, value: String(value) });
  };

  push('Tahun rilis', item.year);
  push('Rating', item.rating !== null && item.rating !== undefined ? `${formatRating(item.rating)} / 10` : null);
  push('Status', statusMeta(item.status)?.label || null);
  push('Episode', item.episodes);
  push('Studio', item.studio);
  push('Chapter', item.chapters);
  push('Volume', item.volumes);
  push('Author', item.author);
  push('Network', item.network);
  push('Negara', item.country);
  push('Diperbarui', formatDate(item.updated_at || item.created_at));

  return rows;
}

/* ========================================================================== */
/* Sampul: gambar dari URL API, atau sampul tipografis otomatis               */
/* ========================================================================== */

function hashString(text) {
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  return hash;
}

function hashTone(seed) {
  const h = hashString(String(seed || 'flipplay'));
  const angle = (h % 50) - 25;
  const rightPos = 12 + (h % 30);
  const bottomPos = 8 + ((h >> 3) % 26);
  return { angle, rightPos, bottomPos };
}

function coverArtMarkup(item, meta, compact, hideLabel) {
  const title = escapeHtml(item.title || 'Tanpa judul');
  const tone = hashTone(item.title);

  if (compact) {
    const initial = escapeHtml((String(item.title || 'F').trim().charAt(0) || 'F').toUpperCase());
    return `
      <div class="absolute inset-0 flex flex-col items-center justify-between bg-gradient-to-br ${meta.cover} p-2 text-center" aria-hidden="true">
        <span class="text-[9px] font-semibold uppercase tracking-[0.18em] text-ink/50">${escapeHtml(meta.label)}</span>
        <span class="font-display text-2xl font-semibold leading-none text-ink/80">${initial}</span>
        <span class="h-0.5 w-4 rounded-full ${meta.dot} opacity-70"></span>
      </div>`;
  }

  return `
    <div class="absolute inset-0 flex flex-col justify-between bg-gradient-to-br ${meta.cover} p-4 sm:p-5" aria-hidden="true">
      <span class="pointer-events-none absolute -right-10 -top-10 size-32 rounded-full bg-white/45"></span>
      <span class="pointer-events-none absolute -bottom-12 -left-10 size-36 rounded-full border-[16px] border-white/35" style="transform: rotate(${tone.angle}deg)"></span>
      <span class="pointer-events-none absolute right-5 size-2.5 rounded-full bg-salmon/80" style="top: ${tone.rightPos * 0.8}%"></span>
      <span class="pointer-events-none absolute size-1.5 rounded-full bg-ink/25" style="left: ${tone.bottomPos}%; bottom: 14%"></span>
      ${hideLabel ? '<span></span>' : `<p class="relative text-[10px] font-semibold uppercase tracking-[0.22em] text-ink/55">FlipPlay · ${escapeHtml(meta.label)}</p>`}
      <div class="relative">
        <span class="mb-2.5 block h-1 w-7 rounded-full bg-ink/45"></span>
        <p class="line-clamp-4 font-display text-[1.35rem] font-semibold leading-[1.08] tracking-[-0.01em] text-ink sm:text-2xl">${title}</p>
        ${item.genre ? `<p class="mt-2 line-clamp-1 text-[11px] font-medium text-ink/60">${escapeHtml(item.genre)}</p>` : ''}
      </div>
    </div>`;
}

/**
 * Markup sampul media. Pastikan parent memiliki `position: relative` + rasio
 * (mis. `aspect-[3/4]`) dan kelas `group` bila ingin efek zoom saat hover.
 * Sampul tipografis selalu dirender di belakang; gambar dari API menimpanya
 * dan otomatis hilang bila gagal dimuat (fallback tetap tampil).
 * `hideLabel: true` menyembunyikan label jenis bawaan saat kartu sudah punya
 * chip jenis sendiri di atas sampul.
 */
export function coverMarkup(item, { compact = false, eager = false, hideLabel = false } = {}) {
  const meta = typeMeta(item.type);
  const thumb = typeof item.thumbnail === 'string' && item.thumbnail.trim() ? escapeHtml(item.thumbnail.trim()) : '';
  const title = escapeHtml(item.title || 'Tanpa judul');
  const loading = eager ? 'eager' : 'lazy';

  return `
    ${coverArtMarkup(item, meta, compact, hideLabel)}
    ${thumb ? `<img src="${thumb}" alt="Sampul ${title}" loading="${loading}" decoding="async" class="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]" onerror="this.remove()">` : ''}`;
}

/* ========================================================================== */
/* Toast & banner                                                             */
/* ========================================================================== */

const TOAST_STYLES = {
  success: { wrap: 'border-moss/30 bg-[#f3f8ef]', iconWrap: 'bg-moss text-white', iconName: 'check' },
  error: { wrap: 'border-danger/30 bg-[#fdf1ee]', iconWrap: 'bg-danger text-white', iconName: 'alert' },
  warning: { wrap: 'border-[#e2b25c]/50 bg-[#fff5e3]', iconWrap: 'bg-[#c4862a] text-white', iconName: 'alert' },
  info: { wrap: 'border-ink/10 bg-white/95', iconWrap: 'bg-plum text-cream', iconName: 'info' },
};

function getToastRoot() {
  let root = document.getElementById('toast-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'toast-root';
    root.className = 'pointer-events-none fixed inset-x-4 top-4 z-[100] flex flex-col items-end gap-2 sm:inset-x-auto sm:right-6 sm:top-6 sm:w-[380px]';
    root.setAttribute('aria-live', 'polite');
    document.body.appendChild(root);
  }
  return root;
}

/** Tampilkan notifikasi toast. `type`: success | error | warning | info */
export function showToast(message, type = 'info', { duration = 4800 } = {}) {
  if (!message) return;
  const style = TOAST_STYLES[type] || TOAST_STYLES.info;
  const root = getToastRoot();
  const el = document.createElement('div');
  el.className = `toast ${style.wrap}`;
  el.setAttribute('role', type === 'error' || type === 'warning' ? 'alert' : 'status');
  el.innerHTML = `
    <span class="toast-icon ${style.iconWrap}">${icon(style.iconName, 'size-3')}</span>
    <p class="min-w-0 flex-1 font-medium leading-6 text-ink">${escapeHtml(message)}</p>
    <button type="button" class="toast-close" aria-label="Tutup notifikasi">${icon('x', 'size-3.5')}</button>`;

  let timer = null;
  const dismiss = () => {
    if (!el.isConnected) return;
    clearTimeout(timer);
    el.style.transition = 'opacity .2s ease, transform .2s ease';
    el.style.opacity = '0';
    el.style.transform = 'translateY(-6px)';
    setTimeout(() => el.remove(), 220);
  };

  el.querySelector('.toast-close')?.addEventListener('click', dismiss);
  timer = setTimeout(dismiss, duration);
  root.appendChild(el);
}

const BANNER_STYLES = {
  success: { wrap: 'border-moss/30 bg-mint/70 text-[#2f4a2b]', iconWrap: 'bg-moss text-white', iconName: 'check' },
  error: { wrap: 'border-danger/25 bg-[#fdeeea] text-[#7c2d24]', iconWrap: 'bg-danger text-white', iconName: 'alert' },
  warning: { wrap: 'border-[#e2b25c]/50 bg-[#fff4df] text-[#6b4a16]', iconWrap: 'bg-[#c4862a] text-white', iconName: 'alert' },
  info: { wrap: 'border-ocean/25 bg-sky/70 text-[#274b5a]', iconWrap: 'bg-ocean text-white', iconName: 'info' },
};

/** Tampilkan banner inline (untuk pesan halaman/form) di dalam `container`. */
export function renderBanner(container, message, type = 'info') {
  if (!container) return;
  const style = BANNER_STYLES[type] || BANNER_STYLES.info;
  container.hidden = false;
  container.innerHTML = `
    <div class="flex animate-fade-in items-start gap-3 rounded-2xl border px-4 py-3 text-sm leading-6 ${style.wrap}" role="${type === 'error' || type === 'warning' ? 'alert' : 'status'}">
      <span class="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full ${style.iconWrap}" aria-hidden="true">${icon(style.iconName, 'size-3')}</span>
      <p class="min-w-0 flex-1 font-medium">${escapeHtml(message)}</p>
      <button type="button" data-banner-close class="-mr-1 grid size-6 shrink-0 place-items-center rounded-full opacity-60 transition hover:bg-black/5 hover:opacity-100" aria-label="Tutup pesan">${icon('x', 'size-3.5')}</button>
    </div>`;
  container.querySelector('[data-banner-close]')?.addEventListener('click', () => clearBanner(container));
}

export function clearBanner(container) {
  if (!container) return;
  container.hidden = true;
  container.innerHTML = '';
}

/** Tampilkan pesan flash (sekali pakai) sebagai toast — untuk beranda & studio. */
export function consumeFlashAsToast() {
  const flash = consumeFlash();
  if (flash) showToast(flash.message, flash.type);
  return flash;
}

/** Tampilkan pesan flash sebagai banner inline — untuk halaman login/register. */
export function consumeFlashAsBanner(container) {
  const flash = consumeFlash();
  if (flash) renderBanner(container, flash.message, flash.type);
  return flash;
}

/* ========================================================================== */
/* Loading tombol                                                             */
/* ========================================================================== */

/**
 * Nonaktifkan tombol + ganti isinya dengan spinner selama request berjalan.
 * Isi asli tombol disimpan dan dikembalikan saat `loading = false`.
 */
export function setButtonLoading(button, loading, loadingText = 'Memproses…') {
  if (!button) return;

  if (loading) {
    if (button.dataset.loading === 'true') return;
    button.dataset.originalHtml = button.innerHTML;
    button.dataset.loading = 'true';
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    button.innerHTML = `<span class="spinner" aria-hidden="true"></span><span>${escapeHtml(loadingText)}</span>`;
  } else {
    if (button.dataset.loading !== 'true') return;
    button.disabled = false;
    button.removeAttribute('aria-busy');
    button.innerHTML = button.dataset.originalHtml || '';
    delete button.dataset.loading;
    delete button.dataset.originalHtml;
  }
}

/* ========================================================================== */
/* Dialog konfirmasi (native <dialog>)                                        */
/* ========================================================================== */

/**
 * Dialog konfirmasi dengan loading state di tombol aksi.
 * `onConfirm` dijalankan saat tombol dikonfirmasi; bila melempar error,
 * dialog ditutup dan error dikembalikan ke pemanggil.
 *
 * @returns {Promise<{ confirmed: boolean, error?: Error }>}
 */
export function confirmDialog({
  title,
  message,
  confirmLabel = 'Ya, lanjutkan',
  loadingLabel = 'Memproses…',
  cancelLabel = 'Batal',
  tone = 'danger',
  onConfirm = async () => {},
}) {
  return new Promise((resolve) => {
    const dialog = document.createElement('dialog');
    dialog.className =
      'm-auto w-[min(92vw,460px)] rounded-3xl border border-ink/10 bg-[#fffaf4] p-0 text-ink shadow-lift';
    dialog.innerHTML = `
      <div class="p-6 sm:p-7">
        <div class="flex items-start gap-4">
          <span class="grid size-11 shrink-0 place-items-center rounded-2xl ${tone === 'danger' ? 'bg-danger/10 text-danger' : 'bg-plum/10 text-plum'}">${icon(tone === 'danger' ? 'trash' : 'info', 'size-5')}</span>
          <div class="min-w-0">
            <h2 class="font-display text-xl font-semibold leading-snug tracking-[-0.01em]">${escapeHtml(title || 'Konfirmasi')}</h2>
            <p class="mt-2 text-sm leading-6 text-ink-muted">${escapeHtml(message || '')}</p>
          </div>
        </div>
        <div class="mt-7 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" data-dialog-cancel class="btn btn-outline">${escapeHtml(cancelLabel)}</button>
          <button type="button" data-dialog-confirm class="btn ${tone === 'danger' ? 'btn-danger' : 'btn-primary'}">${escapeHtml(confirmLabel)}</button>
        </div>
      </div>`;

    document.body.appendChild(dialog);
    const cancelBtn = qs('[data-dialog-cancel]', dialog);
    const confirmBtn = qs('[data-dialog-confirm]', dialog);
    let busy = false;
    let settled = false;

    const finish = (result) => {
      if (settled) return;
      settled = true;
      if (dialog.open) dialog.close();
      dialog.remove();
      resolve(result);
    };

    cancelBtn.addEventListener('click', () => {
      if (!busy) finish({ confirmed: false });
    });
    dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      if (!busy) finish({ confirmed: false });
    });
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog && !busy) finish({ confirmed: false });
    });

    confirmBtn.addEventListener('click', async () => {
      if (busy) return;
      busy = true;
      cancelBtn.disabled = true;
      setButtonLoading(confirmBtn, true, loadingLabel);
      try {
        await onConfirm();
        finish({ confirmed: true });
      } catch (error) {
        busy = false;
        finish({ confirmed: false, error });
      }
    });

    dialog.showModal();
  });
}

/* ========================================================================== */
/* Navbar sadar-role + logout                                                 */
/* ========================================================================== */

let logoutInFlight = false;

/**
 * Render navbar ke `<header id="site-header">` sesuai status sesi:
 * - Tamu: Masuk / Daftar.
 * - Login: nama + badge role + Keluar.
 * - Menu "Creator Studio" HANYA dirender untuk role creator.
 */
export function initNavbar({ active = '' } = {}) {
  const header = document.getElementById('site-header');
  if (!header) return;

  const user = getUser();
  const loggedIn = Boolean(user && getToken());
  const creator = loggedIn && user.role === 'creator';
  const displayName = loggedIn ? String(user.name || 'Pengguna') : '';
  const initial = (displayName.trim().charAt(0) || '?').toUpperCase();

  const studioLink = (mobile = false) =>
    creator
      ? `<a href="/studio.html" class="${mobile ? 'flex items-center gap-2.5 rounded-2xl bg-plum/10 px-4 py-3 text-sm font-semibold text-plum transition hover:bg-plum/15' : `nav-link ${active === 'studio' ? 'bg-plum/15 text-plum' : 'bg-plum/10 text-plum hover:bg-plum/15 hover:text-plum'}`}" ${active === 'studio' ? 'aria-current="page"' : ''}>
          ${icon('sparkles', 'size-4')}<span>Creator Studio</span>
        </a>`
      : '';

  const desktopAuth = loggedIn
    ? `
      <div class="flex items-center gap-2">
        <div class="flex items-center gap-2 rounded-full border border-ink/10 bg-white/60 py-1 pl-1 pr-3">
          <span class="grid size-8 place-items-center rounded-full ${creator ? 'bg-plum text-cream' : 'bg-ink text-cream'} text-xs font-semibold" aria-hidden="true">${escapeHtml(initial)}</span>
          <span class="max-w-[140px] truncate text-sm font-medium text-ink">${escapeHtml(displayName)}</span>
          <span class="chip ${creator ? 'bg-plum/12 text-plum' : 'bg-ink/8 text-ink-muted'}">${creator ? 'Creator' : 'User'}</span>
        </div>
        <button type="button" data-action="logout" class="btn btn-ghost btn-sm" aria-label="Keluar dari akun">${icon('logout', 'size-4')}<span>Keluar</span></button>
      </div>`
    : `
      <div class="flex items-center gap-2">
        <a href="/login.html" class="btn btn-ghost btn-sm">Masuk</a>
        <a href="/register.html" class="btn btn-primary btn-sm">Daftar gratis</a>
      </div>`;

  const mobileAuth = loggedIn
    ? `
      <div class="rounded-2xl border border-ink/10 bg-white/60 p-4">
        <div class="flex items-center gap-3">
          <span class="grid size-10 shrink-0 place-items-center rounded-full ${creator ? 'bg-plum text-cream' : 'bg-ink text-cream'} text-sm font-semibold" aria-hidden="true">${escapeHtml(initial)}</span>
          <div class="min-w-0">
            <p class="truncate text-sm font-semibold text-ink">${escapeHtml(displayName)}</p>
            <p class="truncate text-xs text-ink-muted">${escapeHtml(user.email || '')}</p>
          </div>
          <span class="chip ml-auto ${creator ? 'bg-plum/12 text-plum' : 'bg-ink/8 text-ink-muted'}">${creator ? 'Creator' : 'User'}</span>
        </div>
        <button type="button" data-action="logout" class="btn btn-outline mt-4 w-full" aria-label="Keluar dari akun">${icon('logout', 'size-4')}<span>Keluar</span></button>
      </div>`
    : `
      <div class="grid grid-cols-2 gap-2">
        <a href="/login.html" class="btn btn-outline w-full">Masuk</a>
        <a href="/register.html" class="btn btn-primary w-full">Daftar</a>
      </div>`;

  header.innerHTML = `
    <div class="sticky top-0 z-40 border-b border-ink/10 bg-canvas/85 backdrop-blur-md">
      <nav class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-5 sm:px-8" aria-label="Navigasi utama">
        <a href="/index.html" class="group relative flex shrink-0 items-center text-[22px] font-bold tracking-[-0.5px] text-ink" aria-label="FlipPlay — beranda">
          flip<span class="text-plum">play</span>
          <span class="absolute -bottom-0.5 left-0 size-1.5 rounded-full bg-salmon transition-transform group-hover:translate-x-0.5" aria-hidden="true"></span>
        </a>

        <div class="hidden items-center gap-1 md:flex">
          <a href="/index.html" class="nav-link ${active === 'home' ? 'nav-link-active' : ''}" ${active === 'home' ? 'aria-current="page"' : ''}>Beranda</a>
          <a href="/index.html#rak-cerita" class="nav-link">Rak Cerita</a>
          ${studioLink(false)}
        </div>

        <div class="hidden md:flex">${desktopAuth}</div>

        <button type="button" id="nav-toggle" class="grid size-10 place-items-center rounded-full border border-ink/10 bg-white/60 text-ink transition hover:bg-white md:hidden" aria-expanded="false" aria-controls="nav-mobile" aria-label="Buka menu navigasi">
          <span data-menu-open>${icon('menu', 'size-5')}</span>
          <span data-menu-close hidden>${icon('x', 'size-5')}</span>
        </button>
      </nav>

      <div id="nav-mobile" class="hidden border-t border-ink/10 bg-canvas/95 px-5 pb-5 pt-3 md:hidden">
        <div class="flex flex-col gap-1">
          <a href="/index.html" class="rounded-2xl px-4 py-3 text-sm font-medium ${active === 'home' ? 'bg-ink/5 text-ink' : 'text-ink/75 hover:bg-ink/5'}">Beranda</a>
          <a href="/index.html#rak-cerita" class="rounded-2xl px-4 py-3 text-sm font-medium text-ink/75 transition hover:bg-ink/5">Rak Cerita</a>
          ${studioLink(true)}
        </div>
        <div class="mt-4">${mobileAuth}</div>
      </div>
    </div>`;

  /* ----- Toggle menu mobile ----- */
  const nav = qs('nav', header);
  const toggle = qs('#nav-toggle', header);
  const mobileMenu = qs('#nav-mobile', header);
  const openIcon = qs('[data-menu-open]', header);
  const closeIcon = qs('[data-menu-close]', header);

  const setMenu = (open) => {
    mobileMenu.classList.toggle('hidden', !open);
    openIcon.hidden = open;
    closeIcon.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Tutup menu navigasi' : 'Buka menu navigasi');
  };

  toggle?.addEventListener('click', () => setMenu(mobileMenu.classList.contains('hidden')));
  mobileMenu?.addEventListener('click', (event) => {
    if (event.target.closest('a')) setMenu(false);
  });
  document.addEventListener('click', (event) => {
    if (mobileMenu.classList.contains('hidden')) return;
    if (!nav.contains(event.target) && !mobileMenu.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !mobileMenu.classList.contains('hidden')) {
      setMenu(false);
      toggle.focus();
    }
  });
  window.matchMedia('(min-width: 768px)').addEventListener('change', (event) => {
    if (event.matches) setMenu(false);
  });

  /* ----- Logout (protected action) ----- */
  qsa('[data-action="logout"]', header).forEach((button) => {
    button.addEventListener('click', async () => {
      if (logoutInFlight) return;
      logoutInFlight = true;

      const buttons = qsa('[data-action="logout"]', header);
      buttons.forEach((btn) => {
        btn.disabled = true;
        btn.setAttribute('aria-busy', 'true');
      });
      setButtonLoading(button, true, 'Keluar…');

      try {
        // Token yang sudah dihapus/kedaluwarsa → 401 → api.js arahkan ke login + pesan sesi berakhir.
        await api.post('/auth/logout', undefined, { auth: true });
        clearSession();
        setFlash('Anda berhasil keluar. Sampai jumpa lagi!', 'success');
        window.location.replace('/index.html');
      } catch (error) {
        logoutInFlight = false;
        buttons.forEach((btn) => {
          btn.disabled = false;
          btn.removeAttribute('aria-busy');
        });
        setButtonLoading(button, false);
        if (error?.status === 401 || error?.status === 403) return; // sedang dialihkan oleh api.js
        showToast(error?.message || 'Gagal keluar. Silakan coba lagi.', 'error');
      }
    });
  });
}

/* ========================================================================== */
/* Password visibility toggle                                                 */
/* ========================================================================== */

/** Pasang toggle lihat/sembunyikan password untuk semua `[data-toggle-password]`. */
export function initPasswordToggles(root = document) {
  qsa('[data-toggle-password]', root).forEach((button) => {
    const target = document.getElementById(button.dataset.togglePassword || '');
    if (!target) return;
    const iconOn = button.querySelector('[data-eye-on]');
    const iconOff = button.querySelector('[data-eye-off]');

    button.addEventListener('click', () => {
      const show = target.type === 'password';
      target.type = show ? 'text' : 'password';
      button.setAttribute('aria-label', show ? 'Sembunyikan password' : 'Tampilkan password');
      button.setAttribute('aria-pressed', String(show));
      if (iconOn) iconOn.hidden = !show;
      if (iconOff) iconOff.hidden = show;
    });
  });
}
