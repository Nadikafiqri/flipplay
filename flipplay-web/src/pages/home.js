import '../style.css';
import { api } from '../lib/api.js';
import { getUser, isCreator, isLoggedIn } from '../lib/session.js';
import {
  MEDIA_TYPES,
  consumeFlashAsToast,
  coverMarkup,
  detailRows,
  escapeHtml,
  extractList,
  formatRating,
  icon,
  initNavbar,
  mediaMetaLine,
  qs,
  statusMeta,
  typeMeta,
} from '../lib/ui.js';

/* ========================================================================== */
/* Elemen & state                                                             */
/* ========================================================================== */

const els = {
  grid: qs('#catalog-grid'),
  loading: qs('#catalog-loading'),
  error: qs('#catalog-error'),
  empty: qs('#catalog-empty'),
  count: qs('#result-count'),
  search: qs('#search'),
  searchClear: qs('#search-clear'),
  filters: qs('#type-filters'),
  refresh: qs('#refresh-btn'),
  refreshIcon: qs('#refresh-btn [data-refresh-icon]'),
  heroCount: qs('#hero-count'),
  heroCta: qs('#hero-cta'),
  creatorBand: qs('#creator-band'),
  dialog: qs('#media-dialog'),
};

const state = {
  keyword: '',
  type: '',
  items: [],
  controller: null,
  loading: false,
};

let searchTimer = null;

/* ========================================================================== */
/* Render: sampul, kartu, skeleton, status                                    */
/* ========================================================================== */

function statusDot(status) {
  if (status === 'ongoing') return 'bg-moss';
  if (status === 'completed') return 'bg-ocean';
  if (status === 'hiatus') return 'bg-salmon';
  return 'bg-ink/30';
}

function cardMarkup(item) {
  const meta = typeMeta(item.type);
  const status = statusMeta(item.status);
  const metaLine = mediaMetaLine(item);
  const title = escapeHtml(item.title || 'Tanpa judul');
  const genre = item.genre || 'Tanpa genre';

  return `
    <article class="media-card group relative flex flex-col rounded-[22px] border border-ink/10 bg-white/70 p-2 shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-lift">
      <div class="relative aspect-[3/4] w-full overflow-hidden rounded-[16px] group-hover:shadow-sm">
        ${coverMarkup(item, { hideLabel: true })}
        <span class="chip absolute left-2.5 top-2.5 z-10 ${meta.chip} shadow-sm">${escapeHtml(meta.label)}</span>
        <span class="absolute right-2.5 top-2.5 z-10 inline-flex items-center gap-1 rounded-full bg-ink/80 px-2 py-1 text-[11px] font-semibold leading-none text-cream backdrop-blur-sm">
          ${icon('star', 'size-3 text-[#f2c56b]')}${escapeHtml(formatRating(item.rating))}
        </span>
      </div>
      <div class="flex flex-1 flex-col px-2 pb-2 pt-3.5">
        <h3 class="line-clamp-2 font-display text-lg font-semibold leading-snug tracking-[-0.01em] text-ink">${title}</h3>
        <p class="mt-1.5 line-clamp-1 text-xs text-ink-muted">${escapeHtml(genre)}</p>
        <div class="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-medium text-ink-muted">
          ${metaLine ? `<span>${escapeHtml(metaLine)}</span>` : ''}
          ${metaLine && status ? `<span class="size-1 rounded-full bg-ink/20" aria-hidden="true"></span>` : ''}
          ${status ? `<span class="inline-flex items-center gap-1.5"><span class="size-1.5 rounded-full ${statusDot(item.status)}" aria-hidden="true"></span>${escapeHtml(status.label)}</span>` : ''}
        </div>
      </div>
      <button type="button" class="absolute inset-0 z-20 rounded-[22px] focus-visible:outline-none" data-open-media="${escapeHtml(String(item.id))}" aria-label="Lihat detail ${title}"></button>
    </article>`;
}

