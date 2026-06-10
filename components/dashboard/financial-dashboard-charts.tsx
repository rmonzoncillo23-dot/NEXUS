"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export type FinancialChartProject = {
  ac: number;
  bac: number;
  cpi: number | null;
  eac: number;
  ev: number;
  health: "Saludable" | "Atencion" | "Critico";
  name: string;
  pv: number;
  spi: number | null;
  vac: number;
};

const healthColors = {
  Atencion: "#F59E0B",
  Critico: "#EF4444",
  Saludable: "#22C55E",
};

function formatMoney(value: number) {
  return new Intl.NumberFormat("es-CL", {
    currency: "USD",
    maximumFractionDigits: 0,
    notation: "compact",
    style: "currency",
  }).format(value);
}

function shortName(name: string) {
  return name.replace("[DEMO] ", "").replace("Proyecto ", "");
}

export function FinancialDashboardCharts({
  demo,
  projects,
}: {
  demo?: boolean;
  projects: FinancialChartProject[];
}) {
  const totalBac = projects.reduce((sum, project) => sum + project.bac, 0);
  const totalEac = projects.reduce((sum, project) => sum + project.eac, 0);
  const totalVac = projects.reduce((sum, project) => sum + project.vac, 0);
  const totalAc = projects.reduce((sum, project) => sum + project.ac, 0);
  const totalEv = projects.reduce((sum, project) => sum + project.ev, 0);
  const healthData = (["Saludable", "Atencion", "Critico"] as const).map((health) => ({
    color: healthColors[health],
    name: health === "Atencion" ? "Atencion" : health,
    value: projects.filter((project) => project.health === health).length,
  }));
  const chartData = projects.map((project) => ({
    ...project,
    label: shortName(project.name),
  }));
  const negativeVacData = [...chartData]
    .filter((project) => project.vac < 0)
    .sort((first, second) => first.vac - second.vac)
    .slice(0, 5);
  const vacTone = totalVac < 0 ? "text-red-700" : "text-emerald-700";
  const trendItems = [
    {
      label: "BAC total",
      trend: "Base aprobada",
      value: formatMoney(totalBac),
    },
    {
      label: "EAC total",
      trend: totalEac > totalBac ? "Sobre presupuesto" : "Bajo presupuesto",
      value: formatMoney(totalEac),
    },
    {
      label: "AC total",
      trend: "Costo actual",
      value: formatMoney(totalAc),
    },
    {
      label: "EV total",
      trend: totalEv >= totalAc ? "Valor ganado favorable" : "Valor ganado bajo AC",
      value: formatMoney(totalEv),
    },
    {
      label: "VAC total",
      trend: totalVac < 0 ? "Presion de costo" : "Holgura financiera",
      value: formatMoney(totalVac),
    },
  ];

  return (
    <section className="space-y-5">
      <Card className="nexus-control-card overflow-hidden">
        <CardHeader className="border-b border-slate-200 bg-[linear-gradient(135deg,#ffffff_0%,#f8fafc_50%,#dbeafe_100%)]">
          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-start">
            <div>
              <CardTitle>Resumen financiero del portafolio</CardTitle>
              <CardDescription>
                BAC, EAC, AC, EV y VAC con tendencia ejecutiva.
              </CardDescription>
            </div>
            {demo ? (
              <span className="rounded-full border border-blue-300 bg-blue-50 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.08em] text-blue-800">
                Demo data
              </span>
            ) : null}
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-5">
            {trendItems.map((item) => (
              <div className="rounded-lg border border-slate-300 bg-white/90 p-4 shadow-sm" key={item.label}>
                <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
                  {item.label}
                </div>
                <div
                  className={`mt-2 truncate text-3xl font-bold ${item.label === "VAC total" ? vacTone : "text-slate-950"}`}
                  title={item.value}
                >
                  {item.value}
                </div>
                <div className="mt-1 text-xs font-bold uppercase tracking-[0.08em] text-slate-500">
                  {item.trend}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="nexus-control-card overflow-hidden">
        <CardHeader className="border-b border-slate-200">
          <CardTitle>Graficos ejecutivos</CardTitle>
          <CardDescription>
            Salud del portafolio, BAC vs EAC, PV / EV / AC y top VAC negativos.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-5 xl:grid-cols-2">
            <div className="rounded-lg border border-slate-300 bg-white p-4 shadow-inner">
              <div className="mb-3 text-xs font-bold uppercase tracking-[0.08em] text-slate-500">
                Donut: distribucion por salud
              </div>
              <div className="h-[300px]">
                <ResponsiveContainer height="100%" width="100%">
                  <PieChart>
                    <Pie data={healthData} dataKey="value" innerRadius={70} nameKey="name" outerRadius={108} paddingAngle={4}>
                      {healthData.map((entry) => (
                        <Cell fill={entry.color} key={entry.name} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-lg border border-slate-300 bg-white p-4 shadow-inner">
              <div className="mb-3 text-xs font-bold uppercase tracking-[0.08em] text-slate-500">
                Barras: BAC vs EAC por proyecto
              </div>
              <div className="h-[300px]">
                <ResponsiveContainer height="100%" width="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid stroke="#E2E8F0" strokeDasharray="4 6" />
                    <XAxis dataKey="label" fontSize={11} interval={0} tickLine={false} />
                    <YAxis fontSize={11} tickFormatter={(value) => formatMoney(Number(value))} tickLine={false} />
                    <Tooltip formatter={(value) => formatMoney(Number(value))} />
                    <Legend />
                    <Bar dataKey="bac" fill="#1E40AF" name="BAC" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="eac" fill="#F59E0B" name="EAC" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-lg border border-slate-300 bg-white p-4 shadow-inner">
              <div className="mb-3 text-xs font-bold uppercase tracking-[0.08em] text-slate-500">
                Linea: PV / EV / AC
              </div>
              <div className="h-[320px]">
                <ResponsiveContainer height="100%" width="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid stroke="#E2E8F0" strokeDasharray="4 6" />
                    <XAxis dataKey="label" fontSize={11} interval={0} tickLine={false} />
                    <YAxis fontSize={11} tickFormatter={(value) => formatMoney(Number(value))} tickLine={false} />
                    <Tooltip formatter={(value) => formatMoney(Number(value))} />
                    <Legend />
                    <Line dataKey="pv" dot stroke="#1E40AF" strokeWidth={3} type="monotone" name="PV" />
                    <Line dataKey="ev" dot stroke="#22C55E" strokeWidth={3} type="monotone" name="EV" />
                    <Line dataKey="ac" dot stroke="#EF4444" strokeWidth={3} type="monotone" name="AC" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-lg border border-slate-300 bg-white p-4 shadow-inner">
              <div className="mb-3 text-xs font-bold uppercase tracking-[0.08em] text-slate-500">
                Barras horizontales: Top VAC negativos
              </div>
              <div className="h-[320px]">
                <ResponsiveContainer height="100%" width="100%">
                  <BarChart data={negativeVacData.length > 0 ? negativeVacData : chartData.slice(0, 5)} layout="vertical">
                    <CartesianGrid stroke="#E2E8F0" strokeDasharray="4 6" />
                    <XAxis fontSize={11} tickFormatter={(value) => formatMoney(Number(value))} type="number" />
                    <YAxis dataKey="label" fontSize={11} tickLine={false} type="category" width={120} />
                    <Tooltip formatter={(value) => formatMoney(Number(value))} />
                    <Bar dataKey="vac" name="VAC" radius={[0, 6, 6, 0]}>
                      {(negativeVacData.length > 0 ? negativeVacData : chartData.slice(0, 5)).map((entry) => (
                        <Cell fill={entry.vac < 0 ? "#EF4444" : "#22C55E"} key={entry.name} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
