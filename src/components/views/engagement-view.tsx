"use client";

import * as React from "react";
import korelasiRaw from "@/data/korelasi_spearman.json";
import kruskalRaw from "@/data/kruskal.json";
import { useGlobalFilters } from "@/components/layout/filter-context";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FigureHeader } from "@/components/ui/figure-header";
import { EmptyState, LoadingState } from "@/components/ui/empty-state";
import { InfoTerm } from "@/components/ui/info-term";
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
  pct_positif: "% Positif",
  pct_negatif: "% Negatif",
};

const Y_LABELS: Record<KorelasiRow["y"], string> = {
  score: "Score (log)",
  upvote_ratio: "Upvote Ratio",
  comments: "Komentar (log)",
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

function describeSpearman(rho: number, significant: boolean): string {
  if (!significant) return "Tidak Berhubungan";
  const abs = Math.abs(rho);
  const dir = rho > 0 ? "Positif" : "Negatif";
  const strength =
    abs >= 0.3 ? "Sedang" : abs >= 0.1 ? "Lemah" : "Sangat Lemah";
  return `${dir} ${strength} · Sig.`;
}

export function EngagementView() {
  const { subreddits, yearMin, yearMax, resetFilters } = useGlobalFilters();
  const [posts, setPosts] = React.useState<PostSentimenItem[] | null>(null);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [minCommentsPost, setMinCommentsPost] = React.useState<number>(10);

  // Interactive cross-filtered pair synced with Spearman Matrix clicks
  const [activeX, setActiveX] = React.useState<KorelasiRow["x"]>("rata_compound");
  const [activeY, setActiveY] = React.useState<KorelasiRow["y"]>("score");
  const [activeGroup, setActiveGroup] = React.useState<string>("Semua");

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

  const activeCell = corrIndex.get(`${activeGroup}|${activeX}|${activeY}`);

  const secondaryY: KorelasiRow["y"] =
    activeY === "upvote_ratio" ? "score" : "upvote_ratio";

  const maxMedian = Math.max(
    kruskalData.median_score.negatif,
    kruskalData.median_score.netral,
    kruskalData.median_score.positif
  );

  const kwGroups = [
    {
      key: "negatif",
      label: "Negatif",
      n: kruskalData.n_per_grup.negatif,
      median: kruskalData.median_score.negatif,
      color: "var(--sentiment-neg)",
    },
    {
      key: "netral",
      label: "Netral",
      n: kruskalData.n_per_grup.netral,
      median: kruskalData.median_score.netral,
      color: "var(--sentiment-neu)",
    },
    {
      key: "positif",
      label: "Positif",
      n: kruskalData.n_per_grup.positif,
      median: kruskalData.median_score.positif,
      color: "var(--sentiment-pos)",
    },
  ];

  return (
    <div className="space-y-3.5">
      {/* Compact Command Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-0.5 min-w-0">
          <h1 className="text-lg sm:text-xl font-bold tracking-[-0.02em] text-[var(--text-primary)] leading-tight">
            Sentimen Negatif Memicu Diskusi Lebih Panjang, Bukan Score Lebih Tinggi
          </h1>
          <p className="text-xs sm:text-[13px] text-[var(--text-secondary)] max-w-[78ch] leading-snug">
            Kami menguji hubungan antara nada komentar di suatu unggahan dengan total score, rasio upvote, dan panjang diskusi pada 2.573 unggahan.
          </p>
          <p className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
            SPEARMAN_BONFERRONI (9 uji/grup) · KRUSKAL_WALLIS · n = 2.573 unggahan (&ge;10 komentar bersih)
          </p>
        </div>

        <div
          className="inline-flex shrink-0 flex-wrap items-center gap-0.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5"
          role="group"
          aria-label="Filter minimum komentar per post"
        >
          {[
            { val: 10, label: ">= 10 kom" },
            { val: 30, label: ">= 30 kom" },
            { val: 1, label: "Semua" },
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

      {/* Plain-Language Conclusion Callout */}
      <section aria-label="Kesimpulan utama korelasi engagement">
        <Card className="p-3 sm:p-3.5 border-s-2 border-s-[var(--accent-solid)] bg-[var(--bg-surface)]">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.05em] text-[var(--accent-text)]">
            Kesimpulan Utama · Pola Unggahan Kontroversial
          </p>
          <p className="text-xs sm:text-[13px] text-[var(--text-primary)] mt-1 leading-relaxed">
            Unggahan dengan banyak komentar negatif cenderung punya{" "}
            <strong>rasio upvote lebih rendah</strong> (&rho; = -0,236*) dan{" "}
            <strong>utas komentar lebih panjang</strong> (&rho; = +0,232*, mencapai +0,450* di r/MachineLearning), sementara pengaruh sentimen terhadap{" "}
            <strong>total score hampir nol</strong> (&rho; = +0,011). Pola ini adalah ciri khas unggahan kontroversial yang memicu perdebatan panjang tanpa otomatis menaikkan skor akhir.
          </p>
        </Card>
      </section>

      {/* Dense Kruskal-Wallis Telemetry Banner */}
      <section aria-label="Hasil uji Kruskal-Wallis">
        <Card className="p-3.5 sm:p-4 space-y-3">
          <div className="space-y-0.5 border-b border-[var(--border-subtle)] pb-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-[11px] font-semibold text-[var(--accent-text)]">
                KRUSKAL_01
              </span>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Median Score Unggahan Positif Lebih Tinggi, Tetapi Pengaruh Praktisnya Sangat Kecil
              </h2>
              <InfoTerm termKey="kruskal" />
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-snug">
              Artinya: secara statistik median score berbeda nyata antar kelompok sentimen (p = 0,0017), namun ukuran efek &epsilon;&sup2; = 0,0050 (&lt; 1%) membuktikan sentimen bukan penentu utama viralitas.
            </p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            <div className="lg:col-span-5 grid grid-cols-3 gap-2">
              <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2 sm:p-2.5 min-w-0">
                <p className="font-mono text-[10px] uppercase text-[var(--text-muted)] truncate">
                  KRUSKAL H
                </p>
                <p className="font-mono text-base sm:text-xl font-bold tabular-nums mt-0.5">
                  {fmtDec(kruskalData.H, 2)}
                </p>
              </div>
              <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2 sm:p-2.5 min-w-0">
                <p className="font-mono text-[10px] uppercase text-[var(--text-muted)] truncate">
                  P-VALUE
                </p>
                <p className="font-mono text-base sm:text-xl font-bold tabular-nums text-[var(--verified-text)] mt-0.5">
                  {fmtDec(kruskalData.p, 4)}
                </p>
              </div>
              <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2 sm:p-2.5 min-w-0">
                <p className="font-mono text-[10px] uppercase text-[var(--text-muted)] truncate">
                  EFEK (&epsilon;&sup2;)
                </p>
                <p className="font-mono text-base sm:text-xl font-bold tabular-nums mt-0.5">
                  {fmtDec(kruskalData.epsilon_kuadrat, 4)}
                </p>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {kwGroups.map((g) => (
                <div
                  key={g.key}
                  className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/70 p-2.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between font-mono text-[11px] tabular-nums">
                    <span className="font-semibold text-[var(--text-primary)]">
                      {g.label}
                    </span>
                    <span className="text-[var(--text-muted)]">
                      n={fmtInt(g.n)}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-sm bg-[var(--bg-hover)] overflow-hidden">
                    <div
                      className="h-full rounded-sm"
                      style={{
                        width: `${(g.median / maxMedian) * 100}%`,
                        backgroundColor: g.color,
                      }}
                    />
                  </div>
                  <p className="font-mono text-[11px] tabular-nums text-[var(--text-secondary)]">
                    Median score:{" "}
                    <strong className="text-[var(--text-primary)]">
                      {fmtInt(g.median)}
                    </strong>
                  </p>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </section>

      {/* Interactive Cross-Filtered Scatter Plots */}
      <section aria-label="Visualisasi scatter engagement">
        {loadError ? (
          <EmptyState title="Data unggahan gagal dimuat" description={loadError} />
        ) : !posts ? (
          <LoadingState label="Memuat 2.987 unggahan untuk scatter plot..." />
        ) : filteredPosts.length === 0 ? (
          <EmptyState
            title="Tidak ada unggahan yang cocok"
            description={`Tidak ada unggahan dengan >= ${minCommentsPost} komentar pada ${yearMin}-${yearMax}.`}
            actionLabel="Reset filter"
            onAction={() => {
              setMinCommentsPost(10);
              resetFilters();
            }}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
            {/* Primary Interactive Scatter (7 cols) synced with Matrix */}
            <Card className="lg:col-span-7 p-3.5 sm:p-4">
              <FigureHeader
                code="ENG_01"
                title={`Sebaran Unggahan: ${X_LABELS[activeX]} vs ${Y_LABELS[activeY]}`}
                subtitle={
                  activeCell
                    ? `Tafsir sel aktif (${activeGroup}): ${describeSpearman(activeCell.rho, activeCell.signifikan)} (ρ = ${fmtSignedDec(activeCell.rho, 3)}${activeCell.signifikan ? "*" : ""}). Setiap titik mewakili 1 unggahan Reddit.`
                    : `Menampilkan ${fmtInt(filteredPosts.length)} unggahan aktif.`
                }
                techMeta={
                  activeCell
                    ? `p_bonf = ${fmtPValue(activeCell.p_bonferroni)} · ${fmtInt(filteredPosts.length)} unggahan tampil (>= ${minCommentsPost} kom)`
                    : undefined
                }
                actions={
                  <div
                    className="inline-flex rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5"
                    role="group"
                    aria-label="Pilih sumbu Y scatter"
                  >
                    {(["score", "upvote_ratio", "comments"] as const).map((ym) => {
                      const active = activeY === ym;
                      return (
                        <button
                          key={ym}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setActiveY(ym)}
                          className={
                            active
                              ? "rounded bg-[var(--accent-solid)] px-2 min-h-7 text-[11px] font-semibold text-[var(--accent-fg)]"
                              : "rounded px-2 min-h-7 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                          }
                        >
                          {ym === "score"
                            ? "Score"
                            : ym === "upvote_ratio"
                              ? "Upvote"
                              : "Komentar"}
                        </button>
                      );
                    })}
                  </div>
                }
              />

              <EngagementScatterChart
                posts={filteredPosts}
                activeSubreddits={subreddits}
                xMetric={activeX}
                yMetric={activeY}
              />

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2 font-mono text-[11px] text-[var(--text-muted)]">
                <div className="flex flex-wrap items-center gap-3">
                  {subreddits.map((sub) => (
                    <span key={sub} className="inline-flex items-center gap-1.5">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: SUBREDDIT_META[sub].colorVar }}
                        aria-hidden="true"
                      />
                      <span>{SUBREDDIT_META[sub].label}</span>
                    </span>
                  ))}
                </div>
                <div className="inline-flex items-center gap-1">
                  <span>Sumbu X:</span>
                  {(["rata_compound", "pct_positif", "pct_negatif"] as const).map(
                    (xm) => (
                      <button
                        key={xm}
                        type="button"
                        onClick={() => setActiveX(xm)}
                        className={`rounded px-1.5 py-0.5 text-[10px] ${
                          activeX === xm
                            ? "bg-[var(--accent-soft)] text-[var(--accent-text)] font-semibold border border-[var(--accent-border)]"
                            : "hover:bg-[var(--bg-hover)]"
                        }`}
                      >
                        {X_LABELS[xm]}
                      </button>
                    )
                  )}
                </div>
              </div>
            </Card>

            {/* Secondary Reference Scatter (5 cols) */}
            <Card className="lg:col-span-5 p-3.5 sm:p-4">
              <FigureHeader
                code="ENG_02"
                title={`Pembanding Langsung: ${X_LABELS[activeX]} vs ${Y_LABELS[secondaryY]}`}
                subtitle="Artinya: bandingkan dua metrik berdampingan untuk melihat mengapa rasio upvote turun meski total score terlihat menyebar acak."
              />
              <EngagementScatterChart
                posts={filteredPosts}
                activeSubreddits={subreddits}
                xMetric={activeX}
                yMetric={secondaryY}
              />
              <div className="mt-2.5 border-t border-[var(--border-subtle)] pt-2 font-mono text-[11px] text-[var(--text-muted)]">
                Klik sel mana saja pada matriks Spearman di bawah untuk menyinkronkan kedua grafik scatter.
              </div>
            </Card>
          </div>
        )}
      </section>

      {/* Interactive Spearman Matrix Table */}
      <section aria-label="Matriks korelasi Spearman">
        <Card className="p-3.5 sm:p-4">
          <FigureHeader
            code="TAB_3.1"
            title={
              <span className="inline-flex items-center gap-1.5 flex-wrap">
                <span>Matriks Korelasi Spearman Lintas Grup + Koreksi Bonferroni</span>
                <InfoTerm termKey="spearman" />
                <InfoTerm termKey="bonferroni" />
              </span>
            }
            subtitle="Artinya: setiap sel dilengkapi tafsir arah dan kekuatan hubungan. Klik sel untuk langsung memperbarui sumbu grafik scatter di atas."
            techMeta="Tanda (*) menandakan p_bonferroni < 0,05 (9 uji per kelompok, n = 2.573 unggahan >= 10 komentar)."
            actions={
              <Badge tone="accent" className="whitespace-normal break-words max-w-full">
                Aktif: {X_LABELS[activeX]} × {Y_LABELS[activeY]} ({activeGroup})
              </Badge>
            }
          />

          <div className="overflow-x-auto -mx-3.5 sm:mx-0">
            <div className="inline-block min-w-full align-middle px-3.5 sm:px-0">
              <table className="w-full border-collapse text-xs text-start">
                <thead>
                  <tr className="border-b border-[var(--border-strong)]/40 font-mono text-[10px] font-semibold uppercase tracking-[0.04em] text-[var(--text-muted)]">
                    <th scope="col" className="py-2 pe-2 text-start">
                      Sentimen (X)
                    </th>
                    <th scope="col" className="py-2 px-2 text-start">
                      Engagement (Y)
                    </th>
                    <th scope="col" className="py-2 px-2 text-end">
                      Semua (2.573)
                    </th>
                    <th scope="col" className="py-2 px-2 text-end">
                      r/artificial (633)
                    </th>
                    <th scope="col" className="py-2 px-2 text-end">
                      r/MachineLearning (967)
                    </th>
                    <th scope="col" className="py-2 ps-2 text-end">
                      r/datascience (973)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {CORR_PAIRS.map((pair) => (
                    <tr
                      key={`${pair.x}-${pair.y}`}
                      className="hover:bg-[var(--bg-subtle)]/70 transition-colors duration-100"
                    >
                      <td className="py-2 pe-2 font-medium text-[var(--text-primary)] whitespace-nowrap">
                        {X_LABELS[pair.x]}
                      </td>
                      <td className="py-2 px-2 text-[var(--text-secondary)] whitespace-nowrap">
                        {Y_LABELS[pair.y]}
                      </td>
                      {CORR_GROUPS.map((group) => {
                        const cell = corrIndex.get(`${group}|${pair.x}|${pair.y}`);
                        const isSelected =
                          activeGroup === group &&
                          activeX === pair.x &&
                          activeY === pair.y;
                        if (!cell) {
                          return (
                            <td
                              key={group}
                              className="py-2 px-2 text-end font-mono text-[var(--text-muted)]"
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
                            className="py-1.5 px-1.5 text-end font-mono tabular-nums"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setActiveX(pair.x);
                                setActiveY(pair.y);
                                setActiveGroup(group);
                              }}
                              aria-pressed={isSelected}
                              title={`Klik untuk sorot scatter: p_bonf = ${fmtPValue(cell.p_bonferroni)}`}
                              className={`w-full rounded px-2 py-1 text-end transition-[background-color,border-color] duration-100 border ${
                                isSelected
                                  ? "border-[var(--accent-solid)] bg-[var(--accent-soft)] font-bold"
                                  : strongPos
                                    ? "border-transparent bg-[var(--sentiment-pos-soft)]/70 text-[var(--sentiment-pos-text)] hover:border-[var(--sentiment-pos)]/50"
                                    : strongNeg
                                      ? "border-transparent bg-[var(--sentiment-neg-soft)]/70 text-[var(--sentiment-neg-text)] hover:border-[var(--sentiment-neg)]/50"
                                      : "border-transparent text-[var(--text-muted)] hover:bg-[var(--bg-hover)]"
                              }`}
                            >
                              <span className="block font-semibold">
                                {fmtSignedDec(cell.rho, 3)}
                                {cell.signifikan ? "*" : ""}
                              </span>
                              <span className="block font-sans text-[10px] leading-tight mt-0.5">
                                {describeSpearman(cell.rho, cell.signifikan)}
                              </span>
                              <span className="block text-[9px] opacity-75">
                                {cell.signifikan
                                  ? `pb=${fmtPValue(cell.p_bonferroni)}`
                                  : "t.s."}
                              </span>
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Card>
      </section>
    </div>
  );
}
