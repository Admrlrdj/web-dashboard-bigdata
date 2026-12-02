"use client";

import * as React from "react";
import trenRaw from "@/data/tren_tahunan.json";
import istilahRaw from "@/data/istilah_naik.json";
import { useGlobalFilters } from "@/components/layout/filter-context";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FigureHeader } from "@/components/ui/figure-header";
import { EmptyState } from "@/components/ui/empty-state";
import {
  RisingTermsChart,
  YearlyTrendChart,
} from "@/components/charts/trends-charts";
import {
  fmtDec,
  fmtInt,
  fmtPct,
  fmtPValue,
  fmtSignedDec,
  SUBREDDIT_META,
} from "@/lib/format";
import type { IstilahNaikRow, TrenTahunanPayload } from "@/lib/types";

const trenPayload = trenRaw as TrenTahunanPayload;
const istilahData = istilahRaw as IstilahNaikRow[];

type TermCategory = "all" | "genai" | "social" | "broad";

const GENAI_TERMS = new Set([
  "chatgpt",
  "llms",
  "llm",
  "llama",
  "diffusion",
  "sd",
  "prompts",
  "bing",
  "dall",
]);

const SOCIAL_TERMS = new Set(["getty", "artists", "copyrighted", "layoffs"]);

function getTermTag(term: string): { label: string; tone: "positive" | "warning" | "neutral" } {
  if (GENAI_TERMS.has(term)) return { label: "AI Generatif", tone: "positive" };
  if (SOCIAL_TERMS.has(term)) return { label: "Isu Sosial / Hak Cipta", tone: "warning" };
  return { label: "Utas Spesifik", tone: "neutral" };
}

