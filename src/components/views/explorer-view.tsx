"use client";

import * as React from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Search,
} from "lucide-react";
import validasiRaw from "@/data/validasi_manual.json";
import { useGlobalFilters } from "@/components/layout/filter-context";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FigureHeader } from "@/components/ui/figure-header";
import { EmptyState, LoadingState } from "@/components/ui/empty-state";
import { ModalDialog } from "@/components/ui/dialog";
import { InfoTerm } from "@/components/ui/info-term";
import { RadialValidationGauge } from "@/components/charts/overview-charts";
import {
  fmtDec,
  fmtInt,
  fmtPct,
  fmtSignedDec,
  SENTIMENT_META,
  SUBREDDIT_META,
} from "@/lib/format";
import type { PostSentimenItem, ValidasiManualData } from "@/lib/types";

const validasiData = validasiRaw as ValidasiManualData;

type SortField =
  | "score"
  | "upvoteRatio"
  | "comments"
  | "nAnalyzed"
  | "compound"
  | "year";
type QuickFilter = "all" | "controversial" | "high_engagement" | "positif" | "netral";

const PAGE_SIZE = 25;

function SentimentBadge({
  sentiment,
}: {
  sentiment: PostSentimenItem["dominant"];
}) {
  const tone =
    sentiment === "positif"
      ? "positive"
      : sentiment === "negatif"
        ? "negative"
        : "neutral";
  return <Badge tone={tone}>{SENTIMENT_META[sentiment].label}</Badge>;
}

