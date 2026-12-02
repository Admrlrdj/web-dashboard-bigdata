export type GlossaryKey =
  | "medallion"
  | "vader"
  | "tfidf"
  | "models"
  | "post_split"
  | "f1_auc"
  | "kappa"
  | "spearman"
  | "bonferroni"
  | "kruskal"
  | "log2_rasio"
  | "speedup";

export interface GlossaryEntry {
  term: string;
  definisi: string;
  caraBaca: string;
}

export const GLOSSARY: Record<GlossaryKey, GlossaryEntry> = {
  medallion: {
    term: "Arsitektur Medallion (Bronze, Silver, Gold)",
    definisi:
      "Pola pengolahan data bertahap dari data mentah (Bronze), data bersih berlabel (Silver), hingga ringkasan siap analisis dan tampil (Gold).",
    caraBaca:
      "Kami menyaring 223.168 komentar mentah (Bronze) menjadi 201.496 komentar bersih berlabel VADER (Silver), lalu merangkumnya per unggahan dan per tahun ke tabel Gold serta MongoDB (2.987 dokumen).",
  },
  vader: {
    term: "Skor Compound VADER (-1 s.d. +1)",
    definisi:
      "Angka gabungan sentimen berbasis kamus dari -1 (sangat negatif) sampai +1 (sangat positif), dengan ambang baku +0,05 untuk positif dan -0,05 untuk negatif.",
    caraBaca:
      "Komentar dengan skor >= +0,05 dilabeli positif, <= -0,05 negatif, dan di antaranya netral. VADER dipakai sebagai pelabel otomatis awal, lalu kami uji ketepatannya terhadap 300 anotasi manusia.",
  },
  tfidf: {
    term: "TF-IDF Unigram + Bigram",
    definisi:
      "Pembobotan kata tunggal (unigram) dan pasangan dua kata berurutan (bigram) yang memberi skor tinggi pada istilah khas dan menurunkan bobot kata yang muncul di hampir semua dokumen.",
    caraBaca:
      "Bigram penting karena kami mempertahankan kata negasi (not, don't, never). Frasa seperti 'not good' dan 'not great' terbaca utuh sebagai penanda negatif, bukan terpecah menjadi kata 'good' saja.",
  },
  models: {
    term: "LinearSVC, Logistic Regression & Naive Bayes",
    definisi:
      "Tiga algoritma klasifikasi teks: LinearSVC mencari bidang pemisah paling lebar, Logistic Regression menghitung peluang kelas secara linear, dan Naive Bayes menghitung peluang berbasis frekuensi kata independen.",
    caraBaca:
      "LinearSVC unggul tipis atas Logistic Regression (akurasi 84,67% vs 84,16%) dan jauh di atas Naive Bayes (77,74%) karena batas margin linear bekerja sangat baik pada 51.319 fitur TF-IDF yang jarang.",
  },
  post_split: {
    term: "Pembagian Data 80:20 per post_id",
    definisi:
      "Seluruh komentar dari satu unggahan dimasukkan ke satu sisi saja (latih atau uji), bukan diacak per baris komentar.",
    caraBaca:
      "Cara ini mencegah kebocoran topik antar-komentar dalam utas yang sama sehingga skor uji 84,67% benar-benar mencerminkan kemampuan model menghadapi unggahan baru.",
  },
  f1_auc: {
    term: "F1-Makro & ROC-AUC",
    definisi:
      "F1-Makro merata-ratakan kinerja kelas negatif dan positif secara setara, sedangkan ROC-AUC mengukur kemampuan model membedakan kedua kelas di berbagai ambang skor.",
    caraBaca:
      "Karena komentar positif jauh lebih banyak (~74% pada data biner), akurasi saja bisa menipu. F1-Makro 0,8029 dan AUC 0,8788 memastikan kelas minoritas (negatif) tetap terdeteksi baik (F1 negatif 0,7099).",
  },
  kappa: {
    term: "Cohen's Kappa (κ)",
    definisi:
      "Ukuran kesepakatan dua penilai (di sini VADER vs manusia) yang sudah dikoreksi dari kemungkinan tebakan cocok secara kebetulan.",
    caraBaca:
      "Nilai κ = 0,275 pada 300 komentar berarti kesepakatan VADER dengan manusia tergolong rendah (fair). Angka ini menjadi dasar catatan kritis bahwa tren VADER harus dibaca bersama keterbatasannya.",
  },
  spearman: {
    term: "Korelasi Peringkat Spearman (ρ)",
    definisi:
      "Ukuran kekuatan dan arah hubungan monoton antara dua variabel dari -1 (berlawanan sempurna) hingga +1 (searah sempurna) tanpa mengasumsikan data berdistribusi normal.",
    caraBaca:
      "Nilai positif seperti ρ = +0,450* (% negatif vs jumlah komentar di r/MachineLearning) berarti makin tinggi porsi komentar negatif, makin ramai diskusinya. Nilai ρ = +0,011 berarti hampir tidak berhubungan.",
  },
  bonferroni: {
    term: "Koreksi Bonferroni",
    definisi:
      "Pengetatan ambang signifikansi statistik dengan mengalikan p-value terhadap jumlah uji berulang agar hasil signifikan tidak muncul sekadar karena kebetulan.",
    caraBaca:
      "Karena kami menguji 9 pasangan variabel sekaligus di tiap kelompok, nilai p dikalikan 9. Hanya sel bertanda bintang (*) yang tetap signifikan pada α = 0,05 setelah koreksi ini.",
  },
  kruskal: {
    term: "Uji Kruskal-Wallis (H & ε²)",
    definisi:
      "Uji non-parametrik untuk memeriksa apakah distribusi nilai (score unggahan) berbeda di tiga kelompok atau lebih, disertai ukuran efek epsilon-kuadrat (ε²).",
    caraBaca:
      "H = 12,76 dengan p = 0,0017 berarti median score memang berbeda secara statistik (Negatif 261 vs Positif 393), tetapi ε² = 0,0050 menunjukkan pengaruh praktis sentimen terhadap viralitas sangat kecil (< 1%).",
  },
  log2_rasio: {
    term: "Log2 Rasio Frekuensi Istilah",
    definisi:
      "Skala logaritma basis 2 untuk membandingkan seberapa kali lipat suatu istilah lebih sering muncul pada 2022-2023 dibanding 2013-2021.",
    caraBaca:
      "Setiap kenaikan +1 berarti kemunculan berlipat 2×. Nilai +8,986 pada 'chatgpt' berarti lonjakan sekitar 507× lipat (dari 0,002% menjadi 1,483% komentar).",
  },
  speedup: {
    term: "Speedup Paralel Spark (W1 vs W2)",
    definisi:
      "Perbandingan waktu eksekusi pada 1 core dibagi waktu pada N core; angka 4,34× berarti proses selesai 4,34 kali lebih cepat.",
    caraBaca:
      "W1 (VADER per baris) mudah diparalelkan sehingga naik sampai 4,34× di 12 core. Sebaliknya, W2 (TF-IDF + SVM tanpa cache) melambat setelah 2 core akibat hitung ulang fitur dan overhead sinkronisasi partisi lokal.",
  },
};
