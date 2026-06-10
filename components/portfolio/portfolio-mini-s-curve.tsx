"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ProjectSCurvePoint } from "@/lib/project-controls/s-curve";

function formatPercent(value: number) {
  return `${value.toFixed(0)}%`;
}

export function PortfolioMiniSCurve({ data }: { data: ProjectSCurvePoint[] }) {
  if (data.length === 0) {
    return (
      <div className="flex h-[180px] items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white/80 text-center">
        <div>
          <div className="text-sm font-bold text-slate-950">Sin WBS cargada</div>
          <div className="mt-1 text-xs font-semibold text-slate-500">
            Importa una WBS para ver Curva S real.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-[190px] rounded-lg border border-slate-300 bg-white/90 p-3 shadow-inner">
      <ResponsiveContainer height="100%" width="100%">
        <LineChart data={data} margin={{ bottom: 4, left: -26, right: 8, top: 8 }}>
          <CartesianGrid stroke="#E2E8F0" strokeDasharray="4 7" vertical={false} />
          <XAxis dataKey="period" fontSize={10} tickLine={false} />
          <YAxis domain={[0, 100]} fontSize={10} tickFormatter={(value) => formatPercent(Number(value))} tickLine={false} />
          <Tooltip formatter={(value) => [value === null ? "S/I" : formatPercent(Number(value)), ""]} />
          <Line dataKey="planned" dot={false} name="Planned" stroke="#1E40AF" strokeLinecap="round" strokeWidth={3} type="monotone" />
          <Line dataKey="actual" dot={false} name="Actual" stroke="#22C55E" strokeLinecap="round" strokeWidth={3} type="monotone" />
          <Line dataKey="forecast" dot={false} name="Forecast" stroke="#F59E0B" strokeDasharray="7 6" strokeLinecap="round" strokeWidth={3} type="monotone" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
