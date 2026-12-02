"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fmtDec, fmtInt, fmtPct, SUBREDDIT_META } from "@/lib/format";
import type { IstilahNaikRow, SubredditKey, TrenTahunanRow } from "@/lib/types";

interface YearlyTrendChartProps {
  rows: TrenTahunanRow[];
  activeSubreddits: SubredditKey[];
  metric: "pct_positif" | "pct_negatif";
}

interface YearPoint {
  year: number;
  artificial?: number;
  MachineLearning?: number;
  datascience?: number;
  n_artificial?: number;
  n_MachineLearning?: number;
  n_datascience?: number;
}

export function YearlyTrendChart({
  rows,
  activeSubreddits,
  metric,
}: YearlyTrendChartProps) {
  const chartData = React.useMemo<YearPoint[]>(() => {
    const byYear = new Map<number, YearPoint>();
    for (const r of rows) {
      let pt = byYear.get(r.year);
      if (!pt) {
        pt = { year: r.year };
        byYear.set(r.year, pt);
      }
      pt[r.subreddit] = r[metric];
      pt[`n_${r.subreddit}`] = r.n_komentar;
    }
    return Array.from(byYear.values()).sort((a, b) => a.year - b.year);
  }, [rows, metric]);

  const yDomain: [number, number] =
    metric === "pct_positif" ? [45, 78] : [8, 30];

  return (
    <div className="w-full h-[290px] min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={chartData}
          margin={{ top: 10, right: 12, left: -12, bottom: 4 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="var(--chart-grid)"
          />
          <XAxis
            dataKey="year"
            tickLine={false}
            axisLine={{ stroke: "var(--border-subtle)" }}
            tick={{ fill: "var(--chart-axis)", fontSize: 12 }}
          />
          <YAxis
            domain={yDomain}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--chart-axis)", fontSize: 12 }}
            tickFormatter={(v: number) => `${v}%`}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--chart-tooltip-bg)",
              borderColor: "var(--chart-tooltip-border)",
              borderRadius: "8px",
              fontSize: "12px",
            }}
            labelStyle={{
              fontWeight: 600,
              color: "var(--text-primary)",
              marginBottom: "4px",
            }}
            labelFormatter={(label) => `Tahun ${label}`}
            formatter={(value: number, name: string, item) => {
              const sub = name as SubredditKey;
              const payload = item?.payload as YearPoint | undefined;
              const nVal = payload?.[`n_${sub}`];
              const suffix = nVal ? ` (n = ${fmtInt(nVal)})` : "";
              return [
                `${fmtPct(value, 2)}${suffix}`,
                SUBREDDIT_META[sub]?.label ?? name,
              ];
            }}
          />
          {activeSubreddits.map((sub) => (
            <Line
              key={sub}
              type="monotone"
              dataKey={sub}
              stroke={SUBREDDIT_META[sub].colorVar}
              strokeWidth={2.25}
              dot={{ r: 3.5, strokeWidth: 1.5, fill: "var(--bg-surface)" }}
              activeDot={{ r: 5 }}
              connectNulls={false}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

interface RisingTermsChartProps {
  terms: IstilahNaikRow[];
}

export function RisingTermsChart({ terms }: RisingTermsChartProps) {
  const ordered = React.useMemo(
    () => [...terms].sort((a, b) => b.log2_rasio - a.log2_rasio),
    [terms]
  );

  return (
    <div className="w-full h-[420px] min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={ordered}
          layout="vertical"
          margin={{ top: 4, right: 24, left: 16, bottom: 4 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            horizontal={false}
            stroke="var(--chart-grid)"
          />
          <XAxis
            type="number"
            domain={[0, 10]}
            ticks={[0, 2, 4, 6, 8, 10]}
            tickLine={false}
            axisLine={{ stroke: "var(--border-subtle)" }}
            tick={{ fill: "var(--chart-axis)", fontSize: 12 }}
            tickFormatter={(v: number) => `${v}`}
          />
          <YAxis
            type="category"
            dataKey="istilah"
            interval={0}
            width={96}
            tickLine={false}
            axisLine={false}
            tick={{
              fill: "var(--text-primary)",
              fontSize: 12,
              fontFamily: "var(--font-plex-mono)",
            }}
          />
          <Tooltip
            cursor={{ fill: "var(--bg-subtle)", opacity: 0.7 }}
            contentStyle={{
              backgroundColor: "var(--chart-tooltip-bg)",
              borderColor: "var(--chart-tooltip-border)",
              borderRadius: "8px",
              fontSize: "12px",
            }}
            formatter={(value: number, _name: string, item) => {
              const row = item?.payload as IstilahNaikRow | undefined;
              const detail = row
                ? ` (${fmtInt(row.df_awal)} -> ${fmtInt(row.df_akhir)} kom · ${fmtInt(row.n_post_akhir)} post)`
                : "";
              return [`${fmtDec(value, 3)}${detail}`, "log2 rasio"];
            }}
          />
          <Bar
            dataKey="log2_rasio"
            radius={[0, 4, 4, 0]}
            barSize={18}
            isAnimationActive={false}
          >
            {ordered.map((entry) => {
              const isConcentrated = entry.porsi_post_terbesar >= 0.35;
              return (
                <Cell
                  key={entry.istilah}
                  fill={
                    isConcentrated
                      ? "var(--series-ml)"
                      : "var(--accent-solid)"
                  }
                />
              );
            })}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
