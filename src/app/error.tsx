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
      className="max-w-xl rounded-xl border border-[var(--sentiment-neg)]/40 bg-[var(--sentiment-neg-soft)] p-6 space-y-3"
    >
      <h1 className="font-editorial text-xl font-semibold text-[var(--sentiment-neg-text)]">
        Tampilan analitik gagal dimuat
      </h1>
      <p className="text-sm text-[var(--text-secondary)] text-pretty">
        Terjadi gangguan saat merender komponen data. Muat ulang tampilan ini untuk memulihkan sesi tanpa kehilangan filter Anda.
      </p>
      {error?.message ? (
        <p className="font-mono text-xs text-[var(--text-muted)] break-all">
          {error.message}
        </p>
      ) : null}
      <Button variant="primary" size="sm" onClick={reset}>
        Muat ulang halaman
      </Button>
    </div>
  );
}
