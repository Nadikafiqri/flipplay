# FlipPlay — Frontend & REST API

Proyek integrasi penuh **FlipPlay**: frontend modern di `flipplay-web/` yang terhubung ke **FlipPlay REST API** Laravel di `flipplay-api/`. Pengunjung dapat menjelajah rak cerita dari API, pengguna dapat mendaftar & login (JWT), dan akun ber-role **creator** dapat mengelola konten beserta sampulnya lewat **Creator Studio** (unggah file via `FormData`).

- **Frontend:** Vite 8 + Tailwind CSS v4 + Vanilla JavaScript (ES Modules), multi-page (`index.html`, `login.html`, `register.html`, `studio.html`).
- **Backend:** Laravel 12 + MySQL + JWT (`php-open-source-saver/jwt-auth`) + RBAC (`user` / `creator`) + penyimpanan file `storage/app/public/thumbnails`.
- **Bahasa antarmuka & dokumentasi:** Indonesia.

---

## Fitur yang Diimplementasikan

### Beranda (`index.html`)
- Menampilkan konten dari `GET /api/media` (judul, jenis, genre, tahun, rating, status, detail sesuai jenis, sampul).
- Sampul memakai `thumbnail` dari API; bila kosong/gagal dimuat, tampil sampul tipografis otomatis (tanpa gambar rusak).
- Pencarian judul (server-side `?search=`) dengan debounce 320 ms + pembatalan request lama (`AbortController`), filter jenis (`?type=`: Semua, Anime, Manga, Drama, Light Novel), tombol Muat ulang.
- State lengkap: skeleton loading, error + tombol **Coba lagi**, hasil kosong + reset pencarian/filter, dan modal detail (`<dialog>`), termasuk tautan membuka file sampul dari API.
- Navbar sadar-role: menu **Creator Studio** hanya tampil untuk creator; CTA hero & pita creator menyesuaikan status tamu/user/creator. Data disegarkan ulang saat halaman dikembalikan dari bfcache (`pageshow`).

### Autentikasi (`login.html`, `register.html`)
- **Daftar:** `POST /api/auth/register` — nama, email, password + konfirmasi; validasi ringan sisi klien (wajib, format email, minimal 8 karakter, konfirmasi harus cocok) dan pemetaan error `422` per field dari server (mis. "Email sudah terdaftar."). Role selalu `user`.
- **Masuk:** `POST /api/auth/login` — token JWT & profil disimpan di `localStorage` (`flipplay.token`, `flipplay.user`), pesan sambutan, redirect ke Beranda (atau kembali ke Creator Studio bila creator datang dari `?next=studio.html`).
- Tombol isi otomatis akun demo, toggle tampilkan/sembunyikan password, banner flash, dan tombol submit nonaktif + spinner selama request.

### Otorisasi & Sesi
- **Route guard Creator Studio:** membuka `studio.html` tanpa sesi → diarahkan ke login dengan pesan; akun role `user` → diarahkan ke Beranda dengan pesan "Creator Studio hanya dapat diakses oleh akun dengan role creator."; proteksi sebenarnya tetap di backend (`401`/`403`).
- **401 pada request terproteksi** (token dihapus/diubah lewat DevTools, kedaluwarsa, atau sudah di-logout): sesi dibersihkan, muncul pesan **"Sesi Anda telah berakhir. Silakan login kembali."** di halaman login, dengan `?next=studio.html` bila aksi berasal dari Studio.
- **403 pada request terproteksi:** diarahkan ke Beranda dengan pesan "Akses ditolak. Creator Studio hanya dapat diakses oleh akun dengan role creator."
- **Logout:** `POST /api/auth/logout` mencabut (blacklist) token di backend; sesi lokal dibersihkan dan pengguna kembali ke Beranda. Token lama langsung ditolak (`401`).

