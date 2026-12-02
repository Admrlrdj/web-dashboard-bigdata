export interface PresentationAct {
  step: number;
  href: string;
  shortTitle: string;
  fullTitle: string;
  question: string;
  talkingPoints: string[];
  qaList: { q: string; a: string }[];
}

export const PRESENTATION_ACTS: PresentationAct[] = [
  {
    step: 1,
    href: "/",
    shortTitle: "Data & Audit",
    fullTitle: "Data & Audit Kualitas",
    question:
      "Mengapa kami menolak dataset preprocessed dan membersihkan 223 ribu komentar mentah dengan Spark?",
    talkingPoints: [
      "Dataset mencakup 2.987 unggahan teratas dan 223.168 komentar mentah dari tiga subreddit AI (r/artificial, r/MachineLearning, r/datascience) rentang 2013 sampai 2023.",
      "Saat audit awal, file Reddit Data (Preprocessed).csv bawaan Kaggle menghapus kata negasi 'not' dari 20,65% turun ke 1,78% lalu 0,00%, sehingga frasa 'not good' terbaca positif. Kami memutuskan mengolah langsung teks mentah.",
      "Seluruh 7 tahap pembersihan di Apache Spark (Bronze ke Silver) menyisakan 201.496 komentar bersih (retensi 90,3%) yang hasilnya juga cocok 100% saat dimuat ke MongoDB 7.0.48 (2.987 dokumen).",
    ],
    qaList: [
      {
        q: "Kenapa file Reddit Data (Preprocessed).csv tidak dipakai padahal sudah tersedia?",
        a: "Hasil audit menunjukkan prapemrosesan bawaan dataset menghapus kata negasi seperti 'not' hingga 0,00% di kolom comment_preprocessed (dari 20,65% di teks asli). Pada analisis sentimen, hilangnya negasi membalik arti kalimat seperti 'not good' menjadi positif.",
      },
      {
        q: "Kenapa jumlah komentar di Worksheet/pandas 223.174 sedangkan di Spark 223.168?",
        a: "Dua komentar tanpa tanda kutip pada post_id = budoyb mengandung karakter carriage return tunggal (\\r). Parser pandas memecahnya menjadi 6 baris pecahan tanpa post_id valid, sedangkan parser multiLine Spark mempertahankannya utuh. Jumlah baris dengan post_id valid identik 223.168 di keduanya.",
      },
      {
        q: "Mengapa masih menggunakan MongoDB selain Parquet di Spark?",
        a: "Parquet dipakai untuk pemrosesan analitik kolumnar di Spark, sedangkan MongoDB (reddit_ai_pjbl, 73,7 MB, waktu muat 0,60 detik) membuktikan penyimpanan berorientasi dokumen post + ringkasan komentar yang cocok untuk query aplikasi.",
      },
    ],
  },
  {
    step: 2,
    href: "/trends/",
    shortTitle: "Tren & AI Generatif",
    fullTitle: "Tren 10 Tahun & Ledakan AI Generatif",
    question:
      "Bagaimana opini bergeser saat ChatGPT dan isu hak cipta muncul di 2022-2023?",
    talkingPoints: [
      "Grafik tahunan hanya menampilkan kombinasi subreddit dan tahun dengan minimal 500 komentar agar tahun awal bervolume kecil tidak menimbulkan fluktuasi palsu.",
      "Sepanjang 2023, porsi komentar negatif naik serentak di ketiga subreddit ke rentang 21,9% sampai 23,1%, dengan tren penurunan skor sentimen paling konsisten pada r/datascience (Spearman ρ = -0,0627).",
      "Istilah AI generatif melonjak tajam pada 2022-2023: 'chatgpt' naik dari 0,002% ke 1,483% (sekitar 507× lipat, tersebar di 143 unggahan), diikuti 'llms', 'diffusion', serta isu sosial seperti 'artists', 'copyrighted', dan 'layoffs'.",
    ],
    qaList: [
      {
        q: "Kenapa istilah 'getty' dan 'cumulative' masuk daftar teratas padahal bukan nama model AI?",
        a: "Kami sengaja menghitung kolom sebaran post (n_post_akhir) dan porsi post terbesar. Ternyata 50,5% kemunculan 'getty' berasal dari 1 utas (hanya 4 post, isu gugatan hak cipta Getty Images) dan 81,5% 'cumulative' berasal dari 1 utas saja. Menandai konsentrasi ini mencegah salah tafsir seolah topik itu tren menyeluruh.",
      },
      {
        q: "Apakah penurunan sentimen r/datascience (ρ = -0,0627) berarti komunitasnya menjadi sangat negatif?",
        a: "Tidak. Secara statistik p-value sangat kecil (7,6×10^-86) karena jumlah komentarnya besar (97.806), tetapi besar korelasi -0,0627 tergolong sangat lemah. Artinya arahnya menurun tipis dan konsisten, bukan perubahan ekstrem.",
      },
      {
        q: "Mengapa komentar dikelompokkan menurut tahun post induknya?",
        a: "Dataset Kaggle menyimpan timestamp pada tabel Top_Posts.csv, sedangkan tabel Top_Posts_Comments.csv hanya menyimpan post_id dan isi komentar. Karena itu setiap komentar dianalisis mengikuti tahun publikasi unggahan induknya.",
      },
    ],
  },
  {
    step: 3,
    href: "/engagement/",
    shortTitle: "Sentimen vs Engagement",
    fullTitle: "Sentimen vs Engagement Reddit",
    question:
      "Apakah komentar positif membuat unggahan lebih viral di Reddit?",
    talkingPoints: [
      "Analisis dilakukan pada 2.573 unggahan yang memiliki minimal 10 komentar teranalisis agar rata-rata sentimen per unggahan cukup stabil.",
      "Temuan utamanya: sentimen komentar hampir tidak berhubungan dengan total score (ρ = +0,011, tidak signifikan), tetapi berkorelasi konsisten dengan upvote ratio (ρ = +0,231* positif) dan jumlah komentar (ρ = +0,232* dengan % negatif, bahkan +0,450* di r/MachineLearning).",
      "Uji Kruskal-Wallis memang signifikan (H = 12,76; p = 0,0017; median score negatif 261 vs positif 393), tetapi ukuran efeknya sangat kecil (ε² = 0,0050), sehingga sentimen bukan penentu utama viralitas unggahan.",
    ],
    qaList: [
      {
        q: "Kenapa memakai Korelasi Spearman dan Kruskal-Wallis, bukan Pearson dan ANOVA?",
        a: "Metrik engagement Reddit seperti score dan jumlah komentar sangat miring ke kanan (heavy-tailed, ada post berscore 7.798 sementara mediannya ~390). Uji non-parametrik berbasis peringkat seperti Spearman dan Kruskal-Wallis tahan terhadap outlier ekstrem.",
      },
      {
        q: "Apa arti koreksi Bonferroni pada tabel korelasi?",
        a: "Karena kami menguji 9 kombinasi pasangan variabel di tiap grup secara bersamaan, p-value dikalikan 9 agar risiko positif palsu tetap di bawah 5%. Hanya sel bertanda bintang (*) yang lolos uji ketat ini.",
      },
      {
        q: "Bagaimana cara membaca hubungan % negatif dengan jumlah komentar (+0,450*) dan upvote ratio (-0,263*)?",
        a: "Unggahan dengan banyak komentar negatif cenderung memicu perdebatan panjang (komentar ramai) sekaligus mendapat lebih banyak downvote (upvote ratio turun). Itulah pola khas unggahan kontroversial.",
      },
    ],
  },
  {
    step: 4,
    href: "/model/",
    shortTitle: "Model & Skalabilitas",
    fullTitle: "Klasifikasi MLlib & Uji Skalabilitas",
    question:
      "Seberapa cepat dan akurat SVM dibanding pembandingnya di Apache Spark?",
    talkingPoints: [
      "VADER berperan sebagai pembuat label awal, lalu kami melatih 3 model Spark MLlib (LinearSVC, Logistic Regression, Naive Bayes) pada 159.891 komentar positif/negatif unik dengan pembagian 80:20 per post_id di 3 seed (42, 123, 2026).",
      "LinearSVC meraih hasil terbaik dan paling stabil: akurasi 84,67% ± 0,18, F1-Makro 0,8029 ± 0,0006, ROC-AUC 0,8788, dengan kecepatan inferensi 76.210 komentar/detik di JVM (3,2× lebih cepat dari VADER UDF di Spark).",
      "Pada uji skalabilitas 1-12 core, pelabelan VADER (W1) makin cepat hingga 4,34× pada 12 core, sedangkan pelatihan TF-IDF + SVM tanpa cache (W2) memuncak 1,51× di 2 core lalu melambat akibat hitung ulang fitur dan overhead partisi lokal.",
    ],
    qaList: [
      {
        q: "Kenapa W2 (TF-IDF + SVM) justru melambat saat jumlah core dinaikkan ke 4, 8, dan 12?",
        a: "Pada worker uji skalabilitas W2, seluruh pipeline TF-IDF + pelatihan iteratif L-BFGS dijalankan end-to-end tanpa cache pada 1 mesin lokal (16 GB RAM). Menambah partisi lokal meningkatkan overhead shuffle dan sinkronisasi driver tiap iterasi. Bandingkan dengan pelatihan normal saat fitur sudah di-cache: LinearSVC selesai hanya dalam 15,2 detik.",
      },
      {
        q: "Kenapa akurasi 84,67% tapi tingkat galat di dekat ambang VADER mencapai 35,3%?",
        a: "Pada rentang |compound| (0,049-0,25], kalimat berada di wilayah abu-abu antara positif lemah dan negatif lemah. Saat sinyal emosi kuat (|compound| > 0,75), kesalahan LinearSVC turun drastis menjadi 4,8% saja.",
      },
      {
        q: "Mengapa komentar netral dikeluarkan saat melatih model klasifikasi?",
        a: "Klasifikasi difokuskan pada polaritas biner (positif vs negatif) agar hyperplane LinearSVC memisahkan dua kutub opini secara tegas, sambil menerapkan bobot kelas seimbang (negatif 1,875; positif 0,682) untuk mengatasi ketimpangan jumlah data.",
      },
    ],
  },
  {
    step: 5,
    href: "/explorer/",
    shortTitle: "Audit 300 Sampel",
    fullTitle: "Audit Kejujuran Ilmiah: 300 Sampel Manual",
    question:
      "Apakah label VADER selalu cocok dengan penilaian manusia?",
    talkingPoints: [
      "Untuk menguji apakah label leksikon VADER mencerminkan opini manusia sebenarnya, kami melakukan anotasi buta pada 300 komentar uji seed 42 (100 per label VADER) tanpa memperlihatkan label otomatisnya.",
      "Hasilnya jujur dan penting: VADER hanya cocok dengan manusia pada 155 dari 300 komentar (akurasi 51,7%; Cohen's kappa 0,275). Precision VADER paling rendah pada kelas positif (42,0%).",
      "Penyebabnya: VADER sering menganggap kata teknis atau sopan seperti 'good', 'thanks', atau 'smart' sebagai sentimen positif, padahal komentarnya netral atau menyindir. Estimasi opini positif manusia yang sesungguhnya sekitar 33,8%, bukan 58,77%.",
    ],
    qaList: [
      {
        q: "Kenapa akurasi SVM bisa 84,67% padahal validasi manual kappa hanya 0,275?",
        a: "Kedua angka ini mengukur dua hal berbeda. Akurasi 84,67% mengukur seberapa tepat LinearSVC meniru label VADER (sebagai target latih otomatis). Sementara kappa 0,275 mengukur kesesuaian VADER terhadap penilaian manusia. Pada subset biner non-netral (n=144), SVM justru sedikit lebih cocok dengan manusia (61,8%; κ=0,249) dibanding VADER (60,4%; κ=0,210).",
      },
      {
        q: "Kalau VADER hanya 51,7% cocok dengan manusia, apakah hasil analisisnya masih valid?",
        a: "Tetap valid selama diinterpretasikan secara jujur sesuai metodologi: VADER efektif menangkap pergeseran relatif dan sinyal kata kunci skala besar, tetapi proporsi absolut positifnya bias ke atas. Menyajikan audit 300 sampel ini justru menunjukkan ketelitian ilmiah dan dasar rekomendasi memakai model transformer teranotasi di riset lanjutan.",
      },
      {
        q: "Bagaimana estimasi populasi manusia 33,8% / 35,3% / 30,9% dihitung?",
        a: "Sampel 300 komentar diambil berstrata (100 per label VADER). Kami membobot ulang matriks kesepakatan 3×3 menggunakan proporsi aktual VADER pada lapisan silver (58,77% positif, 20,10% netral, 21,14% negatif) untuk mengestimasi distribusi opini manusia di seluruh 201.496 komentar.",
      },
    ],
  },
];

export function getActByPathname(pathname: string): PresentationAct {
  const norm = !pathname || pathname === "/" ? "/" : pathname.endsWith("/") ? pathname : `${pathname}/`;
  return (
    PRESENTATION_ACTS.find((act) => act.href === norm) ?? PRESENTATION_ACTS[0]
  );
}
