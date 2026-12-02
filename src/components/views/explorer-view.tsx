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
type SentimentFilter = "all" | "positif" | "netral" | "negatif" | "tanpa_komentar";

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
  const { subreddits, yearMin, yearMax, resetFilters } = useGlobalFilters();

  const [posts, setPosts] = React.useState<PostSentimenItem[] | null>(null);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const [searchQuery, setSearchQuery] = React.useState("");
  const deferredQuery = React.useDeferredValue(searchQuery.trim().toLowerCase());
  const [sentimentFilter, setSentimentFilter] =
    React.useState<SentimentFilter>("all");
  const [sortField, setSortField] = React.useState<SortField>("score");
  const [sortDir, setSortDir] = React.useState<"desc" | "asc">("desc");
  const [page, setPage] = React.useState(1);
  const [selectedPost, setSelectedPost] =
    React.useState<PostSentimenItem | null>(null);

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

  // Reset pagination whenever filters or sort change
  React.useEffect(() => {
    setPage(1);
  }, [subreddits, yearMin, yearMax, deferredQuery, sentimentFilter, sortField, sortDir]);

  const filteredPosts = React.useMemo(() => {
    if (!posts) return [];
    const matched: PostSentimenItem[] = [];
    for (const p of posts) {
      if (!subreddits.includes(p.sub)) continue;
      if (p.year < yearMin || p.year > yearMax) continue;
      if (sentimentFilter !== "all" && p.dominant !== sentimentFilter) continue;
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
    sentimentFilter,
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
      return <ArrowUpDown className="h-3.5 w-3.5 opacity-50" aria-hidden="true" />;
    }
    return sortDir === "desc" ? (
      <ArrowDown className="h-3.5 w-3.5 text-[var(--accent-solid)]" aria-hidden="true" />
    ) : (
      <ArrowUp className="h-3.5 w-3.5 text-[var(--accent-solid)]" aria-hidden="true" />
    );
  };

  const resetAllLocalAndGlobal = () => {
    setSearchQuery("");
    setSentimentFilter("all");
    resetFilters();
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="space-y-2 border-b border-[var(--border-subtle)] pb-6">
        <div className="space-y-1.5 max-w-3xl">
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold tracking-[-0.015em] leading-[1.2]">
            Eksplorasi 2.987 Unggahan dan Validasi Manual 300 Komentar
          </h1>
          <p className="text-sm sm:text-[15px] text-[var(--text-secondary)] text-pretty">
            Audit kesepakatan VADER dan LinearSVC terhadap anotator manusia (sampel acak berstrata seed 42), diikuti penelusuran interaktif seluruh 2.987 unggahan lapisan gold.
          </p>
        </div>
      </section>

      {/* Section 1: Manual Validation 300-Comment Audit Panel */}
      <section id="validasi-manual" aria-label="Ringkasan validasi manual 300 komentar">
        <Card className="p-5 sm:p-6">
          <FigureHeader
            code="Tab. 5.1"
            title="Validasi Manual Anotasi Buta (300 Komentar Sampel Uji Seed 42)"
            subtitle="100 komentar per label VADER (positif, netral, negatif) dianotasi tanpa melihat label otomatis. Hasil menegaskan bahwa VADER cenderung memberi label positif pada diskusi teknis yang dinilai netral oleh manusia."
            actions={<Badge tone="warning">Kesepakatan Rendah · &kappa; = 0,275</Badge>}
          />

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Key Validation KPIs (5/12) */}
            <div className="xl:col-span-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 p-3.5 space-y-1">
                  <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--text-muted)]">
                    Akurasi VADER (3 Kelas)
                  </p>
                  <p className="font-mono text-2xl font-semibold tabular-nums">
                    {fmtPct(validasiData.akurasi_vader_vs_manual_3kelas * 100, 1)}
                  </p>
                  <p className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                    {validasiData.cocok_3kelas}/{validasiData.total} · SK 95%{" "}
                    {fmtPct(validasiData.akurasi_3kelas_ci95[0] * 100, 1)}-
                    {fmtPct(validasiData.akurasi_3kelas_ci95[1] * 100, 1)}
                  </p>
                </div>

                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 p-3.5 space-y-1">
                  <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--text-muted)]">
                    Cohen&apos;s Kappa (3 Kelas)
                  </p>
                  <p className="font-mono text-2xl font-semibold tabular-nums">
                    {fmtDec(validasiData.kappa_vader_vs_manual_3kelas, 3)}
                  </p>
                  <p className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                    SK 95% {fmtDec(validasiData.kappa_3kelas_ci95[0], 3)}-
                    {fmtDec(validasiData.kappa_3kelas_ci95[1], 3)}
                  </p>
                </div>

                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 p-3.5 space-y-1">
                  <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--text-muted)]">
                    Biner Non-Netral (n={validasiData.n_biner})
                  </p>
                  <p className="font-mono text-lg font-semibold tabular-nums">
                    SVM {fmtPct(validasiData.akurasi_svm_vs_manual_biner * 100, 1)}
                  </p>
                  <p className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                    vs VADER {fmtPct(validasiData.akurasi_vader_vs_manual_biner * 100, 1)} (&kappa;{" "}
                    {fmtDec(validasiData.kappa_svm_vs_manual_biner, 3)} vs{" "}
                    {fmtDec(validasiData.kappa_vader_vs_manual_biner, 3)})
                  </p>
                </div>

                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 p-3.5 space-y-1">
                  <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--text-muted)]">
                    Est. Populasi Manusia
                  </p>
                  <p className="font-mono text-sm font-semibold tabular-nums">
                    {fmtPct(validasiData.estimasi_populasi_manual.positif * 100, 1)} /{" "}
                    {fmtPct(validasiData.estimasi_populasi_manual.netral * 100, 1)} /{" "}
                    {fmtPct(validasiData.estimasi_populasi_manual.negatif * 100, 1)}
                  </p>
                  <p className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                    Pos / Net / Neg (est. akurasi VADER{" "}
                    {fmtPct(validasiData.estimasi_akurasi_vader_populasi * 100, 1)})
                  </p>
                </div>
              </div>
            </div>

            {/* 3x3 Agreement Confusion Matrix (7/12) */}
            <div className="xl:col-span-7 overflow-x-auto -mx-5 sm:mx-0">
              <div className="inline-block min-w-full align-middle px-5 sm:px-0">
                <table className="w-full border-collapse text-xs sm:text-sm text-start">
                  <thead>
                    <tr className="border-b border-[var(--border-strong)]/40 text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--text-muted)]">
                      <th scope="col" className="py-2.5 pe-3 text-start">
                        Manual \ VADER
                      </th>
                      <th scope="col" className="py-2.5 px-3 text-end">
                        VADER Positif
                      </th>
                      <th scope="col" className="py-2.5 px-3 text-end">
                        VADER Netral
                      </th>
                      <th scope="col" className="py-2.5 px-3 text-end">
                        VADER Negatif
                      </th>
                      <th scope="col" className="py-2.5 ps-3 text-end">
                        Total Manual
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)] font-mono tabular-nums">
                    {validasiData.confusion_matrix.map((row) => (
                      <tr key={row.label_manual}>
                        <td className="py-3 pe-3 font-sans font-semibold capitalize text-[var(--text-primary)]">
                          Manual {row.label_manual}
                        </td>
                        <td
                          className={`py-3 px-3 text-end ${
                            row.label_manual === "positif"
                              ? "font-semibold bg-[var(--sentiment-pos-soft)] text-[var(--sentiment-pos-text)]"
                              : "text-[var(--text-secondary)]"
                          }`}
                        >
                          {row.vader_positif}
                        </td>
                        <td
                          className={`py-3 px-3 text-end ${
                            row.label_manual === "netral"
                              ? "font-semibold bg-[var(--sentiment-pos-soft)] text-[var(--sentiment-pos-text)]"
                              : "text-[var(--text-secondary)]"
                          }`}
                        >
                          {row.vader_netral}
                        </td>
                        <td
                          className={`py-3 px-3 text-end ${
                            row.label_manual === "negatif"
                              ? "font-semibold bg-[var(--sentiment-pos-soft)] text-[var(--sentiment-pos-text)]"
                              : "text-[var(--text-secondary)]"
                          }`}
                        >
                          {row.vader_negatif}
                        </td>
                        <td className="py-3 ps-3 text-end font-semibold text-[var(--text-primary)]">
                          {row.total_manual}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-[var(--border-strong)]/40 bg-[var(--bg-subtle)]/55 font-mono text-xs tabular-nums">
                      <td className="py-2.5 pe-3 font-sans font-semibold">
                        Precision VADER
                      </td>
                      <td className="py-2.5 px-3 text-end font-semibold">
                        {fmtPct(validasiData.precision_vader.positif * 100, 1)}
                      </td>
                      <td className="py-2.5 px-3 text-end font-semibold">
                        {fmtPct(validasiData.precision_vader.netral * 100, 1)}
                      </td>
                      <td className="py-2.5 px-3 text-end font-semibold">
                        {fmtPct(validasiData.precision_vader.negatif * 100, 1)}
                      </td>
                      <td className="py-2.5 ps-3 text-end font-semibold">
                        n = 300
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>
        </Card>
      </section>

      {/* Section 2: Interactive 2.987 Post Explorer */}
      <section aria-label="Tabel eksplorasi unggahan Reddit">
        <Card className="p-5 sm:p-6">
          <FigureHeader
            code="Tab. 5.2"
            title="Penjelajah Data Unggahan Reddit (Lapisan Gold)"
            subtitle="Cari judul, saring sentimen dominan, urutkan metrik engagement, dan klik baris untuk melihat rincian lengkap beserta tautan unggahan asli."
            actions={
              <Button
                variant="secondary"
                size="sm"
                onClick={exportCsv}
                disabled={filteredPosts.length === 0}
              >
                <Download className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Unduh CSV ({fmtInt(filteredPosts.length)})</span>
              </Button>
            }
          />

          {/* Local Filter Toolbar */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 mb-5 items-end">
            <div className="md:col-span-6 space-y-1">
              <label
                htmlFor="post-search"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Cari judul unggahan
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]"
                  aria-hidden="true"
                />
                <input
                  id="post-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Contoh: ChatGPT, Stable Diffusion, GPT-4, career"
                  className="w-full min-h-10 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] ps-9 pe-3 text-base sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                />
              </div>
            </div>

            <div className="md:col-span-4 space-y-1">
              <label
                htmlFor="sentiment-filter"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Sentimen dominan komentar
              </label>
              <select
                id="sentiment-filter"
                value={sentimentFilter}
                onChange={(e) =>
                  setSentimentFilter(e.target.value as SentimentFilter)
                }
                className="w-full min-h-10 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-base sm:text-sm text-[var(--text-primary)]"
              >
                <option value="all">Semua sentimen dominan</option>
                <option value="positif">Positif</option>
                <option value="netral">Netral</option>
                <option value="negatif">Negatif</option>
                <option value="tanpa_komentar">Tanpa komentar silver</option>
              </select>
            </div>

            <div className="md:col-span-2 flex items-center md:justify-end">
              <p
                role="status"
                aria-live="polite"
                className="text-xs font-mono tabular-nums text-[var(--text-muted)] py-2"
              >
                {posts
                  ? `${fmtInt(filteredPosts.length)} / ${fmtInt(posts.length)} post`
                  : "Memuat..."}
              </p>
            </div>
          </div>

          {loadError ? (
            <EmptyState
              title="Data unggahan tidak dapat dimuat"
              description={loadError}
            />
          ) : !posts ? (
            <LoadingState label="Memuat seluruh 2.987 unggahan lapisan gold..." />
          ) : filteredPosts.length === 0 ? (
            <EmptyState
              title={`Tidak ada unggahan yang cocok${deferredQuery ? ` untuk "${searchQuery}"` : ""}`}
              description="Kombinasi kata kunci, subreddit global, rentang tahun, dan filter sentimen dominan tidak menghasilkan unggahan."
              actionLabel="Reset semua filter"
              onAction={resetAllLocalAndGlobal}
            />
          ) : (
            <>
              <div className="overflow-x-auto -mx-5 sm:mx-0">
                <div className="inline-block min-w-full align-middle px-5 sm:px-0">
                  <table className="w-full border-collapse text-xs sm:text-sm text-start">
                    <thead>
                      <tr className="border-b border-[var(--border-strong)]/40 text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--text-muted)]">
                        <th scope="col" className="py-2.5 pe-3 text-start min-w-[260px]">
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
                          className="py-2.5 px-2 text-end"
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
                          className="py-2.5 px-2 text-end"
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
                          className="py-2.5 px-2 text-end"
                        >
                          <button
                            type="button"
                            onClick={() => toggleSort("upvoteRatio")}
                            className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                          >
                            <span>Upvote</span>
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
                          className="py-2.5 px-2 text-end"
                        >
                          <button
                            type="button"
                            onClick={() => toggleSort("nAnalyzed")}
                            className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                          >
                            <span>Kom. Silver</span>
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
                          className="py-2.5 px-2 text-end"
                        >
                          <button
                            type="button"
                            onClick={() => toggleSort("compound")}
                            className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                          >
                            <span>Compound</span>
                            {renderSortIcon("compound")}
                          </button>
                        </th>
                        <th scope="col" className="py-2.5 px-2 text-start">
                          Dominan
                        </th>
                        <th scope="col" className="py-2.5 ps-2 text-end">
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
                            className="hover:bg-[var(--bg-subtle)]/60 transition-colors duration-150"
                          >
                            <td className="py-3 pe-3 max-w-[380px]">
                              <p className="font-medium text-[var(--text-primary)] line-clamp-2 leading-snug">
                                {post.title}
                              </p>
                              <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-[var(--text-muted)]">
                                <span className="inline-flex items-center gap-1">
                                  <span
                                    className="h-2 w-2 rounded-[2px]"
                                    style={{ backgroundColor: subMeta.colorVar }}
                                    aria-hidden="true"
                                  />
                                  <span>{subMeta.label}</span>
                                </span>
                                {post.flair ? (
                                  <span>· {post.flair}</span>
                                ) : null}
                              </div>
                            </td>
                            <td className="py-3 px-2 text-end font-mono tabular-nums text-[var(--text-secondary)]">
                              {post.year}
                            </td>
                            <td className="py-3 px-2 text-end font-mono font-semibold tabular-nums">
                              {fmtInt(post.score)}
                            </td>
                            <td className="py-3 px-2 text-end font-mono tabular-nums text-[var(--text-secondary)]">
                              {fmtPct(post.upvoteRatio * 100, 0)}
                            </td>
                            <td className="py-3 px-2 text-end font-mono tabular-nums">
                              <span>{fmtInt(post.nAnalyzed)}</span>
                              <span className="block text-[10px] text-[var(--text-muted)]">
                                / {fmtInt(post.comments)} tot
                              </span>
                            </td>
                            <td className="py-3 px-2 text-end font-mono tabular-nums">
                              {post.compound !== null
                                ? fmtSignedDec(post.compound, 3)
                                : "–"}
                            </td>
                            <td className="py-3 px-2">
                              <SentimentBadge sentiment={post.dominant} />
                            </td>
                            <td className="py-3 ps-2 text-end">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setSelectedPost(post)}
                                aria-label={`Lihat rincian unggahan ${post.title}`}
                                className="min-h-8 px-2.5 text-xs"
                              >
                                Detail
                              </Button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Pagination Controls */}
              <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-t border-[var(--border-subtle)] pt-4">
                <p className="text-xs font-mono tabular-nums text-[var(--text-muted)]">
                  Menampilkan {fmtInt((safePage - 1) * PAGE_SIZE + 1)}-
                  {fmtInt(Math.min(safePage * PAGE_SIZE, filteredPosts.length))}{" "}
                  dari {fmtInt(filteredPosts.length)} unggahan (Halaman{" "}
                  {safePage} / {totalPages})
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={safePage <= 1}
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Sebelumnya</span>
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={safePage >= totalPages}
                  >
                    <span>Berikutnya</span>
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </Card>
      </section>

      {/* Post Detail Modal (Provides full text access for truncated titles) */}
      <ModalDialog
        open={selectedPost !== null}
        onClose={() => setSelectedPost(null)}
        title={selectedPost?.title ?? ""}
        subtitle={
          selectedPost
            ? `${SUBREDDIT_META[selectedPost.sub].label} · ID ${selectedPost.id} · Dipublikasikan ${selectedPost.date}${selectedPost.flair ? ` · Flair: ${selectedPost.flair}` : ""}`
            : undefined
        }
      >
        {selectedPost ? (
          <>
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono tabular-nums">
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 p-3">
                <dt className="font-sans text-[11px] text-[var(--text-muted)]">
                  Score
                </dt>
                <dd className="text-lg font-semibold mt-0.5">
                  {fmtInt(selectedPost.score)}
                </dd>
              </div>
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 p-3">
                <dt className="font-sans text-[11px] text-[var(--text-muted)]">
                  Upvote Ratio
                </dt>
                <dd className="text-lg font-semibold mt-0.5">
                  {fmtPct(selectedPost.upvoteRatio * 100, 1)}
                </dd>
              </div>
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 p-3">
                <dt className="font-sans text-[11px] text-[var(--text-muted)]">
                  Kom. Silver / Total
                </dt>
                <dd className="text-lg font-semibold mt-0.5">
                  {fmtInt(selectedPost.nAnalyzed)} / {fmtInt(selectedPost.comments)}
                </dd>
              </div>
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 p-3">
                <dt className="font-sans text-[11px] text-[var(--text-muted)]">
                  Rata-rata Compound
                </dt>
                <dd className="text-lg font-semibold mt-0.5">
                  {selectedPost.compound !== null
                    ? fmtSignedDec(selectedPost.compound, 4)
                    : "–"}
                </dd>
              </div>
            </dl>

            {selectedPost.nAnalyzed > 0 ? (
              <div className="space-y-2 rounded-lg border border-[var(--border-subtle)] p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[var(--text-secondary)]">
                    Komposisi Sentimen Komentar VADER
                  </span>
                  <SentimentBadge sentiment={selectedPost.dominant} />
                </div>
                <div className="flex h-3 w-full overflow-hidden rounded bg-[var(--bg-subtle)]">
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
                <div className="flex flex-wrap justify-between gap-2 text-xs font-mono tabular-nums text-[var(--text-secondary)]">
                  <span>Positif: {fmtPct(selectedPost.pctPos, 1)}</span>
                  <span>Netral: {fmtPct(selectedPost.pctNeu, 1)}</span>
                  <span>Negatif: {fmtPct(selectedPost.pctNeg, 1)}</span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">
                Unggahan ini tidak memiliki komentar yang lolos penyaringan lapisan silver (minimal 3 token non-bot/non-deleted).
              </p>
            )}

            {selectedPost.url ? (
              <div className="flex justify-end pt-2">
                <a
                  href={selectedPost.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-solid)] px-4 min-h-10 text-sm font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors"
                >
                  <span>Buka tautan sumber unggahan</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            ) : null}
          </>
        ) : null}
      </ModalDialog>
    </div>
  );
}
