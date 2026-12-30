# Penjelasan Lengkap: Navbar Toggle, Validasi Form, dan API

Dokumen ini menjelaskan 3 fitur utama pada proyek `tailwindcs` berdasarkan implementasi nyata di `src/index.html`, `src/script.js`, `src/api.html`, dan `src/api.js`.

---

## Daftar Isi

1. [1. Navbar Toggle (Menu Mobile Responsif)](#1-navbar-toggle-menu-mobile-responsif)
2. [2. Validasi Form (Form Kontak)](#2-validasi-form-form-kontak)
3. [3. API - Fetch Data Artikel (JSONPlaceholder)](#3-api--fetch-data-artikel-jsonplaceholder)
4. [Ringkasan Alur Ketiga Fitur](#ringkasan-alur-ketiga-fitur)
5. [Cara Menguji](#cara-menguji)

---

## 1. Navbar Toggle (Menu Mobile Responsif)

**File:** `src/index.html:10-25`, `src/api.html:10-23`, `src/script.js:4-13`, `src/api.js:14-19`

### 1.1 Tujuan

Membuat navigasi responsif:
- Di **mobile (< `md`)**: menu disembunyikan, ditampilkan lewat tombol `☰ Menu`.
- Di **desktop (`≥ md`)**: menu selalu terlihat horizontal tanpa perlu tombol.

### 1.2 Struktur HTML

```html
<button id="menu-btn" type="button" aria-expanded="false" aria-controls="nav-menu"
  class="md:hidden border border-white/40 rounded px-3 py-1">
  ☰ Menu
</button>

<ul id="nav-menu"
  class="hidden w-full md:w-auto md:flex flex-col md:flex-row gap-4 mt-4 md:mt-0">
  <li><a href="#">Home</a></li>
  <li><a href="#">About</a></li>
  <li><a href="#">Contact</a></li>
  <li><a href="./api.html">Artikel</a></li>
</ul>
```

Penjelasan tiap bagian:

| Elemen / Atribut | Fungsi |
|---|---|
| `id="menu-btn"` | Acuan JavaScript untuk tombol toggle. |
| `id="nav-menu"` | Acuan JavaScript untuk daftar menu yang disembunyikan/ditampilkan. |
| `aria-expanded="false"` | Aksesibilitas: memberi tahu screen reader apakah menu terbuka (`true`) atau tertutup (`false`). Diupdate via JS. |
| `aria-controls="nav-menu"` | Menyatakan tombol ini mengontrol elemen `nav-menu`. |
| `class="hidden"` | Default tersembunyi di mobile. Ini class Tailwind `display: none`. |
| `md:hidden` (tombol) | Tombol hanya muncul di mobile, hilang di `md` ke atas. |
| `md:flex md:flex-row` (menu) | Di desktop menu selalu `flex` horizontal, mengabaikan `hidden` karena `md:flex` punya prioritas pada breakpoint `md`. |
| `flex-col md:flex-row` | Vertikal di mobile, horizontal di desktop. |
| `w-full md:w-auto` | Full-width saat dropdown mobile, lebar otomatis saat desktop. |

> Konsep kuncinya adalah **mobile-first**: default untuk HP (`hidden`, `flex-col`), lalu dioverride untuk desktop dengan prefix `md:`.

### 1.3 Logika JavaScript

```js
// src/script.js:4-13
document.addEventListener("DOMContentLoaded", () => {
  const menuBtn = document.getElementById("menu-btn");
  const navMenu = document.getElementById("nav-menu");

  if (menuBtn && navMenu) {
    menuBtn.addEventListener("click", () => {
      const isHidden = navMenu.classList.toggle("hidden");
      menuBtn.setAttribute("aria-expanded", String(!isHidden));
    });
  }
});
```

Kode yang sama dipakai ulang di `src/api.js:14-19` agar halaman Artikel punya perilaku identik.

Bedah baris:

1. `DOMContentLoaded` — menunggu HTML selesai diparsing sebelum mencari elemen. Mencegah `getElementById` mengembalikan `null`.
2. `if (menuBtn && navMenu)` — guard clause: jika salah satu elemen tidak ada, tidak error.
3. `navMenu.classList.toggle("hidden")` — menambah/menghapus class `hidden`. Return value `true` = sekarang tersembunyi, `false` = sekarang terlihat.
4. `setAttribute("aria-expanded", String(!isHidden))` — sinkronisasi status aksesibilitas. Jika menu terlihat (`isHidden=false`), maka `aria-expanded="true"`.

### 1.4 Diagram Alur

```text
Halaman dimuat (menu hidden di mobile)
  → User klik [☰ Menu]
  → toggle("hidden") → menu muncul + aria-expanded="true"
  → User klik lagi
  → toggle("hidden") → menu hilang + aria-expanded="false"
```

### 1.5 Kenapa Cara Ini Baik?

- Tanpa library tambahan, hanya DOM API bawaan.
- Responsif murni dengan Tailwind, tanpa media query manual.
- Aksesibel (`aria-*`) dan aman dari error jika elemen hilang.

---

## 2. Validasi Form (Form Kontak)

**File:** `src/index.html:85-115`, `src/script.js:15-83`

### 2.1 Tujuan

Memastikan data `Nama` dan `Email` benar **sebelum** dianggap terkirim, dengan feedback langsung di bawah tiap input. Tanpa reload halaman.

### 2.2 Struktur HTML

```html
<form id="contact-form" novalidate class="bg-surface p-6 rounded shadow max-w-md mx-auto">
  <label for="input-nama">Nama</label>
  <input id="input-nama" name="nama" type="text" placeholder="Nama"
    class="border border-line p-2 w-full rounded">
  <p id="error-nama" class="hidden text-red-500 text-sm mt-1 mb-4"></p>

  <label for="input-email">Email</label>
  <input id="input-email" name="email" type="email" placeholder="nama@email.com"
    class="border border-line p-2 w-full rounded">
  <p id="error-email" class="hidden text-red-500 text-sm mt-1 mb-4"></p>

  <button type="submit" class="bg-brand text-white px-4 py-2 rounded w-full">Kirim</button>
  <p id="form-success" class="hidden text-green-600 text-sm mt-4 text-center"></p>
</form>
```

Poin penting:

| Atribut / Elemen | Fungsi |
|---|---|
| `novalidate` pada `<form>` | Mematikan validasi bawaan browser agar validasi custom JS yang tampil (pesan Bahasa Indonesia, styling Tailwind). |
| `for` + `id` (`input-nama`, `input-email`) | Menghubungkan label dan input untuk aksesibilitas dan klik label = fokus input. |
| `<p id="error-*">` | Wadah pesan error. Default `hidden`, diisi via `textContent` saat tidak valid. |
| `<p id="form-success">` | Pesan sukses hijau, muncul hanya jika semua valid. |
| `border-line` vs `border-red-500` | Indikator visual: abu-abu normal, merah saat error. Ditukar via JS. |

### 2.3 Aturan Validasi

| Field | Aturan | Pesan Error |
|---|---|---|
| Nama kosong (`""`) | Wajib diisi | `Nama wajib diisi.` |
| Nama `< 3` karakter | Minimal 3 karakter | `Nama minimal 3 karakter.` |
| Email kosong | Wajib diisi | `Email wajib diisi.` |
| Email tidak cocok regex | Harus format valid | `Format email tidak valid (contoh: nama@email.com).` |

Regex yang dipakai (`src/script.js:25`):

```js
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
```

Artinya:
- `^[^\s@]+` — diawali 1+ karakter selain spasi dan `@` (username).
- `@` — harus ada tepat satu `@`.
- `[^\s@]+\.` — domain + titik (misal `gmail.`).
- `[^\s@]+$` — ekstensi setelah titik (misal `com`).
- Contoh lolos: `nama@email.com`. Contoh gagal: `nama@`, `nama.com`, `nama @email.com`.

### 2.4 Fungsi Pembantu

```js
// src/script.js:27-39
function showError(inputEl, errorEl, message) {
  errorEl.textContent = message;
  errorEl.classList.remove("hidden");
  inputEl.classList.remove("border-line");
  inputEl.classList.add("border-red-500");
}

function clearError(inputEl, errorEl) {
  errorEl.textContent = "";
  errorEl.classList.add("hidden");
  inputEl.classList.remove("border-red-500");
  inputEl.classList.add("border-line");
}
```

- `showError`: tampilkan pesan + border merah.
- `clearError`: sembunyikan pesan + kembalikan border normal.
- DRY (Don't Repeat Yourself): logika yang sama tidak ditulis ulang untuk Nama dan Email.

### 2.5 Alur Submit

```js
// src/script.js:41-78
form.addEventListener("submit", (e) => {
  e.preventDefault(); // 1. cegah reload
  let valid = true;

  const nama = inputNama.value.trim();   // 2. trim spasi
  const email = inputEmail.value.trim();

  // 3. cek nama
  if (nama === "") { showError(...); valid = false; }
  else if (nama.length < 3) { showError(...); valid = false; }
  else { clearError(...); }

  // 4. cek email
  if (email === "") { showError(...); valid = false; }
  else if (!emailPattern.test(email)) { showError(...); valid = false; }
  else { clearError(...); }

  // 5. jika ada yang gagal, hentikan
  if (!valid) { formSuccess.classList.add("hidden"); return; }

  // 6. sukses
  formSuccess.textContent = `Terima kasih, ${nama}! Pesan kamu berhasil dikirim.`;
  formSuccess.classList.remove("hidden");
  form.reset();
});
```

Langkah kunci:
1. `e.preventDefault()` — form tidak reload / tidak kirim HTTP default.
2. `.trim()` — `"  "` dianggap kosong, `" Budi "` jadi `"Budi"`.
3. Flag `valid` — kedua field dicek semua (tidak berhenti di error pertama), lalu diputus di akhir. User melihat semua error sekaligus.
4. `form.reset()` — kosongkan input setelah sukses.

### 2.6 Feedback Real-time

```js
// src/script.js:81-82
inputNama.addEventListener("input", () => clearError(inputNama, errorNama));
inputEmail.addEventListener("input", () => clearError(inputEmail, errorEmail));
```

Setiap user mengetik ulang, error langsung hilang. UX lebih responsif dibanding menunggu submit kedua.

### 2.7 Diagram Alur

```text
User klik Kirim
 → preventDefault + trim input
 → Nama valid? Email valid?
 → Tidak: tampilkan error merah per field, sembunyikan sukses
 → Ya: tampilkan pesan hijau personal + reset form
```

---

## 3. API – Fetch Data Artikel (JSONPlaceholder)

**File:** `src/api.html:25-50`, `src/api.js:1-79`

### 3.1 Tujuan

Menampilkan daftar artikel dari public API `https://jsonplaceholder.typicode.com/posts` memakai **Fetch API** dengan method `GET`, lengkap dengan state **loading**, **error + retry**, dan **grid data**.

### 3.2 Konsep Dasar

- **API**: antarmuka server yang mengembalikan data (JSON), bukan halaman HTML.
- **Fetch API**: fungsi bawaan browser `fetch(url)` untuk HTTP request, mengembalikan `Promise`.
- **`async/await`**: cara menulis kode asinkron agar terlihat sinkron dan mudah dibaca.
- **JSONPlaceholder**: API dummy gratis untuk latihan. Endpoint `GET /posts?_limit=6` mengembalikan 6 post `{ userId, id, title, body }`.

### 3.3 Struktur HTML (3 State UI)

```html
<!-- src/api.html:33-49 -->
<div id="loading" class="text-center py-10">
  <div class="inline-block animate-spin ..."></div>
  <p>Memuat data...</p>
</div>

<div id="error" class="hidden bg-red-50 border border-red-300 ...">
  <p>Gagal memuat data.</p>
  <p id="error-message">Periksa koneksi internet kamu lalu coba lagi.</p>
  <button id="retry-btn" type="button">Coba Lagi</button>
</div>

<div id="data-grid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"></div>
```

| State | Elemen | Kapan Tampil |
|---|---|---|
| Loading | `#loading` + spinner `animate-spin` | Saat request berjalan. |
| Error | `#error` + `#retry-btn` | Saat fetch gagal / data kosong / HTTP tidak OK. |
| Sukses | `#data-grid` | Saat data valid, di-render jadi kartu artikel. |

Hanya satu state yang dominan dalam satu waktu, diatur oleh fungsi `setState()`.

### 3.4 Kode JavaScript Penuh dan Bedah

```js
// src/api.js:2
const API_URL = "https://jsonplaceholder.typicode.com/posts?_limit=6";
```

`_limit=6` membatasi hanya 6 artikel agar grid `1-2-3 kolom` terlihat rapi.

#### a. Keamanan: `escapeHtml()`

```js
// src/api.js:22-29
function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
```

Karena data API disisipkan via `innerHTML`, karakter `<script>` dari server bisa jadi XSS. Fungsi ini menetralkan 5 karakter berbahaya sebelum render.

#### b. Pengatur State: `setState()`

```js
// src/api.js:31-36
function setState({ loading, error, errorMessage = "" }) {
  loadingEl.classList.toggle("hidden", !loading);
  errorEl.classList.toggle("hidden", !error);
  if (error && errorMessageEl) errorMessageEl.textContent = errorMessage;
  if (loading || error) gridEl.innerHTML = "";
}
```

- `toggle("hidden", !loading)` — tampilkan loading hanya jika `loading=true`.
- Saat loading/error, grid dikosongkan agar tidak tampil data basi.

#### c. Render: `renderPosts()`

```js
// src/api.js:38-52
function renderPosts(posts) {
  gridEl.innerHTML = posts.map((post, index) => `
    <article class="... flex flex-col">
      <div class="p-6 flex flex-col flex-1">
        <p>Artikel ${escapeHtml(String(index + 1).padStart(2, "0"))} • User ${escapeHtml(post.userId)}</p>
        <h3 class="capitalize">${escapeHtml(post.title)}</h3>
        <p>${escapeHtml(post.body)}</p>
        <p>ID: ${escapeHtml(post.id)}</p>
      </div>
    </article>`).join("");
}
```

- `.map().join("")` mengubah array JSON menjadi string HTML kartu.
- `padStart(2,"0")` membuat nomor `01, 02, ... 06`.
- `capitalize` (Tailwind) membuat judul kapital di awal kalimat.

#### d. Fetch Utama: `fetchPosts()`

```js
// src/api.js:54-74
async function fetchPosts() {
  setState({ loading: true, error: false });
  try {
    const response = await fetch(API_URL, { method: "GET" });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} - ${response.statusText}`);
    }
    const data = await response.json();
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error("Data kosong dari server.");
    }
    setState({ loading: false, error: false });
    renderPosts(data);
  } catch (err) {
    setState({
      loading: false,
      error: true,
      errorMessage: `Periksa koneksi internet kamu lalu coba lagi. (${err.message})`,
    });
  }
}

if (retryBtn) retryBtn.addEventListener("click", fetchPosts);
fetchPosts(); // panggil saat halaman dibuka
```

Alur berurutan:

1. Tampilkan loading, sembunyikan error.
2. `await fetch(...)` — tunggu respons HTTP.
3. Cek `response.ok` (status 200-299). Jika 404/500 → lempar error.
4. `await response.json()` — parse body JSON.
5. Validasi array tidak kosong.
6. Sembunyikan loading, render kartu.
7. Jika error di langkah mana pun → tangkap di `catch`, tampilkan panel error berisi detail (`err.message`) + tombol `Coba Lagi` memanggil `fetchPosts()` ulang.

### 3.5 Diagram Alur API

```text
Buka api.html → loading tampil → fetch GET ke JSONPlaceholder
 → Sukses? → sembunyikan loading → render 6 kartu
 → Gagal?  → sembunyikan loading → tampilkan error + pesan detail
 → Klik Coba Lagi → ulangi fetch
```

---

## Ringkasan Alur Ketiga Fitur

| Fitur | Event Pemicu | Teknik Inti | Output UI |
|---|---|---|---|
| Navbar Toggle | `click` tombol menu | `classList.toggle("hidden")` + `aria-expanded` | Menu mobile buka/tutup |
| Validasi Form | `submit` + `input` | `trim()`, `length`, regex email, `preventDefault()` | Error merah per field / sukses hijau |
| API Artikel | `DOMContentLoaded` + klik retry | `fetch`, `async/await`, `try/catch`, `escapeHtml` | Spinner / kartu artikel / panel error |

---

## Cara Menguji

1. **Navbar:** kecilkan browser `< 768px`, klik `☰ Menu` — menu muncul/hilang, `aria-expanded` berubah di DevTools.
2. **Form:** di `index.html`, submit kosong → 2 error muncul; isi `Bo` → error minimal 3 karakter; isi `bukan-email` → error format; isi benar → pesan `Terima kasih, ...!` dan form kosong.
3. **API:** buka `api.html` dengan internet aktif → spinner → 6 kartu. Matikan internet + refresh + klik `Coba Lagi` → panel merah dengan detail error.

