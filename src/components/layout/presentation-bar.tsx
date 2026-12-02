"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  MessageSquareText,
  Presentation,
} from "lucide-react";
import {
  getActByPathname,
  PRESENTATION_ACTS,
} from "@/lib/presentation";
import { Button } from "@/components/ui/button";
import { ModalDialog } from "@/components/ui/dialog";
import { useGlobalFilters } from "./filter-context";

export function PresentationBar() {
  const pathname = usePathname() || "/";
  const { presentationMode, setQaOpen } = useGlobalFilters();

  if (!presentationMode) return null;

  const currentAct = getActByPathname(pathname);
  const currentIdx = PRESENTATION_ACTS.findIndex(
    (a) => a.step === currentAct.step
  );
  const prevAct = currentIdx > 0 ? PRESENTATION_ACTS[currentIdx - 1] : null;
  const nextAct =
    currentIdx < PRESENTATION_ACTS.length - 1
      ? PRESENTATION_ACTS[currentIdx + 1]
      : null;

  return (
    <section
      aria-label="Navigasi 5 babak presentasi"
      className="mb-3.5 rounded-lg border border-[var(--accent-border)] bg-[var(--bg-surface)] p-3 space-y-2.5"
    >
      {/* 5-Act Stepper Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <nav
          aria-label="Urutan babak presentasi"
          className="flex flex-wrap items-center gap-1"
        >
          {PRESENTATION_ACTS.map((act) => {
            const isActive = act.step === currentAct.step;
            return (
              <Link
                key={act.step}
                href={act.href}
                aria-current={isActive ? "step" : undefined}
                className={`inline-flex items-center gap-1 rounded-md border px-2 min-h-7 text-[11px] transition-colors duration-150 ${
                  isActive
                    ? "bg-[var(--accent-solid)] text-[var(--accent-fg)] border-transparent font-semibold"
                    : "bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                }`}
              >
                <span className="font-mono text-[10px]">{act.step}.</span>
                <span>{act.shortTitle}</span>
              </Link>
            );
          })}
        </nav>

        <Button
          variant="secondary"
          size="xs"
          onClick={() => setQaOpen(true)}
          className="shrink-0 min-h-7"
        >
          <MessageSquareText className="h-3.5 w-3.5 text-[var(--accent-text)]" aria-hidden="true" />
          <span>Catatan Presentasi / Q&amp;A</span>
        </Button>
      </div>

      {/* Active Act Story Prompt + Prev/Next */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-t border-[var(--border-subtle)] pt-2">
        <div className="flex items-start gap-2 min-w-0">
          <Presentation
            className="h-4 w-4 text-[var(--accent-text)] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <p className="text-xs sm:text-[13px] text-[var(--text-primary)] leading-snug">
            <span className="font-mono text-[11px] font-semibold text-[var(--accent-text)] me-1.5">
              BABAK {currentAct.step}/5:
            </span>
            {currentAct.question}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {prevAct ? (
            <Link
              href={prevAct.href}
              className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 min-h-7 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Babak {prevAct.step}</span>
            </Link>
          ) : null}
          {nextAct ? (
            <Link
              href={nextAct.href}
              className="inline-flex items-center gap-1 rounded-md bg-[var(--accent-solid)] px-2.5 min-h-7 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
            >
              <span>Lanjut Babak {nextAct.step}</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export function PresentationQaDialog() {
  const pathname = usePathname() || "/";
  const { qaOpen, setQaOpen } = useGlobalFilters();
  const routeAct = getActByPathname(pathname);
  const [selectedStep, setSelectedStep] = React.useState<number>(routeAct.step);

  React.useEffect(() => {
    if (qaOpen) {
      setSelectedStep(routeAct.step);
    }
  }, [qaOpen, routeAct.step]);

  const activeAct =
    PRESENTATION_ACTS.find((a) => a.step === selectedStep) ?? routeAct;

  return (
    <ModalDialog
      open={qaOpen}
      onClose={() => setQaOpen(false)}
      title={`Catatan Presentasi & Q&A: Babak ${activeAct.step} (${activeAct.fullTitle})`}
      subtitle={activeAct.question}
    >
      {/* Switcher across 5 Acts */}
      <div
        className="flex flex-wrap gap-1 border-b border-[var(--border-subtle)] pb-2.5"
        role="tablist"
        aria-label="Pilih babak catatan presentasi"
      >
        {PRESENTATION_ACTS.map((act) => {
          const active = act.step === activeAct.step;
          return (
            <button
              key={act.step}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedStep(act.step)}
              className={`rounded-md px-2.5 min-h-8 text-xs font-mono transition-colors duration-100 ${
                active
                  ? "bg-[var(--accent-solid)] text-[var(--accent-fg)] font-semibold"
                  : "border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
              }`}
            >
              Babak {act.step}
            </button>
          );
        })}
      </div>

      {/* Presenter Talking Points */}
      <div className="space-y-2">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--accent-text)]">
          Poin Bicara Utama (15-20 Detik per Poin)
        </p>
        <ol className="space-y-2 text-xs sm:text-[13px] text-[var(--text-secondary)] leading-[1.55]">
          {activeAct.talkingPoints.map((pt, idx) => (
            <li
              key={pt}
              className="flex items-start gap-2.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/75 p-2.5"
            >
              <span className="font-mono text-xs font-bold text-[var(--accent-text)] shrink-0">
                {idx + 1}.
              </span>
              <span>{pt}</span>
            </li>
          ))}
        </ol>
      </div>

      {/* Critical Examiner Q&A */}
      <div className="space-y-2 pt-1">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--verified-text)]">
          Antisipasi Pertanyaan Kritis Dosen &amp; Asdos
        </p>
        <div className="space-y-2.5">
          {activeAct.qaList.map((qa) => (
            <div
              key={qa.q}
              className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 space-y-1.5"
            >
              <p className="text-xs sm:text-[13px] font-semibold text-[var(--text-primary)] leading-snug">
                T: {qa.q}
              </p>
              <p className="text-xs leading-[1.55] text-[var(--text-secondary)]">
                J: {qa.a}
              </p>
            </div>
          ))}
        </div>
      </div>
    </ModalDialog>
  );
}
