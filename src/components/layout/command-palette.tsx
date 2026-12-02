"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  CornerDownLeft,
  Cpu,
  Filter,
  LayoutDashboard,
  RotateCcw,
  ScatterChart,
  Search,
  TableProperties,
  TrendingUp,
  X,
} from "lucide-react";
import {
  ALL_SUBREDDITS,
  fmtInt,
  SENTIMENT_META,
  SUBREDDIT_META,
} from "@/lib/format";
import type { PostSentimenItem, SubredditKey } from "@/lib/types";
import { useGlobalFilters } from "./filter-context";

let cachedPosts: PostSentimenItem[] | null = null;

async function loadPostsOnce(): Promise<PostSentimenItem[]> {
  if (cachedPosts) return cachedPosts;
  const mod = await import("@/data/post_sentimen.json");
  cachedPosts = mod.default as PostSentimenItem[];
  return cachedPosts;
}

const ROUTE_COMMANDS = [
  {
    href: "/",
    label: "Command Center",
    desc: "Overview Bento, 4-stage pipeline, KPI micro-viz & audit",
    icon: LayoutDashboard,
  },
  {
    href: "/trends/",
    label: "Tren & Topik",
    desc: "Tren VADER tahunan & lonjakan 15 istilah 2022-2023",
    icon: TrendingUp,
  },
  {
    href: "/engagement/",
    label: "Engagement",
    desc: "Scatter score/upvote, Spearman Bonferroni & Kruskal-Wallis",
    icon: ScatterChart,
  },
  {
    href: "/model/",
    label: "Model & Spark",
    desc: "Komparasi 3 seed, Confusion Matrix, bobot SVM & speedup 1-12 inti",
    icon: Cpu,
  },
  {
    href: "/explorer/",
    label: "Explorer & Validasi",
    desc: "2.987 unggahan gold & validasi manual 300 komentar",
    icon: TableProperties,
  },
];

interface PaletteAction {
  id: string;
  section: "nav" | "filter" | "post";
  title: string;
  meta: string;
  active?: boolean;
  accentColor?: string;
  onSelect: () => void;
}

