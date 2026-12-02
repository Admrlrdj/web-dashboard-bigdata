"use client";

import * as React from "react";
import ringkasanModelRaw from "@/data/ringkasan_model.json";
import ringkasanSeedRaw from "@/data/ringkasan_seed.json";
import tuningRaw from "@/data/tuning.json";
import cmSvmRaw from "@/data/confusion_matrix_svm.json";
import laporanKelasRaw from "@/data/laporan_per_kelas_svm.json";
import galatVaderRaw from "@/data/galat_vs_kekuatan_vader.json";
import bobotSvmRaw from "@/data/istilah_bobot_svm.json";
import throughputRaw from "@/data/throughput.json";
import skalabilitasRaw from "@/data/skalabilitas.json";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FigureHeader } from "@/components/ui/figure-header";
import {
  ErrorVsCompoundChart,
  ModelMetricCompareChart,
  ScalabilityCurveChart,
  SvmWeightsChart,
  ThroughputChart,
  type ModelMetricKey,
} from "@/components/charts/model-charts";
import { fmtDec, fmtInt, fmtPct, SUBREDDIT_META } from "@/lib/format";
import type {
  BobotSvmRow,
  ConfusionMatrixSvmData,
  GalatVaderRow,
  LaporanKelasRow,
  RingkasanModelRow,
  RingkasanSeedRow,
  SkalabilitasData,
  ThroughputRow,
  TuningRow,
} from "@/lib/types";

const modelData = ringkasanModelRaw as RingkasanModelRow[];
const seedData = ringkasanSeedRaw as RingkasanSeedRow[];
const tuningData = tuningRaw as TuningRow[];
const cmData = cmSvmRaw as ConfusionMatrixSvmData;
const laporanKelas = laporanKelasRaw as LaporanKelasRow[];
const galatData = galatVaderRaw as GalatVaderRow[];
const bobotData = bobotSvmRaw as BobotSvmRow[];
const throughputData = throughputRaw as ThroughputRow[];
const skalabilitasData = skalabilitasRaw as SkalabilitasData;

type CmCellKey = "tn" | "fp" | "fn" | "tp";
type NgramFilter = "all" | "unigram" | "bigram";

const CM_CELL_DESCRIPTIONS: Record<
  CmCellKey,
  { title: string; meaning: string; zone: "boundary" | "strong" }
> = {
  tn: {
    title: "True Negative (TN)",
    meaning:
      "Komentar VADER negatif yang diprediksi tepat negatif oleh LinearSVC (umumnya berada pada |compound| polar kuat).",
    zone: "strong",
  },
  fp: {
    title: "False Positive (FP)",
    meaning:
      "Komentar VADER negatif yang salah diprediksi positif. Terkonsentrasi kuat pada ambang |compound| (0,049-0,25] dengan galat 35,28%.",
    zone: "boundary",
  },
  fn: {
    title: "False Negative (FN)",
    meaning:
      "Komentar VADER positif yang diprediksi negatif akibat bobot kelas seimbang (negatif 1,875×) pada skor lemah dekat ambang.",
    zone: "boundary",
  },
  tp: {
    title: "True Positive (TP)",
    meaning:
      "Komentar VADER positif yang diprediksi tepat positif oleh LinearSVC (galat turun ke 4,76% pada |compound| > 0,75).",
    zone: "strong",
  },
};

