"use client";

import * as React from "react";
import { HelpCircle, X } from "lucide-react";
import { GLOSSARY, type GlossaryKey } from "@/lib/glossary";

interface InfoTermProps {
  termKey: GlossaryKey;
  label?: string;
  className?: string;
}

export function InfoTerm({ termKey, label, className }: InfoTermProps) {
  const entry = GLOSSARY[termKey];
  const [open, setOpen] = React.useState(false);
  const [pinned, setPinned] = React.useState(false);
  const [coords, setCoords] = React.useState<{
    top: number;
    left: number;
  } | null>(null);

  const btnRef = React.useRef<HTMLButtonElement>(null);
  const popRef = React.useRef<HTMLDivElement>(null);
  const leaveTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const popId = React.useId();

  const clearLeaveTimer = React.useCallback(() => {
    if (leaveTimerRef.current) {
      clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
  }, []);

  const updatePosition = React.useCallback(() => {
    const btn = btnRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const popWidth = Math.min(336, window.innerWidth - 24);
    const preferredLeft = rect.left + rect.width / 2 - popWidth / 2;
    const clampedLeft = Math.max(
      12,
      Math.min(preferredLeft, window.innerWidth - popWidth - 12)
    );
    const spaceBelow = window.innerHeight - rect.bottom;
    const top =
      spaceBelow >= 230
        ? rect.bottom + 8
        : Math.max(12, rect.top - 224);
    setCoords({ top, left: clampedLeft });
  }, []);

  const openPopover = React.useCallback(
    (asPinned: boolean) => {
      clearLeaveTimer();
      updatePosition();
      setOpen(true);
      if (asPinned) setPinned(true);
    },
    [clearLeaveTimer, updatePosition]
  );

  const closePopover = React.useCallback(
    (restoreFocus = false) => {
      clearLeaveTimer();
      setOpen(false);
      setPinned(false);
      if (restoreFocus) {
        btnRef.current?.focus();
      }
    },
    [clearLeaveTimer]
  );

  React.useEffect(() => () => clearLeaveTimer(), [clearLeaveTimer]);

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closePopover(true);
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      if (
        popRef.current &&
        !popRef.current.contains(e.target as Node) &&
        btnRef.current &&
        !btnRef.current.contains(e.target as Node)
      ) {
        closePopover(false);
      }
    };
    const onScrollOrResize = () => updatePosition();
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("resize", onScrollOrResize);
    window.addEventListener("scroll", onScrollOrResize, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("resize", onScrollOrResize);
      window.removeEventListener("scroll", onScrollOrResize, true);
    };
  }, [open, closePopover, updatePosition]);

  return (
    <span
      className={`inline-flex items-center align-baseline ${className ?? ""}`}
      onMouseEnter={() => {
        clearLeaveTimer();
        if (!open) openPopover(false);
      }}
      onMouseLeave={() => {
        if (!pinned) {
          clearLeaveTimer();
          leaveTimerRef.current = setTimeout(() => {
            setOpen(false);
          }, 160);
        }
      }}
    >
      <button
        ref={btnRef}
        type="button"
        aria-expanded={open}
        aria-controls={open ? popId : undefined}
        aria-label={`Penjelasan istilah: ${label ?? entry.term}`}
        onClick={(e) => {
          e.stopPropagation();
          if (pinned) closePopover(false);
          else openPopover(true);
        }}
        className="inline-flex items-center gap-1 rounded px-0.5 text-[var(--accent-text)] underline decoration-dotted decoration-[var(--accent-text)]/60 underline-offset-4 hover:decoration-[var(--accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--border-focus)]"
      >
        {label ? <span>{label}</span> : null}
        <HelpCircle
          className="h-3.5 w-3.5 shrink-0 opacity-85"
          strokeWidth={1.8}
          aria-hidden="true"
        />
      </button>

      {open && coords ? (
        <div
          ref={popRef}
          id={popId}
          role="dialog"
          aria-label={`Glosarium: ${entry.term}`}
          style={{
            position: "fixed",
            top: `${coords.top}px`,
            left: `${coords.left}px`,
            width: "min(calc(100vw - 24px), 21rem)",
          }}
          className="z-50 rounded-lg border border-[var(--border-strong)]/80 bg-[var(--bg-elevated)] p-3.5 text-start text-xs text-[var(--text-primary)] shadow-[var(--shadow-popover)] space-y-2.5"
        >
          <div className="flex items-start justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
            <p className="font-semibold text-[var(--text-primary)] leading-snug">
              {entry.term}
            </p>
            <button
              type="button"
              onClick={() => closePopover(true)}
              aria-label="Tutup penjelasan istilah"
              className="rounded p-0.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] shrink-0"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="space-y-1">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.05em] text-[var(--accent-text)]">
              Definisi Singkat
            </p>
            <p className="text-[12px] leading-[1.5] text-[var(--text-secondary)]">
              {entry.definisi}
            </p>
          </div>

          <div className="space-y-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.05em] text-[var(--verified-text)]">
              Cara Membacanya di Proyek Ini
            </p>
            <p className="text-[12px] leading-[1.5] text-[var(--text-secondary)]">
              {entry.caraBaca}
            </p>
          </div>
        </div>
      ) : null}
    </span>
  );
}
