"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div
      role="alert"
      className="max-w-xl rounded-lg border border-[var(--sentiment-neg)]/40 bg-[var(--sentiment-neg-soft)] p-5 space-y-3"
    >
      <h1 className="text-base font-semibold text-[var(--sentiment-neg-text)]">
        Tampilan analitik gagal dimuat
      </h1>
      <p className="text-xs text-[var(--text-secondary)] text-pretty">
        Terjadi gangguan saat merender panel telemetri. Muat ulang tampilan ini untuk memulihkan sesi tanpa kehilangan filter aktif Anda.
      </p>
      {error?.message ? (
        <p className="font-mono text-[11px] text-[var(--text-muted)] break-all">
          {error.message}
        </p>
      ) : null}
      <Button variant="primary" size="sm" onClick={reset}>
        Muat ulang halaman
      </Button>
    </div>
  );
}