export function TrendsView() {
  const { subreddits, yearMin, yearMax, resetFilters } = useGlobalFilters();
  const [minCommentsYear, setMinCommentsYear] = React.useState<number>(500);
  const [termFilter, setTermFilter] = React.useState<TermCategory>("all");

  const filteredTrend = React.useMemo(
    () =>
      trenPayload.tahunan.filter(
        (r) =>
          subreddits.includes(r.subreddit) &&
          r.year >= yearMin &&
          r.year <= yearMax &&
          r.n_komentar >= minCommentsYear
      ),
    [subreddits, yearMin, yearMax, minCommentsYear]
  );

  const visibleUjiTren = React.useMemo(
    () => trenPayload.uji_tren.filter((u) => subreddits.includes(u.subreddit)),
    [subreddits]
  );

  const filteredTerms = React.useMemo(() => {
    if (termFilter === "genai") {
      return istilahData.filter((item) => GENAI_TERMS.has(item.istilah));
    }
    if (termFilter === "social") {
      return istilahData.filter((item) => SOCIAL_TERMS.has(item.istilah));
    }
    if (termFilter === "broad") {
      return istilahData.filter((item) => item.porsi_post_terbesar < 0.25);
    }
    return istilahData;
  }, [termFilter]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="space-y-2 border-b border-[var(--border-subtle)] pb-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-1.5 max-w-3xl">
            <h1 className="font-editorial text-2xl sm:text-3xl font-semibold tracking-[-0.015em] leading-[1.2]">
              Tren Sentimen Tahunan dan Lonjakan Topik AI Generatif
            </h1>
            <p className="text-sm sm:text-[15px] text-[var(--text-secondary)] text-pretty">
              Evolusi proporsi komentar positif dan negatif VADER (2013-2023) serta pergeseran kosakata diskusi pada era AI Generatif 2022-2023 dibanding periode 2013-2021.
            </p>
          </div>

          {/* Methodology threshold control */}
          <div
            className="inline-flex shrink-0 flex-wrap items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
            role="group"
            aria-label="Ambang batas minimum komentar per tahun"
          >
            {[
              { val: 500, label: ">= 500 kom/thn" },
              { val: 200, label: ">= 200" },
              { val: 0, label: "Semua" },
            ].map((opt) => {
              const active = minCommentsYear === opt.val;
              return (
                <button
                  key={opt.val}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setMinCommentsYear(opt.val)}
                  className={
                    active
                      ? "whitespace-nowrap rounded-md bg-[var(--accent-solid)] px-3 min-h-8 text-xs font-medium text-[var(--accent-fg)]"
                      : "whitespace-nowrap rounded-md px-3 min-h-8 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                  }
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Dual Yearly Sentiment Line Charts */}
      <section aria-label="Grafik tren sentimen tahunan">
        {filteredTrend.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-5 sm:p-6">
              <FigureHeader
                code="Fig. 2.1a"
                title="Bagaimana tren proporsi komentar positif setiap tahun?"
                subtitle={`Menampilkan kombinasi subreddit-tahun dengan minimal ${fmtInt(minCommentsYear)} komentar pada rentang ${yearMin}-${yearMax}.`}
              />
              <YearlyTrendChart
                rows={filteredTrend}
                activeSubreddits={subreddits}
                metric="pct_positif"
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
            </Card>

            <Card className="p-5 sm:p-6">
              <FigureHeader
                code="Fig. 2.1b"
                title="Apakah komentar negatif meningkat pada 2022-2023?"
                subtitle="Proporsi komentar negatif naik serentak di ketiga subreddit pada 2023 (21,9% s.d. 23,1%) seiring debat dampak AI generatif."
              />
              <YearlyTrendChart
                rows={filteredTrend}
                activeSubreddits={subreddits}
                metric="pct_negatif"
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
            </Card>
          </div>
        ) : (
          <EmptyState
            title="Tidak ada titik tahun yang memenuhi ambang minimum komentar"
            description={`Pada rentang ${yearMin}-${yearMax} dengan ambang >= ${fmtInt(minCommentsYear)} komentar per tahun, tidak ada kombinasi subreddit-tahun yang tersisa.`}
            actionLabel="Turunkan ambang atau reset filter"
            onAction={() => {
              setMinCommentsYear(0);
              resetFilters();
            }}
          />
        )}
      </section>

      {/* Spearman Monotonicity Strip */}
      <section aria-label="Uji monotonisitas tren Spearman">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {visibleUjiTren.map((u) => {
            const meta = SUBREDDIT_META[u.subreddit];
            const isNeg = u.rho_tahun_compound < 0;
            return (
              <Card key={u.subreddit} className="p-5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                    <span
                      className="h-2.5 w-2.5 rounded-[2px]"
                      style={{ backgroundColor: meta.colorVar }}
                      aria-hidden="true"
                    />
                    {meta.label}
                  </span>
                  <Badge tone={isNeg ? "negative" : "positive"}>
                    {isNeg ? "Tren menurun" : "Tren naik tipis"}
                  </Badge>
                </div>
                <div className="flex items-baseline gap-3 pt-1">
                  <span className="font-mono text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
                    &rho; = {fmtSignedDec(u.rho_tahun_compound, 4)}
                  </span>
                  <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
                    p = {fmtPValue(u.p)}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                  Korelasi Spearman tahun vs skor compound pada{" "}
                  <strong className="text-[var(--text-primary)]">
                    {fmtInt(u.n)}
                  </strong>{" "}
                  komentar silver (arah konsisten, besaran efek kecil).
                </p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Rising Terms 2022-2023 vs 2013-2021 */}
      <section aria-label="Lonjakan istilah 2022-2023">
        <Card className="p-5 sm:p-6">
          <FigureHeader
            code="Fig. 2.2 & Tab. 2.1"
            title="Istilah apa yang paling melonjak pada 2022-2023 dibanding 2013-2021?"
            subtitle="Perbandingan frekuensi dokumen pada 64.810 komentar periode 2022-2023 terhadap 136.686 komentar periode 2013-2021 (minimal 100 kemunculan total). Batang oranye menandakan lonjakan yang terkonsentrasi (>= 35%) pada satu utas."
            actions={
              <div
                className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1"
                role="group"
                aria-label="Filter kategori istilah"
              >
                {[
                  { id: "all", label: "Semua (15)" },
                  { id: "genai", label: "AI Generatif" },
                  { id: "social", label: "Isu Sosial & Hak Cipta" },
                  { id: "broad", label: "Lintas Banyak Post" },
                ].map((tab) => {
                  const active = termFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setTermFilter(tab.id as TermCategory)}
                      className={
                        active
                          ? "rounded-md bg-[var(--bg-surface)] px-2.5 min-h-8 text-xs font-semibold text-[var(--text-primary)] border border-[var(--border-subtle)]"
                          : "rounded-md px-2.5 min-h-8 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            }
          />

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Bar Chart (5/12) */}
            <div className="xl:col-span-5 min-w-0">
              <RisingTermsChart terms={filteredTerms} />
              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-[2px]"
                    style={{ backgroundColor: "var(--accent-solid)" }}
                    aria-hidden="true"
                  />
                  <span>Tersebar luas (&lt; 35% di 1 post)</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-[2px]"
                    style={{ backgroundColor: "var(--series-ml)" }}
                    aria-hidden="true"
                  />
                  <span>Dominan 1 utas (&ge; 35% di 1 post)</span>
                </span>
              </div>
            </div>

            {/* Structured Table (7/12) */}
            <div className="xl:col-span-7 overflow-x-auto -mx-5 sm:mx-0">
              <div className="inline-block min-w-full align-middle px-5 sm:px-0">
                <table className="w-full border-collapse text-xs sm:text-sm text-start">
                  <thead>
                    <tr className="border-b border-[var(--border-strong)]/40 text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--text-muted)]">
                      <th scope="col" className="py-2.5 pe-3 text-start">
                        Istilah
                      </th>
                      <th scope="col" className="py-2.5 px-2 text-start">
                        Kelompok
                      </th>
                      <th scope="col" className="py-2.5 px-2 text-end">
                        2013-2021
                      </th>
                      <th scope="col" className="py-2.5 px-2 text-end">
                        2022-2023
                      </th>
                      <th scope="col" className="py-2.5 px-2 text-end">
                        log2 Rasio
                      </th>
                      <th scope="col" className="py-2.5 px-2 text-end">
                        Sebaran Post
                      </th>
                      <th scope="col" className="py-2.5 ps-2 text-end">
                        Porsi Top-1
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {filteredTerms.map((item) => {
                      const tag = getTermTag(item.istilah);
                      const isConcentrated = item.porsi_post_terbesar >= 0.35;
                      return (
                        <tr
                          key={item.istilah}
                          className="hover:bg-[var(--bg-subtle)]/60 transition-colors duration-150"
                        >
                          <td className="py-2.5 pe-3 font-mono font-semibold text-[var(--text-primary)]">
                            {item.istilah}
                          </td>
                          <td className="py-2.5 px-2">
                            <Badge tone={tag.tone}>{tag.label}</Badge>
                          </td>
                          <td className="py-2.5 px-2 text-end font-mono tabular-nums text-[var(--text-secondary)]">
                            {fmtInt(item.df_awal)}{" "}
                            <span className="text-[11px] text-[var(--text-muted)]">
                              ({fmtPct(item["prop_awal_%"], 3)})
                            </span>
                          </td>
                          <td className="py-2.5 px-2 text-end font-mono tabular-nums font-medium text-[var(--text-primary)]">
                            {fmtInt(item.df_akhir)}{" "}
                            <span className="text-[11px] text-[var(--text-muted)]">
                              ({fmtPct(item["prop_akhir_%"], 3)})
                            </span>
                          </td>
                          <td className="py-2.5 px-2 text-end font-mono tabular-nums font-semibold text-[var(--accent-solid)]">
                            +{fmtDec(item.log2_rasio, 3)}
                          </td>
                          <td className="py-2.5 px-2 text-end font-mono tabular-nums">
                            {fmtInt(item.n_post_akhir)} post
                          </td>
                          <td className="py-2.5 ps-2 text-end font-mono tabular-nums">
                            <span
                              className={
                                isConcentrated
                                  ? "font-semibold text-[var(--warn-text)]"
                                  : "text-[var(--text-secondary)]"
                              }
                            >
                              {fmtPct(item.porsi_post_terbesar * 100, 1)}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </Card>
      </section>
    </div>
  );
}
