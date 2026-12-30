# FlipPlay Web

Frontend FlipPlay (Vite + Tailwind CSS v4 + JavaScript ES Modules) yang terhubung ke **FlipPlay REST API** (`../flipplay-api`).

> Panduan lengkap cara menjalankan backend + frontend, akun demo, dan dokumentasi endpoint ada di [`../README.md`](../README.md).

## Menjalankan cepat

```powershell
cd D:\tailwindcs\flipplay-web
copy .env.example .env
npm install
npm run dev
```

Buka `http://127.0.0.1:5173`.

Pastikan backend sudah aktif di `http://127.0.0.1:8000` (lihat README utama).

## Environment variable

| Variable | Default | Keterangan |
|---|---|---|
| `VITE_API_BASE_URL` | `http://127.0.0.1:8000/api` | Base URL FlipPlay REST API (dibaca terpusat di `src/lib/config.js`) |

## Halaman

| Halaman | File | Akses |
|---|---|---|
| Beranda + Rak Cerita | `index.html` | Publik |
| Masuk | `login.html` | Publik (tamu) |
| Daftar | `register.html` | Publik (tamu) |
| Creator Studio | `studio.html` | Hanya role `creator` (route guard + proteksi backend) |

## Build produksi

```powershell
npm run build
npm run preview
```