function skeletonCardMarkup() {
  return `
    <div class="rounded-[22px] border border-ink/10 bg-white/50 p-2" aria-hidden="true">
      <div class="skeleton aspect-[3/4] w-full rounded-[16px]"></div>
      <div class="px-2 pb-2 pt-4">
        <div class="skeleton h-4 w-4/5 rounded-full"></div>
        <div class="skeleton mt-2 h-3 w-3/5 rounded-full"></div>
        <div class="skeleton mt-4 h-3 w-2/3 rounded-full"></div>
      </div>
    </div>`;
}

function renderFilters() {
  const options = [{ value: '', label: 'Semua' }, ...MEDIA_TYPES];
  els.filters.innerHTML = options
    .map((option) => {
      const active = state.type === option.value;
      const classes = active
        ? 'border-primary bg-primary text-cream shadow-sm'
        : 'border-ink/10 bg-white/70 text-ink/70 hover:border-ink/25 hover:text-ink';
      return `<button type="button" data-type="${option.value}" aria-pressed="${active}" class="chip shrink-0 border px-3.5 py-2 text-xs transition ${classes}">${escapeHtml(option.label)}</button>`;
    })
    .join('');
}

function setLoadingUI(loading, { initial = false } = {}) {
  state.loading = loading;

  els.refresh.disabled = loading;
  els.refresh.setAttribute('aria-busy', String(loading));
  els.refreshIcon?.classList.toggle('animate-spin', loading);

  if (loading) {
    els.error.hidden = true;
    els.empty.hidden = true;

    if (initial || state.items.length === 0) {
      els.loading.innerHTML = Array.from({ length: 8 }, skeletonCardMarkup).join('');
      els.loading.hidden = false;
      els.grid.hidden = true;
      els.count.textContent = 'Memuat rak cerita…';
    } else {
      // Refetch karena filter/pencarian: kartu lama tetap tampil (redup) agar tidak berkedip.
      els.loading.hidden = true;
      els.grid.classList.add('pointer-events-none', 'opacity-50');
      els.grid.setAttribute('aria-busy', 'true');
      els.count.textContent = 'Memperbarui rak cerita…';
    }
  } else {
    els.loading.hidden = true;
    els.loading.innerHTML = '';
    els.grid.classList.remove('pointer-events-none', 'opacity-50');
    els.grid.removeAttribute('aria-busy');
  }
}

function showCatalogError(message) {
  els.grid.hidden = true;
  els.grid.innerHTML = '';
  els.empty.hidden = true;
  els.error.hidden = false;
  els.error.innerHTML = `
    <div class="mx-auto flex max-w-lg flex-col items-center rounded-3xl border border-danger/20 bg-[#fdf1ee] px-6 py-10 text-center">
      <span class="grid size-12 place-items-center rounded-2xl bg-danger/10 text-danger">${icon('alert', 'size-6')}</span>
      <h3 class="mt-4 font-display text-2xl font-semibold tracking-[-0.01em]">Rak cerita belum bisa dimuat</h3>
      <p class="mt-2 text-sm leading-6 text-ink-muted">${escapeHtml(message)}</p>
      <button type="button" id="catalog-retry" class="btn btn-primary mt-5">${icon('refresh', 'size-4')} Coba lagi</button>
    </div>`;
  els.count.textContent = 'Gagal memuat konten';
  els.error.querySelector('#catalog-retry')?.addEventListener('click', () => loadMedia());
}

