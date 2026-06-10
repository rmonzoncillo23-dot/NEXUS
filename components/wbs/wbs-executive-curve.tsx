"use client";

import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export type WbsCurvePoint = {
  actual: number | null;
  baseline?: number;
  early?: number | null;
  forecast: number | null;
  late?: number | null;
  period: string;
  planned: number;
};

function formatPercent(value: number) {
  return `${value.toFixed(0)}%`;
}

export function WbsExecutiveCurve({ data }: { data: WbsCurvePoint[] }) {
  if (data.length === 0) {
    return (
      <div className="flex h-[390px] min-h-[390px] w-full items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-center">
        <div>
          <div className="text-lg font-bold text-slate-950">Sin curva cargada</div>
          <p className="mt-2 text-sm font-semibold text-slate-500">
            Importa actividades validas para calcular linea base, temprana, tardia, real y forecast.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-[390px] min-h-[390px] w-full">
      <ResponsiveContainer height="100%" width="100%">
        <ComposedChart data={data} margin={{ bottom: 12, left: -18, right: 14, top: 16 }}>
          <defs>
            <linearGradient id="wbsActualFill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="5%" stopColor="#22C55E" stopOpacity={0.2} />
              <stop offset="95%" stopColor="#22C55E" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#CBD5E1" strokeDasharray="4 8" vertical={false} />
          <XAxis
            axisLine={false}
            dataKey="period"
            fontSize={12}
            tick={{ fill: "#475569", fontWeight: 700 }}
            tickLine={false}
          />
          <YAxis
            axisLine={false}
            domain={[0, 100]}
            fontSize={12}
            tick={{ fill: "#64748B", fontWeight: 700 }}
            tickFormatter={(value) => formatPercent(Number(value))}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              background: "rgba(15, 23, 42, 0.95)",
              border: "1px solid rgba(148, 163, 184, 0.35)",
              borderRadius: 12,
              boxShadow: "0 22px 60px rgba(15, 23, 42, 0.22)",
              color: "#fff",
              fontWeight: 700,
            }}
            formatter={(value, name) => [
              value === null ? "S/I" : formatPercent(Number(value)),
              name,
            ]}
            labelStyle={{ color: "#DBEAFE", fontWeight: 800 }}
          />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 12, fontWeight: 800, paddingTop: 8 }} />
          <Area dataKey="actual" fill="url(#wbsActualFill)" name="Actual" stroke="none" type="monotone" />
          <Line
            dataKey="planned"
            dot={{ fill: "#1E40AF", r: 4, strokeWidth: 0 }}
            name="Linea base"
            stroke="#1E40AF"
            strokeLinecap="round"
            strokeWidth={4}
            type="monotone"
          />
          <Line
            dataKey="early"
            dot={false}
            name="Temprana"
            stroke="#06B6D4"
            strokeLinecap="round"
            strokeDasharray="7 6"
            strokeWidth={3}
            type="monotone"
          />
          <Line
            dataKey="late"
            dot={false}
            name="Tardia"
            stroke="#64748B"
            strokeLinecap="round"
            strokeDasharray="4 6"
            strokeWidth={3}
            type="monotone"
          />
          <Line
            dataKey="actual"
            dot={{ fill: "#22C55E", r: 4, strokeWidth: 0 }}
            name="Actual"
            stroke="#22C55E"
            strokeLinecap="round"
            strokeWidth={4}
            type="monotone"
          />
          <Line
            dataKey="forecast"
            dot={{ fill: "#EF4444", r: 4, strokeWidth: 0 }}
            name="Forecast"
            stroke="#F59E0B"
            strokeLinecap="round"
            strokeDasharray="9 7"
            strokeWidth={4}
            type="monotone"
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
