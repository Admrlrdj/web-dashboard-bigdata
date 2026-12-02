"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Database, FileWarning, Server } from "lucide-react";
import auditDataRaw from "@/data/audit_data.json";
import sebaranRaw from "@/data/sebaran_sentimen.json";
import trenRaw from "@/data/tren_tahunan.json";
import confusionRaw from "@/data/confusion_matrix_svm.json";
import validasiRaw from "@/data/validasi_manual.json";
import metadataRaw from "@/data/metadata.json";
import { useGlobalFilters } from "@/components/layout/filter-context";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FigureHeader } from "@/components/ui/figure-header";
import { EmptyState } from "@/components/ui/empty-state";
import { PostDistributionChart } from "@/components/charts/overview-charts";
import {
  ALL_SUBREDDITS,
  fmtDec,
  fmtInt,
  fmtPct,
  SUBREDDIT_META,
} from "@/lib/format";
import type {
  AuditStep,
  ConfusionMatrixSvmData,
  MetadataPayload,
  SebaranRow,
  SubredditKey,
  TrenTahunanPayload,
  ValidasiManualData,
} from "@/lib/types";

const auditData = auditDataRaw as AuditStep[];
const sebaranData = sebaranRaw as SebaranRow[];
const trenPayload = trenRaw as TrenTahunanPayload;
const confusionData = confusionRaw as ConfusionMatrixSvmData;
const validasiData = validasiRaw as ValidasiManualData;
const metadata = metadataRaw as MetadataPayload;

