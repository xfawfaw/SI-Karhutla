<div align="center">

# 🔥 SI-KARHUTLA CLOUD (2026)
### Geoportal Spasial Titik Panas, Indeks AQI, Direktori Posko & Portal Kedaruratan Karhutla

[![Next.js](https://img.shields.io/badge/Next.js-16.4.6_Turbopack-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8.2-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Leaflet GIS](https://img.shields.io/badge/Leaflet-GIS_Engine-199900?style=for-the-badge&logo=leaflet&logoColor=white)](https://leafletjs.com/)
[![Framer Motion](https://img.shields.io/badge/Framer_Motion-Smooth_14-f08c00?style=for-the-badge&logo=framer&logoColor=white)](https://www.framer.com/motion/)
[![Status Prototipe](https://img.shields.io/badge/Status-PROTOTIPE_SIMULASI-dc5645?style=for-the-badge&logo=fire&logoColor=white)](#)

<br/>

<p align="center">
  <a href="https://sikarhutla.vercel.app">
    <img src="https://img.shields.io/badge/🚀_PROTOTIPE_DEMO-sikarhutla.vercel.app-dc5645?style=for-the-badge&logo=vercel&logoColor=white" alt="Prototipe Demo" />
  </a>
  <a href="tel:117">
    <img src="https://img.shields.io/badge/📞_HOTLINE_BNPB-117-e6a73c?style=for-the-badge&logo=phone&logoColor=121212" alt="BNPB Hotline" />
  </a>
</p>

> **Project Based Build — Tugas Besar Kelompok 6**  
> Mata Kuliah: **Sistem Informasi Manajemen Bencana (SIMB)**  
> Dosen Pengampu: **Herry Sofyan, S.T., M.Kom.**  
> Program Studi Sistem Informasi • Fakultas Teknik Industri  
> **Universitas Pembangunan Nasional "Veteran" Yogyakarta** • 2026

</div>

---

## 👥 Anggota Kelompok 6

| No | Nama Lengkap | NIM |
| :---: | :--- | :---: |
| **01** | Farel Paul Jhogi Silalahi | `124250132` |
| **02** | Muammar Ghazy Syafrudin | `124250133` |
| **03** | Bintang Fergiawan | `124250143` |
| **04** | Makfiy Ahmad Hamizan | `124250145` |

---

## 🌐 Arsitektur Sistem Kedaruratan

```mermaid
flowchart LR
    classDef source fill:#18181b,stroke:#e6a73c,stroke-width:1.5px,color:#ffffff
    classDef core fill:#dc5645,stroke:#121212,stroke-width:1.5px,color:#ffffff
    classDef store fill:#f5f2eb,stroke:#121212,stroke-width:1.5px,color:#121212
    classDef actor fill:#20bf6b,stroke:#121212,stroke-width:1.5px,color:#ffffff

    subgraph S["Dataset Simulasi & Skema Sensor"]
        direction TB
        S1["Skema NASA TERRA / AQUA"]:::source
        S2["Skema NOAA20 & VIIRS"]:::source
        S3["Data Simulasi AQI & PM2.5"]:::source
    end

    subgraph E["SI-KARHUTLA Core (Next.js 16)"]
        direction TB
        GIS["Leaflet + Supercluster Canvas"]:::core
        API["REST API Route Handlers"]:::core
        DB[("Upstash Redis / JSON Store")]:::store
        GIS <--> API
        API <--> DB
    end

    subgraph U["Layanan & Pengguna"]
        direction TB
        U1["Publik: Peta, AQI & Lapor Hilang"]:::actor
        U2["Petugas: Verifikasi & Posko"]:::actor
        U3["Gakkum: Audit Konsesi Gambut"]:::actor
    end

    S1 & S2 --> GIS
    S3 --> API
    E <--> U1 & U2 & U3
```

---

## ✨ Fitur-Fitur Utama Platform

<details open>
<summary><b>🔥 1. Geoportal Spasial Titik Panas (Hotspot GIS Canvas)</b></summary>
<br/>

- **Mesin Spasial Cepat:** Didukung algoritma *Supercluster* dan renderer *Canvas* Leaflet untuk merender 2.400 titik simulasi anomali termal secara ringan.
- **Filter Multi-Kriteria:** Filter interaktif berdasarkan jenis sensor satelit, provinsi prioritas (*Riau, Jambi, Sumsel, Kalbar, Kalteng, Kalsel*), dan tingkat kepercayaan (*confidence* ≥ 80%).
- **Layer Posko Terpadu:** Menampilkan sebaran posko evakuasi dengan pin pelindung interaktif dan detail kapasitas.

</details>

<details>
<summary><b>🛡️ 2. Direktori Posko & Reuni Keluarga Pengungsi</b></summary>
<br/>

- **Indikator Kapasitas Posko:** Persentase keterisian posko evakuasi prototipe (Posko A Rimbo Panjang, Posko B Minas Jaya, Posko C Danau Bingkuang).
- **Pencarian Kerabat Instan:** Fasilitas pencarian data warga terevakuasi, kondisi kesehatan medis (*Sehat, Kelelahan Ringan, Luka Ringan, ISPA Ringan, ISPA Berat, Perawatan Intensif*), asal desa, dan kontak darurat PIC resmi posko.

</details>

<details>
<summary><b>🎫 3. Tiket Pengaduan Publik Mandiri (`/lapor`)</b></summary>
<br/>

- **Formulir Laporan Terbuka:** Masyarakat dapat menerbitkan laporan orang hilang akibat karhutla secara cepat.
- **Kode Tiket Instan:** Setiap laporan menghasilkan kode unik (contoh: `TKT-2026-9812`) untuk memudahkan pelacakan status tanpa perlu login.

</details>

<details>
<summary><b>🔐 4. Portal Petugas Verifikator Lapangan (`/petugas`)</b></summary>
<br/>

- **Autentikasi Terproteksi:** Portal khusus petugas dengan *shared password* ter-hash (*scrypt*) dan cookie sesi.
- **Alur Moderasi Laporan:** Memverifikasi aduan korban hilang ke daftar pengungsi posko dengan status: `PENDING_VERIFICATION`, `VERIFIED_MISSING`, `FOUND_AT_SHELTER`, atau `REJECTED`.

</details>

<details>
<summary><b>🌬️ 5. Simulasi Kualitas Udara (Indeks US EPA AQI & PM2.5)</b></summary>
<br/>

- **Dataset Simulasi AQI:** Stasiun pemantau AQI prototipe di Pekanbaru, Palembang, Jambi, Pontianak, Palangka Raya, hingga Banjarmasin.
- **Panduan Medis Tanggap Bencana:** Kategori bahaya kualitas udara (*Baik, Sedang, Tidak Sehat, Berbahaya*) lengkap dengan protokol masker respirator N95/P100 dan evakuasi balita/lansia.

</details>

<details>
<summary><b>📜 6. Ensiklopedia Mitigasi Karhutla & Audit Konsesi Korporasi</b></summary>
<br/>

- **Pustaka Mitigasi Kebencanaan:** Panduan regulasi UU No. 24 Tahun 2007, studi ilmiah siklus ekologis gambut, dan mitigasi sekat kanal (*canal blocking*).
- **Transparansi Konsesi:** Pemantauan titik panas pada konsesi perkebunan kelapa sawit dan HTI dengan penegakan asas pertanggungjawaban mutlak (*strict liability*).

</details>

---

## 🛠️ Stack Teknologi

| Komponen | Teknologi | Keterangan |
| :--- | :--- | :--- |
| **Framework** | Next.js 16 (App Router) | High-performance fullstack framework dengan Turbopack |
| **Language** | TypeScript 5.8 | Strict type-safety untuk entitas kebencanaan |
| **User Interface** | React 19 + Tailwind CSS | Desain *Swiss Editorial Broadsheet* bebas distraksi |
| **Motion Engine** | Framer Motion 14 | Animasi *scroll-driven*, *parallax*, dan *tactile hover* |
| **GIS & Mapping** | Leaflet 1.9 + Supercluster | Peta interaktif OpenStreetMap bebas watermark |
| **Icons & Typography** | Lucide React + PP Right Grotesk | Tipografi berkarakter editorial jurnalistik |
| **Storage & API** | Upstash Redis (`@upstash/redis`) + JSON fallback & Next.js Route Handlers | Persisten di Vercel Storage (otomatis fallback ke `data/db.json` saat lokal); seluruh data awal bersifat simulasi |

---

## 🔌 Dokumentasi REST API

| Method | Endpoint | Deskripsi Fungsi |
| :---: | :--- | :--- |
| `GET` | `/api/hotspots` | Mengambil titik panas simulasi sesuai filter sensor/provinsi/confidence |
| `GET` | `/api/shelters` | Mengambil daftar posko evakuasi & kapasitas terkini |
| `GET` | `/api/evacuees` | Mengambil data penyintas/korban yang dievakuasi di posko |
| `GET` | `/api/reports` | Mengambil daftar tiket laporan orang hilang |
| `POST` | `/api/reports` | Mengirimkan laporan pengaduan korban hilang baru |
| `PATCH` | `/api/reports/[id]` | Memperbarui status verifikasi laporan oleh petugas posko |
| `GET` | `/api/aqi` | Mengambil indeks kualitas udara US EPA AQI & PM2.5 |
| `GET` | `/api/concessions`| Mengambil data konsesi korporasi & anomali titik api |
| `POST` | `/api/auth` | Verifikasi kredensial akses Portal Petugas Lapangan |

---

<div align="center">

**SI-KARHUTLA Cloud (2026)**  
*Project Based Build By Kelompok 6 SIMB UPN "Veteran" Yogyakarta*  
Standardisasi BNPB 2026 • Rujukan UU No. 24 Tahun 2007

</div>
