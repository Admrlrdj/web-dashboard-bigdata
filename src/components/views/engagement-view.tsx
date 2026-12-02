"use client";

import * as React from "react";
import korelasiRaw from "@/data/korelasi_spearman.json";
import kruskalRaw from "@/data/kruskal.json";
import { useGlobalFilters } from "@/components/layout/filter-context";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FigureHeader } from "@/components/ui/figure-header";
import { EmptyState, LoadingState } from "@/components/ui/empty-state";
import { EngagementScatterChart } from "@/components/charts/engagement-charts";
import {
  fmtDec,
  fmtInt,
  fmtPValue,
  fmtSignedDec,
  SUBREDDIT_META,
} from "@/lib/format";
import type {
  KorelasiRow,
  KruskalData,
  PostSentimenItem,
} from "@/lib/types";

const korelasiData = korelasiRaw as KorelasiRow[];
const kruskalData = kruskalRaw as KruskalData;

const X_LABELS: Record<KorelasiRow["x"], string> = {
  rata_compound: "Rata-rata compound",
  pct_positif: "% komentar positif",
  pct_negatif: "% komentar negatif",
};

const Y_LABELS: Record<KorelasiRow["y"], string> = {
  score: "Score post",
  upvote_ratio: "Upvote ratio",
  comments: "Jumlah komentar",
};

const CORR_GROUPS = ["Semua", "artificial", "MachineLearning", "datascience"] as const;
const CORR_PAIRS: { x: KorelasiRow["x"]; y: KorelasiRow["y"] }[] = [
  { x: "rata_compound", y: "upvote_ratio" },
  { x: "rata_compound", y: "score" },
  { x: "rata_compound", y: "comments" },
  { x: "pct_positif", y: "upvote_ratio" },
  { x: "pct_positif", y: "score" },
  { x: "pct_positif", y: "comments" },
  { x: "pct_negatif", y: "upvote_ratio" },
  { x: "pct_negatif", y: "score" },
  { x: "pct_negatif", y: "comments" },
];

