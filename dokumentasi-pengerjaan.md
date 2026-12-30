# Dokumentasi Pengerjaan — Vibe Grid (Kitsu API) & Validasi Form

Dokumen ini menjelaskan letak kode (file + baris) dan fungsi tiap bagian sesuai ketentuan pengerjaan studi kasus **The Vibe Grid** (`demo 1/vibe.html` + `demo 1/app.js`) plus tambahan **Validasi Form** dari Modul 1 (`src/`).

> Nomor baris mengikuti isi file saat dokumen ini ditulis (`app.js` 186 baris, `vibe.html` 158 baris, `src/script.js` 83 baris).

---

## Daftar Isi

1. [A. Ketentuan Vibe Grid (8 poin)](#a-ketentuan-vibe-grid-8-poin)
2. [B. Aura-Based Discovery](#b-aura-based-discovery)
3. [C. Validasi Form (Modul 1)](#c-validasi-form-modul-1)
4. [D. Catatan Keamanan](#d-catatan-keamanan)
5. [E. Catatan API Kitsu](#e-catatan-api-kitsu)

---

## A. Ketentuan Vibe Grid (8 poin)

### 1. Minimal dua event handling (kode punya 3)

| Letak | Event | Fungsi |
|---|---|---|
| `demo 1/app.js:154-157` | `input` pada `#search` | Update `keyword` **real-time saat user mengetik**, lalu render ulang |
| `demo 1/app.js:160-181` | `click` pada tombol Aura | Set `activeAura`, gayakan tombol aktif (`aria-pressed` + class), render ulang |
| `demo 1/app.js:183` | `click` pada `#retry-btn` | Panggil ulang `loadAnime()` saat pengambilan data gagal |

Elemen pendukung di HTML:

```html
<!-- demo 1/vibe.html:54-59  input pencarian -->
<input id="search" type="search" placeholder="Cari judul anime..." autocomplete="off" ...>

<!-- demo 1/vibe.html:64-71  tombol aura (data-aura jadi acuan JS) -->
<button type="button" data-aura="all" aria-pressed="true">✨ All Vibes</button>

<!-- demo 1/vibe.html:125-128  tombol coba lagi -->
<button type="button" id="retry-btn">Coba lagi</button>
```

### 2. Pengambilan data menggunakan Fetch API

| Letak | Fungsi |
|---|---|
| `demo 1/app.js:1` | `API_URL = "https://kitsu.io/api/edge/anime?page[limit]=20&sort=-averageRating"` |
| `demo 1/app.js:112-116` | `loadAnime()` awal: bersihkan layar + tampilkan loading |
| `demo 1/app.js:119` | `const res = await fetch(API_URL)` — inti Fetch API (GET) |
| `demo 1/app.js:121-123` | Cek `res.ok` — bila bukan 2xx, lempar error `HTTP <status>` |
| `demo 1/app.js:125` | `await res.json()` — parse respons JSON:API |
| `demo 1/app.js:127-129` | Validasi `json.data` harus array & tidak kosong |
| `demo 1/app.js:131-143` | `.map()` normalisasi tiap item: `attributes.canonicalTitle` → `title`, `posterImage` → `poster`, `averageRating` → `score`, dll |
| `demo 1/app.js:145-146` | Sembunyikan loading, render card |

```js
// demo 1/app.js:119-123
const res = await fetch(API_URL);
if (!res.ok) {
  throw new Error(`HTTP ${res.status} ${res.statusText}`);
}
```

### 3. Render data ke bentuk card

| Letak | Fungsi |
|---|---|
| `demo 1/vibe.html:141` | `#grid` — kontainer `grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4` |
| `demo 1/app.js:80` | `grid.innerHTML = hasil.map(...).join("")` |
| `demo 1/app.js:83-106` | Template card `<article>`: poster, badge skor, judul, jumlah episode, tipe |

Isi tiap card (`app.js:83-106`):

```text
<article>              -> kartu dengan hover naik + border fuchsia
  <img>                -> poster 3:4 (at.posterImage.medium, loading="lazy")
  badge ★ <score>      -> skor rata-rata dibulatkan (averageRating 0-100)
  <h3> judul           -> canonicalTitle, maksimal 2 baris (line-clamp-2)
  <span> episode       -> episodeCount
  <span> tipe          -> subtype (TV/movie/ONA/special)
</article>
```

### 4. Loading state

| Letak | Fungsi |
|---|---|
| `demo 1/app.js:30-32` | `showLoading(show)` — toggle class `hidden` pada `#loading-state` |
| `demo 1/app.js:116` | `showLoading(true)` dipanggil sebelum fetch |
| `demo 1/app.js:145,148` | `showLoading(false)` setelah sukses/gagal |
| `demo 1/vibe.html:82-117` | Panel loading: spinner `animate-spin` + 4 skeleton card `animate-pulse` + teks "Sedang mengambil data dari FlipPlay..." |

### 5. Error message

| Letak | Fungsi |
|---|---|
| `demo 1/app.js:34-37` | `showError(message)` — isi `#error-message` + buka `#error-state` |
| `demo 1/app.js:39-41` | `hideError()` |
| `demo 1/app.js:147-150` | Blok `catch` — sembunyikan loading, tampilkan pesan berisi `err.message` |
| `demo 1/vibe.html:120-130` | Panel error `role="alert"`: ikon ⚠️, judul, pesan, tombol "Coba lagi" |

Pesan yang dihasilkan:

```text
Gagal memuat data: HTTP <status> .... Periksa koneksi internetmu lalu coba lagi.
Gagal memuat data: Data dari API kosong. Periksa koneksi internetmu lalu coba lagi.
```

Tambahan state kosong (bila filter tidak ada hasil): `demo 1/app.js:78` + `demo 1/vibe.html:133-137`.

### 6. Search / filter pada data

| Letak | Fungsi |
|---|---|
| `demo 1/app.js:6` | `keyword` — menyimpan kata kunci (huruf kecil, sudah `trim()`) |
| `demo 1/app.js:73` | `.filter((a) => a.title.toLowerCase().includes(keyword))` — **Unified Search** |
| `demo 1/app.js:74` | `.filter((a) => matchAura(a, activeAura))` — **Aura filter** |
| `demo 1/app.js:155-156` | Update `keyword` dari `e.target.value` lalu `render()` |
| `demo 1/app.js:76-78` | Update jumlah hasil + toggle empty state |

Keduanya berlapis: pencarian dulu, lalu aura — jadi mengetik sambil ganti aura tetap konsisten.

### 7. Template literal

| Letak | Fungsi |
|---|---|
| `demo 1/app.js:82-106` | Backtick template card dengan interpolasi `${...}` |
| `demo 1/app.js:86` | `${escapeHtml(a.poster)}` — URL poster |
| `demo 1/app.js:87,97` | `${escapeHtml(a.title)}` — alt & judul aman |
| `demo 1/app.js:92` | `${escapeHtml(a.score ?? "–")}` — skor / strip bila kosong |
| `demo 1/app.js:100-102` | `${escapeHtml(a.episodes ?? "?")}` dan `${escapeHtml(a.type ?? "TV")}` |
| `demo 1/app.js:43-47` | Template literal juga untuk teks jumlah hasil: `` `${n} judul ditampilkan` `` |

### 8. Minimal satu array method (pakai banyak)

| Letak | Method | Fungsi |
|---|---|---|
| `demo 1/app.js:73` | `.filter()` | Saring judul sesuai keyword |
| `demo 1/app.js:74` | `.filter()` | Saring data sesuai aura |
| `demo 1/app.js:81` | `.map()` | Ubah tiap anime jadi string card |
| `demo 1/app.js:108` | `.join("")` | Satukan semua card jadi satu HTML |
| `demo 1/app.js:132` | `.map()` | **Normalisasi** respons JSON:API Kitsu jadi objek flat |
| `demo 1/app.js:160` | `.forEach()` | Pasang listener klik ke tiap tombol aura |
| `demo 1/app.js:165` | `.forEach()` | Update gaya semua tombol saat satu diklik |

---

## B. Aura-Based Discovery

Karena endpoint daftar Kitsu **tidak menyertakan genre** (genre ada di relasi terpisah), Aura memakai pencarian kata kunci pada `synopsis` anime. Semua di `demo 1/app.js:52-68`.

| Tombol (`demo 1/vibe.html`) | Nilai `data-aura` | Kriteria di `matchAura()` (`app.js`) |
|---|---|---|
| ✨ All Vibes (baris 64-65) | `all` | Tampilkan semua (`default: return true`, baris 65-66) |
| 🎆 High Energy (baris 66-67) | `high-energy` | Sinopsis mengandung kata action/battle/fight/war/hero/demon/dll (`app.js:52-53,59-60`) |
| 🌧️ Melancholy (baris 68-69) | `melancholy` | Sinopsis mengandung kata tragic/sad/death/lost/grief/lonely/dll (`app.js:54-55,61-62`) |
| 📺 Binge Mode (baris 70-71) | `binge` | `episodes != null && episodes <= 25` (`app.js:63-64`) |

Data yang sudah di-fetch **tidak diambil ulang** — tombol aura hanya menyaring `allAnime` yang sudah tersimpan (`app.js:4`) menjadi subset.

Hasil uji dengan 20 data teratas Kitsu:

```text
All Vibes   : 20 judul
High Energy : 7 judul
Melancholy  : 7 judul
Binge Mode  : 19 judul
```

---

## C. Validasi Form (Modul 1)

Lokasi: `src/index.html` + `src/script.js` (form ada di `src/index.html:85-115`).

### Struktur HTML

| Letak | Fungsi |
|---|---|
| `src/index.html:85` | `<form id="contact-form" novalidate>` — mematikan validasi bawaan browser |
| `src/index.html:88-96` | Label + input Nama (`#input-nama`) + slot pesan `#error-nama` |
| `src/index.html:99-107` | Label + input Email (`#input-email`) + slot pesan `#error-email` |
| `src/index.html:109-111` | Tombol `submit` "Kirim" |
| `src/index.html:113` | `#form-success` — pesan sukses (default `hidden`) |

### Logika JavaScript (`src/script.js`)

| Letak | Fungsi |
|---|---|
| `src/script.js:16-23` | Ambil referensi form, input, dan slot error |
| `src/script.js:25` | `emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/` — pola format email |
| `src/script.js:27-32` | `showError()` — tulis pesan, tampilkan, ganti border jadi `border-red-500` |
| `src/script.js:34-39` | `clearError()` — kosongkan pesan, sembunyikan, kembalikan `border-line` |
| `src/script.js:41-43` | **Event `submit`** + `e.preventDefault()` (mencegah reload) + flag `valid` |
| `src/script.js:45-46` | `value.trim()` — buang spasi di awal/akhir |
| `src/script.js:49-57` | Validasi Nama: wajib diisi, minimal 3 karakter |
| `src/script.js:60-68` | Validasi Email: wajib diisi, format sesuai regex |
| `src/script.js:70-73` | Ada yang tidak valid → sembunyikan pesan sukses, hentikan |
| `src/script.js:75-77` | Semua valid → tampilkan pesan sukses personal + `form.reset()` |
| `src/script.js:81-82` | **Event `input`** — error otomatis hilang saat user mengetik ulang |

### Pesan peringatan yang muncul

```text
Nama kosong      -> "Nama wajib diisi."
Nama < 3 huruf   -> "Nama minimal 3 karakter."
Email kosong     -> "Email wajib diisi."
Email salah      -> "Format email tidak valid (contoh: nama@email.com)."
Semua valid      -> "Terima kasih, <nama>! Pesan kamu berhasil dikirim."
```

Catatan: kedua field dicek semuanya (tidak berhenti di error pertama), jadi user melihat semua peringatan sekaligus.

---

## D. Catatan Keamanan

| Letak | Fungsi |
|---|---|
| `demo 1/app.js:20-27` | `escapeHtml()` — sanitasi `& < > " '` sebelum data API dimasukkan ke `innerHTML` (anti-XSS) |
| `demo 1/app.js:86-102` | Semua konten dari API di-escape saat render |
| `demo 1/vibe.html:78` | `aria-live="polite"` pada jumlah hasil — info dibacakan pembaca layar |
| `demo 1/vibe.html:82,120` | `role="status"` (loading) dan `role="alert"` (error) |

---

## E. Catatan API Kitsu

Endpoint: `https://kitsu.io/api/edge/anime?page[limit]=20&sort=-averageRating`

| Karakteristik | Nilai | Dampak ke kode |
|---|---|---|
| Method | GET | Sama seperti Jikan, `fetch(API_URL)` tanpa opsi tambahan |
| Batas per halaman | **maksimal 20** | `page[limit]=24` ditolak (HTTP 400), jadi dipakai 20 |
| Format | JSON:API (`data[].attributes`) | Dinormalisasi sekali di `app.js:132-143` |
| Poster | `attributes.posterImage.medium` | Semua 20 data terisi |
| Skor | `attributes.averageRating` (0-100) | Dibulatkan `Math.round()` → tampil `★ 89` |
| Episode | `attributes.episodeCount` | Bisa `null` (anime berjalan) — ditangani `?? "?"` |
| Tipe | `attributes.subtype` | `TV`, `movie`, `ONA`, `special` |
| Genre | **tidak ada di daftar** | Aura memakai kata kunci `synopsis` |
| CORS | Terbuka | Bisa dipanggil langsung dari browser |

---

## Checklist Akhir

| Ketentuan | Status | Lokasi utama |
|---|---|---|
| ≥2 event handling | ✅ (3) | `app.js:154`, `app.js:161`, `app.js:183` |
| Fetch API | ✅ | `app.js:119` |
| Render ke card | ✅ | `app.js:80-108` |
| Loading state | ✅ | `app.js:30`, `vibe.html:82-117` |
| Error message | ✅ | `app.js:34`, `app.js:147-150` |
| Search/filter | ✅ | `app.js:73-74` |
| Template literal | ✅ | `app.js:82-106` |
| Array method | ✅ | `app.js:73,74,81,108,132,160,165` |
| Validasi form (tambahan) | ✅ | `src/script.js:41-77` |
