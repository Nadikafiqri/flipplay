import '../style.css';
import { ApiError, api } from '../lib/api.js';
import {
  applyServerErrors,
  bindFieldClear,
  clearAllFieldErrors,
  clearFieldError,
  focusFirstInvalid,
  setFieldError,
} from '../lib/forms.js';
import { requireCreator } from '../lib/guard.js';
import { getUser } from '../lib/session.js';
import {
  clearBanner,
  confirmDialog,
  consumeFlashAsToast,
  coverMarkup,
  escapeHtml,
  extractList,
  formatDate,
  formatFileSize,
  formatRating,
  icon,
  initNavbar,
  mediaMetaLine,
  qs,
  qsa,
  renderBanner,
  setButtonLoading,
  showToast,
  statusMeta,
  typeMeta,
} from '../lib/ui.js';

const MAX_FILE_BYTES = 2 * 1024 * 1024;
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
const DETAIL_FIELDS = ['episodes', 'studio', 'chapters', 'volumes', 'author', 'network', 'country'];
const PREFERS_REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Seluruh logika Creator Studio:
 * - GET  /api/studio/media          → daftar konten (loading / error / empty)
 * - POST /api/studio/media          → tambah konten (FormData)
 * - POST /api/studio/media/{id}     → ubah konten (FormData + _method=PUT)
 * - DELETE /api/studio/media/{id}   → hapus konten (dengan dialog konfirmasi)
 */
