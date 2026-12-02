<div align="center">

# SI-KARHUTLA Cloud

**Geoportal Spasial Titik Panas, Kualitas Udara (AQI), Direktori Posko & Pelaporan Bencana Karhutla**

[![Live Demo](https://img.shields.io/badge/Demo-sikarhutla.vercel.app-dc5645?style=flat-square)](https://sikarhutla.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js-16.4.6-121212?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8.2-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Upstash Redis](https://img.shields.io/badge/Storage-Upstash_Redis_%2F_JSON-00E9A3?style=flat-square&logo=redis&logoColor=121212)](https://upstash.com/)
[![Leaflet](https://img.shields.io/badge/GIS-Leaflet_%2B_Supercluster-199900?style=flat-square&logo=leaflet&logoColor=white)](https://leafletjs.com/)

[Ringkasan](#-ringkasan-proyek) · [Arsitektur](#-arsitektur--alur-data) · [Fitur](#-fitur--rute-aplikasi) · [REST API](#-dokumentasi-rest-api) · [Struktur Proyek](#-struktur-proyek) · [Anggota](#-anggota-kelompok-6)

</div>

---

## Ringkasan Proyek

**SI-KARHUTLA** adalah prototipe Sistem Informasi Manajemen Bencana (SIMB) berbasis web untuk pemantauan kebakaran hutan dan lahan (*karhutla*) serta koordinasi kemanusiaan darurat di 6 provinsi prioritas (*Riau, Jambi, Sumatera Selatan, Kalimantan Barat, Kalimantan Tengah, Kalimantan Selatan*).

> **Project Based Build — Tugas Kelompok 6**  
> Mata Kuliah **Sistem Informasi Manajemen Bencana (SIMB)** · Dosen Pengampu: **Herry Sofyan, S.T., M.Kom.**  
> Program Studi Sistem Informasi · Fakultas Teknik Industri · **UPN "Veteran" Yogyakarta** (2026)

> [!NOTE]
> **Catatan Dataset & Penyimpanan:** Seluruh data awal (2.400 titik panas, 3 posko, daftar pengungsi, stasiun AQI, dan konsesi) bersifat **dataset simulasi** berskema standar kebencanaan untuk kebutuhan prototipe. Di Vercel, data transaksional disimpan persisten pada **Upstash Redis**; saat dijalankan lokal tanpa variabel Redis, aplikasi otomatis *fallback* ke berkas `data/db.json`.

---

## Arsitektur & Alur Data

```mermaid
flowchart LR
    classDef client fill:#ffffff,stroke:#121212,stroke-width:1.4px,color:#121212
    classDef server fill:#dc5645,stroke:#121212,stroke-width:1.4px,color:#ffffff
    classDef store fill:#f5f2eb,stroke:#121212,stroke-width:1.4px,color:#121212

    subgraph UI["Frontend (Next.js App Router)"]
        P1["/ (force-dynamic)<br/>Peta, Posko, AQI, Edukasi"]:::client
        P2["/lapor<br/>Form Aduan & Cek Tiket"]:::client
        P3["/petugas<br/>Meja Moderasi Posko"]:::client
    end

    subgraph API["Backend & Data Access"]
        R["REST Route Handlers<br/>(/api/* + Cookie Guard)"]:::server
        DB["src/lib/db.ts<br/>Logika Relasi & scrypt Auth"]:::server
    end

    subgraph DATA["Penyimpanan"]
        RD[("Upstash Redis (Vercel)<br/>key: si-karhutla:db:v1")]:::store
        LC[("Fallback Lokal<br/>data/db.json & seeds.ts")]:::store
        HS[("2.400 Titik Simulasi<br/>hotspots_bnpb_2026.json")]:::store
    end

    P1 -->|"SSR Promise.all"| DB
    P2 & P3 -->|"fetch JSON"| R
    R --> DB
    DB <-->|"HTTPS REST"| RD
    DB <-->|"Tanpa env Redis"| LC
    DB -->|"Filter spasial"| HS
```

---

## Fitur & Rute Aplikasi

| Rute | Modul | Deskripsi & Logika Utama |
| :--- | :--- | :--- |
| **`/`** (`#peta`) | **Peta Titik Panas GIS** | Peta Leaflet + OpenStreetMap dengan indeks **Supercluster** (`radius: 50`, `maxZoom: 16`) dan renderer **HTML5 Canvas** untuk 2.400 titik simulasi. Mendukung filter sensor (`NASA-TERRA/AQUA`, `NASA-NOAA20`, `VIIRS`), fokus wilayah (`flyTo`), filter `confidence ≥ 80%`, dan layer 3 posko evakuasi. |
| **`/`** (`#posko`) | **Direktori Posko & Pengungsi** | Memantau kapasitas Posko A, B, dan C serta pencarian pengungsi instan di sisi klien (`useMemo`) lengkap dengan status medis (`Sehat`, `ISPA`, dll.) dan kontak PIC posko. |
| **`/`** (`#aqi`) | **Simulasi Indeks Kualitas Udara** | Menampilkan 6 stasiun simulasi PM2.5 dan skor US EPA AQI, sorotan otomatis stasiun tertinggi, serta anjuran masker/kesehatan. |
| **`/`** (`#edukasi`, `#konsesi`) & **`/mitigasi`** | **Edukasi Mitigasi & Konsesi** | Ringkasan penyebab, dampak ganda (*ISPA* vs siklus *serotiny*), mitigasi struktural (*rewetting*, sekat bakar) & regulasi **UU No. 24 Tahun 2007**, serta simulasi konsesi lahan gambut (*strict liability*). |
| **`/lapor`** | **Laporan Orang Hilang** | Formulir publik mandiri yang menerbitkan kode tiket unik (`TKT-2026-xxxx`) dengan status awal `PENDING_VERIFICATION` dan fitur pelacakan tiket. |
| **`/petugas`** | **Portal Petugas Lapangan** | Akses terproteksi kata sandi (*salted* `scrypt` + `timingSafeEqual`). Petugas memverifikasi tiket (`VERIFIED_MISSING`, `FOUND_AT_SHELTER`, `REJECTED`) dan mencatat pengungsi baru. Status `FOUND_AT_SHELTER` otomatis menambahkan korban ke daftar pengungsi serta menaikkan `current_occupants` posko. |

*(Rute `/posko` mengarahkan langsung ke `/#posko`.)*

---

## Stack Teknologi

| Lapisan | Teknologi | Peran dalam Sistem |
| :--- | :--- | :--- |
| **Framework & Bahasa** | Next.js `16.4.6` (App Router, Turbopack), React `19`, TypeScript `5.8.2` | *Server Components* (`force-dynamic`), *Route Handlers*, dan validasi tipe data terstruktur |
| **UI & Animasi** | Tailwind CSS `3.4`, Framer Motion `14.12`, Lucide React | Gaya *Editorial Broadsheet* kontras tinggi, *scroll parallax*, `whileInView`, dan `TactileHighlight` |
| **Pemetaan Spasial** | Leaflet `1.9.4`, Supercluster `8.0.1` | Klasterisasi spasial & rendering titik pada Canvas |
| **Penyimpanan & Keamanan** | Upstash Redis (`@upstash/redis`), JSON fallback, Node `crypto` | Persistensi serverless di Vercel Storage + hashing `scrypt` & proteksi cookie di server |

---

## Dokumentasi REST API

| Method | Endpoint | Akses | Deskripsi |
| :---: | :--- | :---: | :--- |
| `GET` | `/api/hotspots` | Publik | Mengambil titik panas simulasi (filter `?satellite=&province=&minConfidence=`) |
| `GET` | `/api/shelters` | Publik | Mengambil daftar posko evakuasi dan jumlah keterisian terkini |
| `GET` | `/api/evacuees` | Publik | Mencari daftar pengungsi (`?q=&shelterId=`) |
| `POST` | `/api/evacuees` | Petugas | Menambah data pengungsi baru dan menaikkan keterisian posko (`401` tanpa cookie) |
| `GET` | `/api/reports` | Publik | Mengambil daftar laporan atau melacak satu tiket (`?ticket=&status=`) |
| `POST` | `/api/reports` | Publik | Mengirim laporan orang hilang baru (status awal `PENDING_VERIFICATION`) |
| `PATCH` | `/api/reports/[id]` | Petugas | Memperbarui status verifikasi & pencocokan posko (`401` tanpa cookie) |
| `GET` | `/api/aqi` | Publik | Mengambil data simulasi stasiun kualitas udara AQI & PM2.5 |
| `GET` | `/api/concessions` | Publik | Mengambil data simulasi konsesi korporasi lahan gambut |
| `POST` | `/api/auth` | Publik | Verifikasi sandi petugas (`scrypt`) dan set cookie sesi `si_karhutla_officer` |
| `DELETE` | `/api/auth` | Sesi | Menghapus cookie sesi petugas (*logout*) |

---

## Struktur Proyek

```text
├── data/
│   └── db.json                      # Fallback penyimpanan JSON lokal (tanpa env Redis)
├── scripts/
│   └── generate-hotspots.mjs        # Skrip pembangkit 2.400 titik panas simulasi
├── public/
│   ├── fonts/                       # Font lokal PP Right Grotesk
│   └── images/
└── src/
    ├── app/
    │   ├── api/                     # Route Handlers (aqi, auth, concessions, evacuees, hotspots, reports, shelters)
    │   ├── lapor/                   # Halaman laporan orang hilang & pelacakan tiket
    │   ├── mitigasi/                # Halaman edukasi & mitigasi
    │   ├── petugas/                 # Portal login & meja moderasi petugas
    │   ├── posko/                   # Redirect ke /#posko
    │   └── page.tsx                 # Halaman utama (force-dynamic Server Component)
    ├── components/
    │   ├── aqi/                     # Seksi Indeks Kualitas Udara
    │   ├── concessions/             # Seksi Simulasi Konsesi Korporasi
    │   ├── education/               # Seksi Edukasi & Mitigasi UU 24/2007
    │   ├── evacuees/                # Seksi Direktori Posko & Pencarian Pengungsi
    │   ├── hero/                    # Hero Section & parallax scroll
    │   ├── layout/                  # Header sticky (z-[9999]) & Footer
    │   ├── map/                     # Wrapper SSR-safe & MapInner (Supercluster + Canvas)
    │   └── ui/                      # Komponen animasi TactileHighlight
    ├── data/
    │   └── hotspots_bnpb_2026.json  # Dataset simulasi 2.400 titik panas
    ├── lib/
    │   ├── db.ts                    # Layer akses data (Upstash Redis + JSON fallback + scrypt auth)
    │   └── seeds.ts                 # Data awal auto-seeding
    └── types/
        └── index.ts                 # Definisi interface TypeScript (6 entitas)
```

---

## Anggota Kelompok 6

| No | Nama Lengkap | NIM |
| :---: | :--- | :---: |
| **01** | Farel Paul Jhogi Silalahi | `124250132` |
| **02** | Muammar Ghazy Syafrudin | `124250133` |
| **03** | Bintang Fergiawan | `124250143` |
| **04** | Makfiy Ahmad Hamizan | `124250145` |

---

<div align="center">

**SI-KARHUTLA Cloud (2026)**  
*Project Based Build By Kelompok 6 SIMB UPN "Veteran" Yogyakarta*

</div>
