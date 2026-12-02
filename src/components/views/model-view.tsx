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
  ScalabilityCurveChart,
  SvmWeightsChart,
  ThroughputChart,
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

const CM_CELL_DESCRIPTIONS: Record<
  CmCellKey,
  { title: string; meaning: string }
> = {
  tn: {
    title: "True Negative (TN)",
    meaning:
      "Komentar berlabel VADER negatif yang diprediksi tepat sebagai negatif oleh LinearSVC.",
  },
  fp: {
    title: "False Positive (FP)",
    meaning:
      "Komentar berlabel VADER negatif yang salah diklasifikasikan sebagai positif (sering bermuatan compound dekat ambang -0,05).",
  },
  fn: {
    title: "False Negative (FN)",
    meaning:
      "Komentar berlabel VADER positif yang diprediksi negatif akibat bobot kelas seimbang (bobot negatif 1,875×).",
  },
  tp: {
    title: "True Positive (TP)",
    meaning:
      "Komentar berlabel VADER positif yang diprediksi tepat sebagai positif oleh LinearSVC.",
  },
};

export function ModelView() {
  const [seedPanelTab, setSeedPanelTab] = React.useState<"seeds" | "tuning">(
    "seeds"
  );
  const [cmDisplay, setCmDisplay] = React.useState<"count" | "pct">("count");
  const [selectedCmCell, setSelectedCmCell] = React.useState<CmCellKey>("tp");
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

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="space-y-2 border-b border-[var(--border-subtle)] pb-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-1.5 max-w-3xl">
            <h1 className="font-editorial text-2xl sm:text-3xl font-semibold tracking-[-0.015em] leading-[1.2]">
              Evaluasi Klasifikasi Sentimen dan Skalabilitas Apache Spark
            </h1>
            <p className="text-sm sm:text-[15px] text-[var(--text-secondary)] text-pretty">
              Komparasi LinearSVC, Logistic Regression, dan Multinomial Naive Bayes pada 159.891 komentar positif/negatif unik (pembagian 80:20 per unggahan pada 3 seed), analisis galat, bobot TF-IDF, serta uji paralelisme 1-12 inti.
            </p>
          </div>
          <Badge tone="positive">Terbaik: LinearSVC · F1-Makro 0,8029</Badge>
        </div>
      </section>

      {/* Section 1: 3-Seed Model Comparison + Seed/Tuning Detail */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <Card className="xl:col-span-7 p-5 sm:p-6">
          <FigureHeader
            code="Tab. 4.1"
            title="Perbandingan Kinerja Tiga Model Spark MLlib (Rata-rata ± SD, 3 Seed)"
            subtitle="Evaluasi lintas seed 42, 123, dan 2026 memakai bobot kelas seimbang (negatif 1,875; positif 0,682) dan 51.319 fitur TF-IDF unigram + bigram."
          />
          <div className="overflow-x-auto -mx-5 sm:mx-0">
            <div className="inline-block min-w-full align-middle px-5 sm:px-0">
              <table className="w-full border-collapse text-xs sm:text-sm text-start">
                <thead>
                  <tr className="border-b border-[var(--border-strong)]/40 text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--text-muted)]">
                    <th scope="col" className="py-2.5 pe-3 text-start">
                      Model
                    </th>
                    <th scope="col" className="py-2.5 px-2 text-end">
                      Akurasi
                    </th>
                    <th scope="col" className="py-2.5 px-2 text-end">
                      F1-Makro
                    </th>
                    <th scope="col" className="py-2.5 px-2 text-end">
                      F1 Neg / Pos
                    </th>
                    <th scope="col" className="py-2.5 px-2 text-end">
                      ROC-AUC
                    </th>
                    <th scope="col" className="py-2.5 ps-2 text-end">
                      Latih (dtk)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {modelData.map((m, idx) => (
                    <tr
                      key={m.model}
                      className={
                        idx === 0
                          ? "bg-[var(--accent-soft)]/55 font-medium"
                          : "hover:bg-[var(--bg-subtle)]/60 transition-colors duration-150"
                      }
                    >
                      <td className="py-3 pe-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[var(--text-primary)]">
                            {m.model}
                          </span>
                          {idx === 0 ? (
                            <Badge tone="positive">Terbaik</Badge>
                          ) : null}
                        </div>
                      </td>
                      <td className="py-3 px-2 text-end font-mono tabular-nums whitespace-nowrap">
                        <span className="font-semibold text-[var(--text-primary)]">
                          {fmtPct(m.akurasi_mean * 100, 2)}
                        </span>
                        <span className="block text-[11px] text-[var(--text-muted)]">
                          &plusmn;{fmtDec(m.akurasi_std * 100, 2)}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-end font-mono tabular-nums whitespace-nowrap">
                        <span className="font-semibold text-[var(--text-primary)]">
                          {fmtDec(m.f1_makro_mean, 4)}
                        </span>
                        <span className="block text-[11px] text-[var(--text-muted)]">
                          &plusmn;{fmtDec(m.f1_makro_std, 4)}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-end font-mono tabular-nums text-xs whitespace-nowrap">
                        <span>{fmtDec(m.f1_neg_mean, 4)}</span>
                        <span className="text-[var(--text-muted)]"> / </span>
                        <span>{fmtDec(m.f1_pos_mean, 4)}</span>
                      </td>
                      <td className="py-3 px-2 text-end font-mono tabular-nums">
                        {fmtDec(m.auc_mean, 4)}
                      </td>
                      <td className="py-3 ps-2 text-end font-mono tabular-nums">
                        {fmtDec(m.waktu_latih_s_mean, 2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Card>

        {/* Per-Seed & Tuning Switcher (5/12) */}
        <Card className="xl:col-span-5 p-5 sm:p-6">
          <FigureHeader
            code="Tab. 4.2"
            title={
              seedPanelTab === "seeds"
                ? "Stabilitas Lintas Seed (42, 123, 2026)"
                : "Penyetelan Hyperparameter (Seed 42)"
            }
            subtitle={
              seedPanelTab === "seeds"
                ? "Variansi antar-seed rendah (SD F1-Makro LinearSVC hanya 0,0006)."
                : "Validasi internal 80:20 memilih regParam 0,001 untuk LinearSVC."
            }
            actions={
              <div
                className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5"
                role="tablist"
                aria-label="Detail eksperimen model"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={seedPanelTab === "seeds"}
                  onClick={() => setSeedPanelTab("seeds")}
                  className={
                    seedPanelTab === "seeds"
                      ? "rounded-md bg-[var(--bg-surface)] px-2.5 min-h-8 text-xs font-semibold text-[var(--text-primary)] border border-[var(--border-subtle)]"
                      : "rounded-md px-2.5 min-h-8 text-xs font-medium text-[var(--text-secondary)]"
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
                      ? "rounded-md bg-[var(--bg-surface)] px-2.5 min-h-8 text-xs font-semibold text-[var(--text-primary)] border border-[var(--border-subtle)]"
                      : "rounded-md px-2.5 min-h-8 text-xs font-medium text-[var(--text-secondary)]"
                  }
                >
                  Tuning
                </button>
              </div>
            }
          />

          <div className="overflow-x-auto -mx-5 sm:mx-0">
            <div className="inline-block min-w-full align-middle px-5 sm:px-0">
              {seedPanelTab === "seeds" ? (
                <table className="w-full border-collapse text-xs text-start">
                  <thead>
                    <tr className="border-b border-[var(--border-strong)]/40 text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--text-muted)]">
                      <th scope="col" className="py-2 pe-2 text-start">
                        Seed
                      </th>
                      <th scope="col" className="py-2 px-2 text-start">
                        Model
                      </th>
                      <th scope="col" className="py-2 px-2 text-end">
                        Akurasi
                      </th>
                      <th scope="col" className="py-2 ps-2 text-end">
                        F1-Makro
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {seedData.map((row) => (
                      <tr key={`${row.seed}-${row.model}`}>
                        <td className="py-2 pe-2 font-mono tabular-nums text-[var(--text-muted)]">
                          {row.seed}
                        </td>
                        <td className="py-2 px-2 font-medium text-[var(--text-primary)]">
                          {row.model}
                        </td>
                        <td className="py-2 px-2 text-end font-mono tabular-nums">
                          {fmtPct(row.akurasi * 100, 2)}
                        </td>
                        <td className="py-2 ps-2 text-end font-mono tabular-nums font-semibold">
                          {fmtDec(row.f1_makro, 4)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <table className="w-full border-collapse text-xs text-start">
                  <thead>
                    <tr className="border-b border-[var(--border-strong)]/40 text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--text-muted)]">
                      <th scope="col" className="py-2 pe-2 text-start">
                        Model
                      </th>
                      <th scope="col" className="py-2 px-2 text-start">
                        Param
                      </th>
                      <th scope="col" className="py-2 px-2 text-end">
                        Nilai
                      </th>
                      <th scope="col" className="py-2 ps-2 text-end">
                        F1 Validasi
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
                          <td className="py-2 pe-2 font-medium text-[var(--text-primary)]">
                            {row.model}
                          </td>
                          <td className="py-2 px-2 font-mono text-[var(--text-muted)]">
                            {row.parameter}
                          </td>
                          <td className="py-2 px-2 text-end font-mono tabular-nums">
                            {row.nilai}
                          </td>
                          <td className="py-2 ps-2 text-end font-mono tabular-nums font-semibold">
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

      {/* Section 2: Interactive Confusion Matrix + Error vs |compound| */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Interactive Confusion Matrix (7/12) */}
        <Card className="lg:col-span-7 p-5 sm:p-6">
          <FigureHeader
            code="Fig. 4.1"
            title="Confusion Matrix Interaktif LinearSVC (Data Uji Seed 42)"
            subtitle={`Klik sel matriks untuk memeriksa rincian prediksi pada n = ${fmtInt(grandTotal)} komentar uji (acuan label VADER).`}
            actions={
              <div
                className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5"
                role="group"
                aria-label="Mode tampilan confusion matrix"
              >
                <button
                  type="button"
                  aria-pressed={cmDisplay === "count"}
                  onClick={() => setCmDisplay("count")}
                  className={
                    cmDisplay === "count"
                      ? "rounded-md bg-[var(--bg-surface)] px-2.5 min-h-8 text-xs font-semibold text-[var(--text-primary)] border border-[var(--border-subtle)]"
                      : "rounded-md px-2.5 min-h-8 text-xs font-medium text-[var(--text-secondary)]"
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
                      ? "rounded-md bg-[var(--bg-surface)] px-2.5 min-h-8 text-xs font-semibold text-[var(--text-primary)] border border-[var(--border-subtle)]"
                      : "rounded-md px-2.5 min-h-8 text-xs font-medium text-[var(--text-secondary)]"
                  }
                >
                  % Baris
                </button>
              </div>
            }
          />

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
            {/* 2x2 Matrix Grid */}
            <div className="md:col-span-7 space-y-2 min-w-0">
              <div className="grid grid-cols-[62px_minmax(0,1fr)_minmax(0,1fr)] sm:grid-cols-[90px_minmax(0,1fr)_minmax(0,1fr)] gap-2 text-[11px] sm:text-xs text-center font-medium text-[var(--text-muted)]">
                <div />
                <div>Pred. Negatif</div>
                <div>Pred. Positif</div>
              </div>

              <div className="grid grid-cols-[62px_minmax(0,1fr)_minmax(0,1fr)] sm:grid-cols-[90px_minmax(0,1fr)_minmax(0,1fr)] gap-2 items-stretch">
                <div className="flex items-center justify-end pe-1.5 sm:pe-2 text-[11px] sm:text-xs font-medium text-[var(--text-muted)] text-end leading-tight">
                  Aktual Negatif
                </div>
                {cmCells.slice(0, 2).map((cell) => {
                  const selected = selectedCmCell === cell.key;
                  return (
                    <button
                      key={cell.key}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setSelectedCmCell(cell.key)}
                      className={`min-w-0 rounded-lg border p-2.5 sm:p-4 text-start transition-[background-color,border-color,transform] duration-150 enabled:active:motion-safe:scale-[0.98] ${
                        cell.isCorrect
                          ? "bg-[var(--sentiment-pos-soft)] text-[var(--sentiment-pos-text)]"
                          : "bg-[var(--sentiment-neg-soft)] text-[var(--sentiment-neg-text)]"
                      } ${
                        selected
                          ? "border-2 border-[var(--accent-solid)]"
                          : "border-[var(--border-subtle)]"
                      }`}
                    >
                      <span className="block font-mono text-[11px] uppercase opacity-80">
                        {cell.key.toUpperCase()}
                      </span>
                      <span className="block font-mono text-lg sm:text-2xl font-semibold tabular-nums mt-1">
                        {cmDisplay === "count"
                          ? fmtInt(cell.count)
                          : fmtPct(cell.rowPct, 2)}
                      </span>
                      <span className="block font-mono text-[10px] sm:text-[11px] tabular-nums opacity-80 mt-0.5 truncate">
                        {cmDisplay === "count"
                          ? `${fmtPct(cell.rowPct, 1)} baris`
                          : `${fmtInt(cell.count)} kom`}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-[62px_minmax(0,1fr)_minmax(0,1fr)] sm:grid-cols-[90px_minmax(0,1fr)_minmax(0,1fr)] gap-2 items-stretch">
                <div className="flex items-center justify-end pe-1.5 sm:pe-2 text-[11px] sm:text-xs font-medium text-[var(--text-muted)] text-end leading-tight">
                  Aktual Positif
                </div>
                {cmCells.slice(2, 4).map((cell) => {
                  const selected = selectedCmCell === cell.key;
                  return (
                    <button
                      key={cell.key}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setSelectedCmCell(cell.key)}
                      className={`min-w-0 rounded-lg border p-2.5 sm:p-4 text-start transition-[background-color,border-color,transform] duration-150 enabled:active:motion-safe:scale-[0.98] ${
                        cell.isCorrect
                          ? "bg-[var(--sentiment-pos-soft)] text-[var(--sentiment-pos-text)]"
                          : "bg-[var(--sentiment-neg-soft)] text-[var(--sentiment-neg-text)]"
                      } ${
                        selected
                          ? "border-2 border-[var(--accent-solid)]"
                          : "border-[var(--border-subtle)]"
                      }`}
                    >
                      <span className="block font-mono text-[11px] uppercase opacity-80">
                        {cell.key.toUpperCase()}
                      </span>
                      <span className="block font-mono text-lg sm:text-2xl font-semibold tabular-nums mt-1">
                        {cmDisplay === "count"
                          ? fmtInt(cell.count)
                          : fmtPct(cell.rowPct, 2)}
                      </span>
                      <span className="block font-mono text-[10px] sm:text-[11px] tabular-nums opacity-80 mt-0.5 truncate">
                        {cmDisplay === "count"
                          ? `${fmtPct(cell.rowPct, 1)} baris`
                          : `${fmtInt(cell.count)} kom`}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Selected Cell Callout */}
              <div
                role="status"
                aria-live="polite"
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/70 p-3.5 text-xs space-y-1 mt-2"
              >
                <p className="font-semibold text-[var(--text-primary)]">
                  {activeDesc.title}:{" "}
                  <span className="font-mono tabular-nums">
                    {fmtInt(activeCell.count)} komentar ({fmtPct(activeCell.rowPct, 2)} dari {activeCell.actual.toLowerCase()})
                  </span>
                </p>
                <p className="text-[var(--text-secondary)] text-pretty">
                  {activeDesc.meaning}
                </p>
              </div>
            </div>

            {/* Per-Class & Per-Subreddit Metrics */}
            <div className="md:col-span-5 space-y-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.04em] text-[var(--text-muted)] mb-2">
                  Laporan Per Kelas (Seed 42)
                </p>
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                      <th scope="col" className="py-1.5 text-start">
                        Kelas
                      </th>
                      <th scope="col" className="py-1.5 text-end">
                        Prec
                      </th>
                      <th scope="col" className="py-1.5 text-end">
                        Rec
                      </th>
                      <th scope="col" className="py-1.5 text-end">
                        F1
                      </th>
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
                            {r.kelas === "macro avg" ? "Macro Avg" : r.kelas}
                          </td>
                          <td className="py-1.5 text-end">
                            {fmtDec(r.precision, 4)}
                          </td>
                          <td className="py-1.5 text-end">
                            {fmtDec(r.recall, 4)}
                          </td>
                          <td className="py-1.5 text-end font-semibold">
                            {fmtDec(r["f1-score"], 4)}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.04em] text-[var(--text-muted)] mb-2">
                  Kinerja SVM per Subreddit
                </p>
                <div className="space-y-2">
                  {cmData.per_subreddit.map((s) => (
                    <div
                      key={s.subreddit}
                      className="flex items-center justify-between gap-3 text-xs rounded-md border border-[var(--border-subtle)] px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-[var(--text-primary)] truncate">
                          {SUBREDDIT_META[s.subreddit].label}
                        </p>
                        <p className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                          n = {fmtInt(s.n_uji)}
                        </p>
                      </div>
                      <div className="text-end font-mono tabular-nums shrink-0">
                        <p className="font-semibold text-[var(--text-primary)]">
                          {fmtPct(s.akurasi * 100, 2)}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          F1 {fmtDec(s.f1_makro, 4)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* Error Rate vs |compound| (5/12) */}
        <Card className="lg:col-span-5 p-5 sm:p-6">
          <FigureHeader
            code="Fig. 4.2"
            title="Apakah galat SVM terkonsentrasi di dekat ambang VADER?"
            subtitle="Tingkat kesalahan turun 7,4× dari 35,28% pada skor lemah (0,049-0,25] menjadi hanya 4,76% pada skor polar kuat (0,75-1,0]."
          />
          <ErrorVsCompoundChart data={galatData} />
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs font-mono tabular-nums">
            {galatData.map((g) => (
              <div
                key={g.rentang}
                className="flex items-center justify-between rounded bg-[var(--bg-subtle)]/70 px-2.5 py-1.5"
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

      {/* Section 3: Top TF-IDF Unigram & Bigram SVM Weights */}
      <section aria-label="Istilah bobot SVM tertinggi">
        <Card className="p-5 sm:p-6">
          <FigureHeader
            code="Fig. 4.3"
            title="Top 15 Unigram & Bigram Berbobot Tertinggi pada LinearSVC"
            subtitle="Bigram negasi seperti 'not great', 'not good', 'not best', 'don't appreciate', dan 'without worrying' menempati bobot teratas, memvalidasi keputusan mempertahankan kata negasi dalam daftar stopword."
          />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.05em] text-[var(--sentiment-neg-text)] mb-2">
                a. Penanda Negatif (|bobot SVM|)
              </p>
              <SvmWeightsChart data={bobotData} direction="negatif" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.05em] text-[var(--sentiment-pos-text)] mb-2">
                b. Penanda Positif (|bobot SVM|)
              </p>
              <SvmWeightsChart data={bobotData} direction="positif" />
            </div>
          </div>
        </Card>
      </section>

      {/* Section 4: Throughput & Spark Scalability */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Throughput Benchmark (5/12) */}
        <Card className="lg:col-span-5 p-5 sm:p-6 space-y-5">
          <FigureHeader
            code="Fig. 4.4"
            title="Throughput Pelabelan 201.496 Komentar"
            subtitle="Inferensi TF-IDF + SVM murni di JVM Spark 3,2× lebih cepat dari pandas UDF VADER (tanpa serialisasi Arrow Python) dan 13,7× lebih cepat dari Python tunggal."
          />
          <ThroughputChart data={throughputData} />

          <div className="border-t border-[var(--border-subtle)] pt-4 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.05em] text-[var(--text-muted)]">
              Skalabilitas Fraksi Data W2 (12 Inti)
            </p>
            <table className="w-full border-collapse text-xs font-mono tabular-nums">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                  <th scope="col" className="py-1.5 text-start font-sans">
                    Fraksi
                  </th>
                  <th scope="col" className="py-1.5 text-end font-sans">
                    Komentar
                  </th>
                  <th scope="col" className="py-1.5 text-end font-sans">
                    Waktu (dtk)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {skalabilitasData.fraksi.map((f) => (
                  <tr key={f.fraksi}>
                    <td className="py-1.5">{fmtPct(f.fraksi * 100, 0)}</td>
                    <td className="py-1.5 text-end">
                      {fmtInt(f.n_komentar_perkiraan)}
                    </td>
                    <td className="py-1.5 text-end font-semibold">
                      {fmtDec(f.mean, 2)} &plusmn; {fmtDec(f.std, 2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Core Speedup Curve W1 vs W2 (7/12) */}
        <Card className="lg:col-span-7 p-5 sm:p-6">
          <FigureHeader
            code="Fig. 4.5"
            title="Kurva Skalabilitas Spark pada 1-12 Inti Logis (W1 vs W2)"
            subtitle="W1 (VADER pandas UDF, embarrassingly parallel) mencapai speedup 4,34× pada 12 inti. Sebaliknya, W2 (TF-IDF + SVM iteratif) memuncak di 1,51× pada 2 inti lalu menurun akibat overhead shuffle & sinkronisasi driver."
            actions={
              <div
                className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5"
                role="group"
                aria-label="Metrik kurva skalabilitas"
              >
                <button
                  type="button"
                  aria-pressed={scaleMode === "speedup"}
                  onClick={() => setScaleMode("speedup")}
                  className={
                    scaleMode === "speedup"
                      ? "rounded-md bg-[var(--bg-surface)] px-2.5 min-h-8 text-xs font-semibold text-[var(--text-primary)] border border-[var(--border-subtle)]"
                      : "rounded-md px-2.5 min-h-8 text-xs font-medium text-[var(--text-secondary)]"
                  }
                >
                  Speedup (&times;)
                </button>
                <button
                  type="button"
                  aria-pressed={scaleMode === "mean"}
                  onClick={() => setScaleMode("mean")}
                  className={
                    scaleMode === "mean"
                      ? "rounded-md bg-[var(--bg-surface)] px-2.5 min-h-8 text-xs font-semibold text-[var(--text-primary)] border border-[var(--border-subtle)]"
                      : "rounded-md px-2.5 min-h-8 text-xs font-medium text-[var(--text-secondary)]"
                  }
                >
                  Waktu (dtk)
                </button>
              </div>
            }
          />

          <ScalabilityCurveChart data={skalabilitasData.inti} mode={scaleMode} />

          <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-[2px]"
                style={{ backgroundColor: "var(--accent-solid)" }}
                aria-hidden="true"
              />
              <span>W1: VADER pandas UDF (maks 4,34&times; di 12 inti)</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-[2px]"
                style={{ backgroundColor: "var(--series-ml)" }}
                aria-hidden="true"
              />
              <span>W2: TF-IDF + SVM (maks 1,51&times; di 2 inti)</span>
            </span>
          </div>

          <div className="mt-4 overflow-x-auto -mx-5 sm:mx-0">
            <div className="inline-block min-w-full align-middle px-5 sm:px-0">
              <table className="w-full border-collapse text-xs font-mono tabular-nums">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)] font-sans">
                    <th scope="col" className="py-2 text-start">
                      Inti
                    </th>
                    <th scope="col" className="py-2 text-end">
                      W1 Waktu (dtk)
                    </th>
                    <th scope="col" className="py-2 text-end">
                      W1 Speedup / Efis.
                    </th>
                    <th scope="col" className="py-2 text-end">
                      W2 Waktu (dtk)
                    </th>
                    <th scope="col" className="py-2 text-end">
                      W2 Speedup / Efis.
                    </th>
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
                        <td className="py-2 font-semibold text-[var(--text-primary)]">
                          local[{core}]
                        </td>
                        <td className="py-2 text-end">
                          {fmtDec(w1.mean, 2)} &plusmn; {fmtDec(w1.std, 2)}
                        </td>
                        <td className="py-2 text-end text-[var(--accent-solid)] font-semibold">
                          {fmtDec(w1.speedup, 2)}&times; ({fmtPct(w1.efisiensi * 100, 1)})
                        </td>
                        <td className="py-2 text-end">
                          {fmtDec(w2.mean, 2)} &plusmn; {fmtDec(w2.std, 2)}
                        </td>
                        <td className="py-2 text-end text-[var(--series-ml)] font-semibold">
                          {fmtDec(w2.speedup, 2)}&times; ({fmtPct(w2.efisiensi * 100, 1)})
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
