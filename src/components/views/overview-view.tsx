"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Database,
  ExternalLink,
  Info,
  Layers,
  Search,
} from "lucide-react";
import auditDataRaw from "@/data/audit_data.json";
import sebaranRaw from "@/data/sebaran_sentimen.json";
import trenRaw from "@/data/tren_tahunan.json";
import istilahNaikRaw from "@/data/istilah_naik.json";
import korelasiRaw from "@/data/korelasi_spearman.json";
import kruskalRaw from "@/data/kruskal.json";
import ringkasanModelRaw from "@/data/ringkasan_model.json";
import skalabilitasRaw from "@/data/skalabilitas.json";
import throughputRaw from "@/data/throughput.json";
import validasiRaw from "@/data/validasi_manual.json";
import metadataRaw from "@/data/metadata.json";
import { useGlobalFilters } from "@/components/layout/filter-context";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ModalDialog } from "@/components/ui/dialog";
import { InfoTerm } from "@/components/ui/info-term";
import {
  HeroTelemetryChart,
  RadialValidationGauge,
  type HeroChartTab,
} from "@/components/charts/overview-charts";
import {
  fmtDec,
  fmtInt,
  fmtPct,
  fmtSignedDec,
  SENTIMENT_META,
  SUBREDDIT_META,
} from "@/lib/format";
import type {
  AuditStep,
  IstilahNaikRow,
  KorelasiRow,
  KruskalData,
  MetadataPayload,
  PostSentimenItem,
  RingkasanModelRow,
  SebaranRow,
  SkalabilitasData,
  ThroughputRow,
  TrenTahunanPayload,
  ValidasiManualData,
} from "@/lib/types";

const auditData = auditDataRaw as AuditStep[];
const sebaranData = sebaranRaw as SebaranRow[];
const trenPayload = trenRaw as TrenTahunanPayload;
const istilahNaik = istilahNaikRaw as IstilahNaikRow[];
const korelasiData = korelasiRaw as KorelasiRow[];
const kruskalData = kruskalRaw as KruskalData;
const modelData = ringkasanModelRaw as RingkasanModelRow[];
const skalabilitasData = skalabilitasRaw as SkalabilitasData;
const throughputData = throughputRaw as ThroughputRow[];
const validasiData = validasiRaw as ValidasiManualData;
const metadata = metadataRaw as MetadataPayload;

type StageKey = "bronze" | "silver" | "model" | "gold";

const PIPELINE_STAGES: {
  id: StageKey;
  step: string;
  label: string;
  headline: string;
  sub: string;
  details: { k: string; v: string }[];
  note: string;
}[] = [
  {
    id: "bronze",
    step: "01",
    label: "BRONZE INGEST",
    headline: "223.168",
    sub: "baris valid · 3,8 dtk",
    details: [
      { k: "Top_Posts.csv", v: "2.987 baris (0,65 MB)" },
      { k: "Top_Posts_Comments.csv", v: "223.168 Spark / 223.174 pandas" },
      { k: "Preprocessed CSV", v: "Ditolak (kata 'not' turun 20,65% -> 0,00%)" },
      { k: "MD5 Checksum", v: "2f1e805... / 594b411..." },
    ],
    note: "Enam baris pecahan karakter carriage return tunggal (\\r) pada post_id=budoyb tetap utuh di parser multiLine Spark.",
  },
  {
    id: "silver",
    step: "02",
    label: "SILVER VADER",
    headline: "201.496",
    sub: "retensi 90,3% · 9,5 dtk",
    details: [
      { k: "Dihapus [deleted]/[removed]", v: "-8.646 baris" },
      { k: "Dihapus < 3 token", v: "-10.043 baris" },
      { k: "Duplikat dalam post & bot", v: "-2.975 baris (-2.861 dup, -114 bot)" },
      { k: "VADER 3.3.2 Spark UDF", v: "23.709 kom/dtk (12 inti)" },
    ],
    note: "Pemisahan kolom teks_bersih (untuk VADER) dan teks_model (lowercase alfabet + apostrof untuk TF-IDF) mempertahankan kata negasi.",
  },
  {
    id: "model",
    step: "03",
    label: "LINEARSVC ML",
    headline: "84,67%",
    sub: "F1 0,8029 · 3 seed",
    details: [
      { k: "Data model biner unik", v: "159.891 komentar (split 80:20 per post)" },
      { k: "Fitur TF-IDF", v: "51.319 unigram + bigram (minDF=5)" },
      { k: "RegParam terbaik", v: "0,001 (ROC-AUC 0,8788)" },
      { k: "Throughput inferensi JVM", v: "76.211 kom/dtk (3,2x vs VADER UDF)" },
    ],
    note: "Bobot kelas seimbang (negatif 1,875; positif 0,682) menjaga F1 kelas negatif 0,7099 dengan SD F1-Makro hanya 0,0006 lintas seed.",
  },
  {
    id: "gold",
    step: "04",
    label: "GOLD & MONGODB",
    headline: "2.987 doc",
    sub: "73,7 MB · cocok Spark",
    details: [
      { k: "Database MongoDB 7.0.48", v: "reddit_ai_pjbl (muat 0,60 dtk)" },
      { k: "Post uji korelasi (>=10 kom)", v: "2.573 unggahan" },
      { k: "Uji Kruskal-Wallis", v: "H = 12,76; p = 0,0017; ε² = 0,0050" },
      { k: "Validasi Manual (n=300)", v: "Akurasi 51,7%; κ = 0,275" },
    ],
    note: "Agregasi unggahan pada MongoDB diverifikasi identik terhadap tabel gold PySpark (cocok_dengan_spark = true).",
  },
];

let cachedTopPosts: PostSentimenItem[] | null = null;

