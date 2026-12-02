# Reddit AI Sentiment & Topic Trends Dashboard (Kelompok 6 IPB)

Website Analytics bergaya Admin Dashboard untuk proyek akhir (PJBL) **Teknologi Big Data 2026**, Kelompok 6 (Kelas A1), Program Studi Teknologi Rekayasa Perangkat Lunak, Sekolah Vokasi IPB University.

Seluruh metrik, grafik, matriks korelasi, confusion matrix, kurva skalabilitas Spark, dan 2.987 unggahan bersumber langsung dari eksekusi aktual notebook `PJBL_Sentimen_Reddit_AI_Spark.ipynb` serta artefak terverifikasi di `hasil_analisis/`.

## Ringkasan Data Aktual

- **Korpus**: 2.987 unggahan teratas dan 223.168 komentar mentah (`201.496` komentar lapisan silver, retensi `90,29%`) pada `r/artificial`, `r/MachineLearning`, dan `r/datascience` (2013-2023).
- **Proporsi VADER 3.3.2**: Positif `58,77%` (`118.412`), Netral `20,10%` (`40.492`), Negatif `21,14%` (`42.592`).
- **Model Klasifikasi Terbaik**: `SVM (LinearSVC)` dengan rata-rata 3 seed (`42, 123, 2026`) akurasi `84,67% ± 0,18`, F1-Makro `0,8029 ± 0,0006`, ROC-AUC `0,8788`, dan throughput JVM `76.211 komentar/detik`.
- **Statistik Engagement**: Uji Kruskal-Wallis `H = 12,76; p = 0,0017; ε² = 0,0050` (`n = 2.573` unggahan dengan minimal 10 komentar) serta matriks korelasi Spearman terkoreksi Bonferroni.
- **Validasi Manual**: Anotasi buta 300 komentar uji seed 42 (`51,7%` akurasi 3-kelas, Cohen's kappa `0,275`, estimasi populasi positif manusia `33,8%`).

## Struktur Halaman & Fitur Command Center

1. **Command Center (`/`)**: Strip interaktif 4-Stage Pipeline Medallion (klik tiap tahap untuk inspeksi), 4 KPI dengan micro-visualization berbeda (histogram tahunan, komparasi 3 model, bar proporsi VADER, area sparkline speedup 1-12 inti), Hero Telemetry Chart 4-mode (`Tren Sentimen` | `Performa 3 Model` | `Skalabilitas 1-12 Inti` | `Korelasi Engagement`), Unit Inspector (`Rising Terms` | `Top Posts`), Radial Gauge validasi manual 300 sampel, serta Pipeline Health Sensors & Audit Timeline.
2. **Shell Global (`Ctrl+K` & Status Bar)**: Sidebar 248px collapsible ke icon rail, Sticky Top Header 56px berisi **Command Palette (`Ctrl+K`)** untuk pencarian 2.987 post / lompat halaman / toggle subreddit, tombol **Export Snapshot (JSON/CSV)**, tema Carbon Dark (default) & Developer E-Ink Light (WCAG AA), serta Fixed Status Footer Bar 40px.
3. **Tren & Topik (`/trends/`)**: Grafik ganda `% positif` & `% negatif` per tahun (`>= 500 kom/thn`), uji monotonisitas Spearman, serta lonjakan 15 istilah 2022-2023 dengan inspektor klik-baris + tombol cepat "Cari di Explorer".
4. **Engagement (`/engagement/`)**: Panel Kruskal-Wallis (`H = 12,76; p = 0,0017`), scatter interaktif dengan switcher sumbu X/Y, serta matriks korelasi Spearman + signifikansi Bonferroni yang saling cross-filter saat sel diklik.
5. **Model & Spark (`/model/`)**: Switcher metrik 3 seed (`Akurasi`, `F1-Makro`, `AUC`, `Waktu Latih`), Confusion Matrix interaktif (`n = 30.616`) yang tersinkronisasi dengan zona galat `|compound|`, toggle Unigram vs Bigram pada bobot TF-IDF SVM, benchmark throughput, dan kurva speedup W1/W2 (`1-12` inti).
6. **Explorer & Validasi (`/explorer/`)**: Panel validasi manual 300 komentar (radial gauge + matriks 3×3) dan tabel padat `~42px` untuk seluruh 2.987 unggahan dengan inline sentiment bar, quick-filter chips, sortir, export CSV, dan modal detail post.

## Tech Stack

- **Framework**: Next.js 15 (App Router, `output: "export"`) + React 19 + TypeScript
- **Styling & Visualisasi**: Tailwind CSS v4 (`Plus Jakarta Sans` + `JetBrains Mono` ber-`tabular-nums`) + komponen UI aksesibel + Recharts + Lucide Icons
- **Data Layer**: 18 berkas JSON statis di `src/data/` (tanpa server Express terpisah, siap deploy ke Vercel atau Spacefast)

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`.

### Build Produksi (Static Export)

```bash
npm run build
```

Hasil ekspor statis tersedia di direktori `out/`.

## Tim Kelompok 6 (Kelas A1)

- Muhammad Nuno Sabil (`J0403241093`)
- Muhammad Karel Putra Shelvion (`J0403241136`)
- Radja Admiral (`J0403241151`)