function showEmptyState(filtered) {
  els.grid.hidden = true;
  els.grid.innerHTML = '';
  els.error.hidden = true;
  els.empty.hidden = false;

  if (filtered) {
    els.empty.innerHTML = `
      <div class="mx-auto flex max-w-lg flex-col items-center rounded-3xl border border-ink/10 bg-white/60 px-6 py-12 text-center">
        <span class="grid size-12 place-items-center rounded-2xl bg-lilac text-plum">${icon('search', 'size-6')}</span>
        <h3 class="mt-4 font-display text-2xl font-semibold tracking-[-0.01em]">Belum ada cerita yang cocok</h3>
        <p class="mt-2 max-w-sm text-sm leading-6 text-ink-muted">Coba kata kunci lain atau hapus filter jenis konten untuk melihat seluruh rak.</p>
        <button type="button" id="empty-reset" class="btn btn-outline btn-sm mt-5">Reset pencarian &amp; filter</button>
      </div>`;
    els.empty.querySelector('#empty-reset')?.addEventListener('click', resetFilters);
  } else {
    els.empty.innerHTML = `
      <div class="mx-auto flex max-w-lg flex-col items-center rounded-3xl border border-ink/10 bg-white/60 px-6 py-12 text-center">
        <span class="grid size-12 place-items-center rounded-2xl bg-mint text-moss">${icon('book', 'size-6')}</span>
        <h3 class="mt-4 font-display text-2xl font-semibold tracking-[-0.01em]">Rak cerita masih kosong</h3>
        <p class="mt-2 max-w-sm text-sm leading-6 text-ink-muted">Belum ada konten yang ditambahkan creator. Coba muat ulang beberapa saat lagi.</p>
        <button type="button" id="empty-retry" class="btn btn-outline btn-sm mt-5">${icon('refresh', 'size-3.5')} Muat ulang</button>
      </div>`;
    els.empty.querySelector('#empty-retry')?.addEventListener('click', () => loadMedia());
  }
}

function renderCatalog() {
  const items = state.items;
  const filtered = Boolean(state.keyword || state.type);

  if (items.length === 0) {
    els.count.textContent = filtered ? 'Tidak ada judul yang cocok' : 'Rak cerita masih kosong';
    showEmptyState(filtered);
    return;
  }

  els.empty.hidden = true;
  els.error.hidden = true;
  els.grid.hidden = false;
  els.grid.innerHTML = items.map(cardMarkup).join('');

  const keywordLabel = state.keyword ? ` untuk “${state.keyword}”` : '';
  els.count.textContent = filtered
    ? `${items.length} judul ditemukan${keywordLabel}`
    : `${items.length} judul di rak cerita`;
}

/* ========================================================================== */
/* Ambil data: GET /api/media (+ ?search= & ?type=)                           */
/* ========================================================================== */

async function loadMedia({ initial = false } = {}) {
  if (state.controller) state.controller.abort();
  const controller = new AbortController();
  state.controller = controller;

  const hasItems = state.items.length > 0;
  setLoadingUI(true, { initial: initial || !hasItems });

  const params = new URLSearchParams();
  if (state.keyword) params.set('search', state.keyword);
  if (state.type) params.set('type', state.type);
  const query = params.toString() ? `?${params.toString()}` : '';

  try {
    const { data } = await api.get(`/media${query}`, { signal: controller.signal });
    if (controller.signal.aborted) return;

    state.items = extractList(data);
    setLoadingUI(false);
    renderCatalog();

    // Jumlah di hero mengikuti rak penuh (tanpa filter).
    if (!state.keyword && !state.type) {
      els.heroCount.textContent = String(state.items.length);
    }
  } catch (error) {
    if (error?.name === 'AbortError') return;
    setLoadingUI(false);
    showCatalogError(error?.message || 'Gagal memuat konten FlipPlay.');
  } finally {
    if (state.controller === controller) state.controller = null;
  }
}

function resetFilters() {
  clearTimeout(searchTimer);
  state.keyword = '';
  state.type = '';
  els.search.value = '';
  els.searchClear.hidden = true;
  renderFilters();
  loadMedia();
  els.search.focus();
}

/* ========================================================================== */
/* Dialog detail konten                                                       */
/* ========================================================================== */