### Creator Studio (`studio.html`)
- Daftar konten dari `GET /api/studio/media` dengan skeleton loading, state error + **Coba lagi**, state kosong, tombol **Muat ulang**, dan statistik ringkas (total konten, konten bersampul, jenis konten).
- **Tambah konten** (`POST /api/studio/media`) dan **ubah konten** (`POST /api/studio/media/{id}` + field `_method=PUT`) memakai `FormData`:
  - Field detail menyesuaikan jenis konten: Anime → `episodes`, `studio`; Manga & Light Novel → `chapters`, `volumes`, `author`; Drama → `episodes`, `network`, `country` (field tidak aktif di-disable sehingga tidak ikut terkirim).
  - Thumbnail opsional (`jpg/jpeg/png/webp`, maks. 2 MB) lewat klik atau tarik-lepas; validasi format/ukuran di klien, pratinjau langsung, dan tombol hapus pilihan file.
  - Tombol **Simpan/Perbarui** menampilkan spinner dan dinonaktifkan selama request; tombol batal ubah tersedia.
  - Error `422` dari server dipetakan ke masing-masing field (`[data-error-for]`, `aria-invalid`, fokus ke field pertama yang salah) + ringkasan di atas form.
  - Setelah sukses: form direset, panel hasil menampilkan **URL thumbnail yang dikembalikan API** (bisa diklik/dibuka), daftar & statistik diperbarui, toast konfirmasi muncul, dan konten langsung tampil di Beranda.
  - Saat mengubah konten, sampul lama ditampilkan; memilih file baru akan mengganti sampul, membiarkannya kosong mempertahankan sampul lama.
- **Hapus konten** (`DELETE /api/studio/media/{id}`) melalui dialog konfirmasi dengan loading state di tombol ("Menghapus…", tombol nonaktif), toast hasil, dan file sampul ikut dihapus backend.
- Bila refresh daftar gagal saat daftar sudah terisi, daftar lama dipertahankan dan error ditampilkan sebagai toast.

### Kualitas Lain
- Semua fetch memiliki state loading/error; semua submit menonaktifkan tombolnya selama request (`disabled`, `aria-busy`, spinner).
- Desain responsif (mobile menu, layout satu/dua kolom), fokus terlihat, `aria-invalid`/`role="alert"`/`role="status"`, dukungan `prefers-reduced-motion`, favicon SVG.
- Palet pastel hangat, tipografi Fraunces + Inter (Google Fonts, dengan fallback sistem).

---

## Struktur Proyek

```text
D:\tailwindcs\
├─ flipplay-web\                      # Frontend (Vite + Tailwind CSS v4 + Vanilla JS)
│  ├─ index.html                      # Beranda + Rak Cerita
│  ├─ login.html                      # Halaman masuk
│  ├─ register.html                   # Halaman daftar
│  ├─ studio.html                     # Creator Studio (inline early guard + markup)
│  ├─ public\favicon.svg
│  ├─ src\
│  │  ├─ style.css                    # Tailwind @theme, palet, komponen (.btn, .field-*, .card, .chip, .skeleton, .toast)
│  │  ├─ lib\
│  │  │  ├─ config.js                 # API_BASE_URL dari VITE_API_BASE_URL
│  │  │  ├─ api.js                    # Klien API terpusat, ApiError, penanganan 401/403
│  │  │  ├─ session.js                # Token/profil (localStorage) + flash (sessionStorage)
│  │  │  ├─ guard.js                  # requireAuth / requireCreator / redirectIfAuthed / resolveNext
│  │  │  ├─ forms.js                  # Error per-field, pemetaan error 422, fokus field invalid
│  │  │  └─ ui.js                     # Navbar, toast/banner, dialog konfirmasi, sampul, ikon, format
│  │  └─ pages\
│  │     ├─ home.js                   # Logika Beranda
│  │     ├─ login.js                  # Logika Masuk
│  │     ├─ register.js               # Logika Daftar
│  │     └─ studio.js                 # Logika Creator Studio
│  ├─ .env.example                    # Contoh konfigurasi (VITE_API_BASE_URL)
│  ├─ .env                            # Konfigurasi lokal (tidak di-commit)
│  ├─ vite.config.js                  # Multi-page, host 127.0.0.1, port 5173 / preview 4173
│  ├─ package.json
│  └─ README.md                       # Ringkasan cepat frontend
│
├─ flipplay-api\                      # Backend Laravel 12 (REST API)
│  ├─ routes\api.php                  # Definisi seluruh endpoint
│  ├─ app\Http\Controllers\           # AuthController, MediaController, StudioMediaController, CollectionController
│  ├─ app\Http\Requests\              # Validasi & pesan error Bahasa Indonesia
│  ├─ app\Http\Resources\             # MediaResource, UserResource
│  ├─ config\jwt.php                  # Konfigurasi JWT
│  ├─ database\seeders\               # Akun demo & data awal
│  ├─ .env.example                    # Contoh konfigurasi MySQL + JWT
│  ├─ TABEL-ENDPOINT.md               # Tabel endpoint, body, status code, contoh error
│  ├─ README.md                       # Dokumentasi backend lengkap
│  └─ postman\FlipPlay.postman_collection.json
│
└─ README.md                          # Dokumen utama (file ini)
```

