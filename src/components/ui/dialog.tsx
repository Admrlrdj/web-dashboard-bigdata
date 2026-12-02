"use client";

import * as React from "react";
import { X } from "lucide-react";
import { Button } from "./button";

interface ModalDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export function ModalDialog({
  open,
  onClose,
  title,
  subtitle,
  children,
}: ModalDialogProps) {
  const dialogRef = React.useRef<HTMLDialogElement>(null);

  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      aria-labelledby="modal-dialog-title"
      className="m-auto w-[min(94vw,42rem)] max-h-[86dvh] rounded-lg border border-[var(--border-strong)]/60 bg-[var(--bg-elevated)] p-0 text-[var(--text-primary)] shadow-[var(--shadow-overlay)] backdrop:bg-black/60 backdrop:backdrop-blur-[2px] open:flex open:flex-col overflow-hidden"
    >
      <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-3">
        <div className="space-y-0.5 min-w-0">
          <h3
            id="modal-dialog-title"
            className="text-sm sm:text-base font-semibold leading-[1.35] text-[var(--text-primary)] break-words"
          >
            {title}
          </h3>
          {subtitle ? (
            <p className="font-mono text-[11px] text-[var(--text-muted)]">
              {subtitle}
            </p>
          ) : null}
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          aria-label="Tutup dialog"
          className="shrink-0"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
      <div className="overflow-y-auto overscroll-contain p-4 space-y-3.5">
        {children}
      </div>
    </dialog>
  );
}
