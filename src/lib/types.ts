export type SubredditKey = "artificial" | "MachineLearning" | "datascience";

export interface AuditStep {
  langkah: string;
  sisa_baris: number;
  dibuang: number;
}

export interface SebaranRow {
  subreddit: string;
  positif: number;
  netral: number;
  negatif: number;
  "positif_%": number;
  "netral_%": number;
  "negatif_%": number;
  total: number;
}

export interface TrenTahunanRow {
  subreddit: SubredditKey;
  year: number;
  n_komentar: number;
  rata_compound: number;
  pct_positif: number;
  pct_netral: number;
  pct_negatif: number;
}

export interface UjiTrenRow {
  subreddit: SubredditKey;
  n: number;
  rho_tahun_compound: number;
  p: number;
}

export interface PostTahunanRow {
  year: number;
  subreddit: SubredditKey;
  n_post: number;
  total_score: number;
  total_comments: number;
}

export interface TrenTahunanPayload {
  tahunan: TrenTahunanRow[];
  uji_tren: UjiTrenRow[];
  post_tahunan: PostTahunanRow[];
}

export interface IstilahNaikRow {
  istilah: string;
  df_awal: number;
  df_akhir: number;
  "prop_awal_%": number;
  "prop_akhir_%": number;
  log2_rasio: number;
  n_post_akhir: number;
  porsi_post_terbesar: number;
}

export interface KorelasiRow {
  kelompok: string;
  n_post: number;
  x: "rata_compound" | "pct_positif" | "pct_negatif";
  y: "score" | "upvote_ratio" | "comments";
  rho: number;
  p: number;
  p_bonferroni: number;
  signifikan: boolean;
}

export interface KruskalData {
  H: number;
  p: number;
  epsilon_kuadrat: number;
  n_per_grup: {
    negatif: number;
    netral: number;
    positif: number;
  };
  median_score: {
    negatif: number;
    netral: number;
    positif: number;
  };
}

export interface RingkasanModelRow {
  model: string;
  akurasi_mean: number;
  akurasi_std: number;
  f1_makro_mean: number;
  f1_makro_std: number;
  f1_neg_mean: number;
  f1_neg_std: number;
  f1_pos_mean: number;
  f1_pos_std: number;
  auc_mean: number;
  auc_std: number;
  waktu_latih_s_mean: number;
  waktu_latih_s_std: number;
}

export interface RingkasanSeedRow {
  seed: number;
  model: string;
  akurasi: number;
  f1_makro: number;
  waktu_latih_s_bulat: number;
}

export interface TuningRow {
  model: string;
  parameter: string;
  nilai: number;
  f1_validasi: number;
}

export interface LaporanKelasRow {
  kelas: string;
  precision: number;
  recall: number;
  "f1-score": number;
  support: number;
}

export interface ConfusionMatrixSvmData {
  labels: string[];
  matrix: number[][];
  per_subreddit: {
    subreddit: SubredditKey;
    n_uji: number;
    akurasi: number;
    f1_makro: number;
  }[];
}

export interface GalatVaderRow {
  rentang: string;
  n_uji: number;
  tingkat_galat: number;
  tingkat_galat_pct: number;
}

export interface BobotSvmRow {
  istilah: string;
  bobot: number;
  abs_bobot: number;
  arah: "positif" | "negatif";
}

export interface SkalabilitasIntiRow {
  beban: string;
  inti: number;
  mean: number;
  std: number;
  speedup: number;
  efisiensi: number;
}

export interface SkalabilitasFraksiRow {
  fraksi: number;
  mean: number;
  std: number;
  n_komentar_perkiraan: number;
}

export interface SkalabilitasData {
  inti: SkalabilitasIntiRow[];
  fraksi: SkalabilitasFraksiRow[];
}

export interface ThroughputRow {
  metode: string;
  waktu_s: number;
  komentar_per_detik: number;
}

export interface PostSentimenItem {
  id: string;
  title: string;
  sub: SubredditKey;
  url: string;
  flair: string | null;
  score: number;
  comments: number;
  upvoteRatio: number;
  date: string;
  year: number;
  nAnalyzed: number;
  compound: number | null;
  pctPos: number | null;
  pctNeu: number | null;
  pctNeg: number | null;
  dominant: "positif" | "netral" | "negatif" | "tanpa_komentar";
}

export interface ValidasiManualData {
  terisi: number;
  total: number;
  cocok_3kelas: number;
  akurasi_vader_vs_manual_3kelas: number;
  akurasi_3kelas_ci95: [number, number];
  kappa_vader_vs_manual_3kelas: number;
  kappa_3kelas_ci95: [number, number];
  precision_vader: {
    positif: number;
    netral: number;
    negatif: number;
  };
  n_biner: number;
  akurasi_vader_vs_manual_biner: number;
  kappa_vader_vs_manual_biner: number;
  akurasi_svm_vs_manual_biner: number;
  kappa_svm_vs_manual_biner: number;
  estimasi_populasi_manual: {
    positif: number;
    netral: number;
    negatif: number;
  };
  estimasi_akurasi_vader_populasi: number;
  confusion_matrix: {
    label_manual: string;
    vader_positif: number;
    vader_netral: number;
    vader_negatif: number;
    total_manual: number;
  }[];
}

export interface MetadataPayload {
  ringkasan: {
    n_post: number;
    n_komentar_mentah: number;
    n_komentar_mentah_pandas: number;
    n_komentar_silver: number;
    n_data_model: number;
    waktu_ingest_s: number;
    waktu_vader_tulis_silver_s: number;
    sebaran_total_pct: {
      positif: number;
      netral: number;
      negatif: number;
    };
    param_terbaik: Record<string, number>;
    svm_akurasi_mean: number;
    svm_akurasi_sd: number;
    svm_f1makro_mean: number;
    svm_f1makro_sd: number;
    svm_auc_mean: number;
    throughput: Record<string, number>;
    n_post_korelasi: number;
    kruskal: { H: number; p: number; eps2: number };
    speedup_maks: Record<string, number>;
  };
  lingkungan: {
    tanggal: string;
    os: string;
    cpu: string;
    inti_logis: number;
    ram_GB: number;
    python: string;
    java: string;
    pyspark: string;
    vaderSentiment: string;
    spark_driver_memory: string;
    berkas_data: Record<string, { ukuran_MB: number; md5: string }>;
    mongodb: string;
  };
  mongodb: {
    status: string;
    versi: string;
    database: string;
    dokumen_posts: number;
    komentar_tersimpan: number;
    waktu_muat_s: number;
    ukuran_data_MB: number;
    cocok_dengan_spark: boolean;
    contoh_query: { post_title: string; score: number; rata_compound: number }[];
  };
  audit_preprocessed: {
    komentar_asli_not_pct: number;
    kolom_comment_preprocessed_not_pct: number;
    kolom_comment_preprocessed_clean_not_pct: number;
    catatan_parser_cr: string;
  };
  kelompok: {
    nama: string;
    kelas: string;
    prodi: string;
    tahun: number;
    anggota: { nama: string; nim: string }[];
  };
}
