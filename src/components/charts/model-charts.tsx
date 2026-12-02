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
  RingkasanModelRow,
  SkalabilitasIntiRow,
  ThroughputRow,
} from "@/lib/types";

export type ModelMetricKey = "akurasi" | "f1_makro" | "auc" | "waktu";

export function ModelMetricCompareChart({
  data,
  metric,
}: {
  data: RingkasanModelRow[];
  metric: ModelMetricKey;
}) {
  const chartData = React.useMemo(
    () =>
      data.map((m) => {
        const value =
          metric === "akurasi"
            ? Number((m.akurasi_mean * 100).toFixed(2))
            : metric === "f1_makro"
              ? Number((m.f1_makro_mean * 100).toFixed(2))
              : metric === "auc"
                ? Number((m.auc_mean * 100).toFixed(2))
                : Number(m.waktu_latih_s_mean.toFixed(2));
        const sd =
          metric === "akurasi"
            ? m.akurasi_std * 100
            : metric === "f1_makro"
              ? m.f1_makro_std * 100
              : metric === "auc"
                ? m.auc_std * 100
                : m.waktu_latih_s_std;
        return {
          model: m.model.replace(" (LinearSVC)", " LinearSVC"),
          value,
          sd,
        };
      }),
    [data, metric]
  );

  const isTime = metric === "waktu";
  const domain: [number, number] = isTime ? [0, 18] : [65, 92];

  return (
    <div className="w-full h-[150px] min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ top: 4, right: 20, left: 6, bottom: 2 }}
        >
          <CartesianGrid
            strokeDasharray="2 3"
            horizontal={false}
            stroke="var(--chart-grid)"
          />
          <XAxis
            type="number"
            domain={domain}
            tickLine={false}
            axisLine={{ stroke: "var(--border-subtle)" }}
            tick={{
              fill: "var(--chart-axis)",
              fontSize: 11,
              fontFamily: "var(--font-jetbrains)",
            }}
            tickFormatter={(v: number) => (isTime ? `${v}s` : `${v}%`)}
          />
          <YAxis
            type="category"
            dataKey="model"
            interval={0}
            width={120}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--text-primary)", fontSize: 11 }}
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
            formatter={(value: number, _n: string, item) => {
              const sd = (item?.payload as { sd?: number } | undefined)?.sd ?? 0;
              return [
                isTime
                  ? `${fmtDec(value, 2)} ± ${fmtDec(sd, 2)} dtk`
                  : `${fmtPct(value, 2)} ± ${fmtDec(sd, 2)}`,
                metric.toUpperCase(),
              ];
            }}
          />
          <Bar dataKey="value" radius={[0, 3, 3, 0]} barSize={20} isAnimationActive={false}>
            {chartData.map((row, idx) => (
              <Cell
                key={row.model}
                fill={
                  idx === 0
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

export function ErrorVsCompoundChart({
  data,
  highlightZone,
}: {
  data: GalatVaderRow[];
  highlightZone: "boundary" | "strong";
}) {
  return (
    <div className="w-full h-[220px] min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 8, right: 10, left: -16, bottom: 2 }}
        >
          <CartesianGrid
            strokeDasharray="2 3"
            vertical={false}
            stroke="var(--chart-grid)"
          />
          <XAxis
            dataKey="rentang"
            tickLine={false}
            axisLine={{ stroke: "var(--border-subtle)" }}
            tick={{
              fill: "var(--chart-axis)",
              fontSize: 10,
              fontFamily: "var(--font-jetbrains)",
            }}
          />
          <YAxis
            domain={[0, 40]}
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
            cursor={{ fill: "var(--bg-hover)", opacity: 0.55 }}
            contentStyle={{
              backgroundColor: "var(--chart-tooltip-bg)",
              borderColor: "var(--chart-tooltip-border)",
              borderRadius: "6px",
              fontSize: "11px",
              fontFamily: "var(--font-jetbrains)",
            }}
            formatter={(value: number, _name: string, item) => {
              const row = item?.payload as GalatVaderRow | undefined;
              return [
                `${fmtPct(value, 2)} (n=${fmtInt(row?.n_uji)})`,
                "Tingkat galat SVM",
              ];
            }}
            labelFormatter={(label) => `|compound| ${label}`}
          />
          <Bar
            dataKey="tingkat_galat_pct"
            radius={[3, 3, 0, 0]}
            maxBarSize={48}
            isAnimationActive={false}
          >
            {data.map((entry, idx) => {
              const isHighlighted =
                (highlightZone === "boundary" && idx === 0) ||
                (highlightZone === "strong" && idx === data.length - 1);
              return (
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
                  opacity={isHighlighted ? 1 : 0.62}
                />
              );
            })}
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
    direction === "negatif" ? "var(--sentiment-neg)" : "var(--accent-solid)";
  const chartHeight = Math.max(180, ordered.length * 24 + 34);

  return (
    <div className="w-full min-w-0" style={{ height: `${chartHeight}px` }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={ordered}
          layout="vertical"
          margin={{ top: 2, right: 16, left: 4, bottom: 2 }}
        >
          <CartesianGrid
            strokeDasharray="2 3"
            horizontal={false}
            stroke="var(--chart-grid)"
          />
          <XAxis
            type="number"
            domain={[0, 0.8]}
            tickLine={false}
            axisLine={{ stroke: "var(--border-subtle)" }}
            tick={{
              fill: "var(--chart-axis)",
              fontSize: 10,
              fontFamily: "var(--font-jetbrains)",
            }}
            tickFormatter={(v: number) => fmtDec(v, 1)}
          />
          <YAxis
            type="category"
            dataKey="istilah"
            interval={0}
            width={126}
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
            formatter={(_val: number, _name: string, item) => {
              const row = item?.payload as BobotSvmRow | undefined;
              return [row ? fmtDec(row.bobot, 4) : "–", "Bobot LinearSVC"];
            }}
          />
          <Bar
            dataKey="abs_bobot"
            fill={fillVar}
            radius={[0, 3, 3, 0]}
            barSize={14}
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
        short: d.metode.includes("Python")
          ? "VADER Python (1 inti)"
          : d.metode.includes("pandas UDF")
            ? "VADER Spark UDF (12)"
            : "TF-IDF + SVM JVM (12)",
      })),
    [data]
  );

  return (
    <div className="w-full h-[185px] min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={shortLabels}
          layout="vertical"
          margin={{ top: 4, right: 20, left: 6, bottom: 2 }}
        >
          <CartesianGrid
            strokeDasharray="2 3"
            horizontal={false}
            stroke="var(--chart-grid)"
          />
          <XAxis
            type="number"
            domain={[0, 85000]}
            tickLine={false}
            axisLine={{ stroke: "var(--border-subtle)" }}
            tick={{
              fill: "var(--chart-axis)",
              fontSize: 10,
              fontFamily: "var(--font-jetbrains)",
            }}
            tickFormatter={(v: number) => `${Math.round(v / 1000)}k`}
          />
          <YAxis
            type="category"
            dataKey="short"
            interval={0}
            width={142}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--text-primary)", fontSize: 11 }}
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
              const row = item?.payload as ThroughputRow | undefined;
              return [
                `${fmtInt(value)} kom/dtk (${fmtDec(row?.waktu_s, 1)}s)`,
                "Throughput",
              ];
            }}
          />
          <Bar
            dataKey="komentar_per_detik"
            radius={[0, 3, 3, 0]}
            barSize={22}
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
    <div className="w-full h-[220px] min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={pivoted}
          margin={{ top: 8, right: 14, left: -12, bottom: 2 }}
        >
          <CartesianGrid
            strokeDasharray="2 3"
            vertical={false}
            stroke="var(--chart-grid)"
          />
          <XAxis
            dataKey="inti"
            tickLine={false}
            axisLine={{ stroke: "var(--border-subtle)" }}
            tick={{
              fill: "var(--chart-axis)",
              fontSize: 11,
              fontFamily: "var(--font-jetbrains)",
            }}
            tickFormatter={(v: number) => `${v}c`}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{
              fill: "var(--chart-axis)",
              fontSize: 11,
              fontFamily: "var(--font-jetbrains)",
            }}
            tickFormatter={(v: number) =>
              mode === "speedup" ? `${fmtDec(v, 1)}×` : `${fmtInt(v)}s`
            }
          />
          {mode === "speedup" ? (
            <ReferenceLine
              y={1}
              stroke="var(--border-strong)"
              strokeDasharray="3 3"
            />
          ) : null}
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--chart-tooltip-bg)",
              borderColor: "var(--chart-tooltip-border)",
              borderRadius: "6px",
              fontSize: "11px",
              fontFamily: "var(--font-jetbrains)",
            }}
            labelFormatter={(label) => `Spark local[${label}]`}
            formatter={(value: number, name: string) => [
              mode === "speedup"
                ? `${fmtDec(value, 2)}×`
                : `${fmtDec(value, 2)} dtk`,
              name === "w1" ? "W1: VADER UDF" : "W2: TF-IDF + SVM",
            ]}
          />
          <Line
            type="monotone"
            dataKey="w1"
            stroke="var(--accent-solid)"
            strokeWidth={2.25}
            dot={{ r: 3.5, fill: "var(--bg-surface)", strokeWidth: 2 }}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="w2"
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