> Folder `demo 1/` dan `src/` di root adalah materi referensi desain awal, tidak dipakai saat runtime.

---

## Kebutuhan

| Komponen | Kebutuhan | Diuji dengan |
|---|---|---|
| PHP | >= 8.2 dengan ekstensi `pdo_mysql`, `sodium`, `fileinfo` | PHP 8.3.33 |
| Composer | 2.x | — |
| MySQL | 8.x (XAMPP/Laragon) | MySQL 8.4 |
| Node.js | LTS terbaru | Node 24.21.0, npm 11.19.0 |

---

## Menjalankan Backend (`flipplay-api`)

1. Pastikan **MySQL** sudah berjalan (Laragon/XAMPP) dan port `3306` aktif.
2. Siapkan environment & dependensi (PowerShell):

   ```powershell
   cd D:\tailwindcs\flipplay-api
   copy .env.example .env
   composer install
   php artisan key:generate
   php artisan jwt:secret
   ```

   File `.env.example` sudah berisi default MySQL (`127.0.0.1`, database `flipplay`, user `root`, password kosong) serta variabel JWT. Sesuaikan `DB_USERNAME`/`DB_PASSWORD` bila berbeda.

3. Buat database, migrasi, seed, dan tautan storage:

   ```powershell
   mysql -uroot -e "CREATE DATABASE flipplay CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
   php artisan migrate:fresh --seed
   php artisan storage:link
   ```

   > Jika `mysql` tidak dikenali di PATH, gunakan path lengkap, misalnya `C:\laragon\bin\mysql\mysql-8.4.3-winx64\bin\mysql.exe`.  
   > `migrate:fresh --seed` **menghapus seluruh data** lalu membuat ulang skema + akun demo + konten awal. Untuk database yang sudah ada dan tidak ingin di-reset, cukup jalankan `php artisan migrate --seed` (atau `php artisan migrate`).

4. Jalankan server:

   ```powershell
   php artisan serve --host=127.0.0.1 --port=8000
   ```

   API aktif di `http://127.0.0.1:8000` (base endpoint `http://127.0.0.1:8000/api`). Symlink `public/storage` → `storage/app/public` wajib ada agar URL thumbnail (`/storage/thumbnails/...`) dapat dibuka.

### Variabel `.env` backend yang penting

| Variabel | Contoh | Keterangan |
|---|---|---|
| `APP_URL` | `http://127.0.0.1:8000` | URL dasar backend |
| `DB_CONNECTION` | `mysql` | Driver database |
| `DB_HOST` / `DB_PORT` | `127.0.0.1` / `3306` | Alamat MySQL |
| `DB_DATABASE` | `flipplay` | Nama database |
| `DB_USERNAME` / `DB_PASSWORD` | `root` / *(kosong)* | Kredensial MySQL |
| `JWT_SECRET` | *(diisi `php artisan jwt:secret`)* | Kunci penandatangan token JWT |
| `JWT_ALGO` | `HS256` | Algoritma JWT |
| `JWT_TTL` | `60` | Masa berlaku token (menit) |
| `JWT_BLACKLIST_ENABLED` | `true` | Token yang di-logout langsung tidak berlaku |

---

## Menjalankan Frontend (`flipplay-web`)

1. Siapkan environment & dependensi:

   ```powershell
   cd D:\tailwindcs\flipplay-web
   copy .env.example .env
   npm install
   ```

2. Jalankan development server:

   ```powershell
   npm run dev
   ```

   Buka **http://127.0.0.1:5173**.

3. Build produksi & pratinjau (opsional):

   ```powershell
   npm run build      # hasil di dist/
   npm run preview    # http://127.0.0.1:4173
   ```

### Variabel `.env` frontend

