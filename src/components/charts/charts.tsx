"use client";

import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart,
  Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

const COLORS = ["#2563eb", "#0ea5e9", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];

const axisStyle = { fontSize: 11, fill: "var(--color-muted-foreground)" };

export function TrendChart({
  data,
  xKey,
  series,
  type = "area",
}: {
  data: Record<string, string | number>[];
  xKey: string;
  series: { key: string; label: string }[];
  type?: "area" | "line";
}) {
  const Chart = type === "area" ? AreaChart : LineChart;
  return (
    <div style={{ direction: "ltr" }}>
    <ResponsiveContainer width="100%" height={240}>
      <Chart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
        <defs>
          <linearGradient id="fillPrimary" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#2563eb" stopOpacity={0.28} />
            <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
        <XAxis dataKey={xKey} tick={axisStyle} tickLine={false} axisLine={false} />
        <YAxis tick={axisStyle} tickLine={false} axisLine={false} width={48} domain={[0, "auto"]} reversed={false} allowDecimals={false} />
        <Tooltip
          contentStyle={{
            background: "var(--color-card)",
            border: "1px solid var(--color-border)",
            borderRadius: 10,
            fontSize: 12,
            color: "var(--color-foreground)",
          }}
        />
        {series.map((s, i) =>
          type === "area" ? (
            <Area
              key={s.key}
              type="monotone"
              dataKey={s.key}
              name={s.label}
              stroke={COLORS[i % COLORS.length]}
              fill={i === 0 ? "url(#fillPrimary)" : "transparent"}
              strokeWidth={2}
            />
          ) : (
            <Line key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={COLORS[i % COLORS.length]} strokeWidth={2} dot={false} />
          )
        )}
      </Chart>
    </ResponsiveContainer>
    </div>
  );
}

export function BarsChart({ data, xKey, series, vertical = false }: { data: Record<string, string | number>[]; xKey: string; series: { key: string; label: string }[]; vertical?: boolean }) {
  return (
    <div style={{ direction: "ltr" }}>
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} layout={vertical ? "vertical" : "horizontal"} margin={{ top: 8, right: 12, left: vertical ? 24 : -12, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={vertical} horizontal={!vertical} />
        {vertical ? <YAxis dataKey={xKey} type="category" tick={axisStyle} tickLine={false} axisLine={false} width={110} /> : <XAxis dataKey={xKey} tick={axisStyle} tickLine={false} axisLine={false} />}
        {vertical ? <XAxis type="number" tick={axisStyle} tickLine={false} axisLine={false} allowDecimals={false} /> : <YAxis tick={axisStyle} tickLine={false} axisLine={false} width={44} domain={[0, "auto"]} reversed={false} allowDecimals={false} />}
        <Tooltip
          contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: 10, fontSize: 12, color: "var(--color-foreground)" }}
        />
        {series.map((s, i) => (
          <Bar key={s.key} dataKey={s.key} name={s.label} fill={COLORS[i % COLORS.length]} radius={[4, 4, 0, 0]} barSize={vertical ? 12 : 26} />
        ))}
      </BarChart>
    </ResponsiveContainer>
    </div>
  );
}

export function DonutChart({ data }: { data: { name: string; value: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius={52} outerRadius={82} paddingAngle={2} strokeWidth={0}>
          {data.map((_, i) => (
            <Cell key={i} fill={COLORS[i % COLORS.length]} />
          ))}
        </Pie>
        <Legend wrapperStyle={{ fontSize: 11 }} iconType="circle" iconSize={8} />
        <Tooltip contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: 10, fontSize: 12, color: "var(--color-foreground)" }} />
      </PieChart>
    </ResponsiveContainer>
  );
}
