"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Cpu,
  Download,
  Filter,
  LayoutDashboard,
  Menu,
  MessageSquareText,
  PanelLeftClose,
  PanelLeftOpen,
  Presentation,
  RotateCcw,
  ScatterChart,
  Search,
  TableProperties,
  TrendingUp,
  X,
} from "lucide-react";
import trenRaw from "@/data/tren_tahunan.json";
import metadataRaw from "@/data/metadata.json";
import { cn } from "@/lib/utils";
import {
  ALL_SUBREDDITS,
  fmtDec,
  fmtInt,
  SUBREDDIT_META,
  YEAR_MAX_BOUND,
  YEAR_MIN_BOUND,
} from "@/lib/format";
import type { MetadataPayload, TrenTahunanPayload } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { useGlobalFilters } from "./filter-context";
import { ThemeToggle } from "./theme-toggle";
import { CommandPalette } from "./command-palette";
import { PresentationBar, PresentationQaDialog } from "./presentation-bar";

const trenPayload = trenRaw as TrenTahunanPayload;
const metadata = metadataRaw as MetadataPayload;

interface NavItem {
  href: string;
  label: string;
  code: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

interface NavGroup {
  heading: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    heading: "Analisis Korpus",
    items: [
      {
        href: "/",
        label: "Command Center",
        code: "OVR",
        icon: LayoutDashboard,
      },
      {
        href: "/trends/",
        label: "Tren & Topik",
        code: "TRN",
        icon: TrendingUp,
      },
      {
        href: "/engagement/",
        label: "Engagement",
        code: "ENG",
        icon: ScatterChart,
      },
    ],
  },
  {
    heading: "Model & Audit",
    items: [
      {
        href: "/model/",
        label: "Model & Spark",
        code: "ML",
        icon: Cpu,
      },
      {
        href: "/explorer/",
        label: "Explorer & Validasi",
        code: "EXP",
        icon: TableProperties,
      },
    ],
  },
];

const YEARS = Array.from(
  { length: YEAR_MAX_BOUND - YEAR_MIN_BOUND + 1 },
  (_, i) => YEAR_MIN_BOUND + i
);

function normalizePath(path: string): string {
  if (!path || path === "/") return "/";
  return path.endsWith("/") ? path : `${path}/`;
}