function openMediaDialog(item) {
  const meta = typeMeta(item.type);
  const status = statusMeta(item.status);
  const genres = String(item.genre || '')
    .split(',')
    .map((genre) => genre.trim())
    .filter(Boolean);
  const rows = detailRows(item);
  const title = escapeHtml(item.title || 'Tanpa judul');

  els.dialog.innerHTML = `
    <div class="max-h-[90vh] overflow-y-auto">
      <div class="relative grid gap-6 p-5 sm:grid-cols-[250px_1fr] sm:gap-7 sm:p-7">
        <button type="button" data-dialog-close class="absolute right-4 top-4 z-10 grid size-9 place-items-center rounded-full border border-ink/10 bg-white/85 text-ink transition hover:bg-white" aria-label="Tutup detail konten">
          ${icon('x', 'size-4')}
        </button>

        <div class="relative mx-auto aspect-[3/4] w-full max-w-[230px] overflow-hidden rounded-2xl shadow-card sm:mx-0 sm:max-w-none">
          <div class="group relative h-full w-full">${coverMarkup(item, { eager: true })}</div>
        </div>

        <div class="min-w-0 sm:pr-8">
          <div class="flex flex-wrap items-center gap-2">
            <span class="chip ${meta.chip}">${escapeHtml(meta.label)}</span>
            ${status ? `<span class="chip ${status.chip}">${escapeHtml(status.label)}</span>` : ''}
          </div>
          <h2 id="media-dialog-title" class="mt-3 font-display text-3xl font-semibold leading-[1.1] tracking-[-0.015em] text-ink">${title}</h2>

          <p class="mt-3 flex items-center gap-1.5 text-sm text-ink-muted">
            <span class="inline-flex items-center gap-1 font-semibold text-ink">${icon('star', 'size-4 text-[#d99a2b]')}${escapeHtml(formatRating(item.rating))}</span>
            <span>/ 10</span>
            <span class="mx-1 size-1 rounded-full bg-ink/20" aria-hidden="true"></span>
            <span>Dirilis ${escapeHtml(item.year ?? '–')}</span>
          </p>

          ${genres.length ? `<div class="mt-4 flex flex-wrap gap-1.5">${genres.map((genre) => `<span class="rounded-full border border-ink/10 bg-white/70 px-2.5 py-1 text-xs font-medium text-ink/75">${escapeHtml(genre)}</span>`).join('')}</div>` : ''}

          <dl class="mt-6 grid grid-cols-2 gap-x-5 gap-y-4 border-t border-ink/10 pt-5 text-sm">
            ${rows
              .map(
                (row) => `
                <div>
                  <dt class="text-xs text-ink-muted">${escapeHtml(row.label)}</dt>
                  <dd class="mt-0.5 break-words font-medium text-ink">${escapeHtml(row.value)}</dd>
                </div>`
              )
              .join('')}
          </dl>

          ${
            item.thumbnail
              ? `<a href="${escapeHtml(item.thumbnail)}" target="_blank" rel="noopener" class="mt-6 inline-flex items-center gap-1.5 text-xs font-medium text-plum underline decoration-plum/40 underline-offset-4 transition hover:text-ink">${icon('external', 'size-3.5')} Buka file sampul dari API</a>`
              : ''
          }
        </div>
      </div>
    </div>`;

  els.dialog.setAttribute('aria-labelledby', 'media-dialog-title');
  els.dialog.querySelector('[data-dialog-close]')?.addEventListener('click', () => els.dialog.close());

  if (!els.dialog.open) els.dialog.showModal();
}

/* ========================================================================== */
/* Konten dinamis sesuai role (hero CTA + band informasi)                     */
/* ========================================================================== */