| Variabel | Default | Keterangan |
|---|---|---|
| `VITE_API_BASE_URL` | `http://127.0.0.1:8000/api` | Base URL FlipPlay REST API; dibaca terpusat di `src/lib/config.js` lalu dipakai semua request melalui `src/lib/api.js`. |

Jika backend berjalan di host/port lain, cukup ubah `VITE_API_BASE_URL` di `.env` lalu jalankan ulang `npm run dev`/`npm run build`. Pastikan backend mengizinkan CORS dari origin frontend (konfigurasi backend saat ini mengizinkan `*`).

Pastikan **backend aktif lebih dulu** di `http://127.0.0.1:8000`. Bila tidak, Beranda & Studio menampilkan pesan error jaringan dengan tombol **Coba lagi**.

---

## Akun Demo

Dibuat oleh seeder backend (semua memakai password `password`):

| Email | Password | Role | Akses |
|---|---|---|---|
| `user@flipplay.test` | `password` | `user` | Beranda, login/logout; **tidak** melihat menu Creator Studio dan ditolak saat membuka `/studio.html` |
| `creator@flipplay.test` | `password` | `creator` | Semua akses `user` + menu **Creator Studio** untuk tambah/ubah/hapus konten & unggah sampul |

Di halaman login tersedia tombol **Akun User** / **Akun Creator** untuk mengisi kredensial otomatis. Pendaftaran lewat halaman daftar selalu menghasilkan role `user`; akun creator hanya dibuat lewat seeder.

---

## Halaman Frontend

| Halaman | File | Akses | Ringkasan |
|---|---|---|---|
| Beranda + Rak Cerita | `index.html` | Publik | Katalog dari `GET /api/media`, pencarian & filter jenis, modal detail, navbar sadar-role |
| Masuk | `login.html` | Publik (tamu) | Login JWT, akun demo, pesan sesi berakhir / redirect `?next=studio.html` |
| Daftar | `register.html` | Publik (tamu) | Registrasi akun role `user`, validasi klien + server |
| Creator Studio | `studio.html` | Hanya role `creator` | Daftar konten, form tambah/ubah + unggah sampul (FormData), hapus dengan konfirmasi |

Pengguna yang sudah login dan membuka `login.html`/`register.html` akan diarahkan kembali ke Beranda (atau Studio untuk creator).

---

## Dokumentasi Endpoint API

Base URL: `http://127.0.0.1:8000/api`  
Semua request mengirim header `Accept: application/json`; request ber-auth mengirim `Authorization: Bearer <token>`.

### Ringkasan tabel endpoint

| Method | Endpoint | Auth | Role | Deskripsi |
|---|---|---|---|---|
| GET | `/api/media` | Tidak | Publik | Daftar media untuk Beranda; mendukung query `?search=<judul>` dan `?type=anime\|manga\|drama\|light_novel`. |
| GET | `/api/media/{media}` | Tidak | Publik | Detail satu media beserta relasi koleksi pengguna. |
| POST | `/api/media` | Tidak | Publik | Tambah media via JSON (warisan CRUD modul sebelumnya; **frontend tidak memakai** jalur ini untuk creator). |
| PUT, PATCH | `/api/media/{media}` | Tidak | Publik | Perbarui media via JSON (warisan CRUD modul sebelumnya). |
| DELETE | `/api/media/{media}` | Tidak | Publik | Hapus media (warisan CRUD modul sebelumnya). |
| GET | `/api/users` | Tidak | Publik | Daftar pengguna beserta koleksinya (backend bonus "Simpan ke Koleksi"; belum ada UI). |
| GET | `/api/users/{user}/media` | Tidak | Publik | Koleksi media milik seorang pengguna. |
| POST | `/api/users/{user}/media/{media}` | Tidak | Publik | Tambah media ke koleksi pengguna (custom action many-to-many). |
| DELETE | `/api/users/{user}/media/{media}` | Tidak | Publik | Hapus media dari koleksi pengguna. |
| POST | `/api/auth/register` | Tidak | Publik | Daftar akun baru; role **selalu** `user` (field `role` diabaikan). Sukses `201`. |
| POST | `/api/auth/login` | Tidak | Publik | Login email + password → token JWT (`token`, `token_type`, `expires_in`, `user`). Gagal `401`/`422`. |
| POST | `/api/auth/logout` | Bearer JWT | `user`, `creator` | Blacklist token aktif; token lama langsung ditolak. Sukses `200`. |
| GET | `/api/auth/me` | Bearer JWT | `user`, `creator` | Profil pengguna berdasarkan token. |
| GET | `/api/studio/media` | Bearer JWT | `creator` | Daftar seluruh konten untuk Creator Studio. Non-creator `403`, tanpa token `401`. |
| GET | `/api/studio/media/{media}` | Bearer JWT | `creator` | Detail satu konten studio. |
| POST | `/api/studio/media` | Bearer JWT | `creator` | Tambah konten + thumbnail opsional via `multipart/form-data` (FormData). Sukses `201`. |
| PUT, PATCH | `/api/studio/media/{media}` | Bearer JWT | `creator` | Perbarui konten + thumbnail opsional. Untuk multipart, frontend mengirim `POST` + field `_method=PUT` (method spoofing). Sukses `200`. |
| DELETE | `/api/studio/media/{media}` | Bearer JWT | `creator` | Hapus konten beserta file thumbnail-nya. Sukses `204`. |