export function EngagementView() {
  const { subreddits, yearMin, yearMax, resetFilters } = useGlobalFilters();
  const [posts, setPosts] = React.useState<PostSentimenItem[] | null>(null);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [minCommentsPost, setMinCommentsPost] = React.useState<number>(10);

  React.useEffect(() => {
    let active = true;
    import("@/data/post_sentimen.json")
      .then((mod) => {
        if (active) setPosts(mod.default as PostSentimenItem[]);
      })
      .catch(() => {
        if (active) setLoadError("Gagal memuat data unggahan untuk scatter plot.");
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredPosts = React.useMemo(() => {
    if (!posts) return [];
    return posts.filter(
      (p) =>
        subreddits.includes(p.sub) &&
        p.year >= yearMin &&
        p.year <= yearMax &&
        p.nAnalyzed >= minCommentsPost
    );
  }, [posts, subreddits, yearMin, yearMax, minCommentsPost]);

  const corrIndex = React.useMemo(() => {
    const map = new Map<string, KorelasiRow>();
    for (const row of korelasiData) {
      map.set(`${row.kelompok}|${row.x}|${row.y}`, row);
    }
    return map;
  }, []);

  const maxMedian = Math.max(
    kruskalData.median_score.negatif,
    kruskalData.median_score.netral,
    kruskalData.median_score.positif
  );

  const kwGroups = [
    {
      key: "negatif",
      label: "Dominan Negatif",
      n: kruskalData.n_per_grup.negatif,
      median: kruskalData.median_score.negatif,
      color: "var(--sentiment-neg)",
    },
    {
      key: "netral",
      label: "Dominan Netral",
      n: kruskalData.n_per_grup.netral,
      median: kruskalData.median_score.netral,
      color: "var(--sentiment-neu)",
    },
    {
      key: "positif",
      label: "Dominan Positif",
      n: kruskalData.n_per_grup.positif,
      median: kruskalData.median_score.positif,
      color: "var(--sentiment-pos)",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="space-y-2 border-b border-[var(--border-subtle)] pb-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-1.5 max-w-3xl">
            <h1 className="font-editorial text-2xl sm:text-3xl font-semibold tracking-[-0.015em] leading-[1.2]">
              Hubungan Sentimen Komentar dan Engagement Unggahan
            </h1>
            <p className="text-sm sm:text-[15px] text-[var(--text-secondary)] text-pretty">
              Analisis non-parametrik pada 2.573 unggahan dengan minimal 10 komentar teranalisis menggunakan korelasi peringkat Spearman (koreksi Bonferroni untuk 9 uji per grup) serta uji Kruskal-Wallis.
            </p>
          </div>

          <div
            className="inline-flex shrink-0 flex-wrap items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
            role="group"
            aria-label="Filter minimum komentar per post untuk scatter plot"
          >
            {[
              { val: 10, label: ">= 10 kom" },
              { val: 30, label: ">= 30 kom" },
              { val: 1, label: "Semua (>= 1)" },
            ].map((opt) => {
              const active = minCommentsPost === opt.val;
              return (
                <button
                  key={opt.val}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setMinCommentsPost(opt.val)}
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

      {/* Kruskal-Wallis Result Panel */}
      <section aria-label="Hasil uji Kruskal-Wallis">
        <Card className="p-5 sm:p-6">
          <FigureHeader
            code="Stat. 3.1"
            title="Uji Kruskal-Wallis: Apakah score post berbeda menurut sentimen dominan komentar?"
            subtitle="Perbedaan distribusi score signifikan secara statistik (p < 0,01), namun ukuran efek epsilon-kuadrat sangat kecil (0,0050), sehingga sentimen bukan penentu utama viralitas score."
            actions={<Badge tone="verified">Signifikan (p = 0,0017)</Badge>}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5 grid grid-cols-3 gap-3">
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 p-3.5 space-y-1">
                <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--text-muted)]">
                  Statistik H
                </p>
                <p className="font-mono text-xl sm:text-2xl font-semibold tabular-nums">
                  {fmtDec(kruskalData.H, 2)}
                </p>
              </div>
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 p-3.5 space-y-1">
                <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--text-muted)]">
                  Nilai p
                </p>
                <p className="font-mono text-xl sm:text-2xl font-semibold tabular-nums text-[var(--verified-text)]">
                  {fmtDec(kruskalData.p, 4)}
                </p>
              </div>
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 p-3.5 space-y-1">
                <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--text-muted)]">
                  Efek (&epsilon;&sup2;)
                </p>
                <p className="font-mono text-xl sm:text-2xl font-semibold tabular-nums">
                  {fmtDec(kruskalData.epsilon_kuadrat, 4)}
                </p>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.05em] text-[var(--text-muted)]">
                Median Score Post per Kelompok Sentimen Dominan (n = 2.573)
              </p>
              {kwGroups.map((g) => (
                <div key={g.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="font-medium text-[var(--text-primary)]">
                      {g.label}{" "}
                      <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                        (n = {fmtInt(g.n)})
                      </span>
                    </span>
                    <span className="font-mono font-semibold tabular-nums">
                      Median {fmtInt(g.median)}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded bg-[var(--bg-subtle)] overflow-hidden">
                    <div
                      className="h-full rounded"
                      style={{
                        width: `${(g.median / maxMedian) * 100}%`,
                        backgroundColor: g.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </section>

      {/* Interactive Scatter Plots */}
      <section aria-label="Visualisasi scatter engagement">
        {loadError ? (
          <EmptyState
            title="Data unggahan gagal dimuat"
            description={loadError}
          />
        ) : !posts ? (
          <LoadingState label="Memuat 2.987 unggahan terverifikasi untuk scatter plot..." />
        ) : filteredPosts.length === 0 ? (
          <EmptyState
            title="Tidak ada unggahan yang cocok dengan filter aktif"
            description={`Tidak ditemukan unggahan dengan minimal ${minCommentsPost} komentar pada rentang ${yearMin}-${yearMax}.`}
            actionLabel="Reset filter"
            onAction={() => {
              setMinCommentsPost(10);
              resetFilters();
            }}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-5 sm:p-6">
              <FigureHeader
                code="Fig. 3.1a"
                title="Rata-rata Compound vs Score Post (Skala Log)"
                subtitle={`Menampilkan ${fmtInt(filteredPosts.length)} post aktif. Korelasi keseluruhan hampir nol (ρ = +0,011, tidak signifikan).`}
              />
              <EngagementScatterChart
                posts={filteredPosts}
                activeSubreddits={subreddits}
                yMetric="score"
              />
              <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-secondary)]">
                {subreddits.map((sub) => (
                  <span key={sub} className="inline-flex items-center gap-1.5">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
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
                code="Fig. 3.1b"
                title="Rata-rata Compound vs Upvote Ratio"
                subtitle="Arah konsisten positif dan signifikan Bonferroni di ketiga subreddit (Semua: ρ = +0,231*)."
              />
              <EngagementScatterChart
                posts={filteredPosts}
                activeSubreddits={subreddits}
                yMetric="upvoteRatio"
              />
              <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-secondary)]">
                {subreddits.map((sub) => (
                  <span key={sub} className="inline-flex items-center gap-1.5">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: SUBREDDIT_META[sub].colorVar }}
                      aria-hidden="true"
                    />
                    <span>{SUBREDDIT_META[sub].label}</span>
                  </span>
                ))}
              </div>
            </Card>
          </div>
        )}
      </section>

      {/* Spearman Correlation Matrix Table with Bonferroni Markers */}
      <section aria-label="Tabel korelasi Spearman">
        <Card className="p-5 sm:p-6">
          <FigureHeader
            code="Tab. 3.1"
            title="Matriks Korelasi Spearman Lintas Subreddit (Koreksi Bonferroni)"
            subtitle="Dihitung pada n = 2.573 unggahan dengan minimal 10 komentar teranalisis. Tanda bintang (*) menandakan signifikansi statistik pada α = 0,05 setelah koreksi Bonferroni (9 uji per kelompok)."
          />

          <div className="overflow-x-auto -mx-5 sm:mx-0">
            <div className="inline-block min-w-full align-middle px-5 sm:px-0">
              <table className="w-full border-collapse text-xs sm:text-sm text-start">
                <thead>
                  <tr className="border-b border-[var(--border-strong)]/40 text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--text-muted)]">
                    <th scope="col" className="py-3 pe-3 text-start">
                      Variabel Sentimen (X)
                    </th>
                    <th scope="col" className="py-3 px-3 text-start">
                      Metrik Engagement (Y)
                    </th>
                    <th scope="col" className="py-3 px-3 text-end">
                      Semua (n=2.573)
                    </th>
                    <th scope="col" className="py-3 px-3 text-end">
                      r/artificial (n=633)
                    </th>
                    <th scope="col" className="py-3 px-3 text-end">
                      r/MachineLearning (n=967)
                    </th>
                    <th scope="col" className="py-3 ps-3 text-end">
                      r/datascience (n=973)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {CORR_PAIRS.map((pair) => (
                    <tr
                      key={`${pair.x}-${pair.y}`}
                      className="hover:bg-[var(--bg-subtle)]/60 transition-colors duration-150"
                    >
                      <td className="py-3 pe-3 font-medium text-[var(--text-primary)]">
                        {X_LABELS[pair.x]}
                      </td>
                      <td className="py-3 px-3 text-[var(--text-secondary)]">
                        {Y_LABELS[pair.y]}
                      </td>
                      {CORR_GROUPS.map((group) => {
                        const cell = corrIndex.get(`${group}|${pair.x}|${pair.y}`);
                        if (!cell) {
                          return (
                            <td
                              key={group}
                              className="py-3 px-3 text-end font-mono text-[var(--text-muted)]"
                            >
                              –
                            </td>
                          );
                        }
                        const strongPos = cell.signifikan && cell.rho > 0;
                        const strongNeg = cell.signifikan && cell.rho < 0;
                        return (
                          <td
                            key={group}
                            className="py-3 px-3 text-end font-mono tabular-nums"
                            title={`p = ${fmtPValue(cell.p)}, p_bonferroni = ${fmtPValue(cell.p_bonferroni)}`}
                          >
                            <span
                              className={
                                strongPos
                                  ? "inline-block rounded px-1.5 py-0.5 font-semibold bg-[var(--sentiment-pos-soft)] text-[var(--sentiment-pos-text)]"
                                  : strongNeg
                                    ? "inline-block rounded px-1.5 py-0.5 font-semibold bg-[var(--sentiment-neg-soft)] text-[var(--sentiment-neg-text)]"
                                    : "text-[var(--text-muted)]"
                              }
                            >
                              {fmtSignedDec(cell.rho, 3)}
                              {cell.signifikan ? "*" : ""}
                            </span>
                            <span className="block text-[10px] text-[var(--text-muted)] mt-0.5">
                              {cell.signifikan
                                ? `p_b=${fmtPValue(cell.p_bonferroni)}`
                                : "t.s."}
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-secondary)]">
            <span>
              <strong className="font-mono text-[var(--sentiment-pos-text)]">+0,000*</strong>{" "}
              Positif signifikan Bonferroni (p<sub>bonf</sub> &lt; 0,05)
            </span>
            <span>
              <strong className="font-mono text-[var(--sentiment-neg-text)]">-0,000*</strong>{" "}
              Negatif signifikan Bonferroni (p<sub>bonf</sub> &lt; 0,05)
            </span>
            <span className="text-[var(--text-muted)]">
              t.s. = tidak signifikan setelah koreksi 9 uji
            </span>
          </div>
        </Card>
      </section>
    </div>
  );
}