export function OverviewView() {
  const router = useRouter();
  const { subreddits, yearMin, yearMax, isDefault, setExplorerQuery } =
    useGlobalFilters();

  const [activeStage, setActiveStage] = React.useState<StageKey | null>(null);
  const [heroTab, setHeroTab] = React.useState<HeroChartTab>("trends");
  const [inspectorTab, setInspectorTab] = React.useState<"terms" | "posts">(
    "terms"
  );
  const [topPosts, setTopPosts] = React.useState<PostSentimenItem[] | null>(
    cachedTopPosts
  );
  const [hoveredYearIdx, setHoveredYearIdx] = React.useState<number | null>(
    null
  );
  const [hoveredModelIdx, setHoveredModelIdx] = React.useState<number | null>(
    null
  );
  const [hoveredSeg, setHoveredSeg] = React.useState<
    "positif" | "netral" | "negatif" | null
  >(null);
  const [hoveredCoreIdx, setHoveredCoreIdx] = React.useState<number | null>(
    null
  );

  const [selectedTerm, setSelectedTerm] = React.useState<IstilahNaikRow | null>(
    null
  );
  const [selectedPost, setSelectedPost] =
    React.useState<PostSentimenItem | null>(null);

  // Lazy-load Top Posts only when inspectorTab switches to 'posts'
  const ensureTopPosts = React.useCallback(() => {
    if (cachedTopPosts) {
      setTopPosts(cachedTopPosts);
      return;
    }
    import("@/data/post_sentimen.json")
      .then((mod) => {
        const all = mod.default as PostSentimenItem[];
        const sorted = [...all].sort((a, b) => b.score - a.score);
        cachedTopPosts = sorted;
        setTopPosts(sorted);
      })
      .catch(() => {});
  }, []);

  React.useEffect(() => {
    if (inspectorTab === "posts") ensureTopPosts();
  }, [inspectorTab, ensureTopPosts]);

  // Dynamic KPI summary responding to Global Filters
  const filteredYearly = React.useMemo(
    () =>
      trenPayload.tahunan.filter(
        (r) =>
          subreddits.includes(r.subreddit) &&
          r.year >= yearMin &&
          r.year <= yearMax
      ),
    [subreddits, yearMin, yearMax]
  );

  const summary = React.useMemo(() => {
    if (isDefault) {
      const tot = sebaranData.find((r) => r.subreddit === "Total")!;
      return {
        nComments: tot.total,
        positif: tot.positif,
        netral: tot.netral,
        negatif: tot.negatif,
        pctPos: tot["positif_%"],
        pctNeu: tot["netral_%"],
        pctNeg: tot["negatif_%"],
        nPosts: metadata.ringkasan.n_post,
      };
    }

    let nComments = 0;
    let positif = 0;
    let netral = 0;
    let negatif = 0;
    for (const r of filteredYearly) {
      nComments += r.n_komentar;
      positif += Math.round((r.pct_positif / 100) * r.n_komentar);
      netral += Math.round((r.pct_netral / 100) * r.n_komentar);
      negatif += Math.round((r.pct_negatif / 100) * r.n_komentar);
    }
    const nPosts = trenPayload.post_tahunan
      .filter(
        (p) =>
          subreddits.includes(p.subreddit) &&
          p.year >= yearMin &&
          p.year <= yearMax
      )
      .reduce((acc, p) => acc + p.n_post, 0);
    const denom = nComments || 1;
    return {
      nComments,
      positif,
      netral,
      negatif,
      pctPos: (positif / denom) * 100,
      pctNeu: (netral / denom) * 100,
      pctNeg: (negatif / denom) * 100,
      nPosts,
    };
  }, [isDefault, filteredYearly, subreddits, yearMin, yearMax]);

  // Micro-viz 1: Yearly comment volume histogram (2017-2023)
  const yearlyHistogram = React.useMemo(() => {
    const years = [2017, 2018, 2019, 2020, 2021, 2022, 2023];
    const items = years.map((y) => {
      const vol = trenPayload.tahunan
        .filter((r) => r.year === y && subreddits.includes(r.subreddit))
        .reduce((acc, r) => acc + r.n_komentar, 0);
      return { year: y, vol };
    });
    const maxVol = Math.max(...items.map((i) => i.vol), 1);
    return items.map((i) => ({ ...i, hPct: Math.max((i.vol / maxVol) * 100, 8) }));
  }, [subreddits]);

  // Micro-viz 4: W1 Spark Speedup sparkline points (1, 2, 4, 8, 12 cores)
  const w1Points = React.useMemo(
    () =>
      skalabilitasData.inti
        .filter((r) => r.beban.startsWith("W1"))
        .sort((a, b) => a.inti - b.inti),
    []
  );

  // Filtered top posts for Inspector
  const inspectorPosts = React.useMemo(() => {
    if (!topPosts) return [];
    return topPosts
      .filter(
        (p) =>
          subreddits.includes(p.sub) && p.year >= yearMin && p.year <= yearMax
      )
      .slice(0, 8);
  }, [topPosts, subreddits, yearMin, yearMax]);

  const inspectorTerms = istilahNaik.slice(0, 8);
  const maxLog2 = istilahNaik[0]?.log2_rasio ?? 8.986;

  // Dynamic 4-Stat Readout Bar directly below Hero Chart
  const heroReadout = React.useMemo(() => {
    if (heroTab === "trends") {
      const active2023 = filteredYearly.filter((r) => r.year === 2023);
      const tot23 = active2023.reduce((a, b) => a + b.n_komentar, 0);
      const neg23 = tot23
        ? active2023.reduce((a, b) => a + b.pct_negatif * b.n_komentar, 0) / tot23
        : 22.7;
      return [
        { k: "TOTAL FILTER", v: `${fmtInt(summary.nComments)} kom` },
        { k: "POSITIF VADER", v: fmtPct(summary.pctPos, 2) },
        { k: "NEGATIF 2023", v: fmtPct(neg23, 1) },
        { k: "SPEARMAN DS", v: "ρ = -0,0627*" },
      ];
    }
    if (heroTab === "models") {
      return [
        { k: "BEST MODEL", v: "LinearSVC" },
        { k: "AKURASI 3-SEED", v: "84,67% ±0,18" },
        { k: "F1-MAKRO", v: "0,8029 ±0,0006" },
        { k: "ROC-AUC", v: "0,8788" },
      ];
    }
    if (heroTab === "scalability") {
      return [
        { k: "W1 PEAK (12 INTI)", v: "4,34× (8,37 dtk)" },
        { k: "W2 PEAK (2 INTI)", v: "1,51× (64,73 dtk)" },
        { k: "SVM JVM SPEED", v: "76.211 kom/dtk" },
        { k: "VS PYTHON 1-INTI", v: "13,67× lebih cepat" },
      ];
    }
    return [
      { k: "POST DIANALISIS", v: "2.573 (>=10 kom)" },
      { k: "MAX KORELASI", v: "+0,450* (ML Neg×Kom)" },
      { k: "COMPOUND×UPVOTE", v: "+0,231* (Semua)" },
      { k: "KRUSKAL-WALLIS", v: "H = 12,76 (p=0,0017)" },
    ];
  }, [heroTab, filteredYearly, summary]);

  const activeStageObj = PIPELINE_STAGES.find((s) => s.id === activeStage);
  const svmRow = modelData[0];
  const lrRow = modelData[1];
  const svmVsLrPp = (svmRow.akurasi_mean - lrRow.akurasi_mean) * 100;
  const retentionPct =
    (metadata.ringkasan.n_komentar_silver /
      metadata.ringkasan.n_komentar_mentah) *
    100;

  return (
    <div className="space-y-3.5">
      {/* Compact Command Header (2-Layer: Audience + Technical) */}
      <div className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-0.5">
          <h1 className="text-lg sm:text-xl font-bold tracking-[-0.02em] text-[var(--text-primary)] leading-tight">
            Opini Publik Reddit tentang AI (2013-2023): Data Bersih, Tren, dan Model Spark
          </h1>
          <p className="text-xs sm:text-[13px] text-[var(--text-secondary)] max-w-[78ch] leading-snug">
            Kami membersihkan 223.168 komentar mentah dari tiga komunitas AI dengan Apache Spark untuk mengukur pergeseran opini, dampaknya ke engagement, dan kecepatan klasifikasi MLlib.
          </p>
          <p className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
            BATCH_RUN 2013-2023 · r/artificial, r/MachineLearning, r/datascience ·{" "}
            {isDefault
              ? "Korpus penuh aktif"
              : `Filter aktif: ${subreddits.length} subreddit (${yearMin}-${yearMax})`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 shrink-0 pt-0.5">
          <Badge tone="accent">SPARK 4.0.1</Badge>
          <Badge tone="verified">VADER 3.3.2</Badge>
          <Badge tone="neutral">LINEARSVC</Badge>
        </div>
      </div>

      {/* 3 Temuan Utama Proyek (5-Second Audience Grasp Strip) */}
      <section aria-label="Tiga temuan utama proyek">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-2.5">
          <Card className="p-3 bg-[var(--bg-surface)] border-s-2 border-s-[var(--accent-solid)]">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.05em] text-[var(--accent-text)]">
              Temuan 01 · Opini &amp; Audit Manual
            </p>
            <p className="text-xs sm:text-[13px] font-semibold text-[var(--text-primary)] mt-0.5 leading-snug">
              VADER melabeli 58,77% komentar positif, tetapi audit manusia memperkirakan hanya 33,8%.
            </p>
            <p className="text-[11px] text-[var(--text-secondary)] mt-1 leading-relaxed">
              Komentar teknis netral sering dianggap positif oleh kamus VADER, sementara komentar negatif naik serentak pada 2023 (21,9% hingga 23,1%).
            </p>
          </Card>

          <Card className="p-3 bg-[var(--bg-surface)] border-s-2 border-s-[var(--warn-solid)]">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.05em] text-[var(--warn-text)]">
              Temuan 02 · Sentimen vs Engagement
            </p>
            <p className="text-xs sm:text-[13px] font-semibold text-[var(--text-primary)] mt-0.5 leading-snug">
              Komentar negatif memicu diskusi lebih panjang, bukan menaikkan total score.
            </p>
            <p className="text-[11px] text-[var(--text-secondary)] mt-1 leading-relaxed">
              Hubungan sentimen terhadap score hampir nol (&rho; = +0,011), sedangkan % negatif berkorelasi dengan panjang komentar di r/MachineLearning (+0,450*) dan rasio upvote lebih rendah (-0,236*).
            </p>
          </Card>

          <Card className="p-3 bg-[var(--bg-surface)] border-s-2 border-s-[var(--verified-solid)]">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.05em] text-[var(--verified-text)]">
              Temuan 03 · Klasifikasi &amp; Skalabilitas
            </p>
            <p className="text-xs sm:text-[13px] font-semibold text-[var(--text-primary)] mt-0.5 leading-snug">
              LinearSVC meniru VADER dengan akurasi 84,67% pada kecepatan 76.210 komentar/detik.
            </p>
            <p className="text-[11px] text-[var(--text-secondary)] mt-1 leading-relaxed">
              Pelabelan inferensi JVM ini 3,2× lebih cepat dari Spark VADER UDF dan 13,7× dari Python tunggal, dengan F1-Makro stabil di 0,8029 (3 seed).
            </p>
          </Card>
        </div>
      </section>

      {/* Strip 4-Stage Pipeline Medallion (Clickable stage inspector) */}
      <section aria-label="Pipeline 4 tahap Medallion" className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5 font-medium text-[var(--text-secondary)]">
            <span>Alur Pengolahan Bertahap:</span>
            <InfoTerm termKey="medallion" label="Bronze, Silver, Model, Gold" />
          </div>
          <span className="font-mono text-[10px] text-[var(--text-muted)]">
            Klik kartu tahap untuk membuka parameter audit teknis
          </span>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
          {PIPELINE_STAGES.map((stage, idx) => {
            const isSelected = activeStage === stage.id;
            return (
              <button
                key={stage.id}
                type="button"
                aria-expanded={isSelected}
                onClick={() =>
                  setActiveStage((prev) =>
                    prev === stage.id ? null : stage.id
                  )
                }
                className={`group relative flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-start transition-[background-color,border-color] duration-150 ${
                  isSelected
                    ? "bg-[var(--accent-soft)] border-[var(--accent-solid)]"
                    : "bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-[0.05em] text-[var(--text-muted)]">
                    <span className="text-[var(--accent-text)]">
                      {stage.step}
                    </span>
                    <span className="truncate">{stage.label}</span>
                  </div>
                  <div className="flex items-baseline gap-2 mt-0.5 flex-wrap">
                    <span className="font-mono text-sm sm:text-base font-bold tabular-nums text-[var(--text-primary)]">
                      {stage.headline}
                    </span>
                    <span className="font-mono text-[10px] text-[var(--text-muted)] truncate tabular-nums">
                      {stage.sub}
                    </span>
                  </div>
                </div>
                <ChevronRight
                  className={`h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] transition-transform duration-150 ${
                    isSelected ? "rotate-90 text-[var(--accent-text)]" : ""
                  }`}
                  aria-hidden="true"
                />
                {idx < 3 ? (
                  <span className="sr-only">Lanjut ke tahap berikutnya</span>
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Expanded Stage Telemetry Detail Drawer */}
        {activeStageObj ? (
          <div
            role="region"
            aria-label={`Rincian tahap ${activeStageObj.label}`}
            className="mt-2 rounded-lg border border-[var(--accent-border)] bg-[var(--bg-surface)] p-3.5 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-mono text-xs font-semibold text-[var(--accent-text)]">
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  STAGE {activeStageObj.step}: {activeStageObj.label}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveStage(null)}
                className="font-mono text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                Tutup [ESC]
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {activeStageObj.details.map((d) => (
                <div
                  key={d.k}
                  className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-2"
                >
                  <p className="font-mono text-[10px] text-[var(--text-muted)]">
                    {d.k}
                  </p>
                  <p className="font-mono text-xs font-semibold text-[var(--text-primary)] tabular-nums mt-0.5">
                    {d.v}
                  </p>
                </div>
              ))}
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              {activeStageObj.note}
            </p>
          </div>
        ) : null}
      </section>

      {/* ROW 1: 4-Column Dense KPI Grid with Distinct Micro-Visualizations */}
      <section aria-label="Ringkasan indikator utama">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {/* KPI 1: CORPUS_SILVER + Interactive Mini Yearly Histogram */}
          <Card className="p-3.5 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-primary)]">
                <span>Komentar Bersih</span>
                <InfoTerm termKey="medallion" />
              </span>
              <Badge tone="verified">{fmtDec(retentionPct, 1)}% LOLOS</Badge>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-mono text-2xl font-bold tabular-nums tracking-[-0.02em] text-[var(--text-primary)]">
                {fmtInt(summary.nComments)}
              </p>
              <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                {hoveredYearIdx !== null
                  ? `${yearlyHistogram[hoveredYearIdx].year}: ${fmtInt(yearlyHistogram[hoveredYearIdx].vol)}`
                  : `${fmtInt(summary.nPosts)} unggahan`}
              </span>
            </div>
            <p className="text-[11px] leading-snug text-[var(--text-secondary)]">
              Dari 223.168 baris mentah setelah kami buang bot, komentar terhapus, teks &lt;3 kata, dan duplikat.
            </p>
            {/* Mini Vertical Bar Histogram (2017-2023) */}
            <div
              className="flex items-end gap-1 h-11 pt-1"
              onMouseLeave={() => setHoveredYearIdx(null)}
              role="img"
              aria-label="Histogram volume komentar silver 2017 hingga 2023"
            >
              {yearlyHistogram.map((bar, idx) => (
                <button
                  key={bar.year}
                  type="button"
                  onMouseEnter={() => setHoveredYearIdx(idx)}
                  onFocus={() => setHoveredYearIdx(idx)}
                  aria-label={`Tahun ${bar.year}: ${fmtInt(bar.vol)} komentar`}
                  className="flex-1 h-full flex flex-col justify-end group focus-visible:outline-1"
                >
                  <span
                    className="w-full rounded-t-[2px] transition-colors duration-100"
                    style={{
                      height: `${bar.hPct}%`,
                      backgroundColor:
                        hoveredYearIdx === idx || (hoveredYearIdx === null && bar.year === 2022)
                          ? "var(--accent-solid)"
                          : "var(--border-strong)",
                    }}
                  />
                </button>
              ))}
            </div>
            <div className="flex justify-between font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
              <span>2017</span>
              <span>CORPUS_SILVER / thn</span>
              <span>2023</span>
            </div>
          </Card>

          {/* KPI 2: MODEL_LINEARSVC + Micro Model Comparison Bars */}
          <Card className="p-3.5 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-primary)]">
                <span>Akurasi LinearSVC</span>
                <InfoTerm termKey="f1_auc" />
              </span>
              <Badge tone="accent">+{fmtDec(svmVsLrPp, 2)}% vs LR</Badge>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-mono text-2xl font-bold tabular-nums tracking-[-0.02em] text-[var(--text-primary)]">
                {fmtPct(svmRow.akurasi_mean * 100, 2)}
              </p>
              <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                {hoveredModelIdx !== null
                  ? `F1 ${fmtDec(modelData[hoveredModelIdx].f1_makro_mean, 4)}`
                  : `F1 ${fmtDec(svmRow.f1_makro_mean, 4)}`}
              </span>
            </div>
            <p className="text-[11px] leading-snug text-[var(--text-secondary)]">
              Model Spark MLlib terbaik meniru label VADER lintas 3 seed uji (split per post_id).
            </p>
            {/* Micro Horizontal Comparison Bar (SVM vs LR vs NB) */}
            <div
              className="space-y-1.5"
              onMouseLeave={() => setHoveredModelIdx(null)}
            >
              {modelData.map((m, idx) => {
                const short =
                  idx === 0 ? "SVM" : idx === 1 ? "LR " : "NB ";
                const pct = m.akurasi_mean * 100;
                return (
                  <div
                    key={m.model}
                    onMouseEnter={() => setHoveredModelIdx(idx)}
                    className="flex items-center gap-2 font-mono text-[10px] tabular-nums"
                  >
                    <span className="w-7 text-[var(--text-muted)]">{short}</span>
                    <div className="flex-1 h-2 rounded-sm bg-[var(--bg-subtle)] overflow-hidden">
                      <div
                        className="h-full rounded-sm"
                        style={{
                          width: `${pct}%`,
                          backgroundColor:
                            idx === 0
                              ? "var(--accent-solid)"
                              : idx === 1
                                ? "var(--series-ds)"
                                : "var(--sentiment-neu)",
                        }}
                      />
                    </div>
                    <span className="w-11 text-end text-[var(--text-secondary)]">
                      {fmtPct(pct, 1)}
                    </span>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* KPI 3: SENTIMENT_SPLIT + Interactive Multi-Segment Proportional Bar */}
          <Card className="p-3.5 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-primary)]">
                <span>Sebaran VADER</span>
                <InfoTerm termKey="vader" />
              </span>
              <Badge tone="positive">AMBANG ±0,05</Badge>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-mono text-2xl font-bold tabular-nums tracking-[-0.02em] text-[var(--text-primary)]">
                {hoveredSeg === "netral"
                  ? fmtPct(summary.pctNeu, 1)
                  : hoveredSeg === "negatif"
                    ? fmtPct(summary.pctNeg, 1)
                    : fmtPct(summary.pctPos, 1)}
              </p>
              <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                {hoveredSeg === "netral"
                  ? `Netral (${fmtInt(summary.netral)})`
                  : hoveredSeg === "negatif"
                    ? `Negatif (${fmtInt(summary.negatif)})`
                    : `Positif (${fmtInt(summary.positif)})`}
              </span>
            </div>
            <p className="text-[11px] leading-snug text-[var(--text-secondary)]">
              Label kamus otomatis awal sebelum koreksi audit manual 300 sampel.
            </p>
            {/* Multi-segment Proportional Bar */}
            <div
              className="flex h-3 w-full overflow-hidden rounded-sm bg-[var(--bg-subtle)] gap-[2px]"
              onMouseLeave={() => setHoveredSeg(null)}
            >
              <button
                type="button"
                onMouseEnter={() => setHoveredSeg("positif")}
                onFocus={() => setHoveredSeg("positif")}
                aria-label={`Positif ${fmtPct(summary.pctPos, 2)} (${fmtInt(summary.positif)})`}
                style={{
                  width: `${summary.pctPos}%`,
                  backgroundColor: "var(--sentiment-pos)",
                }}
                className="h-full"
              />
              <button
                type="button"
                onMouseEnter={() => setHoveredSeg("netral")}
                onFocus={() => setHoveredSeg("netral")}
                aria-label={`Netral ${fmtPct(summary.pctNeu, 2)} (${fmtInt(summary.netral)})`}
                style={{
                  width: `${summary.pctNeu}%`,
                  backgroundColor: "var(--sentiment-neu)",
                }}
                className="h-full"
              />
              <button
                type="button"
                onMouseEnter={() => setHoveredSeg("negatif")}
                onFocus={() => setHoveredSeg("negatif")}
                aria-label={`Negatif ${fmtPct(summary.pctNeg, 2)} (${fmtInt(summary.negatif)})`}
                style={{
                  width: `${summary.pctNeg}%`,
                  backgroundColor: "var(--sentiment-neg)",
                }}
                className="h-full"
              />
            </div>
            <div className="grid grid-cols-3 gap-1 font-mono text-[10px] tabular-nums">
              <span className="text-[var(--sentiment-pos-text)]">
                POS {fmtDec(summary.pctPos, 1)}%
              </span>
              <span className="text-center text-[var(--text-secondary)]">
                NET {fmtDec(summary.pctNeu, 1)}%
              </span>
              <span className="text-end text-[var(--sentiment-neg-text)]">
                NEG {fmtDec(summary.pctNeg, 1)}%
              </span>
            </div>
          </Card>

          {/* KPI 4: SPARK_SPEEDUP + Interactive SVG Area Sparkline (1-12 Cores) */}
          <Card className="p-3.5 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-primary)]">
                <span>Speedup Spark</span>
                <InfoTerm termKey="speedup" />
              </span>
              <Badge tone="neutral">
                {fmtInt(throughputData[2]?.komentar_per_detik)} /dtk
              </Badge>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-mono text-2xl font-bold tabular-nums tracking-[-0.02em] text-[var(--text-primary)]">
                {hoveredCoreIdx !== null
                  ? `${fmtDec(w1Points[hoveredCoreIdx].speedup, 2)}×`
                  : "4,34×"}
              </p>
              <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                {hoveredCoreIdx !== null
                  ? `local[${w1Points[hoveredCoreIdx].inti}] · ${fmtDec(w1Points[hoveredCoreIdx].mean, 1)}s`
                  : "W1 VADER 1-12 inti"}
              </span>
            </div>
            <p className="text-[11px] leading-snug text-[var(--text-secondary)]">
              Pelabelan VADER turun dari 36,3 detik (1 core) menjadi 8,4 detik pada 12 core.
            </p>
            {/* Crisp SVG Area Sparkline */}
            <div
              className="relative h-11 w-full"
              onMouseLeave={() => setHoveredCoreIdx(null)}
            >
              <svg
                viewBox="0 0 200 44"
                preserveAspectRatio="none"
                className="w-full h-full overflow-visible"
                role="img"
                aria-label="Sparkline speedup W1 VADER Spark dari 1 inti (1,00x) ke 12 inti (4,34x)"
              >
                <defs>
                  <linearGradient id="sparkFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--accent-solid)" stopOpacity="0.32" />
                    <stop offset="100%" stopColor="var(--accent-solid)" stopOpacity="0.02" />
                  </linearGradient>
                </defs>
                {(() => {
                  const maxS = 4.5;
                  const coords = w1Points.map((pt, i) => ({
                    x: (i / (w1Points.length - 1)) * 192 + 4,
                    y: 40 - (pt.speedup / maxS) * 34,
                  }));
                  const linePath = coords
                    .map((c, i) => `${i === 0 ? "M" : "L"}${c.x},${c.y}`)
                    .join(" ");
                  const areaPath = `${linePath} L196,42 L4,42 Z`;
                  return (
                    <>
                      <path d={areaPath} fill="url(#sparkFill)" />
                      <path
                        d={linePath}
                        fill="none"
                        stroke="var(--accent-solid)"
                        strokeWidth="2"
                      />
                      {coords.map((c, idx) => (
                        <circle
                          key={w1Points[idx].inti}
                          cx={c.x}
                          cy={c.y}
                          r={hoveredCoreIdx === idx ? 4 : 2.5}
                          fill="var(--bg-surface)"
                          stroke="var(--accent-solid)"
                          strokeWidth="1.75"
                          onMouseEnter={() => setHoveredCoreIdx(idx)}
                          className="cursor-pointer"
                        />
                      ))}
                    </>
                  );
                })()}
              </svg>
            </div>
            <div className="flex justify-between gap-2 font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
              <span>1c · 36,3s</span>
              <span>JVM 2,6s</span>
              <span>12c · 8,4s</span>
            </div>
          </Card>
        </div>
      </section>

      {/* ROW 2: 12-Column Primary Bento Workspace (8:4 Split) */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-3.5 items-stretch">
        {/* Left (8 cols): Hero Interactive Telemetry Chart */}
        <Card className="xl:col-span-8 p-3.5 sm:p-4 flex flex-col justify-between gap-3">
          <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between border-b border-[var(--border-subtle)] pb-2.5">
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-[11px] font-semibold text-[var(--accent-text)]">
                  TELEMETRY_01
                </span>
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  {heroTab === "trends"
                    ? "Komentar Negatif Naik Serentak pada 2023 di Ketiga Subreddit"
                    : heroTab === "models"
                      ? "LinearSVC Mengungguli Logistic Regression dan Naive Bayes"
                      : heroTab === "scalability"
                        ? "VADER Paralel Melesat 4,34×, SVM Tanpa Cache Melambat Setelah 2 Core"
                        : "Sentimen Negatif Memicu Diskusi Lebih Panjang, Bukan Score Lebih Tinggi"}
                </h2>
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-snug">
                {heroTab === "trends"
                  ? "Artinya: opini negatif melonjak di kisaran 21,9% hingga 23,1% pada 2023 bersamaan dengan maraknya topik AI generatif dan hak cipta."
                  : heroTab === "models"
                    ? "Artinya: model linear dengan 51.319 fitur TF-IDF paling konsisten meniru label VADER lintas 3 seed uji (F1-Makro 0,8029; SD 0,0006)."
                    : heroTab === "scalability"
                      ? "Artinya: tugas per baris (W1) sangat cocok diparalelkan, sedangkan pelatihan iteratif tanpa cache (W2) terbebani hitung ulang fitur."
                      : "Artinya: porsi komentar negatif berkorelasi dengan panjang diskusi (+0,450* di r/MachineLearning) dan rasio upvote lebih rendah (-0,236*)."}
              </p>
            </div>

            {/* 4-Mode Segmented Switcher */}
            <div
              className="inline-flex shrink-0 flex-wrap items-center gap-0.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5"
              role="tablist"
              aria-label="Mode visualisasi telemetri utama"
            >
              {(
                [
                  { id: "trends", label: "Tren Sentimen" },
                  { id: "models", label: "Performa 3 Model" },
                  { id: "scalability", label: "Skalabilitas 1-12 Inti" },
                  { id: "correlation", label: "Korelasi Engagement" },
                ] as { id: HeroChartTab; label: string }[]
              ).map((tab) => {
                const active = heroTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setHeroTab(tab.id)}
                    className={`whitespace-nowrap rounded px-2.5 min-h-7 text-[11px] font-medium transition-colors duration-150 ${
                      active
                        ? "bg-[var(--accent-solid)] text-[var(--accent-fg)] font-semibold"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <HeroTelemetryChart
            tab={heroTab}
            yearlyRows={filteredYearly}
            activeSubreddits={subreddits}
            modelRows={modelData}
            scalabilityRows={skalabilitasData.inti}
            correlationRows={korelasiData}
          />

          {/* Dynamic 4-Stat Readout Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 border-t border-[var(--border-subtle)] pt-3">
            {heroReadout.map((item) => (
              <div
                key={item.k}
                className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-2"
              >
                <p className="font-mono text-[10px] uppercase tracking-[0.04em] text-[var(--text-muted)]">
                  {item.k}
                </p>
                <p className="font-mono text-xs sm:text-[13px] font-semibold tabular-nums text-[var(--text-primary)] mt-0.5 truncate">
                  {item.v}
                </p>
              </div>
            ))}
          </div>
        </Card>

        {/* Right (4 cols): Interactive Unit Inspector (Rising Terms | Top Posts) */}
        <Card className="xl:col-span-4 p-3.5 sm:p-4 flex flex-col">
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5 mb-2.5">
            <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[var(--accent-text)]">
              <span>INSPEKTOR</span>
              <InfoTerm termKey="log2_rasio" />
            </span>
            <div
              className="inline-flex rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5"
              role="tablist"
              aria-label="Mode daftar inspektor"
            >
              <button
                type="button"
                role="tab"
                aria-selected={inspectorTab === "terms"}
                onClick={() => setInspectorTab("terms")}
                className={`rounded px-2 min-h-7 text-[11px] font-medium transition-colors duration-150 ${
                  inspectorTab === "terms"
                    ? "bg-[var(--bg-surface)] text-[var(--text-primary)] font-semibold border border-[var(--border-subtle)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                Istilah Naik
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={inspectorTab === "posts"}
                onMouseEnter={ensureTopPosts}
                onClick={() => setInspectorTab("posts")}
                className={`rounded px-2 min-h-7 text-[11px] font-medium transition-colors duration-150 ${
                  inspectorTab === "posts"
                    ? "bg-[var(--bg-surface)] text-[var(--text-primary)] font-semibold border border-[var(--border-subtle)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                Unggahan Teratas
              </button>
            </div>
          </div>

          <div className="flex-1 divide-y divide-[var(--border-subtle)] overflow-y-auto overscroll-contain max-h-[348px]">
            {inspectorTab === "terms" ? (
              inspectorTerms.map((term, idx) => {
                const widthPct = (term.log2_rasio / maxLog2) * 100;
                const isConc = term.porsi_post_terbesar >= 0.35;
                return (
                  <button
                    key={term.istilah}
                    type="button"
                    onClick={() => setSelectedTerm(term)}
                    className="w-full flex items-center justify-between gap-2.5 min-h-[42px] py-1.5 px-1.5 text-start hover:bg-[var(--bg-hover)]/75 rounded transition-colors duration-100"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] text-[var(--text-muted)] w-4 tabular-nums">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <span className="font-mono text-xs font-semibold text-[var(--text-primary)] truncate">
                          {term.istilah}
                        </span>
                        <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                          {term.n_post_akhir}p
                        </span>
                      </div>
                      <div className="h-1 w-full rounded-sm bg-[var(--bg-subtle)] overflow-hidden">
                        <div
                          className="h-full rounded-sm"
                          style={{
                            width: `${widthPct}%`,
                            backgroundColor: isConc
                              ? "var(--warn-solid)"
                              : "var(--accent-solid)",
                          }}
                        />
                      </div>
                    </div>
                    <div className="text-end font-mono tabular-nums shrink-0">
                      <span className="block text-xs font-semibold text-[var(--accent-text)]">
                        +{fmtDec(term.log2_rasio, 2)}
                      </span>
                      <span className="block text-[10px] text-[var(--text-muted)]">
                        {fmtInt(term.df_akhir)} kom
                      </span>
                    </div>
                  </button>
                );
              })
            ) : !topPosts ? (
              <p className="py-8 text-center font-mono text-xs text-[var(--text-muted)]">
                Memuat top posts dari 2.987 unggahan...
              </p>
            ) : (
              inspectorPosts.map((post) => (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => setSelectedPost(post)}
                  className="w-full flex items-center justify-between gap-2.5 min-h-[44px] py-1.5 px-1.5 text-start hover:bg-[var(--bg-hover)]/75 rounded transition-colors duration-100"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-[var(--text-primary)] truncate">
                      {post.title}
                    </p>
                    <p className="font-mono text-[10px] text-[var(--text-muted)] flex items-center gap-1.5 mt-0.5 tabular-nums">
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-[1px]"
                        style={{
                          backgroundColor: SUBREDDIT_META[post.sub].colorVar,
                        }}
                      />
                      <span>{SUBREDDIT_META[post.sub].label}</span>
                      <span>· {post.year}</span>
                      <span>· {fmtInt(post.nAnalyzed)}k</span>
                    </p>
                  </div>
                  <div className="text-end font-mono tabular-nums shrink-0">
                    <span className="block text-xs font-semibold text-[var(--text-primary)]">
                      {fmtInt(post.score)}
                    </span>
                    <span className="block text-[10px] text-[var(--verified-text)]">
                      {fmtPct(post.upvoteRatio * 100, 0)}
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>

          <div className="border-t border-[var(--border-subtle)] pt-2 mt-2 flex items-center justify-between font-mono text-[11px]">
            <span className="text-[var(--text-muted)]">
              Klik baris untuk inspeksi
            </span>
            <Link
              href={inspectorTab === "terms" ? "/trends/" : "/explorer/"}
              className="text-[var(--accent-text)] hover:underline font-medium"
            >
              {inspectorTab === "terms" ? "Semua 15 istilah" : "2.987 post"}
            </Link>
          </div>
        </Card>
      </section>

      {/* ROW 3: Bottom Grid (5:7 Split): Radial Validation Gauge + Health Sensors & Audit Timeline */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
        {/* Left (5 cols): Radial Gauge Validasi Manual */}
        <Card className="lg:col-span-5 p-3.5 sm:p-4 flex flex-col justify-between gap-3">
          <div className="space-y-1 border-b border-[var(--border-subtle)] pb-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-[11px] font-semibold text-[var(--warn-text)]">
                  AUDIT_300
                </span>
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  Audit Manual: VADER Terlalu Optimistis
                </h2>
                <InfoTerm termKey="kappa" />
              </div>
              <Link
                href="/explorer/#validasi-manual"
                className="font-mono text-[11px] text-[var(--accent-text)] hover:underline shrink-0"
              >
                Matriks 3×3
              </Link>
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-snug">
              Artinya: VADER cocok dengan penilai manusia pada 51,7% sampel (&kappa; = 0,275), sehingga estimasi komentar positif manusia sebenarnya sekitar 33,8%.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4">
            <RadialValidationGauge
              accuracyPct={validasiData.akurasi_vader_vs_manual_3kelas * 100}
              kappa={validasiData.kappa_vader_vs_manual_3kelas}
              matched={validasiData.cocok_3kelas}
              total={validasiData.total}
            />

            <div className="flex-1 w-full space-y-2.5 min-w-0">
              <div className="space-y-1">
                <div className="flex items-center justify-between font-mono text-[10px] text-[var(--text-muted)]">
                  <span>EST. POPULASI MANUSIA (SILVER)</span>
                  <span className="text-[var(--text-secondary)]">n=201.496</span>
                </div>
                <div className="flex h-2.5 w-full overflow-hidden rounded-sm gap-[2px]">
                  <div
                    style={{
                      width: `${validasiData.estimasi_populasi_manual.positif * 100}%`,
                      backgroundColor: "var(--sentiment-pos)",
                    }}
                  />
                  <div
                    style={{
                      width: `${validasiData.estimasi_populasi_manual.netral * 100}%`,
                      backgroundColor: "var(--sentiment-neu)",
                    }}
                  />
                  <div
                    style={{
                      width: `${validasiData.estimasi_populasi_manual.negatif * 100}%`,
                      backgroundColor: "var(--sentiment-neg)",
                    }}
                  />
                </div>
                <div className="flex justify-between font-mono text-[11px] tabular-nums">
                  <span className="text-[var(--sentiment-pos-text)]">
                    33,8% Pos
                  </span>
                  <span className="text-[var(--text-secondary)]">35,3% Net</span>
                  <span className="text-[var(--sentiment-neg-text)]">
                    30,9% Neg
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 font-mono text-[11px] tabular-nums">
                <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1.5">
                  <p className="text-[10px] text-[var(--text-muted)]">
                    SVM BINER (n=144)
                  </p>
                  <p className="font-semibold text-[var(--text-primary)]">
                    {fmtPct(validasiData.akurasi_svm_vs_manual_biner * 100, 1)}{" "}
                    <span className="text-[10px] text-[var(--text-muted)]">
                      (&kappa; {fmtDec(validasiData.kappa_svm_vs_manual_biner, 3)})
                    </span>
                  </p>
                </div>
                <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1.5">
                  <p className="text-[10px] text-[var(--text-muted)]">
                    VADER BINER (n=144)
                  </p>
                  <p className="font-semibold text-[var(--text-primary)]">
                    {fmtPct(validasiData.akurasi_vader_vs_manual_biner * 100, 1)}{" "}
                    <span className="text-[10px] text-[var(--text-muted)]">
                      (&kappa; {fmtDec(validasiData.kappa_vader_vs_manual_biner, 3)})
                    </span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* Right (7 cols): Pipeline Health Sensors & Audit Timeline */}
        <Card className="lg:col-span-7 p-3.5 sm:p-4 flex flex-col justify-between gap-3">
          <div className="space-y-1 border-b border-[var(--border-subtle)] pb-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-[11px] font-semibold text-[var(--verified-text)]">
                  AUDIT_DATA
                </span>
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  Mengapa Kami Menolak CSV Preprocessed dan Mengolah Ulang Data Mentah
                </h2>
              </div>
              <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums shrink-0">
                {auditData.length} tahap audit
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-snug">
              Artinya: pembersihan ulang dari sumber mentah menyelamatkan kata negasi dan memastikan paritas 100% antara Spark dan MongoDB.
            </p>
          </div>

          {/* 3 Compact Sensor Progress Bars */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5 space-y-1.5">
              <div className="flex justify-between font-mono text-[10px] tabular-nums">
                <span className="text-[var(--text-muted)]">RETENSI SILVER</span>
                <span className="font-semibold text-[var(--verified-text)]">
                  {fmtPct(retentionPct, 1)}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-sm bg-[var(--bg-hover)] overflow-hidden">
                <div
                  className="h-full bg-[var(--verified-solid)]"
                  style={{ width: `${retentionPct}%` }}
                />
              </div>
              <p className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                201.496 / 223.168 baris
              </p>
            </div>

            <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5 space-y-1.5">
              <div className="flex justify-between font-mono text-[10px] tabular-nums">
                <span className="text-[var(--text-muted)]">PARITAS MONGODB</span>
                <span className="font-semibold text-[var(--verified-text)]">
                  100,0%
                </span>
              </div>
              <div className="h-1.5 w-full rounded-sm bg-[var(--bg-hover)] overflow-hidden">
                <div className="h-full bg-[var(--verified-solid)] w-full" />
              </div>
              <p className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                {fmtInt(metadata.mongodb.dokumen_posts)} dok · {fmtDec(metadata.mongodb.ukuran_data_MB, 1)} MB
              </p>
            </div>

            <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5 space-y-1.5">
              <div className="flex justify-between items-center font-mono text-[10px] tabular-nums">
                <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                  <span>KRUSKAL-WALLIS</span>
                  <InfoTerm termKey="kruskal" />
                </span>
                <span className="font-semibold text-[var(--accent-text)]">
                  H={fmtDec(kruskalData.H, 2)}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-sm bg-[var(--bg-hover)] overflow-hidden">
                <div
                  className="h-full bg-[var(--accent-solid)]"
                  style={{ width: "78%" }}
                />
              </div>
              <p className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                p={fmtDec(kruskalData.p, 4)} · &epsilon;&sup2;={fmtDec(kruskalData.epsilon_kuadrat, 4)}
              </p>
            </div>
          </div>

          {/* Real Factual Audit Event Timeline */}
          <div className="space-y-1.5 text-xs">
            <div className="flex items-start gap-2 rounded border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/65 px-2.5 py-2">
              <AlertTriangle
                className="h-3.5 w-3.5 text-[var(--warn-solid)] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="text-[var(--text-secondary)] leading-relaxed">
                <span className="font-mono text-[11px] font-semibold text-[var(--warn-text)]">
                  [DITOLAK]
                </span>{" "}
                File Preprocessed bawaan Kaggle (177,47 MB) membuang kata{" "}
                <code className="font-mono text-[var(--text-primary)]">&apos;not&apos;</code>{" "}
                (turun dari 20,65% ke 1,78%, lalu 0,00%), sehingga kalimat{" "}
                <code className="font-mono text-[var(--text-primary)]">&quot;not good&quot;</code>{" "}
                terbaca positif. Karena itu kami mengolah ulang teks mentah.
              </p>
            </div>

            <div className="flex items-start gap-2 rounded border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/65 px-2.5 py-2">
              <Info
                className="h-3.5 w-3.5 text-[var(--accent-text)] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="text-[var(--text-secondary)] leading-relaxed">
                <span className="font-mono text-[11px] font-semibold text-[var(--accent-text)]">
                  [AUDIT CSV]
                </span>{" "}
                Selisih 223.174 baris (pandas/Worksheet) vs 223.168 (Spark) berasal dari 6 baris pecahan CSV rusak akibat karakter{" "}
                <code className="font-mono text-[var(--text-primary)]">\r</code>{" "}
                pada <code className="font-mono text-[var(--text-primary)]">post_id=budoyb</code>{" "}
                yang tidak memiliki <code className="font-mono text-[var(--text-primary)]">post_id</code> valid.
              </p>
            </div>

            <div className="flex items-start gap-2 rounded border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/65 px-2.5 py-2">
              <CheckCircle2
                className="h-3.5 w-3.5 text-[var(--verified-solid)] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="text-[var(--text-secondary)] leading-relaxed">
                <span className="font-mono text-[11px] font-semibold text-[var(--verified-text)]">
                  [VERIFIKASI DB]
                </span>{" "}
                2.987 dokumen unggahan dan 201.496 komentar di MongoDB 7.0.48 identik 100% dengan agregasi tabel Gold PySpark (waktu muat 0,60 detik).
              </p>
            </div>
          </div>
        </Card>
      </section>

      {/* Term Inspector Modal */}
      <ModalDialog
        open={selectedTerm !== null}
        onClose={() => setSelectedTerm(null)}
        title={selectedTerm ? `Istilah Lonjakan: "${selectedTerm.istilah}"` : ""}
        subtitle="Perbandingan dokumen periode 2022-2023 (64.810 kom) vs 2013-2021 (136.686 kom)"
      >
        {selectedTerm ? (
          <>
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono tabular-nums">
              <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5">
                <dt className="text-[10px] text-[var(--text-muted)]">LOG2 RASIO</dt>
                <dd className="text-base font-bold text-[var(--accent-text)] mt-0.5">
                  +{fmtDec(selectedTerm.log2_rasio, 3)}
                </dd>
              </div>
              <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5">
                <dt className="text-[10px] text-[var(--text-muted)]">DF AWAL → AKHIR</dt>
                <dd className="text-base font-bold mt-0.5">
                  {fmtInt(selectedTerm.df_awal)} &rarr; {fmtInt(selectedTerm.df_akhir)}
                </dd>
              </div>
              <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5">
                <dt className="text-[10px] text-[var(--text-muted)]">SEBARAN POST</dt>
                <dd className="text-base font-bold mt-0.5">
                  {fmtInt(selectedTerm.n_post_akhir)} post
                </dd>
              </div>
              <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5">
                <dt className="text-[10px] text-[var(--text-muted)]">PORSI TOP-1 POST</dt>
                <dd className="text-base font-bold mt-0.5">
                  {fmtPct(selectedTerm.porsi_post_terbesar * 100, 1)}
                </dd>
              </div>
            </dl>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Kemunculan melonjak sekitar{" "}
              <strong className="font-mono text-[var(--text-primary)]">
                {fmtInt(Math.round(Math.pow(2, selectedTerm.log2_rasio)))}× lipat
              </strong>{" "}
              (dari{" "}
              <strong className="font-mono text-[var(--text-primary)]">
                {fmtPct(selectedTerm["prop_awal_%"], 3)}
              </strong>{" "}
              menjadi{" "}
              <strong className="font-mono text-[var(--text-primary)]">
                {fmtPct(selectedTerm["prop_akhir_%"], 3)}
              </strong>
              ).{" "}
              {selectedTerm.porsi_post_terbesar >= 0.35
                ? "Terkonsentrasi di Sedikit Utas (porsi top-1 >= 35%), jadi lonjakan ini dipicu oleh beberapa unggahan viral saja."
                : "Tersebar Luas di banyak unggahan sehingga mencerminkan pergeseran isu di seluruh komunitas."}
            </p>
            <div className="flex justify-end gap-2 pt-1">
              <Button variant="secondary" size="sm" onClick={() => setSelectedTerm(null)}>
                Tutup
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  const q = selectedTerm.istilah;
                  setSelectedTerm(null);
                  setExplorerQuery(q);
                  router.push("/explorer/");
                }}
              >
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Cari &ldquo;{selectedTerm.istilah}&rdquo; di Explorer</span>
              </Button>
            </div>
          </>
        ) : null}
      </ModalDialog>

      {/* Top Post Inspector Modal */}
      <ModalDialog
        open={selectedPost !== null}
        onClose={() => setSelectedPost(null)}
        title={selectedPost?.title ?? ""}
        subtitle={
          selectedPost
            ? `${SUBREDDIT_META[selectedPost.sub].label} · ID ${selectedPost.id} · ${selectedPost.date}`
            : undefined
        }
      >
        {selectedPost ? (
          <>
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono tabular-nums">
              <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5">
                <dt className="text-[10px] text-[var(--text-muted)]">SCORE</dt>
                <dd className="text-base font-bold mt-0.5">
                  {fmtInt(selectedPost.score)}
                </dd>
              </div>
              <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5">
                <dt className="text-[10px] text-[var(--text-muted)]">UPVOTE</dt>
                <dd className="text-base font-bold mt-0.5">
                  {fmtPct(selectedPost.upvoteRatio * 100, 1)}
                </dd>
              </div>
              <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5">
                <dt className="text-[10px] text-[var(--text-muted)]">KOM. SILVER</dt>
                <dd className="text-base font-bold mt-0.5">
                  {fmtInt(selectedPost.nAnalyzed)}
                </dd>
              </div>
              <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5">
                <dt className="text-[10px] text-[var(--text-muted)]">COMPOUND</dt>
                <dd className="text-base font-bold mt-0.5">
                  {fmtSignedDec(selectedPost.compound, 3)}
                </dd>
              </div>
            </dl>
            <div className="flex items-center justify-between gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 font-mono text-xs tabular-nums">
              <span className="text-[var(--text-muted)]">DOMINAN:</span>
              <span className="font-semibold text-[var(--text-primary)]">
                {SENTIMENT_META[selectedPost.dominant].label} (Pos {fmtPct(selectedPost.pctPos, 1)} · Net {fmtPct(selectedPost.pctNeu, 1)} · Neg {fmtPct(selectedPost.pctNeg, 1)})
              </span>
            </div>
            <div className="flex flex-wrap justify-end gap-2 pt-1">
              {selectedPost.url ? (
                <a
                  href={selectedPost.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 min-h-8 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Tautan Asli</span>
                </a>
              ) : null}
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  const q = selectedPost.title.slice(0, 48);
                  setSelectedPost(null);
                  setExplorerQuery(q);
                  router.push("/explorer/");
                }}
              >
                <Database className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Buka di Explorer</span>
              </Button>
            </div>
          </>
        ) : null}
      </ModalDialog>
    </div>
  );
}