> **RBAC Creator Studio:** tanpa token / token rusak / token sudah logout → `401`; token valid dengan role `user` → `403`; role `creator` → lolos.

### Field konten (`/api/studio/media` & `/api/media`)

| Field | Wajib | Aturan |
|---|---|---|
| `title` | Ya | Teks, unik di tabel media (duplikat → `422` "Judul media sudah ada di katalog FlipPlay.") |
| `type` | Ya | `anime`, `manga`, `drama`, atau `light_novel` |
| `genre` | Ya | Teks |
| `year` | Ya | Tahun rilis (4 digit) |
| `rating` | Ya | Angka 0–10 |
| `status` | Tidak | `ongoing`, `completed`, atau `hiatus` |
| `episodes`, `studio` | Tidak | Detail untuk anime/drama |
| `chapters`, `volumes`, `author` | Tidak | Detail untuk manga/light novel |
| `network`, `country` | Tidak | Detail untuk drama |
| `thumbnail` | Tidak | File gambar `jpg`, `jpeg`, `png`, atau `webp`, maksimal **2 MB** (hanya di endpoint studio, dikirim via `multipart/form-data`) |

Validasi gagal menghasilkan `422 Unprocessable Content` dengan format:

```json
{
  "message": "Judul media wajib diisi. (and 1 more error)",
  "errors": {
    "title": ["Judul media wajib diisi."],
    "year": ["Tahun rilis wajib diisi."]
  }
}
```

Frontend memetakan `errors` tersebut ke masing-masing field form.

### Contoh respons penting

**Login — `POST /api/auth/login` → `200`**

```json
{
  "token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
  "token_type": "Bearer",
  "expires_in": 3600,
  "user": { "id": 4, "name": "Creator FlipPlay", "email": "creator@flipplay.test", "role": "creator" }
}
```

**Tambah konten studio — `POST /api/studio/media` (multipart, `Authorization: Bearer <token creator>`) → `201`**

```text
title      = Lentera di Ujung Senja
type       = anime
genre      = Fantasi, Petualangan
year       = 2026
rating     = 8.8
status     = ongoing
episodes   = 24
studio     = Studio Lentera
thumbnail  = <file gambar, opsional>
```

Respons memuat objek `data` berisi konten tersimpan, termasuk `thumbnail` berupa **URL absolut** yang siap dipakai/dibuka, misalnya:

```json
{
  "data": {
    "id": 10,
    "title": "Lentera di Ujung Senja",
    "type": "anime",
    "genre": "Fantasi, Petualangan",
    "year": 2026,
    "rating": 8.8,
    "episodes": 24,
    "studio": "Studio Lentera",
    "status": "ongoing",
    "thumbnail": "http://127.0.0.1:8000/storage/thumbnails/hM99W1ZtQxrefZ6eY5okSznk51dJDhiCvAERpHMC.png"
  }
}
```

**Ubah konten dengan sampul baru (method spoofing):**

```text
POST /api/studio/media/{id}
Content-Type: multipart/form-data
_method = PUT
title   = ...
thumbnail = <file baru, opsional>
```

### Status code

