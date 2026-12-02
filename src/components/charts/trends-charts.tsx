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
    metric === "pct_positif" ? [48, 76] : [10, 28];

  return (
    <div className="w-full h-[230px] min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={chartData}
          margin={{ top: 6, right: 10, left: -16, bottom: 2 }}
        >
          <CartesianGrid
            strokeDasharray="2 3"
            vertical={false}
            stroke="var(--chart-grid)"
          />
          <XAxis
            dataKey="year"
            tickLine={false}
            axisLine={{ stroke: "var(--border-subtle)" }}
            tick={{
              fill: "var(--chart-axis)",
              fontSize: 11,
              fontFamily: "var(--font-jetbrains)",
            }}
          />
          <YAxis
            domain={yDomain}
            tickLine={false}
            axisLine={false}
            tick={{
              fill: "var(--chart-axis)",
              fontSize: 11,
              fontFamily: "var(--font-jetbrains)",
            }}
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
            labelStyle={{
              fontWeight: 600,
              color: "var(--text-primary)",
              marginBottom: "3px",
            }}
            labelFormatter={(label) => `Tahun ${label}`}
            formatter={(value: number, name: string, item) => {
              const sub = name as SubredditKey;
              const payload = item?.payload as YearPoint | undefined;
              const nVal = payload?.[`n_${sub}`];
              const suffix = nVal ? ` (n=${fmtInt(nVal)})` : "";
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
              strokeWidth={2.2}
              dot={{ r: 3, strokeWidth: 1.5, fill: "var(--bg-surface)" }}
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
  selectedTerm: string;
  onSelectTerm: (term: string) => void;
}

export function RisingTermsChart({
  terms,
  selectedTerm,
  onSelectTerm,
}: RisingTermsChartProps) {
  const ordered = React.useMemo(
    () => [...terms].sort((a, b) => b.log2_rasio - a.log2_rasio),
    [terms]
  );

  return (
    <div className="w-full h-[380px] min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={ordered}
          layout="vertical"
          margin={{ top: 2, right: 16, left: 6, bottom: 2 }}
        >
          <CartesianGrid
            strokeDasharray="2 3"
            horizontal={false}
            stroke="var(--chart-grid)"
          />
          <XAxis
            type="number"
            domain={[0, 10]}
            ticks={[0, 2, 4, 6, 8, 10]}
            tickLine={false}
            axisLine={{ stroke: "var(--border-subtle)" }}
            tick={{
              fill: "var(--chart-axis)",
              fontSize: 11,
              fontFamily: "var(--font-jetbrains)",
            }}
          />
          <YAxis
            type="category"
            dataKey="istilah"
            interval={0}
            width={92}
            tickLine={false}
            axisLine={false}
            tick={{
              fill: "var(--text-primary)",
              fontSize: 11,
              fontFamily: "var(--font-jetbrains)",
            }}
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
            formatter={(value: number, _name: string, item) => {
              const row = item?.payload as IstilahNaikRow | undefined;
              const detail = row
                ? ` (${fmtInt(row.df_awal)}→${fmtInt(row.df_akhir)} kom · ${fmtInt(row.n_post_akhir)} post)`
                : "";
              return [`+${fmtDec(value, 3)}${detail}`, "log2 rasio"];
            }}
          />
          <Bar
            dataKey="log2_rasio"
            radius={[0, 3, 3, 0]}
            barSize={16}
            isAnimationActive={false}
            onClick={(entry) => {
              const name = (entry as unknown as { istilah?: string })?.istilah;
              if (name) onSelectTerm(name);
            }}
            className="cursor-pointer"
          >
            {ordered.map((entry) => {
              const isSelected = entry.istilah === selectedTerm;
              const isConcentrated = entry.porsi_post_terbesar >= 0.35;
              return (
                <Cell
                  key={entry.istilah}
                  fill={
                    isSelected
                      ? "var(--verified-solid)"
                      : isConcentrated
                        ? "var(--series-ml)"
                        : "var(--accent-solid)"
                  }
                  opacity={
                    selectedTerm && !isSelected ? 0.65 : 1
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