export function CommandPalette() {
  const router = useRouter();
  const {
    subreddits,
    isDefault,
    commandOpen,
    setCommandOpen,
    toggleSubreddit,
    resetFilters,
    setExplorerQuery,
  } = useGlobalFilters();

  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const [query, setQuery] = React.useState("");
  const deferredQuery = React.useDeferredValue(query.trim().toLowerCase());
  const [posts, setPosts] = React.useState<PostSentimenItem[] | null>(
    cachedPosts
  );
  const [activeIndex, setActiveIndex] = React.useState(0);

  // Global Ctrl+K / Cmd+K listener
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [setCommandOpen]);

  // Sync native <dialog> and lazily fetch 2.987 posts on first open
  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (commandOpen) {
      if (!dialog.open) dialog.showModal();
      setActiveIndex(0);
      window.requestAnimationFrame(() => inputRef.current?.focus());
      if (!posts) {
        loadPostsOnce()
          .then((data) => setPosts(data))
          .catch(() => {});
      }
    } else if (dialog.open) {
      dialog.close();
      setQuery("");
    }
  }, [commandOpen, posts]);

  const closePalette = React.useCallback(() => {
    setCommandOpen(false);
  }, [setCommandOpen]);

  const actions = React.useMemo<PaletteAction[]>(() => {
    const list: PaletteAction[] = [];

    for (const r of ROUTE_COMMANDS) {
      if (
        !deferredQuery ||
        r.label.toLowerCase().includes(deferredQuery) ||
        r.desc.toLowerCase().includes(deferredQuery)
      ) {
        list.push({
          id: `nav-${r.href}`,
          section: "nav",
          title: r.label,
          meta: r.desc,
          onSelect: () => {
            closePalette();
            router.push(r.href);
          },
        });
      }
    }

    for (const sub of ALL_SUBREDDITS) {
      const meta = SUBREDDIT_META[sub];
      if (
        !deferredQuery ||
        meta.label.toLowerCase().includes(deferredQuery) ||
        "filter subreddit".includes(deferredQuery)
      ) {
        list.push({
          id: `filter-${sub}`,
          section: "filter",
          title: `Toggle ${meta.label}`,
          meta: subreddits.includes(sub) ? "Aktif di filter global" : "Nonaktif",
          active: subreddits.includes(sub),
          accentColor: meta.colorVar,
          onSelect: () => {
            toggleSubreddit(sub as SubredditKey);
          },
        });
      }
    }

    if (
      !isDefault &&
      (!deferredQuery || "reset filter".includes(deferredQuery))
    ) {
      list.push({
        id: "filter-reset",
        section: "filter",
        title: "Reset filter global (3 Subreddit · 2013-2023)",
        meta: "Pulihkan seluruh korpus",
        onSelect: () => {
          resetFilters();
          closePalette();
        },
      });
    }

    if (posts) {
      const matchedPosts: PostSentimenItem[] = [];
      for (const p of posts) {
        if (!deferredQuery) {
          if (matchedPosts.length < 6) matchedPosts.push(p);
        } else if (
          p.title.toLowerCase().includes(deferredQuery) ||
          p.sub.toLowerCase().includes(deferredQuery) ||
          p.id.toLowerCase() === deferredQuery
        ) {
          matchedPosts.push(p);
          if (matchedPosts.length >= 8) break;
        }
      }
      for (const p of matchedPosts) {
        list.push({
          id: `post-${p.id}`,
          section: "post",
          title: p.title,
          meta: `${SUBREDDIT_META[p.sub].label} · ${p.year} · Score ${fmtInt(p.score)} · ${SENTIMENT_META[p.dominant].label}`,
          accentColor: SUBREDDIT_META[p.sub].colorVar,
          onSelect: () => {
            setExplorerQuery(p.title.slice(0, 60));
            closePalette();
            router.push("/explorer/");
          },
        });
      }
    }

    return list;
  }, [
    deferredQuery,
    subreddits,
    isDefault,
    posts,
    closePalette,
    router,
    toggleSubreddit,
    resetFilters,
    setExplorerQuery,
  ]);

  React.useEffect(() => {
    setActiveIndex(0);
  }, [deferredQuery]);

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      closePalette();
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (actions.length ? (prev + 1) % actions.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        actions.length ? (prev - 1 + actions.length) % actions.length : 0
      );
    } else if (e.key === "Enter" && actions[activeIndex]) {
      e.preventDefault();
      actions[activeIndex].onSelect();
    }
  };

  const navItems = actions.filter((a) => a.section === "nav");
  const filterItems = actions.filter((a) => a.section === "filter");
  const postItems = actions.filter((a) => a.section === "post");

  const renderRow = (item: PaletteAction) => {
    const idx = actions.indexOf(item);
    const selected = idx === activeIndex;
    return (
      <button
        key={item.id}
        type="button"
        onMouseEnter={() => setActiveIndex(idx)}
        onClick={item.onSelect}
        className={`w-full flex items-center justify-between gap-3 rounded-md px-3 py-2 text-start text-xs transition-colors duration-100 ${
          selected
            ? "bg-[var(--accent-soft)] text-[var(--text-primary)] border border-[var(--accent-border)]"
            : "text-[var(--text-secondary)] border border-transparent hover:bg-[var(--bg-hover)]"
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {item.accentColor ? (
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-[2px] shrink-0"
              style={{ backgroundColor: item.accentColor }}
            />
          ) : item.id === "filter-reset" ? (
            <RotateCcw className="h-3.5 w-3.5 shrink-0 text-[var(--accent-text)]" aria-hidden="true" />
          ) : item.section === "filter" ? (
            <Filter className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
          ) : null}
          <div className="min-w-0">
            <p className="font-medium text-[var(--text-primary)] truncate">
              {item.title}
            </p>
            <p className="font-mono text-[11px] text-[var(--text-muted)] truncate tabular-nums">
              {item.meta}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {item.active ? (
            <Check className="h-3.5 w-3.5 text-[var(--verified-text)]" aria-hidden="true" />
          ) : null}
          {selected ? (
            <CornerDownLeft className="h-3.5 w-3.5 text-[var(--accent-text)]" aria-hidden="true" />
          ) : null}
        </div>
      </button>
    );
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={closePalette}
      onClick={(e) => {
        if (e.target === dialogRef.current) closePalette();
      }}
      aria-label="Command Palette pencarian cepat"
      className="m-auto mt-[10vh] w-[min(94vw,40rem)] max-h-[76dvh] rounded-lg border border-[var(--border-strong)]/70 bg-[var(--bg-elevated)] p-0 text-[var(--text-primary)] shadow-[var(--shadow-overlay)] backdrop:bg-black/60 backdrop:backdrop-blur-[2px] open:flex open:flex-col overflow-hidden"
    >
      {/* Search Input Header */}
      <div className="flex items-center gap-2.5 border-b border-[var(--border-subtle)] px-3.5 py-2.5">
        <Search className="h-4 w-4 text-[var(--accent-text)] shrink-0" aria-hidden="true" />
        <label htmlFor="cmd-palette-input" className="sr-only">
          Cari 2.987 judul post, halaman, atau filter subreddit
        </label>
        <input
          ref={inputRef}
          id="cmd-palette-input"
          type="text"
          autoComplete="off"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleInputKeyDown}
          placeholder="Cari 2.987 judul post, lompat ke halaman, atau toggle subreddit..."
          className="flex-1 bg-transparent text-base sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
        />
        <button
          type="button"
          onClick={closePalette}
          aria-label="Tutup Command Palette"
          className="inline-flex items-center justify-center h-7 w-7 rounded border border-[var(--border-subtle)] text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Results List */}
      <div className="overflow-y-auto overscroll-contain p-2.5 space-y-3">
        {actions.length === 0 ? (
          <div className="px-3 py-6 text-center text-xs text-[var(--text-muted)]">
            Tidak ditemukan hasil untuk &ldquo;{query}&rdquo;. Coba kata kunci seperti <span className="font-mono text-[var(--text-primary)]">ChatGPT</span>, <span className="font-mono text-[var(--text-primary)]">model</span>, atau <span className="font-mono text-[var(--text-primary)]">datascience</span>.
          </div>
        ) : null}

        {navItems.length > 0 ? (
          <div className="space-y-1">
            <p className="px-2 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">
              Navigasi Halaman
            </p>
            {navItems.map(renderRow)}
          </div>
        ) : null}

        {filterItems.length > 0 ? (
          <div className="space-y-1">
            <p className="px-2 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">
              Filter Subreddit Global
            </p>
            {filterItems.map(renderRow)}
          </div>
        ) : null}

        {postItems.length > 0 ? (
          <div className="space-y-1">
            <p className="px-2 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">
              {deferredQuery
                ? `Hasil Pencarian Post (${postItems.length} teratas dari 2.987)`
                : "Contoh Unggahan Populer (ketik untuk cari seluruh 2.987 post)"}
            </p>
            {postItems.map(renderRow)}
          </div>
        ) : !posts ? (
          <p className="px-2 py-2 font-mono text-[11px] text-[var(--text-muted)]">
            Memuat indeks 2.987 unggahan...
          </p>
        ) : null}
      </div>

      {/* Command Palette Footer Shortcuts */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2 font-mono text-[11px] text-[var(--text-muted)]">
        <div className="flex items-center gap-3">
          <span>&uarr;&darr; Navigasi</span>
          <span>&crarr; Pilih</span>
          <span>ESC Tutup</span>
        </div>
        <span>2.987 posts terindeks</span>
      </div>
    </dialog>
  );
}
