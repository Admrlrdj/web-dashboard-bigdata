"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import trenRaw from "@/data/tren_tahunan.json";
import istilahRaw from "@/data/istilah_naik.json";
import { useGlobalFilters } from "@/components/layout/filter-context";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FigureHeader } from "@/components/ui/figure-header";
import { EmptyState } from "@/components/ui/empty-state";
import { InfoTerm } from "@/components/ui/info-term";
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

function getTermTag(
  term: string
): { label: string; tone: "accent" | "warning" | "neutral" } {
  if (GENAI_TERMS.has(term)) return { label: "AI Generatif", tone: "accent" };
  if (SOCIAL_TERMS.has(term)) return { label: "Isu Sosial", tone: "warning" };
  return { label: "Utas Spesifik", tone: "neutral" };
}

function getSubredditTrendNote(sub: string): string {
  if (sub === "artificial") {
    return "Skor rata-rata naik tipis sejak 2017, tetapi komentar negatif tetap melonjak ke 21,9% pada 2023.";
  }
  if (sub === "MachineLearning") {
    return "Sentimen cenderung turun tipis per tahun dan komentar negatif naik dari 19,0% (2022) ke 23,1% (2023).";
  }
  return "Penurunan sentimen paling konsisten di antara ketiga komunitas; negatif mencapai 22,7% pada 2023.";
}

function fmtFoldMultiplier(log2Ratio: number): string {
  const fold = Math.pow(2, log2Ratio);
  if (fold >= 10) return `~${fmtInt(Math.round(fold))}×`;
  return `~${fmtDec(fold, 1)}×`;
}