| Kode | Arti | Penyebab umum |
|---|---|---|
| 200 | OK | GET/PUT/PATCH, login, logout, ubah konten studio |
| 201 | Created | Register, tambah konten studio, tambah koleksi |
| 204 | No Content | DELETE konten/koleksi berhasil |
| 401 | Unauthorized | Tanpa token, token rusak/kedaluwarsa/sudah logout, login gagal |
| 403 | Forbidden | Role `user` mengakses endpoint Creator Studio |
| 404 | Not Found | ID tidak ada |
| 422 | Unprocessable Content | Validasi gagal (field, file, duplikat) |

Dokumentasi lebih rinci (contoh body tiap method, tabel pesan error, dsb.) tersedia di [`flipplay-api/TABEL-ENDPOINT.md`](flipplay-api/TABEL-ENDPOINT.md) dan [`flipplay-api/README.md`](flipplay-api/README.md). Koleksi Postman siap impor: [`flipplay-api/postman/FlipPlay.postman_collection.json`](flipplay-api/postman/FlipPlay.postman_collection.json).

---

## Pemetaan Frontend → Endpoint

| Aksi di Frontend | Endpoint yang dipanggil |
|---|---|
| Beranda memuat katalog / mencari / filter jenis | `GET /api/media`, `GET /api/media?search=...&type=...` |
| Daftar akun | `POST /api/auth/register` |
| Masuk | `POST /api/auth/login` |
| Keluar dari navbar | `POST /api/auth/logout` |
| Studio memuat & menyegarkan daftar konten | `GET /api/studio/media` |
| Studio menambah konten (+ sampul) | `POST /api/studio/media` (FormData) |
| Studio mengubah konten (+ sampul baru) | `POST /api/studio/media/{id}` + `_method=PUT` (FormData) |
| Studio menghapus konten | `DELETE /api/studio/media/{id}` |

Seluruh request melewati satu pintu di `flipplay-web/src/lib/api.js`, sehingga base URL, header `Accept`, token `Authorization: Bearer`, normalisasi error (`ApiError`), serta penanganan global `401`/`403` konsisten di semua halaman.

---

## Penanganan Loading, Error & Sesi

| Situasi | Perilaku Frontend |
|---|---|
| Memuat katalog / daftar studio | Skeleton loading; tombol Muat ulang menampilkan spinner & nonaktif; data lama dipertahankan (diredupkan) saat refresh |
| Submit form (login, register, simpan/ubah konten) | Tombol submit `disabled` + `aria-busy="true"` + spinner + label proses ("Menyimpan konten…", "Memperbarui konten…", "Membuat akun…", dst.) |
| Hapus konten | Dialog konfirmasi native `<dialog>`; tombol "Menghapus…" nonaktif selama request; batal/klik luar/Esc menutup dialog |
| Gagal jaringan / server tidak aktif | Pesan "Tidak dapat terhubung ke server. Pastikan backend FlipPlay sudah berjalan, lalu coba lagi." + tombol **Coba lagi** (daftar yang sudah tampil dipertahankan + toast saat refresh) |
| Validasi gagal `422` | Pesan per field di bawah input terkait + `aria-invalid="true"` + ringkasan di atas form + fokus otomatis ke field pertama yang salah; error field hilang saat pengguna mengedit field tersebut |
| Login gagal `401` | Banner error "Email atau password salah." |
| `401` pada aksi terproteksi (token hilang/kedaluwarsa/blacklist) | Sesi lokal dibersihkan, flash "Sesi Anda telah berakhir. Silakan login kembali.", redirect ke `login.html` (`?next=studio.html` bila dari Studio) |
| `403` pada aksi terproteksi | Flash "Akses ditolak. Creator Studio hanya dapat diakses oleh akun dengan role creator.", redirect ke Beranda |
| `404` saat mengubah konten yang sudah dihapus | Banner error + toast + daftar disegarkan |

Kunci penyimpanan lokal:

- `localStorage`: `flipplay.token` (JWT), `flipplay.user` (JSON profil).
- `sessionStorage`: `flipplay.flash` (JSON `{message, type}` untuk pesan sekali tampil antar halaman).

> Catatan keamanan: `localStorage` dipilih untuk kemudahan demo tugas; pada produksi pertimbangkan cookie `HttpOnly` + `SameSite`.

---

