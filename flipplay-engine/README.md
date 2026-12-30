# FlipPlay Engine - Demo OOP PHP CLI

Prototipe engine backend sederhana untuk studi kasus **FlipPlay**. Simulasi berjalan di terminal dan seluruh data disimpan di memori (tanpa database).

## Kebutuhan

- PHP 8.0 atau lebih baru (diuji dengan PHP 8.3.33)
- Terminal / PowerShell

## Cara Menjalankan

```powershell
cd D:\tailwindcs\flipplay-engine
php index.php
```

## Cek Sintaks

```powershell
Get-ChildItem -Recurse -Filter *.php | ForEach-Object { php -l $_.FullName }
```

## Struktur Folder

```text
flipplay-engine/
├── index.php
├── autoload.php
├── README.md
└── src/
    ├── Media/
    │   ├── Media.php
    │   ├── Anime.php
    │   ├── Manga.php
    │   ├── Drama.php
    │   └── LightNovel.php
    ├── Library/
    │   └── Library.php
    ├── User/
    │   └── User.php
    ├── Engine/
    │   └── FlipPlayEngine.php
    └── Exception/
        ├── MediaNotFoundException.php
        ├── DuplicateMediaException.php
        └── UserNotFoundException.php
```

## Fitur Simulasi

1. Menambahkan media ke katalog.
2. Menampilkan seluruh media dalam bentuk tabel.
3. Mencari media berdasarkan judul (tidak case-sensitive).
4. Menampilkan detail media berdasarkan ID.
5. Mendaftarkan user dan menambahkan media ke koleksinya.
6. Menampilkan koleksi milik user.
7. Menangani error media tidak ditemukan, media duplikat, dan user tidak ditemukan.

## Diagram Class

```mermaid
classDiagram
    class Media {
        <<abstract>>
        #int id
        #string title
        #string genre
        #int year
        #float rating
        +__construct(int id, string title, string genre, int year, float rating)
        +getId() int
        +getTitle() string
        +getGenre() string
        +getYear() int
        +getRating() float
        +getType()* string
        +getDetails()* string
        +getSummary() string
    }

    class Anime {
        -int episodes
        -string studio
        +getType() string
        +getDetails() string
    }

    class Manga {
        -int chapters
        -string author
        -string status
        +getType() string
        +getDetails() string
    }

    class Drama {
        -int episodes
        -string network
        -string country
        +getType() string
        +getDetails() string
    }

    class LightNovel {
        -int volumes
        -string author
        -string status
        +getType() string
        +getDetails() string
    }

    class Library {
        -Media[] items
        -string name
        +add(Media media) void
        +all() Media[]
        +findById(int id) Media
        +searchByTitle(string keyword) Media[]
        +count() int
    }

    class User {
        -int id
        -string name
        -Library collection
        +addToCollection(Media media) void
        +getCollection() Library
    }

    class FlipPlayEngine {
        -Library catalog
        -User[] users
        +addMedia(Media media) void
        +listMedia() Media[]
        +searchMedia(string keyword) Media[]
        +getMediaDetail(int id) Media
        +registerUser(User user) void
        +addMediaToUser(int userId, int mediaId) void
        +getUserCollection(int userId) Media[]
    }

    Media <|-- Anime
    Media <|-- Manga
    Media <|-- Drama
    Media <|-- LightNovel
    User *-- Library
    FlipPlayEngine *-- Library
    Library o-- Media
```

## Penerapan Konsep OOP

- **Encapsulation**: properti `private`/`protected`, akses lewat getter dan method publik.
- **Inheritance**: `Anime`, `Manga`, `Drama`, dan `LightNovel` mewarisi `Media`.
- **Polymorphism**: `getType()` dan `getDetails()` dioverride oleh setiap subclass.
- **Composition**: `User` memiliki `Library` sebagai koleksi pribadi; `FlipPlayEngine` memiliki katalog.
- **Namespace & autoload**: namespace `FlipPlay\...` dipetakan ke folder `src/` lewat `autoload.php`.
- **Type hinting & return type**: parameter dan nilai balik method diberi tipe, termasuk `?Media` untuk hasil nullable.
- **Exception handling**: error domain dilempar sebagai exception dan ditangkap di `index.php`.

## Mapping Ketentuan Demo

| Ketentuan | Implementasi |
|---|---|
| Minimal tiga class | 8 class inti + 3 exception |
| Constructor | `Media::__construct`, `Library::__construct`, `User::__construct`, dan lainnya |
| Property dan method | `Media::$title` + `getTitle()`, `Library::$items` + `add()` |
| Access modifier | `protected` untuk state yang diwarisi, `private` untuk internal, `public` untuk API |
| Inheritance | `Media` abstract, diturunkan menjadi `Anime`, `Manga`, `Drama`, `LightNovel` |
| Type hinting dan return type | `add(Media $media): void`, `findById(int $id): ?Media`, `searchByTitle(string $keyword): array` |
| Namespace | `FlipPlay\Media`, `FlipPlay\Library`, `FlipPlay\User`, `FlipPlay\Engine`, `FlipPlay\Exception` |
| Satu file utama | `index.php` sebagai entry point simulasi |

## Catatan

- Data bersifat sementara dan hilang setelah program selesai.
- Tidak memerlukan web server, database, atau Composer.
- Output memakai teks ASCII agar aman di terminal Windows.
