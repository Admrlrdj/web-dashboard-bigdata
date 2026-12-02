"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Cpu,
  Filter,
  LayoutDashboard,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  ScatterChart,
  TableProperties,
  TrendingUp,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  ALL_SUBREDDITS,
  SUBREDDIT_META,
  YEAR_MAX_BOUND,
  YEAR_MIN_BOUND,
} from "@/lib/format";
import { Button } from "@/components/ui/button";
import { useGlobalFilters } from "./filter-context";
import { ThemeToggle } from "./theme-toggle";

interface NavItem {
  href: string;
  label: string;
  caption: string;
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
        label: "Overview",
        caption: "KPI, audit & komparasi",
        icon: LayoutDashboard,
      },
      {
        href: "/trends/",
        label: "Tren & Topik",
        caption: "2013-2023 & istilah naik",
        icon: TrendingUp,
      },
      {
        href: "/engagement/",
        label: "Engagement",
        caption: "Spearman & Kruskal-Wallis",
        icon: ScatterChart,
      },
    ],
  },
  {
    heading: "Model & Validasi",
    items: [
      {
        href: "/model/",
        label: "Model & Spark",
        caption: "LinearSVC, bobot & speedup",
        icon: Cpu,
      },
      {
        href: "/explorer/",
        label: "Explorer & Validasi",
        caption: "2.987 post & 300 manual",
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
      width="26"
      height="26"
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
        rx="6"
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
    toggleSubreddit,
    setYearRange,
    resetFilters,
  } = useGlobalFilters();

  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = React.useState(false);
  const mobileMenuBtnRef = React.useRef<HTMLButtonElement>(null);
  const mobileCloseBtnRef = React.useRef<HTMLButtonElement>(null);

  // Close mobile drawer on route change
  React.useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Escape handling & focus management for mobile drawer (R-32, better-accessibility)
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

  const closeMobileDrawer = React.useCallback(() => {
    setMobileOpen(false);
    mobileMenuBtnRef.current?.focus();
  }, []);

  const renderNavLinks = (isCollapsed: boolean) => (
    <nav aria-label="Navigasi utama" className="flex-1 overflow-y-auto overscroll-contain px-2.5 py-4 space-y-6">
      {NAV_GROUPS.map((group) => (
        <div key={group.heading} className="space-y-1.5">
          {!isCollapsed ? (
            <p className="px-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">
              {group.heading}
            </p>
          ) : (
            <div className="mx-2 border-t border-[var(--border-subtle)]" aria-hidden="true" />
          )}
          <ul className="space-y-1">
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    aria-label={isCollapsed ? `${item.label}: ${item.caption}` : undefined}
                    title={isCollapsed ? `${item.label} (${item.caption})` : undefined}
                    className={cn(
                      "group relative flex items-center gap-3 rounded-lg min-h-11 px-2.5 py-2 transition-[background-color,color,border-color] duration-150",
                      isCollapsed ? "justify-center px-0" : "justify-start",
                      isActive
                        ? "bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)] font-semibold"
                        : "text-[var(--text-secondary)] border border-transparent hover:bg-[var(--bg-hover)]/75 hover:text-[var(--text-primary)]"
                    )}
                  >
                    {isActive ? (
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-2 start-0 w-[3px] rounded-e-full bg-[var(--accent-solid)]"
                      />
                    ) : null}
                    <Icon
                      className={cn(
                        "h-[18px] w-[18px] shrink-0",
                        isActive
                          ? "text-[var(--accent-solid)]"
                          : "text-[var(--text-muted)] group-hover:text-[var(--text-primary)]"
                      )}
                      strokeWidth={isActive ? 2.1 : 1.75}
                    />
                    {!isCollapsed ? (
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm leading-tight">
                          {item.label}
                        </span>
                        <span className="block truncate text-[11px] font-normal text-[var(--text-muted)] mt-0.5">
                          {item.caption}
                        </span>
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
      {/* Skip link for keyboard navigation (WCAG 2.4.1) */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-50 focus:rounded-lg focus:bg-[var(--accent-solid)] focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-[var(--accent-fg)]"
      >
        Langsung ke konten utama
      </a>

      {/* Desktop Sidebar Rail */}
      <aside
        aria-label="Bilah samping navigasi"
        className={cn(
          "hidden lg:flex lg:flex-col lg:sticky lg:top-0 lg:h-dvh shrink-0 border-e border-[var(--border-subtle)] bg-[var(--bg-subtle)] transition-[width] duration-200 ease-out",
          collapsed ? "w-[4.5rem]" : "w-64"
        )}
      >
        {/* Brand Masthead */}
        <div
          className={cn(
            "flex items-center h-16 border-b border-[var(--border-subtle)] px-3.5",
            collapsed ? "justify-center" : "justify-between gap-2"
          )}
        >
          <Link
            href="/"
            className={cn(
              "flex items-center gap-2.5 min-w-0 rounded-md py-1",
              collapsed && "justify-center"
            )}
            aria-label="Reddit AI Kelompok 6 Beranda"
          >
            <MedallionMark />
            {!collapsed ? (
              <div className="min-w-0">
                <p className="font-editorial text-[15px] font-semibold leading-tight text-[var(--text-primary)] truncate">
                  Reddit AI · K6
                </p>
                <p className="text-[11px] text-[var(--text-muted)] truncate">
                  PJBL Big Data · IPB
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
              className="h-8 w-8 shrink-0"
            >
              <PanelLeftClose className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </Button>
          ) : null}
        </div>

        {collapsed ? (
          <div className="flex justify-center pt-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setCollapsed(false)}
              aria-expanded={!collapsed}
              aria-label="Perluas bilah samping"
              title="Perluas bilah samping"
              className="h-9 w-9"
            >
              <PanelLeftOpen className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </Button>
          </div>
        ) : null}

        {renderNavLinks(collapsed)}

        {/* Sidebar Footnote: Real pipeline provenance */}
        {!collapsed ? (
          <div className="border-t border-[var(--border-subtle)] px-4 py-3.5 text-xs text-[var(--text-muted)] space-y-1">
            <p className="font-medium text-[var(--text-secondary)]">
              Kelompok 6 · Kelas A1
            </p>
            <p className="font-mono text-[11px] tabular-nums">
              Spark 4.0.1 · VADER 3.3.2
            </p>
            <p className="font-mono text-[11px] tabular-nums">
              2.987 post · 201.496 silver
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
            className="fixed inset-0 bg-black/45"
            onClick={closeMobileDrawer}
            aria-hidden="true"
          />
          <div className="relative z-10 flex w-[min(84vw,18rem)] flex-col bg-[var(--bg-subtle)] border-e border-[var(--border-subtle)] shadow-[var(--shadow-overlay)] h-dvh">
            <div className="flex items-center justify-between h-16 border-b border-[var(--border-subtle)] px-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <MedallionMark />
                <div className="min-w-0">
                  <p className="font-editorial text-[15px] font-semibold leading-tight truncate">
                    Reddit AI · K6
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] truncate">
                    PJBL Big Data · IPB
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
            <div className="border-t border-[var(--border-subtle)] px-4 py-3 text-xs text-[var(--text-muted)]">
              <p className="font-medium text-[var(--text-secondary)]">
                Kelompok 6 · Kelas A1 · TRPL IPB
              </p>
              <p className="font-mono text-[11px] tabular-nums mt-0.5">
                Spark 4.0.1 · MongoDB 7.0.48
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Global Sticky Topbar with Subreddit & Year Filters */}
        <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/95 backdrop-blur-sm">
          <div className="flex items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 min-h-16 py-2">
            {/* Left: Mobile Menu + Brand on mobile, or Global Filters on desktop */}
            <div className="flex items-center gap-2.5 min-w-0">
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

              <div className="flex items-center gap-2 lg:hidden min-w-0">
                <MedallionMark />
                <span className="font-editorial text-sm sm:text-base font-semibold whitespace-nowrap truncate">
                  Reddit AI · K6
                </span>
              </div>

              {/* Desktop Global Subreddit Filter Group */}
              <div
                className="hidden md:flex items-center gap-1.5 flex-wrap"
                role="group"
                aria-label="Filter subreddit global"
              >
                <span className="text-xs font-medium text-[var(--text-muted)] me-1">
                  Subreddit:
                </span>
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
                        "inline-flex items-center gap-1.5 rounded-md border px-2.5 min-h-8 text-xs font-medium transition-[background-color,border-color,color] duration-150",
                        active
                          ? "bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-strong)]"
                          : "bg-transparent text-[var(--text-muted)] border-[var(--border-subtle)] opacity-70 hover:opacity-100 hover:bg-[var(--bg-subtle)]"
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
            </div>

            {/* Right: Year Range + Reset + Theme Toggle */}
            <div className="flex items-center gap-2 shrink-0">
              {/* Desktop Year Range Selector */}
              <div className="hidden md:flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1">
                <label
                  htmlFor="global-year-min"
                  className="text-xs text-[var(--text-muted)]"
                >
                  Tahun
                </label>
                <select
                  id="global-year-min"
                  value={yearMin}
                  onChange={(e) => setYearRange(Number(e.target.value), yearMax)}
                  className="bg-transparent text-xs font-mono font-medium text-[var(--text-primary)] tabular-nums pe-1 focus-visible:outline-none"
                  aria-label="Tahun awal"
                >
                  {YEARS.map((y) => (
                    <option key={y} value={y} className="bg-[var(--bg-surface)] text-[var(--text-primary)]">
                      {y}
                    </option>
                  ))}
                </select>
                <span className="text-xs text-[var(--text-muted)]" aria-hidden="true">
                  s.d.
                </span>
                <select
                  id="global-year-max"
                  value={yearMax}
                  onChange={(e) => setYearRange(yearMin, Number(e.target.value))}
                  className="bg-transparent text-xs font-mono font-medium text-[var(--text-primary)] tabular-nums pe-1 focus-visible:outline-none"
                  aria-label="Tahun akhir"
                >
                  {YEARS.map((y) => (
                    <option key={y} value={y} className="bg-[var(--bg-surface)] text-[var(--text-primary)]">
                      {y}
                    </option>
                  ))}
                </select>
              </div>

              {!isDefault ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={resetFilters}
                  className="hidden md:inline-flex min-h-8 px-2.5 text-xs"
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>Reset</span>
                </Button>
              ) : null}

              {/* Mobile Filter Toggle Button */}
              <Button
                variant={mobileFiltersOpen || !isDefault ? "primary" : "subtle"}
                size="touch"
                onClick={() => setMobileFiltersOpen((prev) => !prev)}
                aria-expanded={mobileFiltersOpen}
                aria-controls="mobile-global-filters"
                aria-label="Filter subreddit dan tahun"
                className="md:hidden gap-1.5 px-3"
              >
                <Filter className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span className="text-xs font-medium tabular-nums">
                  {yearMin}-{yearMax}
                </span>
              </Button>

              <ThemeToggle />
            </div>
          </div>

          {/* Mobile Collapsible Global Filter Bar */}
          {mobileFiltersOpen ? (
            <div
              id="mobile-global-filters"
              className="md:hidden border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-3.5 space-y-3"
            >
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-[var(--text-secondary)]">
                  Subreddit aktif ({subreddits.length}/3)
                </p>
                <div className="flex flex-wrap gap-2">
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
                          "inline-flex items-center gap-1.5 rounded-lg border px-3 min-h-11 text-xs font-medium transition-[background-color,border-color,color] duration-150",
                          active
                            ? "bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-strong)]"
                            : "bg-transparent text-[var(--text-muted)] border-[var(--border-subtle)] opacity-75"
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className="h-2.5 w-2.5 rounded-[2px]"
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
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label
                    htmlFor="mobile-year-min"
                    className="block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    Tahun awal
                  </label>
                  <select
                    id="mobile-year-min"
                    value={yearMin}
                    onChange={(e) => setYearRange(Number(e.target.value), yearMax)}
                    className="w-full min-h-11 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-base sm:text-sm font-mono tabular-nums text-[var(--text-primary)]"
                  >
                    {YEARS.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="mobile-year-max"
                    className="block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    Tahun akhir
                  </label>
                  <select
                    id="mobile-year-max"
                    value={yearMax}
                    onChange={(e) => setYearRange(yearMin, Number(e.target.value))}
                    className="w-full min-h-11 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-base sm:text-sm font-mono tabular-nums text-[var(--text-primary)]"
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
                  size="touch"
                  onClick={resetFilters}
                  className="w-full"
                >
                  <RotateCcw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>Reset filter ke seluruh korpus (2013-2023)</span>
                </Button>
              ) : null}
            </div>
          ) : null}
        </header>

        {/* Main Content Landmark */}
        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 min-w-0 focus:outline-none"
        >
          {children}
        </main>

        {/* Grounded Academic Colophon Footer */}
        <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 mt-8">
          <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs text-[var(--text-muted)]">
            <p>
              Proyek Akhir (PJBL) Teknologi Big Data 2026 · Kelompok 6 (Kelas A1) · TRPL Sekolah Vokasi IPB University
            </p>
            <p className="font-mono tabular-nums">
              Sumber data aktual: PJBL_Sentimen_Reddit_AI_Spark.ipynb · hasil_analisis/
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