export function ModelView() {
  const [metricTab, setMetricTab] = React.useState<ModelMetricKey>("akurasi");
  const [seedPanelTab, setSeedPanelTab] = React.useState<"seeds" | "tuning">(
    "seeds"
  );
  const [cmDisplay, setCmDisplay] = React.useState<"count" | "pct">("count");
  const [selectedCmCell, setSelectedCmCell] = React.useState<CmCellKey>("tp");
  const [ngramFilter, setNgramFilter] = React.useState<NgramFilter>("all");
  const [scaleMode, setScaleMode] = React.useState<"speedup" | "mean">(
    "speedup"
  );

  const [tn, fp] = cmData.matrix[0];
  const [fn, tp] = cmData.matrix[1];
  const negTotal = tn + fp;
  const posTotal = fn + tp;
  const grandTotal = negTotal + posTotal;

  const cmCells: {
    key: CmCellKey;
    actual: string;
    pred: string;
    count: number;
    rowPct: number;
    isCorrect: boolean;
  }[] = [
    {
      key: "tn",
      actual: "Aktual Negatif",
      pred: "Prediksi Negatif",
      count: tn,
      rowPct: (tn / negTotal) * 100,
      isCorrect: true,
    },
    {
      key: "fp",
      actual: "Aktual Negatif",
      pred: "Prediksi Positif",
      count: fp,
      rowPct: (fp / negTotal) * 100,
      isCorrect: false,
    },
    {
      key: "fn",
      actual: "Aktual Positif",
      pred: "Prediksi Negatif",
      count: fn,
      rowPct: (fn / posTotal) * 100,
      isCorrect: false,
    },
    {
      key: "tp",
      actual: "Aktual Positif",
      pred: "Prediksi Positif",
      count: tp,
      rowPct: (tp / posTotal) * 100,
      isCorrect: true,
    },
  ];

  const activeCell = cmCells.find((c) => c.key === selectedCmCell)!;
  const activeDesc = CM_CELL_DESCRIPTIONS[selectedCmCell];

  const filteredWeights = React.useMemo(() => {
    if (ngramFilter === "unigram") {
      return bobotData.filter((b) => !b.istilah.includes(" "));
    }
    if (ngramFilter === "bigram") {
      return bobotData.filter((b) => b.istilah.includes(" "));
    }
    return bobotData;
  }, [ngramFilter]);

  return (
    <div className="space-y-3.5">
      {/* Compact Command Header */}
      <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-lg sm:text-xl font-bold tracking-[-0.02em] text-[var(--text-primary)] leading-tight">
            Evaluasi Model MLlib &amp; Skalabilitas Apache Spark
          </h1>
          <p className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
            159.891 KOMENTAR UNIK · 51.319 FITUR TF-IDF · SPLIT 80:20 PER POST · 3 SEED (42, 123, 2026)
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <Badge tone="accent">BEST: LINEARSVC 84,67%</Badge>
          <Badge tone="verified">JVM 76.211 /DTK</Badge>
        </div>
      </div>

      {/* Section 1: 3-Seed Model Comparison with Interactive Metric Switcher */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-3.5 items-start">
        <Card className="xl:col-span-7 p-3.5 sm:p-4 space-y-3">
          <FigureHeader
            code="ML_01"
            title="Perbandingan 3 Model Spark MLlib (Rata-rata ± SD, 3 Seed)"
            subtitle="Pilih metrik untuk membandingkan LinearSVC, Logistic Regression, dan Naive Bayes."
            actions={
              <div
                className="inline-flex flex-wrap rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5"
                role="tablist"
                aria-label="Pilih metrik komparasi 3 model"
              >
                {(
                  [
                    { id: "akurasi", label: "Akurasi" },
                    { id: "f1_makro", label: "F1-Makro" },
                    { id: "auc", label: "AUC" },
                    { id: "waktu", label: "Waktu Latih" },
                  ] as { id: ModelMetricKey; label: string }[]
                ).map((t) => {
                  const active = metricTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setMetricTab(t.id)}
                      className={
                        active
                          ? "rounded bg-[var(--accent-solid)] px-2 min-h-7 text-[11px] font-semibold text-[var(--accent-fg)]"
                          : "rounded px-2 min-h-7 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
            }
          />

          <ModelMetricCompareChart data={modelData} metric={metricTab} />

          <div className="overflow-x-auto -mx-3.5 sm:mx-0 border-t border-[var(--border-subtle)] pt-2.5">
            <div className="inline-block min-w-full align-middle px-3.5 sm:px-0">
              <table className="w-full border-collapse text-xs text-start">
                <thead>
                  <tr className="border-b border-[var(--border-strong)]/40 font-mono text-[10px] font-semibold uppercase tracking-[0.04em] text-[var(--text-muted)]">
                    <th scope="col" className="py-2 pe-2 text-start">
                      Model
                    </th>
                    <th scope="col" className="py-2 px-2 text-end">
                      Akurasi
                    </th>
                    <th scope="col" className="py-2 px-2 text-end">
                      F1-Makro
                    </th>
                    <th scope="col" className="py-2 px-2 text-end">
                      F1 Neg / Pos
                    </th>
                    <th scope="col" className="py-2 px-2 text-end">
                      AUC
                    </th>
                    <th scope="col" className="py-2 ps-2 text-end">
                      Latih
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {modelData.map((m, idx) => (
                    <tr
                      key={m.model}
                      className={
                        idx === 0
                          ? "bg-[var(--accent-soft)]/50 font-medium"
                          : "hover:bg-[var(--bg-subtle)]/70"
                      }
                    >
                      <td className="py-2 pe-2 whitespace-nowrap">
                        <span className="font-semibold text-[var(--text-primary)]">
                          {m.model}
                        </span>
                      </td>
                      <td className="py-2 px-2 text-end font-mono tabular-nums whitespace-nowrap">
                        <span className="font-semibold">
                          {fmtPct(m.akurasi_mean * 100, 2)}
                        </span>{" "}
                        <span className="text-[10px] text-[var(--text-muted)]">
                          ±{fmtDec(m.akurasi_std * 100, 2)}
                        </span>
                      </td>
                      <td className="py-2 px-2 text-end font-mono tabular-nums whitespace-nowrap font-semibold">
                        {fmtDec(m.f1_makro_mean, 4)}
                      </td>
                      <td className="py-2 px-2 text-end font-mono tabular-nums whitespace-nowrap text-[11px]">
                        {fmtDec(m.f1_neg_mean, 4)} / {fmtDec(m.f1_pos_mean, 4)}
                      </td>
                      <td className="py-2 px-2 text-end font-mono tabular-nums">
                        {fmtDec(m.auc_mean, 4)}
                      </td>
                      <td className="py-2 ps-2 text-end font-mono tabular-nums">
                        {fmtDec(m.waktu_latih_s_mean, 2)}s
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Card>

        {/* Per-Seed & Tuning Switcher (5 cols) */}
        <Card className="xl:col-span-5 p-3.5 sm:p-4">
          <FigureHeader
            code="ML_02"
            title={
              seedPanelTab === "seeds"
                ? "Stabilitas 3 Seed (42, 123, 2026)"
                : "Tuning Hyperparameter (Seed 42)"
            }
            subtitle={
              seedPanelTab === "seeds"
                ? "SD F1-Makro LinearSVC hanya 0,0006 lintas 3 acak unggahan."
                : "Validasi 80:20 memilih regParam 0,001 untuk LinearSVC."
            }
            actions={
              <div
                className="inline-flex rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5"
                role="tablist"
                aria-label="Detail seed atau tuning"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={seedPanelTab === "seeds"}
                  onClick={() => setSeedPanelTab("seeds")}
                  className={
                    seedPanelTab === "seeds"
                      ? "rounded bg-[var(--bg-surface)] px-2 min-h-7 text-[11px] font-semibold text-[var(--text-primary)] border border-[var(--border-subtle)]"
                      : "rounded px-2 min-h-7 text-[11px] font-medium text-[var(--text-secondary)]"
                  }
                >
                  Per Seed
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={seedPanelTab === "tuning"}
                  onClick={() => setSeedPanelTab("tuning")}
                  className={
                    seedPanelTab === "tuning"
                      ? "rounded bg-[var(--bg-surface)] px-2 min-h-7 text-[11px] font-semibold text-[var(--text-primary)] border border-[var(--border-subtle)]"
                      : "rounded px-2 min-h-7 text-[11px] font-medium text-[var(--text-secondary)]"
                  }
                >
                  Tuning
                </button>
              </div>
            }
          />

          <div className="overflow-x-auto -mx-3.5 sm:mx-0">
            <div className="inline-block min-w-full align-middle px-3.5 sm:px-0">
              {seedPanelTab === "seeds" ? (
                <table className="w-full border-collapse text-xs text-start">
                  <thead>
                    <tr className="border-b border-[var(--border-strong)]/40 font-mono text-[10px] font-semibold uppercase text-[var(--text-muted)]">
                      <th scope="col" className="py-1.5 pe-2 text-start">
                        Seed
                      </th>
                      <th scope="col" className="py-1.5 px-2 text-start">
                        Model
                      </th>
                      <th scope="col" className="py-1.5 px-2 text-end">
                        Akurasi
                      </th>
                      <th scope="col" className="py-1.5 ps-2 text-end">
                        F1-Makro
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {seedData.map((row) => (
                      <tr key={`${row.seed}-${row.model}`}>
                        <td className="py-1.5 pe-2 font-mono tabular-nums text-[var(--text-muted)]">
                          {row.seed}
                        </td>
                        <td className="py-1.5 px-2 font-medium text-[var(--text-primary)]">
                          {row.model}
                        </td>
                        <td className="py-1.5 px-2 text-end font-mono tabular-nums">
                          {fmtPct(row.akurasi * 100, 2)}
                        </td>
                        <td className="py-1.5 ps-2 text-end font-mono tabular-nums font-semibold">
                          {fmtDec(row.f1_makro, 4)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <table className="w-full border-collapse text-xs text-start">
                  <thead>
                    <tr className="border-b border-[var(--border-strong)]/40 font-mono text-[10px] font-semibold uppercase text-[var(--text-muted)]">
                      <th scope="col" className="py-1.5 pe-2 text-start">
                        Model
                      </th>
                      <th scope="col" className="py-1.5 px-2 text-start">
                        Param
                      </th>
                      <th scope="col" className="py-1.5 px-2 text-end">
                        Nilai
                      </th>
                      <th scope="col" className="py-1.5 ps-2 text-end">
                        F1 Val
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {tuningData.map((row) => {
                      const isBest =
                        (row.model.startsWith("SVM") && row.nilai === 0.001) ||
                        (row.model.startsWith("Logistic") && row.nilai === 0.01) ||
                        (row.model.startsWith("Naive") && row.nilai === 1.0);
                      return (
                        <tr
                          key={`${row.model}-${row.nilai}`}
                          className={isBest ? "bg-[var(--accent-soft)]/50" : undefined}
                        >
                          <td className="py-1.5 pe-2 font-medium text-[var(--text-primary)]">
                            {row.model}
                          </td>
                          <td className="py-1.5 px-2 font-mono text-[var(--text-muted)]">
                            {row.parameter}
                          </td>
                          <td className="py-1.5 px-2 text-end font-mono tabular-nums">
                            {row.nilai}
                          </td>
                          <td className="py-1.5 ps-2 text-end font-mono tabular-nums font-semibold">
                            {fmtDec(row.f1_validasi, 4)}
                            {isBest ? " *" : ""}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </Card>
      </section>

      {/* Section 2: Interactive Confusion Matrix linked with Error vs |compound| */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
        <Card className="lg:col-span-7 p-3.5 sm:p-4">
          <FigureHeader
            code="ML_03"
            title="Confusion Matrix Interaktif LinearSVC (Seed 42 · n=30.616)"
            subtitle="Klik sel (TP/TN/FP/FN) untuk menyorot zona galat terkait pada grafik |compound| di samping."
            actions={
              <div
                className="inline-flex rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5"
                role="group"
                aria-label="Mode tampilan confusion matrix"
              >
                <button
                  type="button"
                  aria-pressed={cmDisplay === "count"}
                  onClick={() => setCmDisplay("count")}
                  className={
                    cmDisplay === "count"
                      ? "rounded bg-[var(--bg-surface)] px-2 min-h-7 text-[11px] font-semibold text-[var(--text-primary)] border border-[var(--border-subtle)]"
                      : "rounded px-2 min-h-7 text-[11px] font-medium text-[var(--text-secondary)]"
                  }
                >
                  Jumlah
                </button>
                <button
                  type="button"
                  aria-pressed={cmDisplay === "pct"}
                  onClick={() => setCmDisplay("pct")}
                  className={
                    cmDisplay === "pct"
                      ? "rounded bg-[var(--bg-surface)] px-2 min-h-7 text-[11px] font-semibold text-[var(--text-primary)] border border-[var(--border-subtle)]"
                      : "rounded px-2 min-h-7 text-[11px] font-medium text-[var(--text-secondary)]"
                  }
                >
                  % Baris
                </button>
              </div>
            }
          />

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
            <div className="md:col-span-7 space-y-1.5 min-w-0">
              <div className="grid grid-cols-[60px_minmax(0,1fr)_minmax(0,1fr)] sm:grid-cols-[84px_minmax(0,1fr)_minmax(0,1fr)] gap-1.5 font-mono text-[10px] text-center text-[var(--text-muted)]">
                <div />
                <div>PRED NEG</div>
                <div>PRED POS</div>
              </div>

              <div className="grid grid-cols-[60px_minmax(0,1fr)_minmax(0,1fr)] sm:grid-cols-[84px_minmax(0,1fr)_minmax(0,1fr)] gap-1.5 items-stretch">
                <div className="flex items-center justify-end pe-1 font-mono text-[10px] text-[var(--text-muted)] text-end leading-tight">
                  AKT NEG
                </div>
                {cmCells.slice(0, 2).map((cell) => {
                  const selected = selectedCmCell === cell.key;
                  return (
                    <button
                      key={cell.key}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setSelectedCmCell(cell.key)}
                      className={`min-w-0 rounded-md border p-2.5 sm:p-3 text-start transition-[background-color,border-color,transform] duration-150 enabled:active:motion-safe:scale-[0.98] ${
                        cell.isCorrect
                          ? "bg-[var(--sentiment-pos-soft)] text-[var(--sentiment-pos-text)]"
                          : "bg-[var(--sentiment-neg-soft)] text-[var(--sentiment-neg-text)]"
                      } ${
                        selected
                          ? "border-2 border-[var(--accent-solid)]"
                          : "border-[var(--border-subtle)]"
                      }`}
                    >
                      <span className="block font-mono text-[10px] uppercase opacity-80">
                        {cell.key.toUpperCase()}
                      </span>
                      <span className="block font-mono text-lg sm:text-xl font-bold tabular-nums mt-0.5">
                        {cmDisplay === "count"
                          ? fmtInt(cell.count)
                          : fmtPct(cell.rowPct, 2)}
                      </span>
                      <span className="block font-mono text-[10px] tabular-nums opacity-80 truncate">
                        {cmDisplay === "count"
                          ? `${fmtPct(cell.rowPct, 1)} baris`
                          : `${fmtInt(cell.count)} kom`}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-[60px_minmax(0,1fr)_minmax(0,1fr)] sm:grid-cols-[84px_minmax(0,1fr)_minmax(0,1fr)] gap-1.5 items-stretch">
                <div className="flex items-center justify-end pe-1 font-mono text-[10px] text-[var(--text-muted)] text-end leading-tight">
                  AKT POS
                </div>
                {cmCells.slice(2, 4).map((cell) => {
                  const selected = selectedCmCell === cell.key;
                  return (
                    <button
                      key={cell.key}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setSelectedCmCell(cell.key)}
                      className={`min-w-0 rounded-md border p-2.5 sm:p-3 text-start transition-[background-color,border-color,transform] duration-150 enabled:active:motion-safe:scale-[0.98] ${
                        cell.isCorrect
                          ? "bg-[var(--sentiment-pos-soft)] text-[var(--sentiment-pos-text)]"
                          : "bg-[var(--sentiment-neg-soft)] text-[var(--sentiment-neg-text)]"
                      } ${
                        selected
                          ? "border-2 border-[var(--accent-solid)]"
                          : "border-[var(--border-subtle)]"
                      }`}
                    >
                      <span className="block font-mono text-[10px] uppercase opacity-80">
                        {cell.key.toUpperCase()}
                      </span>
                      <span className="block font-mono text-lg sm:text-xl font-bold tabular-nums mt-0.5">
                        {cmDisplay === "count"
                          ? fmtInt(cell.count)
                          : fmtPct(cell.rowPct, 2)}
                      </span>
                      <span className="block font-mono text-[10px] tabular-nums opacity-80 truncate">
                        {cmDisplay === "count"
                          ? `${fmtPct(cell.rowPct, 1)} baris`
                          : `${fmtInt(cell.count)} kom`}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div
                role="status"
                aria-live="polite"
                className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5 text-[11px] space-y-0.5 mt-2"
              >
                <p className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                  {activeDesc.title}: {fmtInt(activeCell.count)} ({fmtPct(activeCell.rowPct, 2)})
                </p>
                <p className="text-[var(--text-secondary)]">
                  {activeDesc.meaning}
                </p>
              </div>
            </div>

            <div className="md:col-span-5 space-y-3">
              <div>
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.05em] text-[var(--text-muted)] mb-1.5">
                  Per Kelas (n={fmtInt(grandTotal)})
                </p>
                <table className="w-full border-collapse text-[11px]">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] font-mono text-[10px] text-[var(--text-muted)]">
                      <th scope="col" className="py-1 text-start">Kelas</th>
                      <th scope="col" className="py-1 text-end">Prec</th>
                      <th scope="col" className="py-1 text-end">Rec</th>
                      <th scope="col" className="py-1 text-end">F1</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)] font-mono tabular-nums">
                    {laporanKelas
                      .filter((r) =>
                        ["Negatif", "Positif", "macro avg"].includes(r.kelas)
                      )
                      .map((r) => (
                        <tr key={r.kelas}>
                          <td className="py-1.5 font-sans font-medium text-[var(--text-primary)]">
                            {r.kelas === "macro avg" ? "Macro" : r.kelas}
                          </td>
                          <td className="py-1.5 text-end">{fmtDec(r.precision, 4)}</td>
                          <td className="py-1.5 text-end">{fmtDec(r.recall, 4)}</td>
                          <td className="py-1.5 text-end font-semibold">{fmtDec(r["f1-score"], 4)}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>

              <div className="space-y-1.5">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.05em] text-[var(--text-muted)]">
                  Per Subreddit
                </p>
                {cmData.per_subreddit.map((s) => (
                  <div
                    key={s.subreddit}
                    className="flex items-center justify-between gap-2 text-[11px] rounded border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/70 px-2.5 py-1.5"
                  >
                    <div className="min-w-0">
                      <p className="font-mono font-medium text-[var(--text-primary)] truncate">
                        {SUBREDDIT_META[s.subreddit].label}
                      </p>
                      <p className="font-mono text-[10px] text-[var(--text-muted)]">
                        n={fmtInt(s.n_uji)}
                      </p>
                    </div>
                    <div className="text-end font-mono tabular-nums shrink-0">
                      <p className="font-semibold text-[var(--text-primary)]">
                        {fmtPct(s.akurasi * 100, 2)}
                      </p>
                      <p className="text-[10px] text-[var(--text-muted)]">
                        F1 {fmtDec(s.f1_makro, 4)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>

        {/* Error Rate vs |compound| linked to Confusion Matrix */}
        <Card className="lg:col-span-5 p-3.5 sm:p-4">
          <FigureHeader
            code="ML_04"
            title="Tingkat Galat SVM menurut Kekuatan |compound|"
            subtitle={
              activeDesc.zone === "boundary"
                ? "Menyorot zona ambang (0,049-0,25] tempat FP/FN terbanyak terjadi (35,28%)."
                : "Menyorot zona polar kuat (0,75-1,0] dengan akurasi > 95% (galat hanya 4,76%)."
            }
            actions={
              <Badge tone={activeDesc.zone === "boundary" ? "negative" : "verified"}>
                {activeDesc.zone === "boundary" ? "ZONA AMBANG" : "POLAR KUAT"}
              </Badge>
            }
          />
          <ErrorVsCompoundChart
            data={galatData}
            highlightZone={activeDesc.zone}
          />
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-1.5 border-t border-[var(--border-subtle)] pt-2.5 font-mono text-[11px] tabular-nums">
            {galatData.map((g) => (
              <div
                key={g.rentang}
                className="flex items-center justify-between rounded border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-1"
              >
                <span className="text-[var(--text-muted)]">{g.rentang}</span>
                <span className="font-semibold text-[var(--text-primary)]">
                  {fmtPct(g.tingkat_galat_pct, 2)}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </section>

      {/* Section 3: Top TF-IDF SVM Weights with Unigram vs Bigram Toggle */}
      <section aria-label="Bobot fitur TF-IDF SVM">
        <Card className="p-3.5 sm:p-4">
          <FigureHeader
            code="ML_05"
            title="Top Bobot Fitur TF-IDF LinearSVC (Unigram & Bigram Negasi)"
            subtitle="Gunakan filter Unigram/Bigram untuk memisahkan kontribusi frasa negasi seperti 'not great', 'not good', 'don't appreciate', dan 'without worrying'."
            actions={
              <div
                className="inline-flex rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5"
                role="group"
                aria-label="Filter n-gram fitur SVM"
              >
                {(
                  [
                    { id: "all", label: "Semua (30)" },
                    { id: "unigram", label: "Unigram" },
                    { id: "bigram", label: "Bigram" },
                  ] as { id: NgramFilter; label: string }[]
                ).map((opt) => {
                  const active = ngramFilter === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setNgramFilter(opt.id)}
                      className={
                        active
                          ? "rounded bg-[var(--accent-solid)] px-2.5 min-h-7 text-[11px] font-semibold text-[var(--accent-fg)]"
                          : "rounded px-2.5 min-h-7 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            }
          />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="min-w-0">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--sentiment-neg-text)] mb-1.5">
                A. Penanda Negatif ({filteredWeights.filter((b) => b.arah === "negatif").length} fitur)
              </p>
              <SvmWeightsChart data={filteredWeights} direction="negatif" />
            </div>
            <div className="min-w-0">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--accent-text)] mb-1.5">
                B. Penanda Positif ({filteredWeights.filter((b) => b.arah === "positif").length} fitur)
              </p>
              <SvmWeightsChart data={filteredWeights} direction="positif" />
            </div>
          </div>
        </Card>
      </section>

      {/* Section 4: Throughput & Spark Scalability W1/W2 (1-12 Cores) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
        <Card className="lg:col-span-5 p-3.5 sm:p-4 space-y-3">
          <FigureHeader
            code="SPK_01"
            title="Throughput Pelabelan 201.496 Komentar"
            subtitle="TF-IDF + SVM JVM 3,2× lebih cepat dari VADER pandas UDF & 13,7× dari Python tunggal."
          />
          <ThroughputChart data={throughputData} />

          <div className="border-t border-[var(--border-subtle)] pt-2.5 space-y-1.5">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.05em] text-[var(--text-muted)]">
              Skalabilitas Fraksi Data W2 (local[12])
            </p>
            <table className="w-full border-collapse font-mono text-[11px] tabular-nums">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[10px] text-[var(--text-muted)]">
                  <th scope="col" className="py-1 text-start">Fraksi</th>
                  <th scope="col" className="py-1 text-end">Komentar</th>
                  <th scope="col" className="py-1 text-end">Waktu (dtk)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {skalabilitasData.fraksi.map((f) => (
                  <tr key={f.fraksi}>
                    <td className="py-1.5">{fmtPct(f.fraksi * 100, 0)}</td>
                    <td className="py-1.5 text-end">{fmtInt(f.n_komentar_perkiraan)}</td>
                    <td className="py-1.5 text-end font-semibold">
                      {fmtDec(f.mean, 2)} ± {fmtDec(f.std, 2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="lg:col-span-7 p-3.5 sm:p-4 space-y-3">
          <FigureHeader
            code="SPK_02"
            title="Skalabilitas Spark W1 vs W2 pada 1-12 Inti Logis"
            subtitle="W1 (VADER UDF) naik hingga 4,34× di 12 inti; W2 (TF-IDF + SVM iteratif) memuncak 1,51× di 2 inti lalu turun akibat overhead shuffle."
            actions={
              <div
                className="inline-flex rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5"
                role="group"
                aria-label="Metrik kurva skalabilitas"
              >
                <button
                  type="button"
                  aria-pressed={scaleMode === "speedup"}
                  onClick={() => setScaleMode("speedup")}
                  className={
                    scaleMode === "speedup"
                      ? "rounded bg-[var(--accent-solid)] px-2 min-h-7 text-[11px] font-semibold text-[var(--accent-fg)]"
                      : "rounded px-2 min-h-7 text-[11px] font-medium text-[var(--text-secondary)]"
                  }
                >
                  Speedup (×)
                </button>
                <button
                  type="button"
                  aria-pressed={scaleMode === "mean"}
                  onClick={() => setScaleMode("mean")}
                  className={
                    scaleMode === "mean"
                      ? "rounded bg-[var(--accent-solid)] px-2 min-h-7 text-[11px] font-semibold text-[var(--accent-fg)]"
                      : "rounded px-2 min-h-7 text-[11px] font-medium text-[var(--text-secondary)]"
                  }
                >
                  Waktu (dtk)
                </button>
              </div>
            }
          />

          <ScalabilityCurveChart data={skalabilitasData.inti} mode={scaleMode} />

          <div className="overflow-x-auto -mx-3.5 sm:mx-0 border-t border-[var(--border-subtle)] pt-2">
            <div className="inline-block min-w-full align-middle px-3.5 sm:px-0">
              <table className="w-full border-collapse font-mono text-[11px] tabular-nums">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-[10px] text-[var(--text-muted)]">
                    <th scope="col" className="py-1.5 text-start">Inti</th>
                    <th scope="col" className="py-1.5 text-end">W1 Waktu</th>
                    <th scope="col" className="py-1.5 text-end">W1 Speedup</th>
                    <th scope="col" className="py-1.5 text-end">W2 Waktu</th>
                    <th scope="col" className="py-1.5 text-end">W2 Speedup</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {[1, 2, 4, 8, 12].map((core) => {
                    const w1 = skalabilitasData.inti.find(
                      (r) => r.beban.startsWith("W1") && r.inti === core
                    )!;
                    const w2 = skalabilitasData.inti.find(
                      (r) => r.beban.startsWith("W2") && r.inti === core
                    )!;
                    return (
                      <tr key={core}>
                        <td className="py-1.5 font-semibold text-[var(--text-primary)]">
                          local[{core}]
                        </td>
                        <td className="py-1.5 text-end">{fmtDec(w1.mean, 2)}s</td>
                        <td className="py-1.5 text-end text-[var(--accent-text)] font-semibold">
                          {fmtDec(w1.speedup, 2)}× ({fmtPct(w1.efisiensi * 100, 0)})
                        </td>
                        <td className="py-1.5 text-end">{fmtDec(w2.mean, 2)}s</td>
                        <td className="py-1.5 text-end text-[var(--warn-text)] font-semibold">
                          {fmtDec(w2.speedup, 2)}× ({fmtPct(w2.efisiensi * 100, 0)})
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </Card>
      </section>
    </div>
  );
}