export function TrendsView() {
  const router = useRouter();
  const { subreddits, yearMin, yearMax, resetFilters, setExplorerQuery } =
    useGlobalFilters();
  const [minCommentsYear, setMinCommentsYear] = React.useState<number>(500);
  const [termFilter, setTermFilter] = React.useState<TermCategory>("all");
  const [selectedTermKey, setSelectedTermKey] = React.useState<string>("chatgpt");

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

  const activeTerm = React.useMemo(() => {
    return (
      filteredTerms.find((t) => t.istilah === selectedTermKey) ??
      filteredTerms[0] ??
      istilahData[0]
    );
  }, [filteredTerms, selectedTermKey]);

  return (
    <div className="space-y-3.5">
      {/* Compact Command Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-0.5 min-w-0">
          <h1 className="text-lg sm:text-xl font-bold tracking-[-0.02em] text-[var(--text-primary)] leading-tight">
            Komentar Negatif Naik Serentak di 2023 Saat ChatGPT dan Isu Hak Cipta Muncul
          </h1>
          <p className="text-xs sm:text-[13px] text-[var(--text-secondary)] max-w-[78ch] leading-snug">
            Kami memetakan arah opini tahunan di tiga subreddit dan mengukur istilah yang melonjak pada 2022-2023 dibanding periode 2013-2021.
          </p>
          <p className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
            TEMPORAL_VADER · 2013-2021 (136.686 kom) vs 2022-2023 (64.810 kom) · ambang &ge;{fmtInt(minCommentsYear)} kom/thn · filter {yearMin}-{yearMax}
          </p>
        </div>

        <div
          className="inline-flex shrink-0 flex-wrap items-center gap-0.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5"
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
                    ? "whitespace-nowrap rounded bg-[var(--accent-solid)] px-2.5 min-h-7 text-[11px] font-semibold text-[var(--accent-fg)]"
                    : "whitespace-nowrap rounded px-2.5 min-h-7 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                }
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Dense Spearman Monotonicity Telemetry Strip */}
      <section aria-label="Uji monotonisitas tren Spearman" className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5 font-medium text-[var(--text-secondary)]">
            <span>Arah Tren Jangka Panjang:</span>
            <InfoTerm termKey="spearman" label="Korelasi Spearman (Tahun vs Compound)" />
          </div>
          <span className="font-mono text-[10px] text-[var(--text-muted)]">
            Nilai positif = naik tipis tiap tahun · nilai negatif = makin kritis tiap tahun
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {visibleUjiTren.map((u) => {
            const meta = SUBREDDIT_META[u.subreddit];
            const isNeg = u.rho_tahun_compound < 0;
            return (
              <Card key={u.subreddit} className="p-3.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-[var(--text-primary)]">
                    <span
                      className="h-2 w-2 rounded-[2px]"
                      style={{ backgroundColor: meta.colorVar }}
                      aria-hidden="true"
                    />
                    {meta.label}
                  </span>
                  <Badge tone={isNeg ? "negative" : "positive"}>
                    {isNeg ? "MAKIN KRITIS" : "NAIK TIPIS"}
                  </Badge>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-mono text-xl font-bold tabular-nums text-[var(--text-primary)]">
                    &rho; = {fmtSignedDec(u.rho_tahun_compound, 4)}
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                    p={fmtPValue(u.p)} · n={fmtInt(u.n)}
                  </span>
                </div>
                <p className="text-[11px] leading-snug text-[var(--text-secondary)]">
                  {getSubredditTrendNote(u.subreddit)}
                </p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Dual Yearly Sentiment Charts */}
      <section aria-label="Grafik tren sentimen tahunan">
        {filteredTrend.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            <Card className="p-3.5 sm:p-4">
              <FigureHeader
                code="TRN_01A"
                title={
                  <span className="inline-flex items-center gap-1.5 flex-wrap">
                    <span>Proporsi Positif VADER Landai di Kisaran 54%-63%</span>
                    <InfoTerm termKey="vader" />
                  </span>
                }
                subtitle="Artinya: label positif masih mayoritas, tetapi tidak lagi naik di akhir periode. Filter minimum menjaga tahun bersampel kecil tidak mendistorsi garis."
                techMeta={`Subreddit-tahun dengan >= ${fmtInt(minCommentsYear)} komentar · rentang ${yearMin}-${yearMax} · ambang compound >= +0,05.`}
              />
              <YearlyTrendChart
                rows={filteredTrend}
                activeSubreddits={subreddits}
                metric="pct_positif"
              />
              <div className="mt-2.5 flex flex-wrap items-center gap-3.5 border-t border-[var(--border-subtle)] pt-2 font-mono text-[11px] text-[var(--text-muted)]">
                {subreddits.map((sub) => (
                  <span key={sub} className="inline-flex items-center gap-1.5">
                    <span
                      className="h-2 w-2 rounded-[2px]"
                      style={{ backgroundColor: SUBREDDIT_META[sub].colorVar }}
                      aria-hidden="true"
                    />
                    <span>{SUBREDDIT_META[sub].label}</span>
                  </span>
                ))}
              </div>
            </Card>

            <Card className="p-3.5 sm:p-4">
              <FigureHeader
                code="TRN_01B"
                title="Komentar Negatif Melonjak Serentak pada 2023 (21,9% hingga 23,1%)"
                subtitle="Artinya: rilis AI generatif memicu lonjakan kritik soal hak cipta, pekerjaan, dan akurasi model di ketiga komunitas secara bersamaan."
                techMeta={`Ambang VADER compound <= -0,05 · r/artificial 21,9%, r/datascience 22,7%, r/MachineLearning 23,1% (2023).`}
              />
              <YearlyTrendChart
                rows={filteredTrend}
                activeSubreddits={subreddits}
                metric="pct_negatif"
              />
              <div className="mt-2.5 flex flex-wrap items-center gap-3.5 border-t border-[var(--border-subtle)] pt-2 font-mono text-[11px] text-[var(--text-muted)]">
                {subreddits.map((sub) => (
                  <span key={sub} className="inline-flex items-center gap-1.5">
                    <span
                      className="h-2 w-2 rounded-[2px]"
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
            actionLabel="Turunkan ambang & reset filter"
            onAction={() => {
              setMinCommentsYear(0);
              resetFilters();
            }}
          />
        )}
      </section>

      {/* Interactive Rising Terms Bento (Chart + Inspector + Clickable Table) */}
      <section aria-label="Lonjakan istilah 2022-2023">
        <Card className="p-3.5 sm:p-4 space-y-3.5">
          <FigureHeader
            code="TRN_02"
            title={
              <span className="inline-flex items-center gap-1.5 flex-wrap">
                <span>AI Generatif Menyebar Luas, Sebagian Istilah Hak Cipta Terkonsentrasi di Sedikit Utas</span>
                <InfoTerm termKey="log2_rasio" />
              </span>
            }
            subtitle="Artinya: kata 'chatgpt' melonjak ~507× lipat (0,002% ke 1,483%) di 143 unggahan, sedangkan kata seperti 'getty' (50,5%) atau 'cumulative' (81,5%) didominasi satu utas viral."
            techMeta="Perbandingan proporsi dokumen 2022-2023 (64.810 kom) vs 2013-2021 (136.686 kom) · klik batang atau baris untuk inspeksi."
            actions={
              <div
                className="inline-flex flex-wrap items-center gap-0.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5"
                role="group"
                aria-label="Filter kategori istilah"
              >
                {[
                  { id: "all", label: "Semua (15)" },
                  { id: "genai", label: "AI Generatif" },
                  { id: "social", label: "Isu Sosial" },
                  { id: "broad", label: "Lintas Post" },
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
                          ? "rounded bg-[var(--bg-surface)] px-2.5 min-h-7 text-[11px] font-semibold text-[var(--text-primary)] border border-[var(--border-subtle)]"
                          : "rounded px-2.5 min-h-7 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            }
          />

          {/* Selected Term Telemetry Spotlight Bar */}
          {activeTerm ? (
            <div
              role="region"
              aria-label={`Inspektor istilah ${activeTerm.istilah}`}
              className="rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)]/55 p-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-bold text-[var(--text-primary)]">
                    &ldquo;{activeTerm.istilah}&rdquo;
                  </span>
                  <Badge tone={getTermTag(activeTerm.istilah).tone}>
                    {getTermTag(activeTerm.istilah).label}
                  </Badge>
                  {activeTerm.porsi_post_terbesar >= 0.35 ? (
                    <Badge tone="warning">Terkonsentrasi di Sedikit Utas</Badge>
                  ) : (
                    <Badge tone="verified">Tersebar Luas</Badge>
                  )}
                  <span className="font-mono text-xs tabular-nums text-[var(--accent-text)] font-semibold">
                    {fmtFoldMultiplier(activeTerm.log2_rasio)} lipat (log2 +{fmtDec(activeTerm.log2_rasio, 3)})
                  </span>
                </div>
                <p className="text-xs text-[var(--text-secondary)] leading-snug">
                  Naik dari{" "}
                  <strong className="font-mono text-[var(--text-primary)]">
                    {fmtPct(activeTerm["prop_awal_%"], 3)}
                  </strong>{" "}
                  ({fmtInt(activeTerm.df_awal)} kom) menjadi{" "}
                  <strong className="font-mono text-[var(--text-primary)]">
                    {fmtPct(activeTerm["prop_akhir_%"], 3)}
                  </strong>{" "}
                  ({fmtInt(activeTerm.df_akhir)} kom) di{" "}
                  <strong className="font-mono text-[var(--text-primary)]">
                    {fmtInt(activeTerm.n_post_akhir)} unggahan
                  </strong>{" "}
                  (porsi utas terbesar:{" "}
                  <strong
                    className={
                      activeTerm.porsi_post_terbesar >= 0.35
                        ? "font-mono text-[var(--warn-text)]"
                        : "font-mono text-[var(--verified-text)]"
                    }
                  >
                    {fmtPct(activeTerm.porsi_post_terbesar * 100, 1)}
                  </strong>
                  ).
                </p>
              </div>
              <Button
                variant="primary"
                size="xs"
                onClick={() => {
                  setExplorerQuery(activeTerm.istilah);
                  router.push("/explorer/");
                }}
                className="shrink-0"
              >
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Cari di Explorer</span>
              </Button>
            </div>
          ) : null}

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
            <div className="xl:col-span-5 min-w-0">
              <RisingTermsChart
                terms={filteredTerms}
                selectedTerm={activeTerm?.istilah ?? ""}
                onSelectTerm={setSelectedTermKey}
              />
              <div className="mt-2 flex flex-wrap items-center gap-3 font-mono text-[10px] text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-[2px] bg-[var(--verified-solid)]" aria-hidden="true" />
                  Terpilih
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-[2px] bg-[var(--accent-solid)]" aria-hidden="true" />
                  Tersebar luas (&lt;35% di 1 utas)
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-[2px] bg-[var(--series-ml)]" aria-hidden="true" />
                  Terkonsentrasi (&ge;35% di 1 utas)
                </span>
              </div>
            </div>

            <div className="xl:col-span-7 overflow-x-auto -mx-3.5 sm:mx-0">
              <div className="inline-block min-w-full align-middle px-3.5 sm:px-0">
                <table className="w-full border-collapse text-xs text-start">
                  <thead>
                    <tr className="border-b border-[var(--border-strong)]/40 font-mono text-[10px] font-semibold uppercase tracking-[0.04em] text-[var(--text-muted)]">
                      <th scope="col" className="py-2 pe-2 text-start">
                        Istilah
                      </th>
                      <th scope="col" className="py-2 px-2 text-start">
                        Kategori
                      </th>
                      <th scope="col" className="py-2 px-2 text-end">
                        Proporsi Awal → Akhir
                      </th>
                      <th scope="col" className="py-2 px-2 text-end">
                        Lonjakan (× / log2)
                      </th>
                      <th scope="col" className="py-2 px-2 text-end">
                        Jml Utas
                      </th>
                      <th scope="col" className="py-2 ps-2 text-end">
                        Sebaran Top-1
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {filteredTerms.map((item) => {
                      const tag = getTermTag(item.istilah);
                      const isSelected = activeTerm?.istilah === item.istilah;
                      const isConc = item.porsi_post_terbesar >= 0.35;
                      return (
                        <tr
                          key={item.istilah}
                          onClick={() => setSelectedTermKey(item.istilah)}
                          className={`cursor-pointer transition-colors duration-100 ${
                            isSelected
                              ? "bg-[var(--accent-soft)]/70"
                              : "hover:bg-[var(--bg-hover)]/70"
                          }`}
                        >
                          <td className="py-2 pe-2 font-mono font-semibold text-[var(--text-primary)]">
                            <button
                              type="button"
                              onClick={() => setSelectedTermKey(item.istilah)}
                              className="text-start hover:underline"
                            >
                              {item.istilah}
                            </button>
                          </td>
                          <td className="py-2 px-2 whitespace-nowrap">
                            <Badge tone={tag.tone}>{tag.label}</Badge>
                          </td>
                          <td className="py-2 px-2 text-end font-mono tabular-nums whitespace-nowrap">
                            <span className="text-[var(--text-muted)]">
                              {fmtPct(item["prop_awal_%"], 3)}
                            </span>{" "}
                            <span className="text-[var(--text-muted)]">&rarr;</span>{" "}
                            <span className="font-medium text-[var(--text-primary)]">
                              {fmtPct(item["prop_akhir_%"], 3)}
                            </span>
                            <span className="block text-[10px] text-[var(--text-muted)]">
                              {fmtInt(item.df_awal)} &rarr; {fmtInt(item.df_akhir)} kom
                            </span>
                          </td>
                          <td className="py-2 px-2 text-end font-mono tabular-nums whitespace-nowrap">
                            <span className="font-semibold text-[var(--accent-text)]">
                              {fmtFoldMultiplier(item.log2_rasio)}
                            </span>
                            <span className="block text-[10px] text-[var(--text-muted)]">
                              log2 +{fmtDec(item.log2_rasio, 2)}
                            </span>
                          </td>
                          <td className="py-2 px-2 text-end font-mono tabular-nums">
                            {fmtInt(item.n_post_akhir)}
                          </td>
                          <td className="py-2 ps-2 text-end font-mono tabular-nums whitespace-nowrap">
                            <span
                              className={
                                isConc
                                  ? "font-semibold text-[var(--warn-text)]"
                                  : "text-[var(--text-secondary)]"
                              }
                            >
                              {fmtPct(item.porsi_post_terbesar * 100, 1)}
                            </span>
                            {isConc ? (
                              <span className="block font-sans text-[10px] font-medium text-[var(--warn-text)]">
                                Terkonsentrasi di Sedikit Utas
                              </span>
                            ) : (
                              <span className="block font-sans text-[10px] text-[var(--text-muted)]">
                                Tersebar Luas
                              </span>
                            )}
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
