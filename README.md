# Reddit AI Sentiment & Topic Trends Dashboard (Kelompok 6 IPB)

Website Analytics bergaya Admin Dashboard untuk proyek akhir (PJBL) **Teknologi Big Data 2026**, Kelompok 6 (Kelas A1), Program Studi Teknologi Rekayasa Perangkat Lunak, Sekolah Vokasi IPB University.

Seluruh metrik, grafik, matriks korelasi, confusion matrix, kurva skalabilitas Spark, dan 2.987 unggahan bersumber langsung dari eksekusi aktual notebook `PJBL_Sentimen_Reddit_AI_Spark.ipynb` serta artefak terverifikasi di `hasil_analisis/`.

## Ringkasan Data Aktual

- **Korpus**: 2.987 unggahan teratas dan 223.168 komentar mentah (`201.496` komentar lapisan silver, retensi `90,29%`) pada `r/artificial`, `r/MachineLearning`, dan `r/datascience` (2013-2023).
- **Proporsi VADER 3.3.2**: Positif `58,77%` (`118.412`), Netral `20,10%` (`40.492`), Negatif `21,14%` (`42.592`).
- **Model Klasifikasi Terbaik**: `SVM (LinearSVC)` dengan rata-rata 3 seed (`42, 123, 2026`) akurasi `84,67% ± 0,18`, F1-Makro `0,8029 ± 0,0006`, ROC-AUC `0,8788`, dan throughput JVM `76.211 komentar/detik`.
- **Statistik Engagement**: Uji Kruskal-Wallis `H = 12,76; p = 0,0017; ε² = 0,0050` (`n = 2.573` unggahan dengan minimal 10 komentar) serta matriks korelasi Spearman terkoreksi Bonferroni.
- **Validasi Manual**: Anotasi buta 300 komentar uji seed 42 (`51,7%` akurasi 3-kelas, Cohen's kappa `0,275`, estimasi populasi positif manusia `33,8%`).

## Struktur Halaman

1. **Overview (`/`)**: KPI korpus silver & proporsi VADER, Audit Funnel Bronze ke Silver (7 tahap + catatan audit `Reddit Data (Preprocessed).csv` dan parser `\r`), distribusi unggahan tahunan, serta tabel komparasi 3 subreddit.
2. **Tren & Topik (`/trends/`)**: Grafik ganda `% positif` & `% negatif` per tahun (filter default `>= 500 kom/thn`), uji monotonisitas Spearman, serta bar chart + tabel 15 istilah lonjakan 2022-2023 (`chatgpt`, `getty`, `llms`, `diffusion`, `artists`, `copyrighted`, `layoffs`).
3. **Engagement (`/engagement/`)**: Panel Kruskal-Wallis + median score, scatter interaktif `rata_compound` vs `score` (skala log) & `upvote_ratio`, serta matriks korelasi Spearman + signifikansi Bonferroni.
4. **Model & Spark (`/model/`)**: Perbandingan 3 model lintas 3 seed + tab tuning, Confusion Matrix interaktif (`n = 30.616`), tingkat galat vs `|compound|`, Top 15 bobot TF-IDF unigram/bigram SVM, benchmark throughput, dan kurva skalabilitas W1/W2 (`1-12` inti).
5. **Explorer & Validasi (`/explorer/`)**: Panel validasi manual 300 komentar (matriks 3×3) dan tabel interaktif seluruh 2.987 unggahan (cari judul, filter global & sentimen dominan, sortir, paginasi, dialog rincian lengkap, serta ekspor CSV).

## Tech Stack

- **Framework**: Next.js 15 (App Router, `output: "export"`) + React 19 + TypeScript
- **Styling & Visualisasi**: Tailwind CSS v4 + komponen UI aksesibel + Recharts + Lucide Icons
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