export function ExplorerView() {
  const {
    subreddits,
    yearMin,
    yearMax,
    explorerQuery,
    setExplorerQuery,
    resetFilters,
  } = useGlobalFilters();

  const [posts, setPosts] = React.useState<PostSentimenItem[] | null>(null);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const [searchQuery, setSearchQuery] = React.useState(explorerQuery);
  const deferredQuery = React.useDeferredValue(searchQuery.trim().toLowerCase());
  const [quickFilter, setQuickFilter] = React.useState<QuickFilter>("all");
  const [sortField, setSortField] = React.useState<SortField>("score");
  const [sortDir, setSortDir] = React.useState<"desc" | "asc">("desc");
  const [page, setPage] = React.useState(1);
  const [selectedPost, setSelectedPost] =
    React.useState<PostSentimenItem | null>(null);

  // Sync handoff search query from Command Palette, Overview Inspector, or Trends
  React.useEffect(() => {
    if (explorerQuery) {
      setSearchQuery(explorerQuery);
    }
  }, [explorerQuery]);

  React.useEffect(() => {
    let active = true;
    import("@/data/post_sentimen.json")
      .then((mod) => {
        if (active) setPosts(mod.default as PostSentimenItem[]);
      })
      .catch(() => {
        if (active) setLoadError("Gagal memuat daftar 2.987 unggahan.");
      });
    return () => {
      active = false;
    };
  }, []);

  React.useEffect(() => {
    setPage(1);
  }, [subreddits, yearMin, yearMax, deferredQuery, quickFilter, sortField, sortDir]);

  const filteredPosts = React.useMemo(() => {
    if (!posts) return [];
    const matched: PostSentimenItem[] = [];
    for (const p of posts) {
      if (!subreddits.includes(p.sub)) continue;
      if (p.year < yearMin || p.year > yearMax) continue;
      if (quickFilter === "controversial") {
        const isControversial =
          p.dominant === "negatif" || p.upvoteRatio < 0.85;
        if (!isControversial) continue;
      } else if (quickFilter === "high_engagement") {
        if (p.score < 1000) continue;
      } else if (quickFilter === "positif") {
        if (p.dominant !== "positif") continue;
      } else if (quickFilter === "netral") {
        if (p.dominant !== "netral") continue;
      }
      if (deferredQuery && !p.title.toLowerCase().includes(deferredQuery)) {
        continue;
      }
      matched.push(p);
    }

    const dir = sortDir === "desc" ? -1 : 1;
    return matched.sort((a, b) => {
      const av = a[sortField] ?? -999;
      const bv = b[sortField] ?? -999;
      if (av === bv) return b.score - a.score;
      return av > bv ? dir : -dir;
    });
  }, [
    posts,
    subreddits,
    yearMin,
    yearMax,
    quickFilter,
    deferredQuery,
    sortField,
    sortDir,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredPosts.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = React.useMemo(
    () =>
      filteredPosts.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredPosts, safePage]
  );

  const toggleSort = React.useCallback(
    (field: SortField) => {
      if (sortField === field) {
        setSortDir((prev) => (prev === "desc" ? "asc" : "desc"));
      } else {
        setSortField(field);
        setSortDir("desc");
      }
    },
    [sortField]
  );

  const exportCsv = React.useCallback(() => {
    if (filteredPosts.length === 0) return;
    const header = [
      "post_id",
      "subreddit",
      "year",
      "date",
      "post_title",
      "score",
      "upvote_ratio",
      "comments_total",
      "comments_analyzed",
      "rata_compound",
      "pct_positif",
      "pct_netral",
      "pct_negatif",
      "sentimen_dominan",
    ];
    const escapeCsv = (val: string | number | null) => {
      if (val === null || val === undefined) return "";
      const s = String(val);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const lines = [
      header.join(","),
      ...filteredPosts.map((r) =>
        [
          r.id,
          r.sub,
          r.year,
          r.date,
          r.title,
          r.score,
          r.upvoteRatio,
          r.comments,
          r.nAnalyzed,
          r.compound,
          r.pctPos,
          r.pctNeu,
          r.pctNeg,
          r.dominant,
        ]
          .map(escapeCsv)
          .join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `reddit_ai_posts_${yearMin}-${yearMax}_${filteredPosts.length}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [filteredPosts, yearMin, yearMax]);

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="h-3 w-3 opacity-50" aria-hidden="true" />;
    }
    return sortDir === "desc" ? (
      <ArrowDown className="h-3 w-3 text-[var(--accent-text)]" aria-hidden="true" />
    ) : (
      <ArrowUp className="h-3 w-3 text-[var(--accent-text)]" aria-hidden="true" />
    );
  };

  const resetAllLocalAndGlobal = () => {
    setSearchQuery("");
    setExplorerQuery("");
    setQuickFilter("all");
    resetFilters();
  };

  return (
    <div className="space-y-3.5">
      {/* Compact Command Header */}
      <div className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-0.5 min-w-0">
          <h1 className="text-lg sm:text-xl font-bold tracking-[-0.02em] text-[var(--text-primary)] leading-tight">
            Audit 300 Sampel Manual &amp; Eksplorasi 2.987 Unggahan Sumber
          </h1>
          <p className="text-xs sm:text-[13px] text-[var(--text-secondary)] max-w-[78ch] leading-snug">
            Kami menguji kejujuran label otomatis VADER terhadap anotasi manusia secara buta, lalu membuka seluruh 2.987 unggahan agar setiap temuan bisa diaudit langsung.
          </p>
          <p className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
            GOLD_POST_TABLE (2.987 unggahan) · BLIND_ANNOTATION_SEED42 (n = 300; 100 per kelas VADER)
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={exportCsv}
          disabled={filteredPosts.length === 0}
          className="shrink-0"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Export CSV ({fmtInt(filteredPosts.length)})</span>
        </Button>
      </div>

      {/* Compact Manual Validation 300-Comment Bento Panel */}
      <section id="validasi-manual" aria-label="Ringkasan validasi manual 300 komentar">
        <Card className="p-3.5 sm:p-4 space-y-3">
          <FigureHeader
            code="VAL_300"
            title={
              <span className="inline-flex items-center gap-1.5 flex-wrap">
                <span>Audit 300 Sampel Manual: VADER Terlalu Optimistis pada Diskusi Teknis</span>
                <InfoTerm termKey="kappa" />
              </span>
            }
            subtitle="Akurasi VADER terhadap penilaian manusia hanya 51,7% (κ = 0,275). Komentar teknis yang memuat kata seperti 'good', 'thanks', atau 'smart' sering dianggap positif oleh VADER padahal netral atau bernada kritik/sindiran, sehingga estimasi opini positif manusia sebenarnya sekitar 33,8% (bukan 58,77%)."
            techMeta="Sampel berstrata buta seed 42 (100 positif, 100 netral, 100 negatif VADER) · precision VADER Positif 42,0%, Netral 68,0%, Negatif 45,0%."
            actions={<Badge tone="warning">KAPPA 0,275</Badge>}
            className="mb-0"
          />

          <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/75 px-3 py-2 text-xs text-[var(--text-secondary)] leading-relaxed">
            <strong className="text-[var(--text-primary)]">Artinya bagi presentasi ini:</strong>{" "}
            tren tahunan dan uji korelasi di dashboard ini mengukur polaritas berbasis kamus VADER, bukan emosi absolut manusia. Pada subset non-netral (n = 144), model LinearSVC mencatat akurasi 61,8% (&kappa; = 0,249), sedikit di atas VADER (60,4%; &kappa; = 0,210).
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-center">
            {/* Radial Gauge + Compact Stat Cells (5 cols) */}
            <div className="xl:col-span-5 flex flex-col sm:flex-row items-center gap-3.5">
              <RadialValidationGauge
                accuracyPct={validasiData.akurasi_vader_vs_manual_3kelas * 100}
                kappa={validasiData.kappa_vader_vs_manual_3kelas}
                matched={validasiData.cocok_3kelas}
                total={validasiData.total}
              />
              <div className="flex-1 w-full grid grid-cols-2 gap-2 font-mono text-[11px] tabular-nums">
                <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2">
                  <p className="text-[10px] text-[var(--text-muted)]">SK 95% AKURASI</p>
                  <p className="font-semibold mt-0.5">
                    {fmtPct(validasiData.akurasi_3kelas_ci95[0] * 100, 1)}-
                    {fmtPct(validasiData.akurasi_3kelas_ci95[1] * 100, 1)}
                  </p>
                </div>
                <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2">
                  <p className="text-[10px] text-[var(--text-muted)]">SK 95% KAPPA</p>
                  <p className="font-semibold mt-0.5">
                    {fmtDec(validasiData.kappa_3kelas_ci95[0], 3)}-
                    {fmtDec(validasiData.kappa_3kelas_ci95[1], 3)}
                  </p>
                </div>
                <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2">
                  <p className="text-[10px] text-[var(--text-muted)]">BINER (n=144)</p>
                  <p className="font-semibold text-[var(--accent-text)] mt-0.5">
                    SVM {fmtPct(validasiData.akurasi_svm_vs_manual_biner * 100, 1)}
                  </p>
                  <p className="text-[10px] text-[var(--text-muted)]">
                    VADER {fmtPct(validasiData.akurasi_vader_vs_manual_biner * 100, 1)}
                  </p>
                </div>
                <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2">
                  <p className="text-[10px] text-[var(--text-muted)]">EST. MANUSIA</p>
                  <p className="font-semibold mt-0.5">
                    33,8 / 35,3 / 30,9%
                  </p>
                  <p className="text-[10px] text-[var(--text-muted)]">
                    Pos / Net / Neg
                  </p>
                </div>
              </div>
            </div>

            {/* 3x3 Agreement Matrix (7 cols) */}
            <div className="xl:col-span-7 overflow-x-auto -mx-3.5 sm:mx-0">
              <div className="inline-block min-w-full align-middle px-3.5 sm:px-0">
                <table className="w-full border-collapse text-xs text-start">
                  <thead>
                    <tr className="border-b border-[var(--border-strong)]/40 font-mono text-[10px] font-semibold uppercase text-[var(--text-muted)]">
                      <th scope="col" className="py-1.5 pe-2 text-start">
                        Manual \ VADER
                      </th>
                      <th scope="col" className="py-1.5 px-2 text-end">
                        VADER Pos
                      </th>
                      <th scope="col" className="py-1.5 px-2 text-end">
                        VADER Net
                      </th>
                      <th scope="col" className="py-1.5 px-2 text-end">
                        VADER Neg
                      </th>
                      <th scope="col" className="py-1.5 ps-2 text-end">
                        Total
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)] font-mono tabular-nums">
                    {validasiData.confusion_matrix.map((row) => (
                      <tr key={row.label_manual}>
                        <td className="py-1.5 pe-2 font-sans font-semibold capitalize text-[var(--text-primary)]">
                          Manual {row.label_manual}
                        </td>
                        <td
                          className={`py-1.5 px-2 text-end ${
                            row.label_manual === "positif"
                              ? "font-bold bg-[var(--sentiment-pos-soft)] text-[var(--sentiment-pos-text)]"
                              : "text-[var(--text-secondary)]"
                          }`}
                        >
                          {row.vader_positif}
                        </td>
                        <td
                          className={`py-1.5 px-2 text-end ${
                            row.label_manual === "netral"
                              ? "font-bold bg-[var(--sentiment-pos-soft)] text-[var(--sentiment-pos-text)]"
                              : "text-[var(--text-secondary)]"
                          }`}
                        >
                          {row.vader_netral}
                        </td>
                        <td
                          className={`py-1.5 px-2 text-end ${
                            row.label_manual === "negatif"
                              ? "font-bold bg-[var(--sentiment-pos-soft)] text-[var(--sentiment-pos-text)]"
                              : "text-[var(--text-secondary)]"
                          }`}
                        >
                          {row.vader_negatif}
                        </td>
                        <td className="py-1.5 ps-2 text-end font-semibold text-[var(--text-primary)]">
                          {row.total_manual}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-[var(--border-strong)]/40 bg-[var(--bg-subtle)]/70 font-mono text-[11px] tabular-nums">
                      <td className="py-1.5 pe-2 font-sans font-semibold">
                        Precision VADER
                      </td>
                      <td className="py-1.5 px-2 text-end font-semibold">
                        {fmtPct(validasiData.precision_vader.positif * 100, 1)}
                      </td>
                      <td className="py-1.5 px-2 text-end font-semibold">
                        {fmtPct(validasiData.precision_vader.netral * 100, 1)}
                      </td>
                      <td className="py-1.5 px-2 text-end font-semibold">
                        {fmtPct(validasiData.precision_vader.negatif * 100, 1)}
                      </td>
                      <td className="py-1.5 ps-2 text-end font-semibold">
                        n=300
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>
        </Card>
      </section>

      {/* Dense ~42px Post Explorer Table */}
      <section aria-label="Tabel eksplorasi unggahan Reddit">
        <Card className="p-3.5 sm:p-4 space-y-3">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between border-b border-[var(--border-subtle)] pb-2.5">
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] font-semibold text-[var(--accent-text)]">
                  EXP_2987
                </span>
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  Telusuri 2.987 Unggahan Sumber Reddit
                </h2>
                <InfoTerm termKey="vader" label="Skor Emosi VADER" />
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                Cari kata kunci topik (ChatGPT, Getty, layoffs), pilih filter cepat, atau urutkan kolom untuk memeriksa bukti utas asli.
              </p>
            </div>
          </div>

          {/* Compact Search + Quick-Filter Chips Toolbar */}
          <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 max-w-md">
              <label htmlFor="post-search" className="sr-only">
                Cari judul unggahan
              </label>
              <Search
                className="pointer-events-none absolute start-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--text-muted)]"
                aria-hidden="true"
              />
              <input
                id="post-search"
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (!e.target.value) setExplorerQuery("");
                }}
                placeholder="Filter judul: ChatGPT, Diffusion, GPT-4, career..."
                className="w-full min-h-9 rounded-md border border-[var(--border-strong)] bg-[var(--bg-subtle)] ps-8 pe-3 text-base sm:text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <div
                className="inline-flex flex-wrap items-center gap-1"
                role="group"
                aria-label="Filter cepat unggahan"
              >
                {(
                  [
                    { id: "all", label: "Semua" },
                    { id: "controversial", label: "Kontroversial / Negatif" },
                    { id: "high_engagement", label: "High Engagement (>=1k)" },
                    { id: "positif", label: "Positif" },
                    { id: "netral", label: "Netral" },
                  ] as { id: QuickFilter; label: string }[]
                ).map((chip) => {
                  const active = quickFilter === chip.id;
                  return (
                    <button
                      key={chip.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setQuickFilter(chip.id)}
                      className={
                        active
                          ? "rounded-md bg-[var(--accent-solid)] px-2.5 min-h-8 text-[11px] font-semibold text-[var(--accent-fg)]"
                          : "rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 min-h-8 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                      }
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>

              <span
                role="status"
                aria-live="polite"
                className="font-mono text-[11px] tabular-nums text-[var(--text-muted)] ms-1"
              >
                {posts
                  ? `${fmtInt(filteredPosts.length)} / ${fmtInt(posts.length)} post`
                  : "Memuat..."}
              </span>
            </div>
          </div>

          {loadError ? (
            <EmptyState
              title="Data unggahan tidak dapat dimuat"
              description={loadError}
            />
          ) : !posts ? (
            <LoadingState label="Memuat 2.987 unggahan lapisan gold..." />
          ) : filteredPosts.length === 0 ? (
            <EmptyState
              title={`Tidak ada unggahan yang cocok${deferredQuery ? ` untuk "${searchQuery}"` : ""}`}
              description="Kombinasi kata kunci, filter cepat, dan filter global subreddit/tahun tidak menghasilkan unggahan."
              actionLabel="Reset semua filter"
              onAction={resetAllLocalAndGlobal}
            />
          ) : (
            <>
              <div className="overflow-x-auto -mx-3.5 sm:mx-0">
                <div className="inline-block min-w-full align-middle px-3.5 sm:px-0">
                  <table className="w-full border-collapse text-xs text-start">
                    <thead>
                      <tr className="border-b border-[var(--border-strong)]/40 font-mono text-[10px] font-semibold uppercase tracking-[0.04em] text-[var(--text-muted)]">
                        <th scope="col" className="py-2 pe-2 text-start min-w-[260px]">
                          Judul Unggahan &amp; Subreddit
                        </th>
                        <th
                          scope="col"
                          aria-sort={
                            sortField === "year"
                              ? sortDir === "asc"
                                ? "ascending"
                                : "descending"
                              : "none"
                          }
                          className="py-2 px-2 text-end"
                        >
                          <button
                            type="button"
                            onClick={() => toggleSort("year")}
                            className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                          >
                            <span>Tahun</span>
                            {renderSortIcon("year")}
                          </button>
                        </th>
                        <th
                          scope="col"
                          aria-sort={
                            sortField === "score"
                              ? sortDir === "asc"
                                ? "ascending"
                                : "descending"
                              : "none"
                          }
                          className="py-2 px-2 text-end"
                        >
                          <button
                            type="button"
                            onClick={() => toggleSort("score")}
                            className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                          >
                            <span>Score</span>
                            {renderSortIcon("score")}
                          </button>
                        </th>
                        <th
                          scope="col"
                          aria-sort={
                            sortField === "upvoteRatio"
                              ? sortDir === "asc"
                                ? "ascending"
                                : "descending"
                              : "none"
                          }
                          className="py-2 px-2 text-end whitespace-nowrap"
                        >
                          <button
                            type="button"
                            onClick={() => toggleSort("upvoteRatio")}
                            className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                          >
                            <span>Rasio Upvote</span>
                            {renderSortIcon("upvoteRatio")}
                          </button>
                        </th>
                        <th
                          scope="col"
                          aria-sort={
                            sortField === "nAnalyzed"
                              ? sortDir === "asc"
                                ? "ascending"
                                : "descending"
                              : "none"
                          }
                          className="py-2 px-2 text-end whitespace-nowrap"
                        >
                          <button
                            type="button"
                            onClick={() => toggleSort("nAnalyzed")}
                            className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                          >
                            <span>Jml Komentar</span>
                            {renderSortIcon("nAnalyzed")}
                          </button>
                        </th>
                        <th
                          scope="col"
                          aria-sort={
                            sortField === "compound"
                              ? sortDir === "asc"
                                ? "ascending"
                                : "descending"
                              : "none"
                          }
                          className="py-2 px-2 text-start min-w-[140px] whitespace-nowrap"
                        >
                          <button
                            type="button"
                            onClick={() => toggleSort("compound")}
                            className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                          >
                            <span>Skor Emosi VADER</span>
                            {renderSortIcon("compound")}
                          </button>
                        </th>
                        <th scope="col" className="py-2 px-2 text-start whitespace-nowrap">
                          Sentimen Dominan
                        </th>
                        <th scope="col" className="py-2 ps-2 text-end">
                          Rincian
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {pageRows.map((post) => {
                        const subMeta = SUBREDDIT_META[post.sub];
                        return (
                          <tr
                            key={post.id}
                            className="h-[42px] hover:bg-[var(--bg-hover)]/65 transition-colors duration-100"
                          >
                            <td className="py-1.5 pe-2 max-w-[380px]">
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  aria-hidden="true"
                                  className="h-2 w-2 rounded-[2px] shrink-0"
                                  style={{ backgroundColor: subMeta.colorVar }}
                                />
                                <p className="font-medium text-[var(--text-primary)] truncate">
                                  {post.title}
                                </p>
                              </div>
                              <p className="font-mono text-[10px] text-[var(--text-muted)] ps-4 truncate">
                                {subMeta.label}
                                {post.flair ? ` · ${post.flair}` : ""}
                              </p>
                            </td>
                            <td className="py-1.5 px-2 text-end font-mono tabular-nums text-[var(--text-secondary)]">
                              {post.year}
                            </td>
                            <td className="py-1.5 px-2 text-end font-mono font-semibold tabular-nums">
                              {fmtInt(post.score)}
                            </td>
                            <td className="py-1.5 px-2 text-end font-mono tabular-nums text-[var(--text-secondary)]">
                              {fmtPct(post.upvoteRatio * 100, 0)}
                            </td>
                            <td className="py-1.5 px-2 text-end font-mono tabular-nums">
                              {fmtInt(post.nAnalyzed)}
                            </td>
                            <td className="py-1.5 px-2">
                              {post.nAnalyzed > 0 ? (
                                <div className="flex items-center gap-2">
                                  <div
                                    className="flex h-2 w-16 overflow-hidden rounded-sm bg-[var(--bg-subtle)] shrink-0"
                                    aria-hidden="true"
                                  >
                                    <div
                                      style={{
                                        width: `${post.pctPos ?? 0}%`,
                                        backgroundColor: "var(--sentiment-pos)",
                                      }}
                                    />
                                    <div
                                      style={{
                                        width: `${post.pctNeu ?? 0}%`,
                                        backgroundColor: "var(--sentiment-neu)",
                                      }}
                                    />
                                    <div
                                      style={{
                                        width: `${post.pctNeg ?? 0}%`,
                                        backgroundColor: "var(--sentiment-neg)",
                                      }}
                                    />
                                  </div>
                                  <span className="font-mono text-[11px] tabular-nums text-[var(--text-secondary)]">
                                    {fmtSignedDec(post.compound, 2)}
                                  </span>
                                </div>
                              ) : (
                                <span className="font-mono text-[10px] text-[var(--text-muted)]">
                                  tanpa komentar bersih
                                </span>
                              )}
                            </td>
                            <td className="py-1.5 px-2 whitespace-nowrap">
                              {post.nAnalyzed > 0 ? (
                                <SentimentBadge sentiment={post.dominant} />
                              ) : (
                                <span className="font-mono text-[10px] text-[var(--text-muted)]">
                                  –
                                </span>
                              )}
                            </td>
                            <td className="py-1.5 ps-2 text-end">
                              <Button
                                variant="ghost"
                                size="xs"
                                onClick={() => setSelectedPost(post)}
                                aria-label={`Lihat rincian unggahan ${post.title}`}
                              >
                                Rincian
                              </Button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Compact Pagination */}
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-t border-[var(--border-subtle)] pt-3">
                <p className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                  Baris {fmtInt((safePage - 1) * PAGE_SIZE + 1)}-
                  {fmtInt(Math.min(safePage * PAGE_SIZE, filteredPosts.length))}{" "}
                  dari {fmtInt(filteredPosts.length)} · Halaman {safePage} / {totalPages}
                </p>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="secondary"
                    size="xs"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={safePage <= 1}
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Sebelumnya</span>
                  </Button>
                  <Button
                    variant="secondary"
                    size="xs"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={safePage >= totalPages}
                  >
                    <span>Berikutnya</span>
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </Card>
      </section>

      {/* Post Detail Modal */}
      <ModalDialog
        open={selectedPost !== null}
        onClose={() => setSelectedPost(null)}
        title={selectedPost?.title ?? ""}
        subtitle={
          selectedPost
            ? `${SUBREDDIT_META[selectedPost.sub].label} · ID ${selectedPost.id} · ${selectedPost.date}${selectedPost.flair ? ` · ${selectedPost.flair}` : ""}`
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
                <dt className="text-[10px] text-[var(--text-muted)]">SILVER / TOT</dt>
                <dd className="text-base font-bold mt-0.5">
                  {fmtInt(selectedPost.nAnalyzed)} / {fmtInt(selectedPost.comments)}
                </dd>
              </div>
              <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5">
                <dt className="text-[10px] text-[var(--text-muted)]">COMPOUND</dt>
                <dd className="text-base font-bold mt-0.5">
                  {selectedPost.compound !== null
                    ? fmtSignedDec(selectedPost.compound, 4)
                    : "–"}
                </dd>
              </div>
            </dl>

            {selectedPost.nAnalyzed > 0 ? (
              <div className="space-y-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/70 p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                    KOMPOSISI VADER
                  </span>
                  <SentimentBadge sentiment={selectedPost.dominant} />
                </div>
                <div className="flex h-2.5 w-full overflow-hidden rounded-sm gap-[2px]">
                  <div
                    style={{
                      width: `${selectedPost.pctPos ?? 0}%`,
                      backgroundColor: "var(--sentiment-pos)",
                    }}
                  />
                  <div
                    style={{
                      width: `${selectedPost.pctNeu ?? 0}%`,
                      backgroundColor: "var(--sentiment-neu)",
                    }}
                  />
                  <div
                    style={{
                      width: `${selectedPost.pctNeg ?? 0}%`,
                      backgroundColor: "var(--sentiment-neg)",
                    }}
                  />
                </div>
                <div className="flex flex-wrap justify-between gap-2 font-mono text-[11px] tabular-nums text-[var(--text-secondary)]">
                  <span>Positif: {fmtPct(selectedPost.pctPos, 1)}</span>
                  <span>Netral: {fmtPct(selectedPost.pctNeu, 1)}</span>
                  <span>Negatif: {fmtPct(selectedPost.pctNeg, 1)}</span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">
                Unggahan ini tidak memiliki komentar yang lolos lapisan silver (&ge;3 token non-bot/non-deleted).
              </p>
            )}

            {selectedPost.url ? (
              <div className="flex justify-end pt-1">
                <a
                  href={selectedPost.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-solid)] px-3.5 min-h-9 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors"
                >
                  <span>Buka tautan sumber</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            ) : null}
          </>
        ) : null}
      </ModalDialog>
    </div>
  );
}