function renderRoleAwareContent() {
  const loggedIn = isLoggedIn();
  const creator = isCreator();
  const user = getUser();
  const firstName = user?.name ? String(user.name).trim().split(/\s+/)[0] : '';

  /* --- CTA sekunder di hero --- */
  if (creator) {
    els.heroCta.innerHTML = `<a href="/studio.html" class="btn btn-outline btn-lg">${icon('sparkles', 'size-4 text-plum')} Buka Creator Studio</a>`;
  } else if (loggedIn) {
    els.heroCta.innerHTML = `<a href="#creator" class="btn btn-outline btn-lg">Kenali FlipPlay</a>`;
  } else {
    els.heroCta.innerHTML = `<a href="/login.html" class="btn btn-outline btn-lg">Masuk ke akun</a>`;
  }

  /* --- Band di bawah rak --- */
  if (creator) {
    els.creatorBand.innerHTML = `
      <div class="grid items-center gap-8 rounded-[32px] border border-ink/10 bg-white/55 p-7 sm:p-10 lg:grid-cols-[1.2fr_0.8fr]">
        <div>
          <p class="text-xs font-semibold uppercase tracking-[0.2em] text-plum">Meja kerja creator</p>
          <h2 class="mt-3 text-balance font-display text-3xl font-semibold tracking-[-0.02em] sm:text-4xl">Ceritamu sudah menunggu, ${escapeHtml(firstName || 'Creator')}.</h2>
          <p class="mt-3 max-w-xl text-sm leading-6 text-ink-muted sm:text-base">Tambah konten baru, unggah sampul, atau perbarui cerita yang sudah tayang — semuanya dari satu Creator Studio dan langsung muncul di rak ini.</p>
          <a href="/studio.html" class="btn btn-primary mt-6">${icon('sparkles', 'size-4')} Buka Creator Studio ${icon('arrowRight', 'size-4')}</a>
        </div>
        <ul class="grid gap-3 text-sm">
          <li class="flex items-start gap-3 rounded-2xl border border-ink/10 bg-white/70 p-3.5"><span class="grid size-8 shrink-0 place-items-center rounded-xl bg-sky text-ocean">${icon('upload', 'size-4')}</span><span><span class="block font-semibold text-ink">Unggah sampul via FormData</span><span class="mt-0.5 block text-xs leading-5 text-ink-muted">JPG, PNG, atau WEBP maksimal 2 MB.</span></span></li>
          <li class="flex items-start gap-3 rounded-2xl border border-ink/10 bg-white/70 p-3.5"><span class="grid size-8 shrink-0 place-items-center rounded-xl bg-mint text-moss">${icon('shield', 'size-4')}</span><span><span class="block font-semibold text-ink">Akses khusus role creator</span><span class="mt-0.5 block text-xs leading-5 text-ink-muted">Terlindungi token JWT dan middleware role di backend.</span></span></li>
        </ul>
      </div>`;
  } else if (loggedIn) {
    els.creatorBand.innerHTML = `
      <div class="grid items-center gap-8 rounded-[32px] border border-ink/10 bg-white/55 p-7 sm:p-10 lg:grid-cols-[1.2fr_0.8fr]">
        <div>
          <p class="text-xs font-semibold uppercase tracking-[0.2em] text-plum">Selamat menikmati cerita</p>
          <h2 class="mt-3 text-balance font-display text-3xl font-semibold tracking-[-0.02em] sm:text-4xl">Halo, ${escapeHtml(firstName || 'penikmat cerita')}. Sudah ketemu favoritmu?</h2>
          <p class="mt-3 max-w-xl text-sm leading-6 text-ink-muted sm:text-base">Semua judul di rak FlipPlay dikurasi oleh para creator. Kembali lagi nanti — cerita baru terus ditambahkan.</p>
          <a href="#rak-cerita" class="btn btn-outline mt-6">${icon('book', 'size-4')} Jelajahi rak sekali lagi</a>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div class="rounded-2xl border border-ink/10 bg-sky/70 p-4"><p class="font-display text-3xl font-semibold leading-none text-ink">4</p><p class="mt-2 text-xs font-medium text-ink/70">Jenis hiburan dalam satu rak</p></div>
          <div class="rounded-2xl border border-ink/10 bg-mint/70 p-4"><p class="font-display text-3xl font-semibold leading-none text-ink">1</p><p class="mt-2 text-xs font-medium text-ink/70">Akun untuk semua ceritamu</p></div>
          <div class="col-span-2 rounded-2xl border border-ink/10 bg-lilac/70 p-4"><p class="text-sm font-semibold text-ink">Punya cerita sendiri?</p><p class="mt-1 text-xs leading-5 text-ink/70">Akun dengan role creator dapat mengelola konten lewat Creator Studio.</p></div>
        </div>
      </div>`;
  } else {
    els.creatorBand.innerHTML = `
      <div class="grid items-center gap-8 rounded-[32px] border border-ink/10 bg-white/55 p-7 sm:p-10 lg:grid-cols-[1.2fr_0.8fr]">
        <div>
          <p class="text-xs font-semibold uppercase tracking-[0.2em] text-plum">Jadi bagian dari FlipPlay</p>
          <h2 class="mt-3 text-balance font-display text-3xl font-semibold tracking-[-0.02em] sm:text-4xl">Punya cerita yang layak <span class="italic text-plum">dinikmati banyak orang?</span></h2>
          <p class="mt-3 max-w-xl text-sm leading-6 text-ink-muted sm:text-base">Daftar gratis untuk mulai menjelajah rak cerita. Konten FlipPlay dikurasi oleh para creator — dan kamu bisa masuk dengan akun demo untuk mencoba keduanya.</p>
          <div class="mt-6 flex flex-col gap-2 sm:flex-row">
            <a href="/register.html" class="btn btn-primary">Daftar gratis ${icon('arrowRight', 'size-4')}</a>
            <a href="/login.html" class="btn btn-outline">Masuk ke akun</a>
          </div>
        </div>
        <ul class="grid gap-3 text-sm">
          <li class="flex items-start gap-3 rounded-2xl border border-ink/10 bg-white/70 p-3.5"><span class="grid size-8 shrink-0 place-items-center rounded-xl bg-sky text-ocean">${icon('film', 'size-4')}</span><span><span class="block font-semibold text-ink">Anime &amp; drama</span><span class="mt-0.5 block text-xs leading-5 text-ink-muted">Temukan tontonan sesuai suasana hatimu.</span></span></li>
          <li class="flex items-start gap-3 rounded-2xl border border-ink/10 bg-white/70 p-3.5"><span class="grid size-8 shrink-0 place-items-center rounded-xl bg-lilac text-plum">${icon('book', 'size-4')}</span><span><span class="block font-semibold text-ink">Manga &amp; light novel</span><span class="mt-0.5 block text-xs leading-5 text-ink-muted">Dari chapter pertama sampai tamat.</span></span></li>
        </ul>
      </div>`;
  }
}

