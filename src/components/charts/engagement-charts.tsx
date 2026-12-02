"use client";

import * as React from "react";
import {
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import { fmtDec, fmtInt, fmtPct, SUBREDDIT_META } from "@/lib/format";
import type { PostSentimenItem, SubredditKey } from "@/lib/types";

interface EngagementScatterProps {
  posts: PostSentimenItem[];
  activeSubreddits: SubredditKey[];
  yMetric: "score" | "upvoteRatio";
}

interface ScatterPoint {
  x: number;
  y: number;
  title: string;
  sub: SubredditKey;
  year: number;
  score: number;
  upvoteRatio: number;
  nAnalyzed: number;
}

function CustomScatterTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload?: ScatterPoint }[];
}) {
  if (!active || !payload || !payload[0]?.payload) return null;
  const pt = payload[0].payload;
  const meta = SUBREDDIT_META[pt.sub];

  return (
    <div className="max-w-[280px] rounded-lg border border-[var(--chart-tooltip-border)] bg-[var(--chart-tooltip-bg)] p-3 text-xs shadow-[var(--shadow-popover)] space-y-1.5">
      <p className="font-semibold text-[var(--text-primary)] leading-snug line-clamp-3">
        {pt.title}
      </p>
      <div className="flex items-center gap-2 text-[var(--text-muted)]">
        <span
          className="h-2 w-2 rounded-[2px] shrink-0"
          style={{ backgroundColor: meta.colorVar }}
          aria-hidden="true"
        />
        <span>
          {meta.label} · {pt.year}
        </span>
      </div>
      <dl className="grid grid-cols-2 gap-x-3 gap-y-1 pt-1 border-t border-[var(--border-subtle)] font-mono tabular-nums">
        <div>
          <dt className="text-[10px] text-[var(--text-muted)]">Compound</dt>
          <dd className="font-semibold text-[var(--text-primary)]">
            {fmtDec(pt.x, 3)}
          </dd>
        </div>
        <div>
          <dt className="text-[10px] text-[var(--text-muted)]">Score</dt>
          <dd className="font-semibold text-[var(--text-primary)]">
            {fmtInt(pt.score)}
          </dd>
        </div>
        <div>
          <dt className="text-[10px] text-[var(--text-muted)]">Upvote Ratio</dt>
          <dd className="font-semibold text-[var(--text-primary)]">
            {fmtPct(pt.upvoteRatio * 100, 1)}
          </dd>
        </div>
        <div>
          <dt className="text-[10px] text-[var(--text-muted)]">Komentar</dt>
          <dd className="font-semibold text-[var(--text-primary)]">
            {fmtInt(pt.nAnalyzed)}
          </dd>
        </div>
      </dl>
    </div>
  );
}

export function EngagementScatterChart({
  posts,
  activeSubreddits,
  yMetric,
}: EngagementScatterProps) {
  const bySubreddit = React.useMemo(() => {
    const map: Record<SubredditKey, ScatterPoint[]> = {
      artificial: [],
      MachineLearning: [],
      datascience: [],
    };
    for (const p of posts) {
      if (p.compound === null) continue;
      if (yMetric === "score" && p.score <= 0) continue;
      map[p.sub].push({
        x: p.compound,
        y: yMetric === "score" ? p.score : p.upvoteRatio,
        title: p.title,
        sub: p.sub,
        year: p.year,
        score: p.score,
        upvoteRatio: p.upvoteRatio,
        nAnalyzed: p.nAnalyzed,
      });
    }
    return map;
  }, [posts, yMetric]);

  return (
    <div className="w-full h-[320px] min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart margin={{ top: 12, right: 12, left: -4, bottom: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
          <XAxis
            type="number"
            dataKey="x"
            domain={[-0.35, 0.9]}
            tickLine={false}
            axisLine={{ stroke: "var(--border-subtle)" }}
            tick={{ fill: "var(--chart-axis)", fontSize: 12 }}
            tickFormatter={(v: number) => fmtDec(v, 1)}
            name="Rata-rata compound"
          />
          <YAxis
            type="number"
            dataKey="y"
            scale={yMetric === "score" ? "log" : "auto"}
            domain={yMetric === "score" ? [60, 10000] : [0.64, 1.01]}
            allowDataOverflow={false}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--chart-axis)", fontSize: 12 }}
            tickFormatter={(v: number) =>
              yMetric === "score" ? fmtInt(v) : fmtDec(v, 2)
            }
            name={yMetric === "score" ? "Score (log)" : "Upvote ratio"}
          />
          <ZAxis range={[22, 22]} />
          <Tooltip
            cursor={{ strokeDasharray: "3 3", stroke: "var(--border-strong)" }}
            content={<CustomScatterTooltip />}
          />
          {activeSubreddits.map((sub) => (
            <Scatter
              key={sub}
              name={SUBREDDIT_META[sub].label}
              data={bySubreddit[sub]}
              fill={SUBREDDIT_META[sub].colorVar}
              fillOpacity={0.5}
              isAnimationActive={false}
            />
          ))}
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}
