import Link from "next/link";

export default function NotFoundPage() {
  return (
    <div className="max-w-xl rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-3">
      <p className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-muted)]">
        404 · Halaman tidak ditemukan
      </p>
      <h1 className="font-editorial text-2xl font-semibold text-[var(--text-primary)]">
        Bagian analitik ini tidak tersedia
      </h1>
      <p className="text-sm text-[var(--text-secondary)]">
        Periksa kembali alamat URL atau kembali ke ringkasan korpus untuk menelusuri hasil proyek Big Data Kelompok 6.
      </p>
      <div className="pt-2">
        <Link
          href="/"
          className="inline-flex items-center justify-center rounded-lg bg-[var(--accent-solid)] px-4 min-h-10 text-sm font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors"
        >
          Kembali ke Overview
        </Link>
      </div>
    </div>
  );
}
