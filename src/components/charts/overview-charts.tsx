"use client";

import * as React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fmtDec, fmtInt, fmtPct, fmtSignedDec, SUBREDDIT_META } from "@/lib/format";
import type {
  KorelasiRow,
  RingkasanModelRow,
  SkalabilitasIntiRow,
  SubredditKey,
  TrenTahunanRow,
} from "@/lib/types";

export type HeroChartTab = "trends" | "models" | "scalability" | "correlation";

interface HeroTelemetryChartProps {
  tab: HeroChartTab;
  yearlyRows: TrenTahunanRow[];
  activeSubreddits: SubredditKey[];
  modelRows: RingkasanModelRow[];
  scalabilityRows: SkalabilitasIntiRow[];
  correlationRows: KorelasiRow[];
}

export function HeroTelemetryChart({
  tab,
  yearlyRows,
  activeSubreddits,
  modelRows,
  scalabilityRows,
  correlationRows,
}: HeroTelemetryChartProps) {
  const trendSeries = React.useMemo(() => {
    const byYear = new Map<
      number,
      { year: number; total: number; posWeighted: number; negWeighted: number; compWeighted: number }
    >();
    for (const r of yearlyRows) {
      if (!activeSubreddits.includes(r.subreddit)) continue;
      let cur = byYear.get(r.year);
      if (!cur) {
        cur = { year: r.year, total: 0, posWeighted: 0, negWeighted: 0, compWeighted: 0 };
        byYear.set(r.year, cur);
      }
      cur.total += r.n_komentar;
      cur.posWeighted += r.pct_positif * r.n_komentar;
      cur.negWeighted += r.pct_negatif * r.n_komentar;
      cur.compWeighted += r.rata_compound * r.n_komentar;
    }
    return Array.from(byYear.values())
      .filter((d) => d.total >= 200)
      .sort((a, b) => a.year - b.year)
      .map((d) => ({
        year: d.year,
        n: d.total,
        positif: Number((d.posWeighted / d.total).toFixed(2)),
        negatif: Number((d.negWeighted / d.total).toFixed(2)),
        compound: Number((d.compWeighted / d.total).toFixed(3)),
      }));
  }, [yearlyRows, activeSubreddits]);

  const modelSeries = React.useMemo(
    () =>
      modelRows.map((m) => ({
        model: m.model.replace(" (LinearSVC)", " LinearSVC"),
        Akurasi: Number((m.akurasi_mean * 100).toFixed(2)),
        F1Makro: Number((m.f1_makro_mean * 100).toFixed(2)),
        AUC: Number((m.auc_mean * 100).toFixed(2)),
      })),
    [modelRows]
  );

  const scaleSeries = React.useMemo(() => {
    const cores = [1, 2, 4, 8, 12];
    return cores.map((inti) => {
      const w1 = scalabilityRows.find((r) => r.beban.startsWith("W1") && r.inti === inti);
      const w2 = scalabilityRows.find((r) => r.beban.startsWith("W2") && r.inti === inti);
      return {
        inti: `${inti} inti`,
        W1: w1?.speedup ?? null,
        W2: w2?.speedup ?? null,
        w1Time: w1?.mean ?? null,
        w2Time: w2?.mean ?? null,
      };
    });
  }, [scalabilityRows]);

  const corrSeries = React.useMemo(() => {
    const pairs = [
      { key: "pct_negatif|comments", label: "% Neg vs Komentar" },
      { key: "rata_compound|upvote_ratio", label: "Compound vs Upvote" },
      { key: "pct_positif|upvote_ratio", label: "% Pos vs Upvote" },
      { key: "pct_negatif|upvote_ratio", label: "% Neg vs Upvote" },
      { key: "rata_compound|score", label: "Compound vs Score" },
    ];
    return pairs.map((pair) => {
      const [x, y] = pair.key.split("|");
      const findRho = (kelompok: string) =>
        correlationRows.find((r) => r.kelompok === kelompok && r.x === x && r.y === y)?.rho ?? 0;
      return {
        pair: pair.label,
        Semua: findRho("Semua"),
        artificial: findRho("artificial"),
        MachineLearning: findRho("MachineLearning"),
        datascience: findRho("datascience"),
      };
    });
  }, [correlationRows]);

  if (tab === "trends") {
    return (
      <div className="w-full h-[250px] min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={trendSeries} margin={{ top: 8, right: 10, left: -16, bottom: 2 }}>
            <defs>
              <linearGradient id="posAreaFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--sentiment-pos)" stopOpacity={0.28} />
                <stop offset="95%" stopColor="var(--sentiment-pos)" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="negAreaFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--sentiment-neg)" stopOpacity={0.24} />
                <stop offset="95%" stopColor="var(--sentiment-neg)" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="2 3" vertical={false} stroke="var(--chart-grid)" />
            <XAxis
              dataKey="year"
              tickLine={false}
              axisLine={{ stroke: "var(--border-subtle)" }}
              tick={{ fill: "var(--chart-axis)", fontSize: 11, fontFamily: "var(--font-jetbrains)" }}
            />
            <YAxis
              domain={[10, 75]}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--chart-axis)", fontSize: 11, fontFamily: "var(--font-jetbrains)" }}
              tickFormatter={(v: number) => `${v}%`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "var(--chart-tooltip-bg)",
                borderColor: "var(--chart-tooltip-border)",
                borderRadius: "6px",
                fontSize: "11px",
                fontFamily: "var(--font-jetbrains)",
              }}
              labelFormatter={(label) => `Tahun ${label}`}
              formatter={(value: number, name: string, item) => {
                const n = (item?.payload as { n?: number } | undefined)?.n;
                const suffix = name === "positif" && n ? ` · n=${fmtInt(n)}` : "";
                return [
                  `${fmtPct(value, 2)}${suffix}`,
                  name === "positif" ? "VADER Positif" : "VADER Negatif",
                ];
              }}
            />
            <Area
              type="monotone"
              dataKey="positif"
              stroke="var(--sentiment-pos)"
              strokeWidth={2}
              fill="url(#posAreaFill)"
              dot={{ r: 3, fill: "var(--bg-surface)", strokeWidth: 1.75 }}
              isAnimationActive={false}
            />
            <Area
              type="monotone"
              dataKey="negatif"
              stroke="var(--sentiment-neg)"
              strokeWidth={2}
              fill="url(#negAreaFill)"
              dot={{ r: 3, fill: "var(--bg-surface)", strokeWidth: 1.75 }}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (tab === "models") {
    return (
      <div className="w-full h-[250px] min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={modelSeries} margin={{ top: 8, right: 10, left: -16, bottom: 2 }}>
            <CartesianGrid strokeDasharray="2 3" vertical={false} stroke="var(--chart-grid)" />
            <XAxis
              dataKey="model"
              tickLine={false}
              axisLine={{ stroke: "var(--border-subtle)" }}
              tick={{ fill: "var(--text-primary)", fontSize: 11 }}
            />
            <YAxis
              domain={[65, 95]}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--chart-axis)", fontSize: 11, fontFamily: "var(--font-jetbrains)" }}
              tickFormatter={(v: number) => `${v}%`}
            />
            <Tooltip
              cursor={{ fill: "var(--bg-hover)", opacity: 0.55 }}
              contentStyle={{
                backgroundColor: "var(--chart-tooltip-bg)",
                borderColor: "var(--chart-tooltip-border)",
                borderRadius: "6px",
                fontSize: "11px",
                fontFamily: "var(--font-jetbrains)",
              }}
              formatter={(value: number, name: string) => [
                fmtPct(value, 2),
                name === "F1Makro" ? "F1-Makro (×100)" : name === "AUC" ? "ROC-AUC (×100)" : name,
              ]}
            />
            <Bar dataKey="Akurasi" fill="var(--accent-solid)" radius={[3, 3, 0, 0]} maxBarSize={34} isAnimationActive={false} />
            <Bar dataKey="F1Makro" fill="var(--series-ds)" radius={[3, 3, 0, 0]} maxBarSize={34} isAnimationActive={false} />
            <Bar dataKey="AUC" fill="var(--series-ml)" radius={[3, 3, 0, 0]} maxBarSize={34} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (tab === "scalability") {
    return (
      <div className="w-full h-[250px] min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={scaleSeries} margin={{ top: 8, right: 12, left: -14, bottom: 2 }}>
            <CartesianGrid strokeDasharray="2 3" vertical={false} stroke="var(--chart-grid)" />
            <XAxis
              dataKey="inti"
              tickLine={false}
              axisLine={{ stroke: "var(--border-subtle)" }}
              tick={{ fill: "var(--chart-axis)", fontSize: 11, fontFamily: "var(--font-jetbrains)" }}
            />
            <YAxis
              domain={[0, 5]}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--chart-axis)", fontSize: 11, fontFamily: "var(--font-jetbrains)" }}
              tickFormatter={(v: number) => `${fmtDec(v, 1)}×`}
            />
            <ReferenceLine y={1} stroke="var(--border-strong)" strokeDasharray="3 3" />
            <Tooltip
              contentStyle={{
                backgroundColor: "var(--chart-tooltip-bg)",
                borderColor: "var(--chart-tooltip-border)",
                borderRadius: "6px",
                fontSize: "11px",
                fontFamily: "var(--font-jetbrains)",
              }}
              formatter={(value: number, name: string, item) => {
                const row = item?.payload as { w1Time?: number; w2Time?: number } | undefined;
                const t = name === "W1" ? row?.w1Time : row?.w2Time;
                return [
                  `${fmtDec(value, 2)}× (${t ? fmtDec(t, 1) : "–"} dtk)`,
                  name === "W1" ? "W1: VADER pandas UDF" : "W2: TF-IDF + SVM",
                ];
              }}
            />
            <Line
              type="monotone"
              dataKey="W1"
              stroke="var(--accent-solid)"
              strokeWidth={2.25}
              dot={{ r: 3.5, fill: "var(--bg-surface)", strokeWidth: 2 }}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="W2"
              stroke="var(--series-ml)"
              strokeWidth={2.25}
              dot={{ r: 3.5, fill: "var(--bg-surface)", strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    );
  }

  return (
    <div className="w-full h-[250px] min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={corrSeries} margin={{ top: 8, right: 10, left: -12, bottom: 2 }}>
          <CartesianGrid strokeDasharray="2 3" vertical={false} stroke="var(--chart-grid)" />
          <XAxis
            dataKey="pair"
            tickLine={false}
            axisLine={{ stroke: "var(--border-subtle)" }}
            tick={{ fill: "var(--chart-axis)", fontSize: 10 }}
          />
          <YAxis
            domain={[-0.35, 0.5]}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--chart-axis)", fontSize: 11, fontFamily: "var(--font-jetbrains)" }}
            tickFormatter={(v: number) => fmtDec(v, 1)}
          />
          <ReferenceLine y={0} stroke="var(--border-strong)" />
          <Tooltip
            cursor={{ fill: "var(--bg-hover)", opacity: 0.55 }}
            contentStyle={{
              backgroundColor: "var(--chart-tooltip-bg)",
              borderColor: "var(--chart-tooltip-border)",
              borderRadius: "6px",
              fontSize: "11px",
              fontFamily: "var(--font-jetbrains)",
            }}
            formatter={(value: number, name: string) => [
              `ρ = ${fmtSignedDec(value, 3)}`,
              name === "Semua" ? "Semua (n=2.573)" : SUBREDDIT_META[name as SubredditKey]?.label ?? name,
            ]}
          />
          {activeSubreddits.map((sub) => (
            <Bar
              key={sub}
              dataKey={sub}
              fill={SUBREDDIT_META[sub].colorVar}
              radius={[2, 2, 0, 0]}
              maxBarSize={20}
              isAnimationActive={false}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ---------------- Compact Radial Gauge for Manual Validation ---------------- */

export function RadialValidationGauge({
  accuracyPct,
  kappa,
  matched,
  total,
}: {
  accuracyPct: number;
  kappa: number;
  matched: number;
  total: number;
}) {
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - accuracyPct / 100);

  return (
    <div className="relative flex items-center justify-center w-[124px] h-[124px] shrink-0">
      <svg
        width="124"
        height="124"
        viewBox="0 0 124 124"
        role="img"
        aria-label={`Akurasi validasi manual VADER ${fmtPct(accuracyPct, 1)}, cocok ${matched} dari ${total}, Cohen's kappa ${fmtDec(kappa, 3)}`}
      >
        <circle
          cx="62"
          cy="62"
          r={radius}
          fill="none"
          stroke="var(--bg-hover)"
          strokeWidth="10"
        />
        <circle
          cx="62"
          cy="62"
          r={radius}
          fill="none"
          stroke="var(--warn-solid)"
          strokeWidth="10"
          strokeLinecap="butt"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          transform="rotate(-90 62 62)"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono text-xl font-bold tabular-nums text-[var(--text-primary)] leading-none">
          {fmtPct(accuracyPct, 1)}
        </span>
        <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums mt-1">
          &kappa;={fmtDec(kappa, 3)}
        </span>
        <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
          {matched}/{total}
        </span>
      </div>
    </div>
  );
}