/* ========================================================================== */
/* Event & inisialisasi                                                       */
/* ========================================================================== */

function bindEvents() {
  /* Pencarian real-time (debounce 320ms, request lama dibatalkan) */
  els.search.addEventListener('input', () => {
    const value = els.search.value.trim();
    els.searchClear.hidden = value.length === 0;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      if (value === state.keyword) return;
      state.keyword = value;
      loadMedia();
    }, 320);
  });

  els.search.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    clearTimeout(searchTimer);
    const value = els.search.value.trim();
    if (value !== state.keyword) {
      state.keyword = value;
      loadMedia();
    }
  });

  els.searchClear.addEventListener('click', () => {
    clearTimeout(searchTimer);
    els.search.value = '';
    els.searchClear.hidden = true;
    if (state.keyword) {
      state.keyword = '';
      loadMedia();
    }
    els.search.focus();
  });

  /* Filter jenis konten */
  els.filters.addEventListener('click', (event) => {
    const button = event.target.closest('[data-type]');
    if (!button) return;
    const nextType = button.dataset.type || '';
    if (nextType === state.type) return;
    state.type = nextType;
    renderFilters();
    loadMedia();
  });

  /* Muat ulang manual */
  els.refresh.addEventListener('click', () => loadMedia());

  /* Klik kartu → dialog detail */
  els.grid.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-open-media]');
    if (!trigger) return;
    const item = state.items.find((media) => String(media.id) === trigger.dataset.openMedia);
    if (item) openMediaDialog(item);
  });

  /* Tutup dialog saat klik area gelap di luar konten */
  els.dialog.addEventListener('click', (event) => {
    if (event.target === els.dialog) els.dialog.close();
  });

  /* Kembali dari Creator Studio via tombol Back (bfcache) → segarkan data */
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) loadMedia();
  });
}

function init() {
  initNavbar({ active: 'home' });
  consumeFlashAsToast();
  renderFilters();
  renderRoleAwareContent();
  bindEvents();
  loadMedia({ initial: true });
}

init();
