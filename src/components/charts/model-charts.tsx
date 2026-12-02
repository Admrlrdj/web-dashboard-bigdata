"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fmtDec, fmtInt, fmtPct } from "@/lib/format";
import type {
  BobotSvmRow,
  GalatVaderRow,
  SkalabilitasIntiRow,
  ThroughputRow,
} from "@/lib/types";

export function ErrorVsCompoundChart({ data }: { data: GalatVaderRow[] }) {
  return (
    <div className="w-full h-[260px] min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 10, right: 12, left: -12, bottom: 4 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="var(--chart-grid)"
          />
          <XAxis
            dataKey="rentang"
            tickLine={false}
            axisLine={{ stroke: "var(--border-subtle)" }}
            tick={{
              fill: "var(--chart-axis)",
              fontSize: 11,
              fontFamily: "var(--font-plex-mono)",
            }}
          />
          <YAxis
            domain={[0, 40]}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--chart-axis)", fontSize: 12 }}
            tickFormatter={(v: number) => `${v}%`}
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
              const row = item?.payload as GalatVaderRow | undefined;
              return [
                `${fmtPct(value, 2)} (n = ${fmtInt(row?.n_uji)})`,
                "Tingkat galat SVM",
              ];
            }}
            labelFormatter={(label) => `Rentang |compound| ${label}`}
          />
          <Bar
            dataKey="tingkat_galat_pct"
            radius={[4, 4, 0, 0]}
            maxBarSize={56}
            isAnimationActive={false}
          >
            {data.map((entry, idx) => (
              <Cell
                key={entry.rentang}
                fill={
                  idx === 0
                    ? "var(--sentiment-neg)"
                    : idx === 1
                      ? "var(--series-ml)"
                      : idx === 2
                        ? "var(--sentiment-neu)"
                        : "var(--verified-solid)"
                }
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SvmWeightsChart({
  data,
  direction,
}: {
  data: BobotSvmRow[];
  direction: "negatif" | "positif";
}) {
  const ordered = React.useMemo(
    () =>
      data
        .filter((d) => d.arah === direction)
        .sort((a, b) => b.abs_bobot - a.abs_bobot),
    [data, direction]
  );

  const fillVar =
    direction === "negatif" ? "var(--sentiment-neg)" : "var(--sentiment-pos)";

  return (
    <div className="w-full h-[430px] min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={ordered}
          layout="vertical"
          margin={{ top: 4, right: 18, left: 6, bottom: 4 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            horizontal={false}
            stroke="var(--chart-grid)"
          />
          <XAxis
            type="number"
            domain={[0, 0.8]}
            tickLine={false}
            axisLine={{ stroke: "var(--border-subtle)" }}
            tick={{ fill: "var(--chart-axis)", fontSize: 11 }}
            tickFormatter={(v: number) => fmtDec(v, 1)}
          />
          <YAxis
            type="category"
            dataKey="istilah"
            interval={0}
            width={132}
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
            formatter={(_val: number, _name: string, item) => {
              const row = item?.payload as BobotSvmRow | undefined;
              return [
                row ? fmtDec(row.bobot, 4) : "–",
                "Bobot LinearSVC",
              ];
            }}
          />
          <Bar
            dataKey="abs_bobot"
            fill={fillVar}
            radius={[0, 4, 4, 0]}
            barSize={16}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ThroughputChart({ data }: { data: ThroughputRow[] }) {
  const shortLabels = React.useMemo(
    () =>
      data.map((d) => ({
        ...d,
        short:
          d.metode.includes("Python")
            ? "VADER Python (1 inti)"
            : d.metode.includes("pandas UDF")
              ? "VADER Spark UDF (12 inti)"
              : "TF-IDF + SVM Spark JVM",
      })),
    [data]
  );

  return (
    <div className="w-full h-[220px] min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={shortLabels}
          layout="vertical"
          margin={{ top: 8, right: 24, left: 10, bottom: 4 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            horizontal={false}
            stroke="var(--chart-grid)"
          />
          <XAxis
            type="number"
            domain={[0, 85000]}
            tickLine={false}
            axisLine={{ stroke: "var(--border-subtle)" }}
            tick={{ fill: "var(--chart-axis)", fontSize: 11 }}
            tickFormatter={(v: number) => `${Math.round(v / 1000)}k`}
          />
          <YAxis
            type="category"
            dataKey="short"
            width={160}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--text-primary)", fontSize: 12 }}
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
              const row = item?.payload as ThroughputRow | undefined;
              return [
                `${fmtInt(value)} kom/dtk (${fmtDec(row?.waktu_s, 1)} dtk)`,
                "Throughput",
              ];
            }}
          />
          <Bar
            dataKey="komentar_per_detik"
            radius={[0, 4, 4, 0]}
            barSize={26}
            isAnimationActive={false}
          >
            {shortLabels.map((entry, idx) => (
              <Cell
                key={entry.metode}
                fill={
                  idx === 2
                    ? "var(--accent-solid)"
                    : idx === 1
                      ? "var(--series-ds)"
                      : "var(--sentiment-neu)"
                }
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ScalabilityCurveChart({
  data,
  mode,
}: {
  data: SkalabilitasIntiRow[];
  mode: "speedup" | "mean";
}) {
  const pivoted = React.useMemo(() => {
    const cores = [1, 2, 4, 8, 12];
    return cores.map((inti) => {
      const w1 = data.find((r) => r.beban.startsWith("W1") && r.inti === inti);
      const w2 = data.find((r) => r.beban.startsWith("W2") && r.inti === inti);
      return {
        inti,
        w1: w1 ? w1[mode] : null,
        w2: w2 ? w2[mode] : null,
      };
    });
  }, [data, mode]);

  return (
    <div className="w-full h-[270px] min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={pivoted}
          margin={{ top: 10, right: 16, left: -6, bottom: 6 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="var(--chart-grid)"
          />
          <XAxis
            dataKey="inti"
            tickLine={false}
            axisLine={{ stroke: "var(--border-subtle)" }}
            tick={{ fill: "var(--chart-axis)", fontSize: 12 }}
            tickFormatter={(v: number) => `${v} inti`}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--chart-axis)", fontSize: 12 }}
            tickFormatter={(v: number) =>
              mode === "speedup" ? `${fmtDec(v, 1)}×` : `${fmtInt(v)} dtk`
            }
          />
          {mode === "speedup" ? (
            <ReferenceLine
              y={1}
              stroke="var(--border-strong)"
              strokeDasharray="4 4"
            />
          ) : null}
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--chart-tooltip-bg)",
              borderColor: "var(--chart-tooltip-border)",
              borderRadius: "8px",
              fontSize: "12px",
            }}
            labelFormatter={(label) => `Spark local[${label}]`}
            formatter={(value: number, name: string) => [
              mode === "speedup"
                ? `${fmtDec(value, 2)}×`
                : `${fmtDec(value, 2)} detik`,
              name === "w1" ? "W1: VADER pandas UDF" : "W2: TF-IDF + LinearSVC",
            ]}
          />
          <Line
            type="monotone"
            dataKey="w1"
            stroke="var(--accent-solid)"
            strokeWidth={2.5}
            dot={{ r: 4, fill: "var(--bg-surface)", strokeWidth: 2 }}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="w2"
            stroke="var(--series-ml)"
            strokeWidth={2.5}
            dot={{ r: 4, fill: "var(--bg-surface)", strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
