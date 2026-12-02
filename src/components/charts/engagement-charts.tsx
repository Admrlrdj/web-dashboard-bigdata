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
import type { KorelasiRow, PostSentimenItem, SubredditKey } from "@/lib/types";

interface EngagementScatterProps {
  posts: PostSentimenItem[];
  activeSubreddits: SubredditKey[];
  xMetric: KorelasiRow["x"];
  yMetric: KorelasiRow["y"];
}

interface ScatterPoint {
  x: number;
  y: number;
  title: string;
  sub: SubredditKey;
  year: number;
  score: number;
  upvoteRatio: number;
  comments: number;
  nAnalyzed: number;
  compound: number;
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
    <div className="max-w-[270px] rounded-md border border-[var(--chart-tooltip-border)] bg-[var(--chart-tooltip-bg)] p-2.5 text-[11px] shadow-[var(--shadow-popover)] space-y-1">
      <p className="font-semibold text-[var(--text-primary)] leading-snug line-clamp-2">
        {pt.title}
      </p>
      <div className="flex items-center gap-1.5 font-mono text-[10px] text-[var(--text-muted)]">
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
            {fmtDec(pt.compound, 3)}
          </dd>
        </div>
        <div>
          <dt className="text-[10px] text-[var(--text-muted)]">Score</dt>
          <dd className="font-semibold text-[var(--text-primary)]">
            {fmtInt(pt.score)}
          </dd>
        </div>
        <div>
          <dt className="text-[10px] text-[var(--text-muted)]">Upvote</dt>
          <dd className="font-semibold text-[var(--text-primary)]">
            {fmtPct(pt.upvoteRatio * 100, 1)}
          </dd>
        </div>
        <div>
          <dt className="text-[10px] text-[var(--text-muted)]">Komentar</dt>
          <dd className="font-semibold text-[var(--text-primary)]">
            {fmtInt(pt.comments)}
          </dd>
        </div>
      </dl>
    </div>
  );
}

export function EngagementScatterChart({
  posts,
  activeSubreddits,
  xMetric,
  yMetric,
}: EngagementScatterProps) {
  const bySubreddit = React.useMemo(() => {
    const map: Record<SubredditKey, ScatterPoint[]> = {
      artificial: [],
      MachineLearning: [],
      datascience: [],
    };
    for (const p of posts) {
      const xVal =
        xMetric === "rata_compound"
          ? p.compound
          : xMetric === "pct_positif"
            ? p.pctPos
            : p.pctNeg;
      if (xVal === null) continue;
      const yVal =
        yMetric === "score"
          ? p.score
          : yMetric === "upvote_ratio"
            ? p.upvoteRatio
            : p.comments;
      if ((yMetric === "score" || yMetric === "comments") && yVal <= 0) continue;

      map[p.sub].push({
        x: xVal,
        y: yVal,
        title: p.title,
        sub: p.sub,
        year: p.year,
        score: p.score,
        upvoteRatio: p.upvoteRatio,
        comments: p.comments,
        nAnalyzed: p.nAnalyzed,
        compound: p.compound ?? 0,
      });
    }
    return map;
  }, [posts, xMetric, yMetric]);

  const isLogY = yMetric === "score" || yMetric === "comments";
  const xDomain: [number, number] =
    xMetric === "rata_compound" ? [-0.35, 0.9] : [0, 100];
  const yDomain: [number, number] =
    yMetric === "score"
      ? [60, 10000]
      : yMetric === "comments"
        ? [10, 4000]
        : [0.64, 1.01];

  return (
    <div className="w-full h-[270px] min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart margin={{ top: 8, right: 10, left: -8, bottom: 4 }}>
          <CartesianGrid strokeDasharray="2 3" stroke="var(--chart-grid)" />
          <XAxis
            type="number"
            dataKey="x"
            domain={xDomain}
            tickLine={false}
            axisLine={{ stroke: "var(--border-subtle)" }}
            tick={{
              fill: "var(--chart-axis)",
              fontSize: 11,
              fontFamily: "var(--font-jetbrains)",
            }}
            tickFormatter={(v: number) =>
              xMetric === "rata_compound" ? fmtDec(v, 1) : `${v}%`
            }
          />
          <YAxis
            type="number"
            dataKey="y"
            scale={isLogY ? "log" : "auto"}
            domain={yDomain}
            allowDataOverflow={false}
            tickLine={false}
            axisLine={false}
            tick={{
              fill: "var(--chart-axis)",
              fontSize: 11,
              fontFamily: "var(--font-jetbrains)",
            }}
            tickFormatter={(v: number) =>
              isLogY ? fmtInt(v) : fmtDec(v, 2)
            }
          />
          <ZAxis range={[18, 18]} />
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
              fillOpacity={0.52}
              isAnimationActive={false}
            />
          ))}
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}