export function OverviewView() {
  const { subreddits, yearMin, yearMax, isDefault, resetFilters } =
    useGlobalFilters();

  const filteredPosts = React.useMemo(
    () =>
      trenPayload.post_tahunan.filter(
        (r) =>
          subreddits.includes(r.subreddit) &&
          r.year >= yearMin &&
          r.year <= yearMax
      ),
    [subreddits, yearMin, yearMax]
  );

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
      const totalRow = sebaranData.find((r) => r.subreddit === "Total")!;
      return {
        nPost: metadata.ringkasan.n_post,
        nComments: totalRow.total,
        positif: totalRow.positif,
        netral: totalRow.netral,
        negatif: totalRow.negatif,
        pctPos: totalRow["positif_%"],
        pctNeu: totalRow["netral_%"],
        pctNeg: totalRow["negatif_%"],
      };
    }

    const nPost = filteredPosts.reduce((acc, r) => acc + r.n_post, 0);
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
    const safeTotal = nComments || 1;
    return {
      nPost,
      nComments,
      positif,
      netral,
      negatif,
      pctPos: (positif / safeTotal) * 100,
      pctNeu: (netral / safeTotal) * 100,
      pctNeg: (negatif / safeTotal) * 100,
    };
  }, [isDefault, filteredPosts, filteredYearly]);

  const subredditRows = React.useMemo(() => {
    const svmMap = new Map(
      confusionData.per_subreddit.map((item) => [item.subreddit, item])
    );

    return subreddits.map((sub) => {
      const postsCount = filteredPosts
        .filter((r) => r.subreddit === sub)
        .reduce((acc, r) => acc + r.n_post, 0);
      const svm = svmMap.get(sub);

      if (isDefault) {
        const sRow = sebaranData.find((r) => r.subreddit === sub)!;
        return {
          sub,
          posts: postsCount,
          comments: sRow.total,
          pctPos: sRow["positif_%"],
          pctNeu: sRow["netral_%"],
          pctNeg: sRow["negatif_%"],
          svmAcc: svm ? svm.akurasi * 100 : null,
          svmF1: svm ? svm.f1_makro : null,
        };
      }

      const yRows = filteredYearly.filter((r) => r.subreddit === sub);
      let total = 0;
      let pos = 0;
      let neu = 0;
      let neg = 0;
      for (const r of yRows) {
        total += r.n_komentar;
        pos += (r.pct_positif / 100) * r.n_komentar;
        neu += (r.pct_netral / 100) * r.n_komentar;
        neg += (r.pct_negatif / 100) * r.n_komentar;
      }
      const denom = total || 1;
      return {
        sub,
        posts: postsCount,
        comments: total,
        pctPos: total ? (pos / denom) * 100 : 0,
        pctNeu: total ? (neu / denom) * 100 : 0,
        pctNeg: total ? (neg / denom) * 100 : 0,
        svmAcc: svm ? svm.akurasi * 100 : null,
        svmF1: svm ? svm.f1_makro : null,
      };
    });
  }, [subreddits, filteredPosts, filteredYearly, isDefault]);

  const rawMax = auditData[0]?.sisa_baris ?? 223168;
  const retentionPct =
    (metadata.ringkasan.n_komentar_silver /
      metadata.ringkasan.n_komentar_mentah) *
    100;

  return (
    <div className="space-y-8">
      {/* Editorial Masthead */}
      <section className="space-y-2 border-b border-[var(--border-subtle)] pb-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-1.5 max-w-3xl">
            <h1 className="font-editorial text-2xl sm:text-3xl font-semibold tracking-[-0.015em] leading-[1.2] text-[var(--text-primary)]">
              Sentimen dan Tren Diskusi Komunitas Reddit tentang AI
            </h1>
            <p className="text-sm sm:text-[15px] leading-[1.55] text-[var(--text-secondary)] text-pretty">
              Ringkasan hasil eksekusi pipeline Apache Spark Medallion (Bronze, Silver, Gold), pelabelan VADER 3.3.2, klasifikasi TF-IDF + LinearSVC, serta validasi manual 300 komentar pada tiga komunitas praktisi AI (2013-2023).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="verified">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Data Aktual Terverifikasi</span>
            </Badge>
            <Badge tone="neutral">
              {subreddits.length === ALL_SUBREDDITS.length
                ? "3 Subreddit"
                : `${subreddits.length} Subreddit`}{" "}
              · {yearMin}-{yearMax}
            </Badge>
          </div>
        </div>
      </section>

      {/* Asymmetric Editorial KPI Strip (1 Flagship + 3 Supporting Blocks) */}
      <section aria-label="Ringkasan indikator utama">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Flagship Card: Silver Comments & VADER Proportion */}
          <Card className="xl:col-span-5 p-5 sm:p-6 flex flex-col justify-between gap-5">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium uppercase tracking-[0.05em] text-[var(--text-muted)]">
                  Korpus Lapisan Silver (VADER 3.3.2)
                </span>
                <span className="font-mono text-xs tabular-nums text-[var(--verified-text)]">
                  Retensi {fmtPct(retentionPct, 2)}
                </span>
              </div>
              <div className="flex items-baseline gap-2.5 flex-wrap pt-1">
                <p className="font-editorial text-3xl sm:text-4xl font-semibold tracking-[-0.02em] tabular-nums text-[var(--text-primary)]">
                  {fmtInt(summary.nComments)}
                </p>
                <span className="text-sm text-[var(--text-muted)] tabular-nums">
                  {isDefault
                    ? `dari ${fmtInt(metadata.ringkasan.n_komentar_mentah)} komentar mentah`
                    : `komentar pada filter aktif`}
                </span>
              </div>
            </div>

            {/* Proportional VADER Bar */}
            <div className="space-y-2.5">
              <div
                className="flex h-3 w-full overflow-hidden rounded-md bg-[var(--bg-subtle)]"
                role="img"
                aria-label={`Proporsi VADER: Positif ${fmtPct(summary.pctPos)}, Netral ${fmtPct(summary.pctNeu)}, Negatif ${fmtPct(summary.pctNeg)}`}
              >
                <div
                  style={{
                    width: `${summary.pctPos}%`,
                    backgroundColor: "var(--sentiment-pos)",
                  }}
                />
                <div
                  style={{
                    width: `${summary.pctNeu}%`,
                    backgroundColor: "var(--sentiment-neu)",
                  }}
                />
                <div
                  style={{
                    width: `${summary.pctNeg}%`,
                    backgroundColor: "var(--sentiment-neg)",
                  }}
                />
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5 text-[var(--text-muted)]">
                    <span
                      className="h-2 w-2 rounded-[2px] shrink-0"
                      style={{ backgroundColor: "var(--sentiment-pos)" }}
                      aria-hidden="true"
                    />
                    <span>Positif</span>
                  </div>
                  <p className="font-mono font-semibold text-sm tabular-nums text-[var(--text-primary)]">
                    {fmtPct(summary.pctPos, 2)}
                  </p>
                  <p className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                    {fmtInt(summary.positif)}
                  </p>
                </div>

                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5 text-[var(--text-muted)]">
                    <span
                      className="h-2 w-2 rounded-[2px] shrink-0"
                      style={{ backgroundColor: "var(--sentiment-neu)" }}
                      aria-hidden="true"
                    />
                    <span>Netral</span>
                  </div>
                  <p className="font-mono font-semibold text-sm tabular-nums text-[var(--text-primary)]">
                    {fmtPct(summary.pctNeu, 2)}
                  </p>
                  <p className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                    {fmtInt(summary.netral)}
                  </p>
                </div>

                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5 text-[var(--text-muted)]">
                    <span
                      className="h-2 w-2 rounded-[2px] shrink-0"
                      style={{ backgroundColor: "var(--sentiment-neg)" }}
                      aria-hidden="true"
                    />
                    <span>Negatif</span>
                  </div>
                  <p className="font-mono font-semibold text-sm tabular-nums text-[var(--text-primary)]">
                    {fmtPct(summary.pctNeg, 2)}
                  </p>
                  <p className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                    {fmtInt(summary.negatif)}
                  </p>
                </div>
              </div>
            </div>
          </Card>

          {/* Supporting 3 Metric Cards */}
          <div className="xl:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="p-5 flex flex-col justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-medium uppercase tracking-[0.05em] text-[var(--text-muted)]">
                  Top Posts Korpus
                </p>
                <p className="font-editorial text-3xl font-semibold tabular-nums text-[var(--text-primary)]">
                  {fmtInt(summary.nPost)}
                </p>
              </div>
              <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-secondary)]">
                <p className="tabular-nums">
                  <strong className="font-semibold text-[var(--text-primary)]">
                    {fmtInt(metadata.ringkasan.n_post_korelasi)}
                  </strong>{" "}
                  post memenuhi syarat (&ge;10 komentar) untuk uji Spearman &amp; Kruskal-Wallis.
                </p>
                <Link
                  href="/explorer/"
                  className="inline-block font-medium text-[var(--accent-solid)] underline decoration-[var(--accent-solid)]/40 underline-offset-4 hover:decoration-[var(--accent-solid)] pt-0.5"
                >
                  Telusuri 2.987 post
                </Link>
              </div>
            </Card>

            <Card className="p-5 flex flex-col justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-medium uppercase tracking-[0.05em] text-[var(--text-muted)]">
                  Model Terbaik · LinearSVC
                </p>
                <p className="font-editorial text-3xl font-semibold tabular-nums text-[var(--text-primary)]">
                  {fmtPct(metadata.ringkasan.svm_akurasi_mean * 100, 2)}
                </p>
                <p className="font-mono text-xs tabular-nums text-[var(--text-secondary)]">
                  F1-Makro {fmtDec(metadata.ringkasan.svm_f1makro_mean, 4)} · AUC{" "}
                  {fmtDec(metadata.ringkasan.svm_auc_mean, 4)}
                </p>
              </div>
              <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-secondary)]">
                <p className="tabular-nums">
                  Rata-rata 3 seed (42, 123, 2026) pada{" "}
                  <strong className="font-semibold text-[var(--text-primary)]">
                    {fmtInt(metadata.ringkasan.n_data_model)}
                  </strong>{" "}
                  komentar unik (51.319 fitur TF-IDF).
                </p>
                <Link
                  href="/model/"
                  className="inline-block font-medium text-[var(--accent-solid)] underline decoration-[var(--accent-solid)]/40 underline-offset-4 hover:decoration-[var(--accent-solid)] pt-0.5"
                >
                  Buka evaluasi model
                </Link>
              </div>
            </Card>

            <Card className="p-5 flex flex-col justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-medium uppercase tracking-[0.05em] text-[var(--text-muted)]">
                  Validasi Manual (n=300)
                </p>
                <p className="font-editorial text-3xl font-semibold tabular-nums text-[var(--text-primary)]">
                  {fmtPct(validasiData.akurasi_vader_vs_manual_3kelas * 100, 1)}
                </p>
                <p className="font-mono text-xs tabular-nums text-[var(--text-secondary)]">
                  Cohen&apos;s &kappa; = {fmtDec(validasiData.kappa_vader_vs_manual_3kelas, 3)}
                </p>
              </div>
              <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-secondary)]">
                <p className="tabular-nums">
                  Estimasi populasi manusia: positif{" "}
                  <strong className="font-semibold text-[var(--text-primary)]">
                    {fmtPct(validasiData.estimasi_populasi_manual.positif * 100, 1)}
                  </strong>{" "}
                  (VADER cenderung over-positif pada teks teknis).
                </p>
                <Link
                  href="/explorer/#validasi-manual"
                  className="inline-block font-medium text-[var(--accent-solid)] underline decoration-[var(--accent-solid)]/40 underline-offset-4 hover:decoration-[var(--accent-solid)] pt-0.5"
                >
                  Lihat matriks 300 sampel
                </Link>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* Section 2: Data Cleaning Audit Funnel + Yearly Post Distribution */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Audit Funnel Bronze -> Silver (7/12) */}
        <Card className="lg:col-span-7 p-5 sm:p-6">
          <FigureHeader
            code="Fig. 1.1"
            title="Audit Pembersihan Data: Lapisan Bronze ke Silver"
            subtitle="Setiap tahap penyaringan dicatat secara deterministik untuk menjaga kualitas teks komentar tanpa menghapus kata negasi."
          />

          <div className="space-y-3">
            {auditData.map((step, index) => {
              const widthPct = Math.max((step.sisa_baris / rawMax) * 100, 6);
              const isFinal = index === auditData.length - 1;
              return (
                <div key={step.langkah} className="space-y-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs sm:text-sm">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)] w-4">
                        {index + 1}.
                      </span>
                      <span
                        className={
                          isFinal
                            ? "font-semibold text-[var(--text-primary)]"
                            : "font-medium text-[var(--text-secondary)]"
                        }
                      >
                        {step.langkah}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
                      {step.dibuang > 0 ? (
                        <span className="text-[var(--sentiment-neg-text)]">
                          -{fmtInt(step.dibuang)}
                        </span>
                      ) : (
                        <span className="text-[var(--text-muted)]">0 dibuang</span>
                      )}
                      <span className="font-semibold text-[var(--text-primary)] min-w-[4.5rem] text-end">
                        {fmtInt(step.sisa_baris)}
                      </span>
                    </div>
                  </div>
                  <div className="h-2.5 w-full rounded bg-[var(--bg-subtle)] overflow-hidden">
                    <div
                      className="h-full rounded transition-[width] duration-200"
                      style={{
                        width: `${widthPct}%`,
                        backgroundColor: isFinal
                          ? "var(--accent-solid)"
                          : "var(--border-strong)",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Audit Prompt 1 Evidence Box */}
          <div className="mt-6 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/75 p-4 space-y-2.5 text-xs leading-[1.55] text-[var(--text-secondary)]">
            <div className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
              <FileWarning className="h-4 w-4 text-[var(--warn-solid)] shrink-0" aria-hidden="true" />
              <span>Temuan Audit Sumber Data (Prompt 1)</span>
            </div>
            <p className="text-pretty">
              <strong className="text-[var(--text-primary)]">1. Penolakan berkas preprocessed (177,47 MB):</strong>{" "}
              Kemunculan kata negasi <code className="font-mono">not</code> menyusut dari{" "}
              <strong className="font-mono tabular-nums text-[var(--text-primary)]">
                {fmtPct(metadata.audit_preprocessed.komentar_asli_not_pct, 2)}
              </strong>{" "}
              pada komentar asli menjadi{" "}
              <strong className="font-mono tabular-nums text-[var(--text-primary)]">
                {fmtPct(metadata.audit_preprocessed.kolom_comment_preprocessed_not_pct, 2)}
              </strong>{" "}
              (<code className="font-mono">comment</code>) dan{" "}
              <strong className="font-mono tabular-nums text-[var(--sentiment-neg-text)]">
                {fmtPct(metadata.audit_preprocessed.kolom_comment_preprocessed_clean_not_pct, 2)}
              </strong>{" "}
              (<code className="font-mono">comment_preprocessed</code>), sehingga pembersihan dilakukan langsung dari data mentah.
            </p>
            <p className="text-pretty">
              <strong className="text-[var(--text-primary)]">2. Klarifikasi selisih parser CSV:</strong>{" "}
              {metadata.audit_preprocessed.catatan_parser_cr} Jumlah baris dengan{" "}
              <code className="font-mono">post_id</code> valid identik{" "}
              <strong className="font-mono tabular-nums text-[var(--text-primary)]">223.168</strong>{" "}
              di kedua parser.
            </p>
          </div>
        </Card>

        {/* Post Distribution per Year (5/12) */}
        <Card className="lg:col-span-5 p-5 sm:p-6">
          <FigureHeader
            code="Fig. 1.2"
            title="Distribusi Unggahan Teratas per Tahun"
            subtitle={`Komposisi ${fmtInt(summary.nPost)} post teratas menurut tahun publikasi (${yearMin}-${yearMax}).`}
          />
          {filteredPosts.length > 0 ? (
            <>
              <PostDistributionChart
                data={filteredPosts}
                activeSubreddits={subreddits}
              />
              <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-secondary)]">
                {subreddits.map((sub) => (
                  <span key={sub} className="inline-flex items-center gap-1.5">
                    <span
                      className="h-2.5 w-2.5 rounded-[2px]"
                      style={{ backgroundColor: SUBREDDIT_META[sub].colorVar }}
                      aria-hidden="true"
                    />
                    <span>{SUBREDDIT_META[sub].label}</span>
                  </span>
                ))}
              </div>
            </>
          ) : (
            <EmptyState
              title="Tidak ada unggahan pada rentang filter ini"
              description={`Rentang tahun ${yearMin}-${yearMax} tidak memuat unggahan untuk subreddit yang dipilih.`}
              actionLabel="Reset filter global"
              onAction={resetFilters}
            />
          )}
        </Card>
      </section>

      {/* Section 3: Subreddit Comparison Table */}
      <section>
        <Card className="p-5 sm:p-6">
          <FigureHeader
            code="Tab. 1.1"
            title="Perbandingan Tiga Komunitas Subreddit AI"
            subtitle={
              isDefault
                ? "Ringkasan penuh lapisan silver (201.496 komentar) beserta evaluasi LinearSVC per subreddit pada data uji seed 42."
                : `Agregasi dinamis untuk rentang ${yearMin}-${yearMax}. Kolom Akurasi & F1 SVM selalu merujuk data uji korpus penuh seed 42.`
            }
          />

          <div className="overflow-x-auto -mx-5 sm:mx-0">
            <div className="inline-block min-w-full align-middle px-5 sm:px-0">
              <table className="w-full border-collapse text-sm text-start">
                <thead>
                  <tr className="border-b border-[var(--border-strong)]/40 text-xs font-semibold uppercase tracking-[0.04em] text-[var(--text-muted)]">
                    <th scope="col" className="py-3 pe-4 text-start">
                      Subreddit &amp; Fokus
                    </th>
                    <th scope="col" className="py-3 px-3 text-end">
                      Post
                    </th>
                    <th scope="col" className="py-3 px-3 text-end">
                      Komentar Silver
                    </th>
                    <th scope="col" className="py-3 px-3 text-end">
                      Positif
                    </th>
                    <th scope="col" className="py-3 px-3 text-end">
                      Netral
                    </th>
                    <th scope="col" className="py-3 px-3 text-end">
                      Negatif
                    </th>
                    <th scope="col" className="py-3 px-3 text-start min-w-[130px]">
                      Komposisi VADER
                    </th>
                    <th scope="col" className="py-3 ps-3 text-end">
                      SVM Akurasi / F1
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {subredditRows.map((row) => {
                    const meta = SUBREDDIT_META[row.sub as SubredditKey];
                    return (
                      <tr
                        key={row.sub}
                        className="hover:bg-[var(--bg-subtle)]/60 transition-colors duration-150"
                      >
                        <td className="py-3.5 pe-4">
                          <div className="flex items-start gap-2.5">
                            <span
                              aria-hidden="true"
                              className="mt-1.5 h-2.5 w-2.5 rounded-[2px] shrink-0"
                              style={{ backgroundColor: meta.colorVar }}
                            />
                            <div>
                              <p className="font-semibold text-[var(--text-primary)]">
                                {meta.label}
                              </p>
                              <p className="text-xs text-[var(--text-muted)]">
                                {meta.focus}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-end font-mono tabular-nums">
                          {fmtInt(row.posts)}
                        </td>
                        <td className="py-3.5 px-3 text-end font-mono font-medium tabular-nums">
                          {fmtInt(row.comments)}
                        </td>
                        <td className="py-3.5 px-3 text-end font-mono tabular-nums text-[var(--sentiment-pos-text)]">
                          {fmtPct(row.pctPos, 2)}
                        </td>
                        <td className="py-3.5 px-3 text-end font-mono tabular-nums text-[var(--text-secondary)]">
                          {fmtPct(row.pctNeu, 2)}
                        </td>
                        <td className="py-3.5 px-3 text-end font-mono tabular-nums text-[var(--sentiment-neg-text)]">
                          {fmtPct(row.pctNeg, 2)}
                        </td>
                        <td className="py-3.5 px-3">
                          <div
                            className="flex h-2.5 w-full overflow-hidden rounded bg-[var(--bg-subtle)]"
                            aria-hidden="true"
                          >
                            <div
                              style={{
                                width: `${row.pctPos}%`,
                                backgroundColor: "var(--sentiment-pos)",
                              }}
                            />
                            <div
                              style={{
                                width: `${row.pctNeu}%`,
                                backgroundColor: "var(--sentiment-neu)",
                              }}
                            />
                            <div
                              style={{
                                width: `${row.pctNeg}%`,
                                backgroundColor: "var(--sentiment-neg)",
                              }}
                            />
                          </div>
                        </td>
                        <td className="py-3.5 ps-3 text-end font-mono tabular-nums text-xs">
                          <span className="font-semibold text-[var(--text-primary)]">
                            {row.svmAcc ? fmtPct(row.svmAcc, 2) : "–"}
                          </span>
                          <span className="text-[var(--text-muted)]">
                            {" "}
                            / {row.svmF1 ? fmtDec(row.svmF1, 4) : "–"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-[var(--border-strong)]/40 bg-[var(--bg-subtle)]/55 font-semibold">
                    <td className="py-3 pe-4">
                      Total ({isDefault ? "Korpus Penuh" : "Filter Aktif"})
                    </td>
                    <td className="py-3 px-3 text-end font-mono tabular-nums">
                      {fmtInt(summary.nPost)}
                    </td>
                    <td className="py-3 px-3 text-end font-mono tabular-nums">
                      {fmtInt(summary.nComments)}
                    </td>
                    <td className="py-3 px-3 text-end font-mono tabular-nums">
                      {fmtPct(summary.pctPos, 2)}
                    </td>
                    <td className="py-3 px-3 text-end font-mono tabular-nums">
                      {fmtPct(summary.pctNeu, 2)}
                    </td>
                    <td className="py-3 px-3 text-end font-mono tabular-nums">
                      {fmtPct(summary.pctNeg, 2)}
                    </td>
                    <td className="py-3 px-3 text-xs font-normal text-[var(--text-muted)]">
                      Ambang VADER &plusmn;0,05
                    </td>
                    <td className="py-3 ps-3 text-end font-mono tabular-nums text-xs">
                      84,68% / 0,8028
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </Card>
      </section>

      {/* Section 4: Infrastructure & Reproducibility Provenance Strip */}
      <section aria-label="Reproduktibilitas dan infrastruktur">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="p-5 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.05em] text-[var(--text-muted)]">
              <Server className="h-4 w-4 text-[var(--accent-solid)]" aria-hidden="true" />
              <span>Lingkungan Spark</span>
            </div>
            <p className="text-sm font-medium text-[var(--text-primary)]">
              Apache Spark {metadata.lingkungan.pyspark} · OpenJDK 21 · {metadata.lingkungan.inti_logis} inti logis
            </p>
            <p className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
              Ingest bronze {fmtDec(metadata.ringkasan.waktu_ingest_s, 1)} dtk · VADER+silver{" "}
              {fmtDec(metadata.ringkasan.waktu_vader_tulis_silver_s, 1)} dtk
            </p>
          </Card>

          <Card className="p-5 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.05em] text-[var(--text-muted)]">
              <Database className="h-4 w-4 text-[var(--verified-solid)]" aria-hidden="true" />
              <span>Verifikasi MongoDB {metadata.mongodb.versi}</span>
            </div>
            <p className="text-sm font-medium text-[var(--text-primary)] tabular-nums">
              Database <code className="font-mono">{metadata.mongodb.database}</code> ·{" "}
              {fmtInt(metadata.mongodb.dokumen_posts)} dokumen post
            </p>
            <p className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
              {fmtInt(metadata.mongodb.komentar_tersimpan)} komentar ({fmtDec(metadata.mongodb.ukuran_data_MB, 1)} MB) · cocok Spark:{" "}
              {metadata.mongodb.cocok_dengan_spark ? "Ya" : "Tidak"}
            </p>
          </Card>

          <Card className="p-5 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.05em] text-[var(--text-muted)]">
              <CheckCircle2 className="h-4 w-4 text-[var(--series-ml)]" aria-hidden="true" />
              <span>Kelompok 6 · Kelas A1 (IPB)</span>
            </div>
            <ul className="space-y-0.5 text-xs text-[var(--text-secondary)]">
              {metadata.kelompok.anggota.map((m) => (
                <li key={m.nim} className="flex items-center justify-between gap-2">
                  <span>{m.nama}</span>
                  <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                    {m.nim}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </section>
    </div>
  );
}