function MedallionMark() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 26 26"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        x="1"
        y="1"
        width="24"
        height="24"
        rx="5"
        fill="var(--bg-surface)"
        stroke="var(--border-strong)"
        strokeWidth="1.25"
      />
      <rect x="5" y="6" width="16" height="3.2" rx="1" fill="var(--series-ml)" />
      <rect x="5" y="11.4" width="13" height="3.2" rx="1" fill="var(--series-ds)" />
      <rect x="5" y="16.8" width="10" height="3.2" rx="1" fill="var(--accent-solid)" />
    </svg>
  );
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = normalizePath(usePathname() || "/");
  const {
    subreddits,
    yearMin,
    yearMax,
    isDefault,
    presentationMode,
    toggleSubreddit,
    setYearRange,
    setCommandOpen,
    setPresentationMode,
    setQaOpen,
    resetFilters,
  } = useGlobalFilters();

  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = React.useState(false);
  const [exportMenuOpen, setExportMenuOpen] = React.useState(false);

  const mobileMenuBtnRef = React.useRef<HTMLButtonElement>(null);
  const mobileCloseBtnRef = React.useRef<HTMLButtonElement>(null);
  const exportMenuRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    setMobileOpen(false);
    setExportMenuOpen(false);
  }, [pathname]);

  React.useEffect(() => {
    if (!mobileOpen) return;
    mobileCloseBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileOpen(false);
        mobileMenuBtnRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  React.useEffect(() => {
    if (!exportMenuOpen) return;
    const onClickOutside = (e: MouseEvent) => {
      if (
        exportMenuRef.current &&
        !exportMenuRef.current.contains(e.target as Node)
      ) {
        setExportMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExportMenuOpen(false);
    };
    window.addEventListener("mousedown", onClickOutside);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("mousedown", onClickOutside);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [exportMenuOpen]);

  const closeMobileDrawer = React.useCallback(() => {
    setMobileOpen(false);
    mobileMenuBtnRef.current?.focus();
  }, []);

  const exportSnapshot = React.useCallback(
    (format: "json" | "csv") => {
      const activeYearly = trenPayload.tahunan.filter(
        (r) =>
          subreddits.includes(r.subreddit) &&
          r.year >= yearMin &&
          r.year <= yearMax
      );
      const activePosts = trenPayload.post_tahunan.filter(
        (r) =>
          subreddits.includes(r.subreddit) &&
          r.year >= yearMin &&
          r.year <= yearMax
      );
      const totalComments = activeYearly.reduce(
        (acc, r) => acc + r.n_komentar,
        0
      );
      const totalPosts = activePosts.reduce((acc, r) => acc + r.n_post, 0);

      let content = "";
      let mime = "";
      let filename = "";

      if (format === "json") {
        const snapshot = {
          generated_from: "PJBL_Sentimen_Reddit_AI_Spark.ipynb",
          filter: { subreddits, year_min: yearMin, year_max: yearMax },
          filtered_totals: {
            n_post: totalPosts,
            n_komentar_silver: totalComments,
          },
          corpus_baseline: metadata.ringkasan,
          yearly_breakdown: activeYearly,
        };
        content = JSON.stringify(snapshot, null, 2);
        mime = "application/json;charset=utf-8;";
        filename = `reddit_ai_snapshot_${yearMin}-${yearMax}.json`;
      } else {
        const header = [
          "subreddit",
          "year",
          "n_komentar",
          "rata_compound",
          "pct_positif",
          "pct_netral",
          "pct_negatif",
        ];
        const rows = activeYearly.map((r) =>
          [
            r.subreddit,
            r.year,
            r.n_komentar,
            r.rata_compound,
            r.pct_positif,
            r.pct_netral,
            r.pct_negatif,
          ].join(",")
        );
        content = [header.join(","), ...rows].join("\n");
        mime = "text/csv;charset=utf-8;";
        filename = `reddit_ai_snapshot_${yearMin}-${yearMax}.csv`;
      }

      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setExportMenuOpen(false);
    },
    [subreddits, yearMin, yearMax]
  );

  const silverRetentionPct =
    (metadata.ringkasan.n_komentar_silver /
      metadata.ringkasan.n_komentar_mentah) *
    100;
  const svmAccPct = metadata.ringkasan.svm_akurasi_mean * 100;

  const renderNavLinks = (isCollapsed: boolean) => (
    <nav
      aria-label="Navigasi utama"
      className="flex-1 overflow-y-auto overscroll-contain px-2 py-3 space-y-4"
    >
      {NAV_GROUPS.map((group) => (
        <div key={group.heading} className="space-y-1">
          {!isCollapsed ? (
            <p className="px-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.07em] text-[var(--text-muted)]">
              {group.heading}
            </p>
          ) : (
            <div
              className="mx-2 border-t border-[var(--border-subtle)]"
              aria-hidden="true"
            />
          )}
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    aria-label={isCollapsed ? item.label : undefined}
                    title={isCollapsed ? item.label : undefined}
                    className={cn(
                      "group relative flex items-center gap-2.5 rounded-md min-h-9 px-2.5 py-1.5 text-[13px] transition-[background-color,color,border-color] duration-150",
                      isCollapsed ? "justify-center px-0 min-h-10" : "justify-between",
                      isActive
                        ? "bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)] font-semibold"
                        : "text-[var(--text-secondary)] border border-transparent hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                    )}
                  >
                    {isActive ? (
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-1.5 start-0 w-[3px] rounded-e bg-[var(--accent-solid)]"
                      />
                    ) : null}
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0",
                          isActive
                            ? "text-[var(--accent-text)]"
                            : "text-[var(--text-muted)] group-hover:text-[var(--text-primary)]"
                        )}
                        strokeWidth={isActive ? 2.1 : 1.75}
                      />
                      {!isCollapsed ? (
                        <span className="truncate">{item.label}</span>
                      ) : null}
                    </span>
                    {!isCollapsed ? (
                      <span
                        className={cn(
                          "font-mono text-[10px] tracking-[0.04em]",
                          isActive
                            ? "text-[var(--accent-text)]"
                            : "text-[var(--text-muted)]"
                        )}
                      >
                        {item.code}
                      </span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="min-h-dvh flex bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:start-2 focus:z-50 focus:rounded-md focus:bg-[var(--accent-solid)] focus:px-3.5 py-2 focus:text-xs focus:font-semibold focus:text-[var(--accent-fg)]"
      >
        Langsung ke konten utama
      </a>

      {/* Desktop Left Sidebar Rail (~248px / collapsible to 64px) */}
      <aside
        aria-label="Bilah samping navigasi"
        className={cn(
          "hidden lg:flex lg:flex-col lg:sticky lg:top-0 lg:h-dvh shrink-0 border-e border-[var(--border-subtle)] bg-[var(--bg-subtle)] transition-[width] duration-150 ease-out",
          collapsed ? "w-16" : "w-[248px]"
        )}
      >
        <div
          className={cn(
            "flex items-center h-14 border-b border-[var(--border-subtle)] px-3",
            collapsed ? "justify-center" : "justify-between gap-2"
          )}
        >
          <Link
            href="/"
            className="flex items-center gap-2.5 min-w-0 rounded py-1"
            aria-label="Reddit AI Command Center Beranda"
          >
            <MedallionMark />
            {!collapsed ? (
              <div className="min-w-0">
                <p className="text-[13px] font-bold tracking-[-0.01em] leading-tight text-[var(--text-primary)] truncate">
                  Reddit AI · K6
                </p>
                <p className="font-mono text-[10px] uppercase tracking-[0.05em] text-[var(--text-muted)] truncate">
                  Telemetry Console
                </p>
              </div>
            ) : null}
          </Link>
          {!collapsed ? (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setCollapsed(true)}
              aria-expanded={!collapsed}
              aria-label="Ciutkan bilah samping"
              title="Ciutkan bilah samping"
              className="h-7 w-7 shrink-0"
            >
              <PanelLeftClose className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </Button>
          ) : null}
        </div>

        {collapsed ? (
          <div className="flex justify-center pt-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setCollapsed(false)}
              aria-expanded={!collapsed}
              aria-label="Perluas bilah samping"
              title="Perluas bilah samping"
              className="h-8 w-8"
            >
              <PanelLeftOpen className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </Button>
          </div>
        ) : null}

        {renderNavLinks(collapsed)}

        {/* Pipeline Version Panel */}
        {!collapsed ? (
          <div className="border-t border-[var(--border-subtle)] p-3 space-y-1.5 bg-[var(--bg-surface)]/55">
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.05em] text-[var(--text-muted)]">
              <span>Pipeline Stack</span>
              <span className="text-[var(--verified-text)] font-semibold">
                STATIC
              </span>
            </div>
            <p className="font-mono text-[11px] tabular-nums text-[var(--text-secondary)]">
              Spark {metadata.lingkungan.pyspark} · VADER {metadata.lingkungan.vaderSentiment}
            </p>
            <p className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
              MongoDB {metadata.mongodb.versi} · {fmtInt(metadata.ringkasan.n_komentar_silver)} silver
            </p>
            <p className="text-[11px] text-[var(--text-muted)] pt-0.5 border-t border-[var(--border-subtle)]">
              Kelompok 6 (A1) · TRPL IPB
            </p>
          </div>
        ) : null}
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi"
        >
          <div
            className="fixed inset-0 bg-black/60"
            onClick={closeMobileDrawer}
            aria-hidden="true"
          />
          <div className="relative z-10 flex w-[min(84vw,17.5rem)] flex-col bg-[var(--bg-subtle)] border-e border-[var(--border-subtle)] shadow-[var(--shadow-overlay)] h-dvh">
            <div className="flex items-center justify-between h-14 border-b border-[var(--border-subtle)] px-3.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <MedallionMark />
                <div className="min-w-0">
                  <p className="text-sm font-bold leading-tight truncate">
                    Reddit AI · K6
                  </p>
                  <p className="font-mono text-[10px] uppercase tracking-[0.05em] text-[var(--text-muted)]">
                    Telemetry Console
                  </p>
                </div>
              </div>
              <Button
                ref={mobileCloseBtnRef}
                variant="ghost"
                size="touch"
                onClick={closeMobileDrawer}
                aria-label="Tutup menu navigasi"
                className="px-0"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </Button>
            </div>
            {renderNavLinks(false)}
            <div className="border-t border-[var(--border-subtle)] p-3.5 font-mono text-[11px] text-[var(--text-muted)] space-y-0.5">
              <p className="text-[var(--text-secondary)] font-medium">
                Spark 4.0.1 · VADER 3.3.2 · MongoDB 7.0.48
              </p>
              <p>Kelompok 6 (A1) · TRPL IPB University</p>
            </div>
          </div>
        </div>
      ) : null}

      {/* Main Content Wrapper */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky Top Header (56px / h-14, backdrop-blur dose cap #1) */}
        <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 backdrop-blur-sm">
          <div className="flex items-center justify-between gap-2 px-3 sm:px-4 lg:px-5 h-14">
            {/* Left: Mobile menu + Command Palette Search Trigger */}
            <div className="flex items-center gap-2 min-w-0 flex-1 lg:flex-initial">
              <Button
                ref={mobileMenuBtnRef}
                variant="subtle"
                size="touch"
                onClick={() => setMobileOpen(true)}
                aria-label="Buka menu navigasi"
                aria-expanded={mobileOpen}
                className="lg:hidden px-0 shrink-0"
              >
                <Menu className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              </Button>

              <button
                type="button"
                onClick={() => setCommandOpen(true)}
                aria-label="Buka pencarian cepat Command Palette (Ctrl+K)"
                className="flex items-center justify-between gap-2 h-8 min-w-0 flex-1 sm:flex-initial sm:w-48 xl:w-44 2xl:w-60 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-[border-color,color] duration-150"
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  <Search className="h-3.5 w-3.5 shrink-0 text-[var(--accent-text)]" aria-hidden="true" />
                  <span className="truncate">Cari post / rute...</span>
                </span>
                <kbd className="hidden sm:inline-flex items-center rounded border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--text-secondary)] shrink-0">
                  CTRL K
                </kbd>
              </button>
            </div>

            {/* Center/Right: Desktop Quick Filters + Batch Badge + Export + Theme */}
            <div className="flex items-center gap-1.5 shrink-0">
              {/* Subreddit Quick Toggles */}
              <div
                className="hidden xl:flex items-center gap-1"
                role="group"
                aria-label="Filter subreddit global"
              >
                {ALL_SUBREDDITS.map((sub) => {
                  const active = subreddits.includes(sub);
                  const meta = SUBREDDIT_META[sub];
                  return (
                    <button
                      key={sub}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleSubreddit(sub)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-md border px-2 h-8 text-[11px] font-mono transition-[background-color,border-color,color] duration-150",
                        active
                          ? "bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-strong)]"
                          : "bg-transparent text-[var(--text-muted)] border-[var(--border-subtle)] opacity-60 hover:opacity-100"
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 rounded-[2px] shrink-0"
                        style={{
                          backgroundColor: active
                            ? meta.colorVar
                            : "var(--border-strong)",
                        }}
                      />
                      <span>{meta.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Year Range Quick Selector */}
              <div className="hidden md:flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 h-8">
                <label htmlFor="global-year-min" className="sr-only">
                  Tahun awal
                </label>
                <select
                  id="global-year-min"
                  value={yearMin}
                  onChange={(e) => setYearRange(Number(e.target.value), yearMax)}
                  className="bg-transparent font-mono text-[11px] font-medium text-[var(--text-primary)] tabular-nums focus-visible:outline-none"
                >
                  {YEARS.map((y) => (
                    <option
                      key={y}
                      value={y}
                      className="bg-[var(--bg-surface)] text-[var(--text-primary)]"
                    >
                      {y}
                    </option>
                  ))}
                </select>
                <span className="font-mono text-[10px] text-[var(--text-muted)]" aria-hidden="true">
                  -
                </span>
                <label htmlFor="global-year-max" className="sr-only">
                  Tahun akhir
                </label>
                <select
                  id="global-year-max"
                  value={yearMax}
                  onChange={(e) => setYearRange(yearMin, Number(e.target.value))}
                  className="bg-transparent font-mono text-[11px] font-medium text-[var(--text-primary)] tabular-nums focus-visible:outline-none"
                >
                  {YEARS.map((y) => (
                    <option
                      key={y}
                      value={y}
                      className="bg-[var(--bg-surface)] text-[var(--text-primary)]"
                    >
                      {y}
                    </option>
                  ))}
                </select>
              </div>

              {!isDefault ? (
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={resetFilters}
                  className="hidden md:inline-flex h-8"
                  aria-label="Reset filter global"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </Button>
              ) : null}

              {/* Mobile / Tablet Filter Drawer Trigger */}
              <Button
                variant={mobileFiltersOpen || !isDefault ? "primary" : "subtle"}
                size="sm"
                onClick={() => setMobileFiltersOpen((prev) => !prev)}
                aria-expanded={mobileFiltersOpen}
                aria-controls="mobile-global-filters"
                aria-label="Filter subreddit dan tahun"
                className="xl:hidden h-8 px-2 font-mono text-[11px]"
              >
                <Filter className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline tabular-nums">
                  {subreddits.length}/3 · {yearMin}-{yearMax}
                </span>
              </Button>

              {/* Factual Static Batch Badge (solid dot, zero pulse per R-19) */}
              <span className="hidden 2xl:inline-flex items-center gap-1.5 rounded-md border border-[var(--verified-solid)]/35 bg-[var(--verified-soft)] px-2 h-8 font-mono text-[10px] font-semibold tracking-[0.04em] text-[var(--verified-text)]">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-[var(--verified-solid)]"
                />
                <span>BATCH VERIFIED</span>
              </span>

              {/* Mode Presentasi Toggle */}
              <Button
                variant={presentationMode ? "primary" : "subtle"}
                size="sm"
                onClick={() => setPresentationMode((prev) => !prev)}
                aria-pressed={presentationMode}
                aria-label="Aktifkan atau nonaktifkan Mode Presentasi 5 Babak"
                title="Mode Presentasi (5 Babak & Panduan Q&A)"
                className="h-8 px-2.5 shrink-0"
              >
                <Presentation className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden md:inline text-xs">
                  {presentationMode ? "Presentasi: ON" : "Mode Presentasi"}
                </span>
              </Button>

              {/* Quick Q&A Button */}
              <Button
                variant="subtle"
                size="sm"
                onClick={() => setQaOpen(true)}
                aria-label="Buka Catatan Presentasi dan Q&A Penguji"
                title="Catatan Presentasi & Q&A Penguji"
                className="hidden sm:inline-flex h-8 px-2 shrink-0"
              >
                <MessageSquareText className="h-3.5 w-3.5 text-[var(--accent-text)]" aria-hidden="true" />
                <span className="hidden 2xl:inline text-xs">Q&amp;A</span>
              </Button>

              {/* Export Snapshot Dropdown */}
              <div ref={exportMenuRef} className="relative">
                <Button
                  variant="subtle"
                  size="sm"
                  onClick={() => setExportMenuOpen((prev) => !prev)}
                  aria-expanded={exportMenuOpen}
                  aria-haspopup="menu"
                  aria-label="Export snapshot data filter aktif"
                  className="h-8 px-2.5"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline text-xs">Export</span>
                </Button>
                {exportMenuOpen ? (
                  <div
                    role="menu"
                    className="absolute end-0 mt-1.5 w-52 rounded-lg border border-[var(--border-strong)]/60 bg-[var(--bg-elevated)] p-1 shadow-[var(--shadow-popover)] z-40"
                  >
                    <p className="px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.05em] text-[var(--text-muted)]">
                      Snapshot ({subreddits.length} sub · {yearMin}-{yearMax})
                    </p>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => exportSnapshot("json")}
                      className="w-full flex items-center justify-between rounded-md px-2.5 py-2 text-xs text-[var(--text-primary)] hover:bg-[var(--bg-hover)] text-start"
                    >
                      <span>Unduh Snapshot JSON</span>
                      <span className="font-mono text-[10px] text-[var(--accent-text)]">
                        .json
                      </span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => exportSnapshot("csv")}
                      className="w-full flex items-center justify-between rounded-md px-2.5 py-2 text-xs text-[var(--text-primary)] hover:bg-[var(--bg-hover)] text-start"
                    >
                      <span>Unduh Ringkasan CSV</span>
                      <span className="font-mono text-[10px] text-[var(--verified-text)]">
                        .csv
                      </span>
                    </button>
                  </div>
                ) : null}
              </div>

              <ThemeToggle />
            </div>
          </div>

          {/* Mobile & Tablet Collapsible Global Filter Bar */}
          {mobileFiltersOpen ? (
            <div
              id="mobile-global-filters"
              className="xl:hidden border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-3 space-y-2.5"
            >
              <div className="flex flex-wrap items-center gap-1.5">
                {ALL_SUBREDDITS.map((sub) => {
                  const active = subreddits.includes(sub);
                  const meta = SUBREDDIT_META[sub];
                  return (
                    <button
                      key={sub}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleSubreddit(sub)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-md border px-2.5 min-h-10 text-xs font-mono transition-colors duration-150",
                        active
                          ? "bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-strong)]"
                          : "bg-transparent text-[var(--text-muted)] border-[var(--border-subtle)] opacity-70"
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 rounded-[2px]"
                        style={{
                          backgroundColor: active
                            ? meta.colorVar
                            : "var(--border-strong)",
                        }}
                      />
                      <span>{meta.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2.5 md:hidden">
                <div>
                  <label
                    htmlFor="mobile-year-min"
                    className="block font-mono text-[10px] uppercase text-[var(--text-muted)] mb-1"
                  >
                    Tahun awal
                  </label>
                  <select
                    id="mobile-year-min"
                    value={yearMin}
                    onChange={(e) => setYearRange(Number(e.target.value), yearMax)}
                    className="w-full min-h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-base sm:text-xs font-mono tabular-nums text-[var(--text-primary)]"
                  >
                    {YEARS.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="mobile-year-max"
                    className="block font-mono text-[10px] uppercase text-[var(--text-muted)] mb-1"
                  >
                    Tahun akhir
                  </label>
                  <select
                    id="mobile-year-max"
                    value={yearMax}
                    onChange={(e) => setYearRange(yearMin, Number(e.target.value))}
                    className="w-full min-h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-base sm:text-xs font-mono tabular-nums text-[var(--text-primary)]"
                  >
                    {YEARS.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {!isDefault ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={resetFilters}
                  className="w-full min-h-10"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset filter (3 Subreddit · 2013-2023)</span>
                </Button>
              ) : null}
            </div>
          ) : null}
        </header>

        {/* Main Workspace Canvas (tight high-density padding) */}
        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 w-full max-w-[1600px] mx-auto px-3 sm:px-4 lg:px-5 py-3.5 sm:py-4 pb-6 min-w-0 focus:outline-none"
        >
          <PresentationBar />
          {children}
        </main>

        {/* Fixed Telemetry Status Footer Bar (40px / h-10) */}
        <footer className="sticky bottom-0 z-20 border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
          <div className="max-w-[1600px] mx-auto px-3 sm:px-4 lg:px-5 min-h-10 py-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 min-w-0">
              <span className="text-[var(--text-secondary)] font-semibold">
                PIPELINE: MEDALLION_SPARK_{metadata.lingkungan.pyspark}
              </span>
              <span className="hidden md:inline">
                DB: {metadata.mongodb.database} ({fmtDec(metadata.mongodb.ukuran_data_MB, 1)} MB)
              </span>
              <span className="hidden lg:inline">SEED: 42/123/2026</span>
            </div>

            <div className="flex items-center gap-3.5 shrink-0">
              <div className="hidden sm:flex items-center gap-1.5">
                <span>SILVER RETENTION</span>
                <span className="w-12 h-1.5 rounded-sm bg-[var(--bg-hover)] overflow-hidden inline-block">
                  <span
                    className="block h-full bg-[var(--verified-solid)]"
                    style={{ width: `${silverRetentionPct}%` }}
                  />
                </span>
                <span className="font-semibold text-[var(--verified-text)]">
                  {fmtDec(silverRetentionPct, 1)}%
                </span>
              </div>

              <div className="hidden md:flex items-center gap-1.5">
                <span>LINEARSVC ACC</span>
                <span className="w-12 h-1.5 rounded-sm bg-[var(--bg-hover)] overflow-hidden inline-block">
                  <span
                    className="block h-full bg-[var(--accent-solid)]"
                    style={{ width: `${svmAccPct}%` }}
                  />
                </span>
                <span className="font-semibold text-[var(--accent-text)]">
                  {fmtDec(svmAccPct, 1)}%
                </span>
              </div>

              <span className="font-semibold text-[var(--text-primary)]">
                {fmtInt(metadata.ringkasan.n_post)} POSTS
              </span>
            </div>
          </div>
        </footer>
      </div>

      {/* Command Palette Dialog (Ctrl+K) */}
      <CommandPalette />

      {/* Presentation Notes & Examiner Q&A Dialog */}
      <PresentationQaDialog />
    </div>
  );
}
