import Link from "next/link";

export default function NotFoundPage() {
  return (
    <div className="max-w-xl rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
      <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--accent-text)]">
        404 · RUTE TIDAK DITEMUKAN
      </p>
      <h1 className="text-lg font-semibold text-[var(--text-primary)]">
        Panel analitik tidak tersedia
      </h1>
      <p className="text-xs text-[var(--text-secondary)]">
        Periksa kembali alamat URL atau kembali ke Command Center untuk menelusuri data aktual Big Data Kelompok 6.
      </p>
      <div className="pt-1">
        <Link
          href="/"
          className="inline-flex items-center justify-center rounded-md bg-[var(--accent-solid)] px-3.5 min-h-9 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors"
        >
          Kembali ke Command Center
        </Link>
      </div>
    </div>
  );
}