## Alur Pengujian Manual (Sesuai Ketentuan Tugas)

1. **Register / login sebagai `user`**
   - Buka `register.html`, daftar akun baru (atau langsung login `user@flipplay.test` / `password`).
   - Setelah login: token tersimpan di `localStorage` (`flipplay.token`), Beranda menampilkan konten dari `GET /api/media`.
   - Menu **Creator Studio** tidak muncul di navbar (desktop maupun mobile).
   - Paksa buka `/studio.html` → dialihkan ke Beranda dengan pesan role creator. (Jika token dihapus lalu aksi terproteksi dipanggil, backend mengembalikan `401` → diarahkan ke login.)
2. **Login sebagai `creator`**
   - Login `creator@flipplay.test` / `password` → menu **Creator Studio** tampil; klik menu atau buka `/studio.html`.
   - Submit form kosong → muncul error per field: "Judul media wajib diisi.", "Genre wajib diisi.", "Tahun rilis wajib diisi.", "Rating wajib diisi." beserta ringkasan dan fokus ke field pertama.
   - Isi form, pilih jenis konten (field detail menyesuaikan), pilih file gambar sampul (JPG/PNG/WEBP ≤ 2 MB) → pratinjau tampil; submit → tombol nonaktif + "Menyimpan konten…".
   - Setelah sukses: panel hasil menampilkan URL thumbnail dari API (bisa dibuka di tab baru → file tampil), konten baru muncul di daftar studio dan di Beranda lengkap dengan sampulnya, statistik bertambah.
   - Klik **Ubah** pada konten → form terisi, ubah data (opsional ganti sampul) → **Perbarui Konten** → perubahan tampil di studio & Beranda.
   - Klik **Hapus** → dialog konfirmasi → **Hapus konten** (tombol berubah "Menghapus…" dan nonaktif) → konten hilang dari studio & Beranda, file sampul ikut terhapus.
3. **Sesi berakhir (401)**
   - Saat berada di Creator Studio, buka DevTools → Application → Local Storage → hapus `flipplay.token` (atau ubah nilainya).
   - Lakukan aksi terproteksi, mis. klik **Muat ulang** daftar konten atau submit form.
   - Request mendapat `401` → sesi dibersihkan, diarahkan ke `login.html?next=studio.html` dengan pesan **"Sesi Anda telah berakhir. Silakan login kembali."**
   - Login ulang sebagai creator → otomatis kembali ke `studio.html`.
4. **Logout**
   - Klik **Keluar** di navbar → token di-blacklist backend, kembali ke Beranda dengan pesan "Anda berhasil keluar. Sampai jumpa lagi!".
   - Membuka `/studio.html` lagi → ditolak, diarahkan ke login dengan pesan "Silakan masuk terlebih dahulu untuk mengakses Creator Studio.".
   - Memakai token lama untuk request terproteksi → `401` (sudah dicabut).

### Pengujian state error (opsional)
- Hentikan backend (`Ctrl+C` pada `php artisan serve`) lalu muat Beranda atau Studio → muncul state error dengan tombol **Coba lagi**; jalankan backend lagi lalu klik **Coba lagi** → data pulih.
- Coba unggah file `.txt` atau file > 2 MB → error validasi thumbnail tampil di bawah field tanpa mengirim request.

---

## Catatan & Batasan

- Frontend sengaja memakai endpoint **Creator Studio** (`/api/studio/media`, ber-auth + role creator) untuk CRUD konten, bukan CRUD publik `/api/media` yang terbuka tanpa token dari modul sebelumnya.
- Fitur bonus **"Simpan ke Koleksi"** belum dibuat antarmukanya (di luar cakupan yang diminta); endpoint backend `/api/users/{user}/media/{media}` sudah tersedia dan terdokumentasi bila ingin dilanjutkan.
- Thumbnail disimpan backend di `storage/app/public/thumbnails` dan diakses lewat URL publik `/storage/thumbnails/...` (butuh `php artisan storage:link`).
- Font Google Fonts (Fraunces & Inter) dimuat via `<link>`; tanpa internet, tampilan memakai fallback font sistem dan seluruh fungsi tetap berjalan.
- `flipplay-web/.env` dan `flipplay-api/.env` tidak di-commit; salin dari masing-masing `.env.example`.
