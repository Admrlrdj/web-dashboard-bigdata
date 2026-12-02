"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fmtInt, SUBREDDIT_META } from "@/lib/format";
import type { PostTahunanRow, SubredditKey } from "@/lib/types";

interface PostDistributionChartProps {
  data: PostTahunanRow[];
  activeSubreddits: SubredditKey[];
}

export function PostDistributionChart({
  data,
  activeSubreddits,
}: PostDistributionChartProps) {
  const pivoted = React.useMemo(() => {
    const byYear = new Map<
      number,
      {
        year: number;
        artificial: number;
        MachineLearning: number;
        datascience: number;
        total: number;
      }
    >();
    for (const row of data) {
      let entry = byYear.get(row.year);
      if (!entry) {
        entry = {
          year: row.year,
          artificial: 0,
          MachineLearning: 0,
          datascience: 0,
          total: 0,
        };
        byYear.set(row.year, entry);
      }
      entry[row.subreddit] += row.n_post;
      entry.total += row.n_post;
    }
    return Array.from(byYear.values()).sort((a, b) => a.year - b.year);
  }, [data]);

  return (
    <div className="w-full h-[270px] min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={pivoted}
          margin={{ top: 8, right: 8, left: -12, bottom: 4 }}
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
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--chart-axis)", fontSize: 12 }}
            tickFormatter={(v: number) => fmtInt(v)}
          />
          <Tooltip
            cursor={{ fill: "var(--bg-subtle)", opacity: 0.7 }}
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
            formatter={(value: number, name: string) => {
              const key = name as SubredditKey;
              return [
                `${fmtInt(value)} post`,
                SUBREDDIT_META[key]?.label ?? name,
              ];
            }}
            labelFormatter={(label) => `Tahun ${label}`}
          />
          {activeSubreddits.map((sub, idx) => (
            <Bar
              key={sub}
              dataKey={sub}
              stackId="posts"
              fill={SUBREDDIT_META[sub].colorVar}
              radius={
                idx === activeSubreddits.length - 1 ? [3, 3, 0, 0] : [0, 0, 0, 0]
              }
              maxBarSize={36}
              isAnimationActive={false}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
