import type { SubredditKey } from "./types";

const intFormatter = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 0,
});

export function fmtInt(v: number | null | undefined): string {
  if (v === null || v === undefined || Number.isNaN(v)) return "–";
  return intFormatter.format(Math.round(v));
}

export function fmtDec(v: number | null | undefined, digits = 2): string {
  if (v === null || v === undefined || Number.isNaN(v)) return "–";
  return new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(v);
}

export function fmtPct(v: number | null | undefined, digits = 2): string {
  if (v === null || v === undefined || Number.isNaN(v)) return "–";
  return `${fmtDec(v, digits)}%`;
}

export function fmtSignedDec(v: number | null | undefined, digits = 3): string {
  if (v === null || v === undefined || Number.isNaN(v)) return "–";
  const prefix = v > 0 ? "+" : "";
  return `${prefix}${fmtDec(v, digits)}`;
}

export function fmtPValue(p: number): string {
  if (p < 0.0001) {
    const exp = Math.floor(Math.log10(p));
    const mantissa = p / Math.pow(10, exp);
    return `${fmtDec(mantissa, 1)}×10^${exp}`;
  }
  return fmtDec(p, 4);
}

export const ALL_SUBREDDITS: SubredditKey[] = [
  "artificial",
  "MachineLearning",
  "datascience",
];

export const YEAR_MIN_BOUND = 2013;
export const YEAR_MAX_BOUND = 2023;

export const SUBREDDIT_META: Record<
  SubredditKey,
  {
    label: string;
    shortLabel: string;
    colorVar: string;
    focus: string;
  }
> = {
  artificial: {
    label: "r/artificial",
    shortLabel: "artificial",
    colorVar: "var(--series-artificial)",
    focus: "Berita AI publik, kebijakan & dampak sosial",
  },
  MachineLearning: {
    label: "r/MachineLearning",
    shortLabel: "MachineLearning",
    colorVar: "var(--series-ml)",
    focus: "Riset akademik, paper & arsitektur model",
  },
  datascience: {
    label: "r/datascience",
    shortLabel: "datascience",
    colorVar: "var(--series-ds)",
    focus: "Praktik industri, karier & rekayasa data",
  },
};

export const SENTIMENT_META = {
  positif: {
    label: "Positif",
    colorVar: "var(--sentiment-pos)",
    softVar: "var(--sentiment-pos-soft)",
    textVar: "var(--sentiment-pos-text)",
  },
  netral: {
    label: "Netral",
    colorVar: "var(--sentiment-neu)",
    softVar: "var(--sentiment-neu-soft)",
    textVar: "var(--sentiment-neu-text)",
  },
  negatif: {
    label: "Negatif",
    colorVar: "var(--sentiment-neg)",
    softVar: "var(--sentiment-neg-soft)",
    textVar: "var(--sentiment-neg-text)",
  },
  tanpa_komentar: {
    label: "Tanpa komentar",
    colorVar: "var(--text-muted)",
    softVar: "var(--bg-subtle)",
    textVar: "var(--text-muted)",
  },
} as const;