function initStudio() {
  /* ------------------------------ Elemen ------------------------------ */
  const els = {
    header: qs('#site-header'),
    formPanel: qs('#form-panel'),
    form: qs('#media-form'),
    formError: qs('#form-error'),
    uploadResult: qs('#upload-result'),
    formEyebrow: qs('#form-eyebrow'),
    formTitle: qs('#form-title'),
    formSubtitle: qs('#form-subtitle'),
    editBadge: qs('#edit-badge'),
    submitBtn: qs('#submit-btn'),
    cancelEditBtn: qs('#cancel-edit-btn'),
    titleInput: qs('#field-title'),
    titleCounter: qs('#title-counter'),
    typeSelect: qs('#field-type'),
    statusSelect: qs('#field-status'),
    fileNameInput: qs('#field-thumbnail'),
    dropzone: qs('#dropzone'),
    thumbPreview: qs('#thumb-preview'),
    userName: qs('#studio-user-name'),
    statTotal: qs('#stat-total'),
    statCover: qs('#stat-cover'),
    statTypes: qs('#stat-types'),
    listCount: qs('#list-count'),
    refreshListBtn: qs('#refresh-list-btn'),
    refreshListIcon: qs('#refresh-list-btn [data-refresh-icon]'),
    listLoading: qs('#studio-loading'),
    listError: qs('#studio-error'),
    listEmpty: qs('#studio-empty'),
    list: qs('#studio-list'),
  };
  const fileInput = els.fileNameInput;

  /* ------------------------------- State ------------------------------- */
  const state = {
    items: [],
    editingItem: null,
    existingThumbnail: null,
    selectedFile: null,
    previewUrl: null,
    listController: null,
    saving: false,
  };

  /* ---------------------- Helper field & thumbnail --------------------- */

  function field(name) {
    return els.form.elements.namedItem(name);
  }

  function fieldValue(name) {
    const el = field(name);
    return el && typeof el.value === 'string' ? el.value : '';
  }

  function setFieldValue(name, value) {
    const el = field(name);
    if (el && 'value' in el) el.value = value === null || value === undefined ? '' : String(value);
  }

  /**
   * Tampilkan hanya field detail yang relevan dengan jenis konten terpilih.
   * Input pada grup yang tersembunyi di-`disable` agar tidak ikut terkirim.
   */
  function syncTypeFields() {
    const type = els.typeSelect.value;
    qsa('[data-show-for]', els.form).forEach((wrapper) => {
      const active = wrapper.dataset.showFor.split(/\s+/).includes(type);
      wrapper.hidden = !active;
      wrapper.querySelectorAll('input, select, textarea').forEach((input) => {
        input.disabled = !active;
      });
      if (!active) clearFieldError(els.form, wrapper.dataset.field);
    });
  }

  function updateTitleCounter() {
    els.titleCounter.textContent = `${els.titleInput.value.length}/255`;
  }

  function updateSubmitLabel() {
    if (els.submitBtn.dataset.loading === 'true') return;
    els.submitBtn.innerHTML = state.editingItem
      ? `${icon('pencil', 'size-4')}<span>Perbarui Konten</span>`
      : `${icon('plus', 'size-4')}<span>Simpan Konten</span>`;
  }

  function revokePreview() {
    if (state.previewUrl) {
      URL.revokeObjectURL(state.previewUrl);
      state.previewUrl = null;
    }
  }

  function renderThumbPreview() {
    const selected = state.selectedFile;

    if (selected) {
      if (!state.previewUrl) state.previewUrl = URL.createObjectURL(selected);
      const replacing = Boolean(state.existingThumbnail);
      els.thumbPreview.hidden = false;
      els.thumbPreview.innerHTML = `
        <div class="flex items-center gap-4 rounded-2xl border border-ink/10 bg-white/75 p-3">
          <div class="relative aspect-[3/4] w-16 shrink-0 overflow-hidden rounded-xl border border-ink/10 bg-ink/5">
            <img src="${escapeHtml(state.previewUrl)}" alt="Pratinjau sampul ${escapeHtml(selected.name)}" class="h-full w-full object-cover">
          </div>
          <div class="min-w-0 flex-1">
            <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-plum">${replacing ? 'Sampul baru' : 'Siap diunggah'}</p>
            <p class="mt-0.5 truncate text-sm font-medium text-ink">${escapeHtml(selected.name)}</p>
            <p class="mt-0.5 text-xs text-ink-muted">${escapeHtml(formatFileSize(selected.size))} · dikirim lewat FormData</p>
          </div>
          <button type="button" id="remove-thumb-btn" class="btn btn-ghost btn-sm shrink-0" aria-label="Batalkan file yang dipilih">${icon('x', 'size-3.5')}<span>Hapus</span></button>
        </div>`;
      els.thumbPreview.querySelector('#remove-thumb-btn')?.addEventListener('click', clearSelectedFile);
      return;
    }

    if (state.existingThumbnail) {
      els.thumbPreview.hidden = false;
      els.thumbPreview.innerHTML = `
        <div class="flex items-center gap-4 rounded-2xl border border-ink/10 bg-white/75 p-3">
          <div class="relative aspect-[3/4] w-16 shrink-0 overflow-hidden rounded-xl border border-ink/10 bg-ink/5">
            <img src="${escapeHtml(state.existingThumbnail)}" alt="Sampul saat ini" class="h-full w-full object-cover" onerror="this.remove()">
          </div>
          <div class="min-w-0 flex-1">
            <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">Sampul saat ini</p>
            <p class="mt-0.5 text-sm font-medium text-ink">Pilih file baru untuk mengganti sampul.</p>
            <p class="mt-0.5 text-xs leading-5 text-ink-muted">Biarkan kosong jika tidak ingin mengubah gambar.</p>
          </div>
        </div>`;
      return;
    }

    els.thumbPreview.hidden = true;
    els.thumbPreview.innerHTML = '';
  }

  function clearSelectedFile() {
    state.selectedFile = null;
    fileInput.value = '';
    revokePreview();
    renderThumbPreview();
  }

  function validateFile(file) {
    if (!ALLOWED_MIME.has(file.type)) {
      return 'Format thumbnail harus JPG, PNG, atau WEBP.';
    }
    if (file.size > MAX_FILE_BYTES) {
      return 'Ukuran thumbnail maksimal 2 MB.';
    }
    return '';
  }

  /** @returns {boolean} true jika file valid & siap dikirim. */
  function handleFile(file) {
    if (!file) return false;
    const invalidMessage = validateFile(file);
    if (invalidMessage) {
      state.selectedFile = null;
      fileInput.value = '';
      revokePreview();
      renderThumbPreview();
      setFieldError(els.form, 'thumbnail', invalidMessage);
      return false;
    }

    clearFieldError(els.form, 'thumbnail');
    state.selectedFile = file;
    revokePreview();
    renderThumbPreview();
    return true;
  }

  /* --------------------------- Form: reset/edit ------------------------ */

  function hideUploadResult() {
    els.uploadResult.hidden = true;
    els.uploadResult.innerHTML = '';
  }

  function resetForm({ keepResult = false } = {}) {
    els.form.reset();
    state.editingItem = null;
    state.existingThumbnail = null;
    state.selectedFile = null;
    revokePreview();
    fileInput.value = '';

    clearAllFieldErrors(els.form);
    clearBanner(els.formError);
    if (!keepResult) hideUploadResult();

    els.editBadge.hidden = true;
    els.cancelEditBtn.hidden = true;
    els.formEyebrow.textContent = 'Konten baru';
    els.formTitle.textContent = 'Tambah Konten Baru';
    els.formSubtitle.textContent = 'Isi data wajib, pilih jenis konten, lalu unggah sampul bila ada.';

    els.typeSelect.value = 'anime';
    syncTypeFields();
    renderThumbPreview();
    updateTitleCounter();
    updateSubmitLabel();
  }

  function scrollToForm() {
    els.formPanel.scrollIntoView({ behavior: PREFERS_REDUCED_MOTION ? 'auto' : 'smooth', block: 'start' });
  }

  function startEdit(item) {
    if (state.saving) return;

    state.editingItem = item;
    state.existingThumbnail = typeof item.thumbnail === 'string' && item.thumbnail ? item.thumbnail : null;
    state.selectedFile = null;
    revokePreview();
    fileInput.value = '';

    clearAllFieldErrors(els.form);
    clearBanner(els.formError);
    hideUploadResult();

    setFieldValue('title', item.title ?? '');
    setFieldValue('genre', item.genre ?? '');
    setFieldValue('year', item.year ?? '');
    setFieldValue('rating', item.rating ?? '');
    setFieldValue('status', item.status ?? '');
    els.typeSelect.value = item.type || 'anime';
    syncTypeFields();
    DETAIL_FIELDS.forEach((name) => setFieldValue(name, item[name] ?? ''));

    els.editBadge.hidden = false;
    els.cancelEditBtn.hidden = false;
    els.formEyebrow.textContent = 'Mode ubah';
    els.formTitle.textContent = 'Ubah Konten';
    els.formSubtitle.textContent = `Perbarui data “${item.title}”. Pilih file baru hanya jika ingin mengganti sampul.`;

    updateTitleCounter();
    renderThumbPreview();
    updateSubmitLabel();

    scrollToForm();
    window.setTimeout(() => els.titleInput.focus({ preventScroll: true }), PREFERS_REDUCED_MOTION ? 0 : 320);
  }

  function buildFormData() {
    const formData = new FormData();

    formData.append('title', fieldValue('title').trim());
    formData.append('type', fieldValue('type'));
    formData.append('genre', fieldValue('genre').trim());

    const year = fieldValue('year').trim();
    if (year !== '') formData.append('year', year);
    const rating = fieldValue('rating').trim();
    if (rating !== '') formData.append('rating', rating);

    const status = fieldValue('status');
    if (status) formData.append('status', status);

    DETAIL_FIELDS.forEach((name) => {
      const input = field(name);
      if (!input || input.disabled) return;
      const value = input.value.trim();
      if (value !== '') formData.append(name, value);
    });

    if (state.selectedFile) {
      formData.append('thumbnail', state.selectedFile, state.selectedFile.name);
    }

    // PHP/Laravel tidak mem-parsing body multipart pada PUT langsung → method spoofing.
    if (state.editingItem) formData.append('_method', 'PUT');

    return formData;
  }

  /* --------------------------- Hasil penyimpanan ----------------------- */

  function showUploadResult(saved, { wasEdit = false, newFile = false } = {}) {
    const hasThumb = Boolean(saved?.thumbnail);
    const safeTitle = escapeHtml(saved?.title || 'Konten');
    const thumbUrl = hasThumb ? escapeHtml(saved.thumbnail) : '';

    els.uploadResult.hidden = false;
    els.uploadResult.innerHTML = `
      <div class="animate-fade-in rounded-2xl border border-moss/25 bg-mint/55 p-4">
        <div class="flex items-start gap-3">
          <span class="grid size-9 shrink-0 place-items-center rounded-full bg-moss text-white" aria-hidden="true">${icon('check', 'size-4')}</span>
          <div class="min-w-0 flex-1">
            <p class="text-sm font-semibold text-[#2f4a2b]">${wasEdit ? 'Perubahan tersimpan' : 'Konten berhasil ditambahkan'}</p>
            <p class="mt-0.5 text-sm leading-6 text-[#3d5a38]">
              <span class="font-medium">${safeTitle}</span> langsung tayang di rak cerita beranda.
            </p>

            ${
              hasThumb
                ? `
              <div class="mt-3 flex items-center gap-3 rounded-xl border border-moss/20 bg-white/75 p-2.5">
                <div class="relative aspect-[3/4] w-12 shrink-0 overflow-hidden rounded-lg border border-ink/10 bg-ink/5">
                  <img src="${thumbUrl}" alt="Sampul ${safeTitle}" class="h-full w-full object-cover" onerror="this.remove()">
                </div>
                <div class="min-w-0 flex-1">
                  <p class="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#3d5a38]">${newFile ? 'File terunggah · URL dari API' : 'Sampul konten · URL dari API'}</p>
                  <a href="${thumbUrl}" target="_blank" rel="noopener" class="mt-0.5 flex items-start gap-1 break-all text-xs font-medium text-plum underline decoration-plum/40 underline-offset-4 transition hover:text-ink">
                    <span class="min-w-0">${thumbUrl}</span>
                    <span class="mt-0.5 shrink-0">${icon('external', 'size-3.5')}</span>
                  </a>
                </div>
              </div>`
                : `<p class="mt-2 text-xs leading-5 text-[#3d5a38]">Disimpan tanpa sampul — kartu di beranda memakai sampul tipografis otomatis.</p>`
            }

            <a href="/index.html#rak-cerita" class="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-plum underline decoration-plum/40 underline-offset-4 transition hover:text-ink">
              Lihat di halaman utama ${icon('arrowRight', 'size-3.5')}
            </a>
          </div>
          <button type="button" data-result-close class="grid size-7 shrink-0 place-items-center rounded-full text-[#3d5a38] transition hover:bg-white/70" aria-label="Tutup panel hasil">
            ${icon('x', 'size-3.5')}
          </button>
        </div>
      </div>`;

    els.uploadResult.querySelector('[data-result-close]')?.addEventListener('click', hideUploadResult);
  }

  /* ----------------------------- Daftar konten ------------------------- */

  function listSkeletonMarkup() {
    return `
      <div class="flex flex-col gap-4 rounded-3xl border border-ink/10 bg-white/50 p-4 sm:flex-row sm:items-center" aria-hidden="true">
        <div class="skeleton aspect-[3/4] w-full rounded-2xl sm:w-24"></div>
        <div class="flex-1 space-y-2.5">
          <div class="skeleton h-3 w-24 rounded-full"></div>
          <div class="skeleton h-5 w-2/3 rounded-full"></div>
          <div class="skeleton h-3 w-1/3 rounded-full"></div>
        </div>
      </div>`;
  }

  function listItemMarkup(item) {
    const meta = typeMeta(item.type);
    const status = statusMeta(item.status);
    const title = escapeHtml(item.title || 'Tanpa judul');
    const genre = escapeHtml(item.genre || 'Tanpa genre');
    const metaLine = mediaMetaLine(item);
    const id = escapeHtml(String(item.id));

    return `
      <article class="group flex flex-col gap-4 rounded-3xl border border-ink/10 bg-white/70 p-3.5 shadow-card transition duration-300 hover:border-ink/20 hover:shadow-lift sm:flex-row sm:items-center sm:gap-5 sm:p-4" data-item-id="${id}">
        <div class="relative aspect-[3/4] w-full shrink-0 overflow-hidden rounded-2xl border border-ink/10 sm:w-24">
          ${coverMarkup(item, { compact: true })}
        </div>

        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="chip ${meta.chip}">${escapeHtml(meta.label)}</span>
            ${status ? `<span class="chip ${status.chip}">${escapeHtml(status.label)}</span>` : ''}
            ${
              item.thumbnail
                ? `<span class="chip border border-ink/10 bg-white text-ink-muted">${icon('image', 'size-3')} Bersampul</span>`
                : `<span class="chip border border-dashed border-ink/15 text-ink-muted">Sampul otomatis</span>`
            }
          </div>
          <h3 class="mt-2 line-clamp-1 font-display text-xl font-semibold leading-snug tracking-[-0.01em] text-ink" title="${title}">${title}</h3>
          <p class="mt-0.5 line-clamp-1 text-xs text-ink-muted">${genre}</p>
          <div class="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-ink-muted">
            <span class="inline-flex items-center gap-1">${icon('star', 'size-3 text-[#d99a2b]')}${escapeHtml(formatRating(item.rating))}</span>
            ${metaLine ? `<span>${escapeHtml(metaLine)}</span>` : ''}
            <span class="inline-flex items-center gap-1">${icon('clock', 'size-3')} Diperbarui ${escapeHtml(formatDate(item.updated_at || item.created_at))}</span>
          </div>
        </div>

        <div class="flex shrink-0 items-center gap-2 sm:flex-col sm:items-stretch">
          <button type="button" data-edit-id="${id}" class="btn btn-outline btn-sm justify-center">${icon('pencil', 'size-3.5')} Ubah</button>
          <button type="button" data-delete-id="${id}" class="btn btn-sm justify-center border border-danger/20 bg-white/70 text-danger hover:border-danger/40 hover:bg-[#fdf1ee]">${icon('trash', 'size-3.5')} Hapus</button>
        </div>
      </article>`;
  }

  function updateStats() {
    const total = state.items.length;
    const withCover = state.items.filter((item) => Boolean(item.thumbnail)).length;
    const types = new Set(state.items.map((item) => item.type).filter(Boolean)).size;
    els.statTotal.textContent = String(total);
    els.statCover.textContent = String(withCover);
    els.statTypes.textContent = String(types);
  }

  function renderList() {
    els.listLoading.hidden = true;
    els.listLoading.innerHTML = '';
    els.listError.hidden = true;
    els.listError.innerHTML = '';
    els.list.classList.remove('pointer-events-none', 'opacity-50');
    els.list.removeAttribute('aria-busy');

    if (state.items.length === 0) {
      els.list.hidden = true;
      els.list.innerHTML = '';
      els.listEmpty.hidden = false;
      els.listEmpty.innerHTML = `
        <div class="flex flex-col items-center rounded-3xl border border-dashed border-ink/15 bg-white/50 px-6 py-12 text-center">
          <span class="grid size-12 place-items-center rounded-2xl bg-lilac text-plum">${icon('book', 'size-6')}</span>
          <h3 class="mt-4 font-display text-2xl font-semibold tracking-[-0.01em]">Belum ada konten</h3>
          <p class="mt-2 max-w-md text-sm leading-6 text-ink-muted">Rak cerita di akunmu masih kosong. Tambahkan konten pertamamu lewat form di samping — lengkap dengan sampul bila ada.</p>
          <button type="button" id="empty-add-btn" class="btn btn-primary mt-5">${icon('plus', 'size-4')} Tambah konten pertama</button>
        </div>`;
      els.listEmpty.querySelector('#empty-add-btn')?.addEventListener('click', focusCreateForm);
      els.listCount.textContent = 'Belum ada konten';
      return;
    }

    els.listEmpty.hidden = true;
    els.listEmpty.innerHTML = '';
    els.list.hidden = false;
    els.list.innerHTML = state.items.map(listItemMarkup).join('');
    els.listCount.textContent = `${state.items.length} konten tayang di beranda`;
  }

  function showListError(message) {
    els.listLoading.hidden = true;
    els.listLoading.innerHTML = '';
    els.list.hidden = true;
    els.list.innerHTML = '';
    els.listEmpty.hidden = true;
    els.listEmpty.innerHTML = '';
    els.listError.hidden = false;
    els.listError.innerHTML = `
      <div class="flex flex-col items-center rounded-3xl border border-danger/20 bg-[#fdf1ee] px-6 py-10 text-center">
        <span class="grid size-12 place-items-center rounded-2xl bg-danger/10 text-danger">${icon('alert', 'size-6')}</span>
        <h3 class="mt-4 font-display text-2xl font-semibold tracking-[-0.01em]">Daftar konten belum bisa dimuat</h3>
        <p class="mt-2 max-w-md text-sm leading-6 text-ink-muted">${escapeHtml(message)}</p>
        <button type="button" id="list-retry-btn" class="btn btn-primary mt-5">${icon('refresh', 'size-4')} Coba lagi</button>
      </div>`;
    els.listError.querySelector('#list-retry-btn')?.addEventListener('click', () => loadStudio());
    els.listCount.textContent = 'Gagal memuat konten';
  }

  function focusCreateForm() {
    if (state.editingItem) resetForm();
    scrollToForm();
    window.setTimeout(() => els.titleInput.focus({ preventScroll: true }), PREFERS_REDUCED_MOTION ? 0 : 280);
  }

  /** GET /api/studio/media */
  async function loadStudio({ silent = false } = {}) {
    if (state.listController) state.listController.abort();
    const controller = new AbortController();
    state.listController = controller;

    const hasItems = state.items.length > 0;

    els.refreshListBtn.disabled = true;
    els.refreshListBtn.setAttribute('aria-busy', 'true');
    els.refreshListIcon?.classList.add('animate-spin');

    if (hasItems) {
      els.list.classList.add('pointer-events-none', 'opacity-50');
      els.list.setAttribute('aria-busy', 'true');
      els.listCount.textContent = 'Memperbarui daftar konten…';
    } else {
      els.listLoading.innerHTML = Array.from({ length: 3 }, listSkeletonMarkup).join('');
      els.listLoading.hidden = false;
      els.list.hidden = true;
      els.listError.hidden = true;
      els.listEmpty.hidden = true;
      els.listCount.textContent = 'Memuat konten…';
    }

    try {
      const { data } = await api.get('/studio/media', { auth: true, signal: controller.signal });
      if (controller.signal.aborted) return;
      state.items = extractList(data);
      renderList();
      updateStats();
    } catch (error) {
      if (error?.name === 'AbortError') return;
      if (error?.status === 401 || error?.status === 403) return; // api.js sedang mengalihkan halaman

      if (hasItems) {
        els.list.classList.remove('pointer-events-none', 'opacity-50');
        els.list.removeAttribute('aria-busy');
        els.listCount.textContent = `${state.items.length} konten tayang di beranda`;
        if (!silent) showToast(error?.message || 'Gagal memperbarui daftar konten.', 'error');
      } else {
        showListError(error?.message || 'Gagal memuat konten studio.');
      }
    } finally {
      if (state.listController === controller) {
        state.listController = null;
        els.refreshListBtn.disabled = false;
        els.refreshListBtn.removeAttribute('aria-busy');
        els.refreshListIcon?.classList.remove('animate-spin');
      }
    }
  }

  /* --------------------------- Aksi: hapus konten ---------------------- */

  async function handleDelete(item) {
    const { confirmed, error } = await confirmDialog({
      title: `Hapus “${item.title}”?`,
      message:
        'Konten beserta file sampulnya (jika ada) akan dihapus permanen dari FlipPlay dan langsung hilang dari halaman utama.',
      confirmLabel: 'Hapus konten',
      loadingLabel: 'Menghapus…',
      tone: 'danger',
      onConfirm: async () => {
        await api.delete(`/studio/media/${item.id}`, { auth: true });
      },
    });

    if (error) {
      if (error?.status === 401 || error?.status === 403) return; // sedang dialihkan api.js
      showToast(error?.message || 'Gagal menghapus konten. Silakan coba lagi.', 'error');
      if (error?.status === 404) loadStudio({ silent: true });
      return;
    }
    if (!confirmed) return;

    if (state.editingItem && String(state.editingItem.id) === String(item.id)) {
      resetForm();
    }

    state.items = state.items.filter((media) => String(media.id) !== String(item.id));
    renderList();
    updateStats();
    showToast(`Konten “${item.title}” berhasil dihapus.`, 'success');

    // Sinkronkan ulang dengan server (sumber kebenaran).
    loadStudio({ silent: true });
  }

  /* ------------------------ Event: form & thumbnail -------------------- */

  els.typeSelect.addEventListener('change', syncTypeFields);
  els.titleInput.addEventListener('input', updateTitleCounter);

  els.cancelEditBtn.addEventListener('click', () => resetForm());

  fileInput.addEventListener('change', (event) => {
    const file = fileInput.files?.[0];
    if (!file) {
      clearSelectedFile();
      return;
    }
    const valid = handleFile(file);
    if (!valid) {
      // Hentikan bubbling agar `bindFieldClear` tidak langsung menghapus pesan error.
      event.stopPropagation();
    }
  });

  ['dragenter', 'dragover'].forEach((eventName) => {
    els.dropzone.addEventListener(eventName, (event) => {
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
      els.dropzone.classList.add('border-plum', 'bg-lilac/50');
    });
  });

  ['dragleave', 'drop'].forEach((eventName) => {
    els.dropzone.addEventListener(eventName, (event) => {
      event.preventDefault();
      els.dropzone.classList.remove('border-plum', 'bg-lilac/50');
    });
  });

  els.dropzone.addEventListener('drop', (event) => {
    const file = event.dataTransfer?.files?.[0];
    if (file) handleFile(file);
  });

  // Cegah browser membuka file jika gambar dijatuhkan di luar dropzone.
  window.addEventListener('dragover', (event) => {
    if (!els.dropzone.contains(event.target)) event.preventDefault();
  });
  window.addEventListener('drop', (event) => {
    if (!els.dropzone.contains(event.target)) event.preventDefault();
  });

  els.form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (state.saving) return;

    clearAllFieldErrors(els.form);
    clearBanner(els.formError);

    state.saving = true;
    const editing = Boolean(state.editingItem);
    const editingId = state.editingItem?.id;
    const uploadedNewFile = Boolean(state.selectedFile);

    setButtonLoading(els.submitBtn, true, editing ? 'Memperbarui konten…' : 'Menyimpan konten…');
    els.cancelEditBtn.disabled = true;

    try {
      const formData = buildFormData();
      const path = editing ? `/studio/media/${editingId}` : '/studio/media';
      const { data } = await api.post(path, formData, { auth: true });
      const saved = data?.data ?? data ?? {};

      resetForm({ keepResult: true });
      showUploadResult(saved, { wasEdit: editing, newFile: uploadedNewFile });
      showToast(
        editing
          ? `Konten “${saved.title || 'tanpa judul'}” berhasil diperbarui.`
          : `Konten “${saved.title || 'tanpa judul'}” berhasil ditambahkan dan langsung tayang di beranda.`,
        'success'
      );

      await loadStudio({ silent: true });
    } catch (error) {
      if (error?.status === 401 || error?.status === 403) return; // api.js sedang mengalihkan halaman

      if (error instanceof ApiError && error.status === 422) {
        const { mapped, unmapped } = applyServerErrors(els.form, error.errors);
        const summary =
          unmapped[0] ||
          (mapped > 0 ? 'Periksa kembali isian yang ditandai di bawah ini.' : error.message || 'Data konten belum valid.');
        renderBanner(els.formError, summary, 'error');
        focusFirstInvalid(els.form);
      } else if (error instanceof ApiError && error.status === 404) {
        const message = error.message || 'Konten tidak ditemukan. Mungkin sudah dihapus.';
        renderBanner(els.formError, message, 'error');
        showToast(message, 'error');
        loadStudio({ silent: true });
      } else {
        const message = error?.message || 'Gagal menyimpan konten. Silakan coba lagi.';
        renderBanner(els.formError, message, 'error');
        showToast(message, 'error');
      }
    } finally {
      state.saving = false;
      els.cancelEditBtn.disabled = false;
      setButtonLoading(els.submitBtn, false);
      updateSubmitLabel();
    }
  });

  /* --------------------------- Event: daftar --------------------------- */

  els.list.addEventListener('click', (event) => {
    const editBtn = event.target.closest('[data-edit-id]');
    if (editBtn) {
      const item = state.items.find((media) => String(media.id) === editBtn.dataset.editId);
      if (item) startEdit(item);
      return;
    }

    const deleteBtn = event.target.closest('[data-delete-id]');
    if (deleteBtn) {
      const item = state.items.find((media) => String(media.id) === deleteBtn.dataset.deleteId);
      if (item) handleDelete(item);
    }
  });

  els.refreshListBtn.addEventListener('click', () => loadStudio());

  /* ------------------------------ Inisialisasi ------------------------- */

  els.form.setAttribute('novalidate', '');
  bindFieldClear(els.form);
  syncTypeFields();
  updateTitleCounter();
  updateSubmitLabel();
  renderThumbPreview();

  initNavbar({ active: 'studio' });
  consumeFlashAsToast();

  const user = getUser();
  if (user?.name) els.userName.textContent = user.name;

  loadStudio();
}

// Guard sisi klien (lapis kedua setelah inline guard di studio.html).
// Backend tetap memverifikasi token & role di setiap request /api/studio/*.
if (requireCreator('studio.html')) {
  initStudio();
}
