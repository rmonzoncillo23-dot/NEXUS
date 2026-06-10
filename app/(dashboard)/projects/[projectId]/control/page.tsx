import Link from "next/link";
import type { ReactNode } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Clock3,
  DollarSign,
  LineChart,
  Plus,
} from "lucide-react";
import {
  createFinancialControlAction,
  createHoursControlAction,
  createPhysicalProgressAction,
} from "@/app/actions/project-control";
import { SCurveChart } from "@/components/demo/s-curve-chart";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { getActiveCompanyId } from "@/lib/companies/active-company";
import type { DemoPortfolioProject } from "@/lib/demo/portfolio-demo-data";
import {
  getFinancialMetrics,
  getHoursMetrics,
  getLatestFinancialControl,
  getLatestPhysicalProgress,
  getProjectControlData,
  type FinancialControlRow,
  type HoursControlRow,
  type PhysicalProgressRow,
} from "@/lib/project-control/data";
import { getProjectByIdOrDemo } from "@/lib/projects/project-or-demo";

type ProjectControlPageProps = {
  params: Promise<{ projectId: string }>;
  searchParams: Promise<{ error?: string; success?: string; tab?: string }>;
};

const tabs = [
  { id: "summary", label: "Resumen" },
  { id: "curve", label: "Curva S" },
  { id: "physical", label: "Avance Fisico" },
  { id: "financial", label: "Control financiero" },
  { id: "hours", label: "HH" },
  { id: "issues", label: "Issues" },
  { id: "forecast", label: "Forecast" },
];

function formatNumber(value?: number | null, digits = 2) {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "S/I";
  }

  return value.toLocaleString("es-CL", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  });
}

function formatPercent(value?: number | null) {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "S/I";
  }

  return `${formatNumber(value, 1)}%`;
}

function formatMoney(value?: number | null) {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "S/I";
  }

  return new Intl.NumberFormat("es-CL", {
    currency: "USD",
    maximumFractionDigits: 0,
    notation: "compact",
    style: "currency",
  }).format(value);
}

function MetricCard({
  hint,
  label,
  value,
}: {
  hint: string;
  label: string;
  value: string | number;
}) {
  return (
    <Card className="nexus-control-card nexus-motion-in">
      <CardHeader>
        <CardDescription className="font-bold uppercase tracking-[0.08em]">
          {label}
        </CardDescription>
        <CardTitle className="nexus-kpi-number text-4xl font-bold text-slate-950">
          {value}
        </CardTitle>
        <p className="text-sm font-medium text-slate-600">{hint}</p>
      </CardHeader>
    </Card>
  );
}

function Field({
  children,
  label,
}: {
  children: ReactNode;
  label: string;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {children}
    </div>
  );
}

function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-md border border-dashed border-slate-300 bg-white/70 p-8 text-center text-sm font-semibold text-slate-500">
      {children}
    </div>
  );
}

function ControlCurve({ rows }: { rows: PhysicalProgressRow[] }) {
  if (rows.length === 0) {
    return (
      <div className="flex min-h-[360px] items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-center">
        <div>
          <div className="text-lg font-bold text-slate-950">Sin curva cargada</div>
          <p className="mt-2 text-sm font-medium text-slate-500">
            Carga avance fisico para habilitar seguimiento de Curva S.
          </p>
        </div>
      </div>
    );
  }

  const width = 960;
  const height = 420;
  const padding = 58;
  const plotWidth = width - padding * 2;
  const plotHeight = height - padding * 2;
  const xStep = plotWidth / Math.max(rows.length - 1, 1);
  const getPoint = (value: number, index: number) => {
    const x = padding + index * xStep;
    const y = height - padding - (Math.min(Math.max(value, 0), 100) / 100) * plotHeight;
    return `${x},${y}`;
  };
  const buildPath = (key: keyof Pick<PhysicalProgressRow, "planned_progress" | "actual_progress" | "forecast_progress">) =>
    rows
      .map((row, index) => `${index === 0 ? "M" : "L"} ${getPoint(Number(row[key] ?? 0), index)}`)
      .join(" ");

  return (
    <div className="nexus-s-curve-shell overflow-hidden rounded-lg border border-slate-300 bg-white p-4 shadow-inner">
      <svg aria-label="Curva S del proyecto" className="h-[380px] w-full" role="img" viewBox={`0 0 ${width} ${height}`}>
        <rect fill="#F8FAFC" height={height} rx="16" width={width} />
        {[0, 20, 40, 60, 80, 100].map((tick) => {
          const y = height - padding - (tick / 100) * plotHeight;
          return (
            <g key={tick}>
              <line stroke="#CBD5E1" strokeDasharray="4 7" x1={padding} x2={width - padding} y1={y} y2={y} />
              <text fill="#64748B" fontSize="12" fontWeight="700" x="14" y={y + 4}>{tick}%</text>
            </g>
          );
        })}
        {rows.map((row, index) => {
          const x = padding + index * xStep;
          return (
            <g key={row.id}>
              <line stroke="#E2E8F0" x1={x} x2={x} y1={padding} y2={height - padding} />
              <text fill="#64748B" fontSize="12" fontWeight="700" textAnchor="middle" x={x} y={height - 18}>
                {row.period_label}
              </text>
            </g>
          );
        })}
        <path className="nexus-s-curve-line" d={buildPath("planned_progress")} fill="none" stroke="#1E40AF" strokeLinecap="round" strokeLinejoin="round" strokeWidth="5" />
        <path className="nexus-s-curve-line" d={buildPath("actual_progress")} fill="none" stroke="#22C55E" strokeLinecap="round" strokeLinejoin="round" strokeWidth="5" />
        <path className="nexus-s-curve-line" d={buildPath("forecast_progress")} fill="none" stroke="#F59E0B" strokeDasharray="10 8" strokeLinecap="round" strokeLinejoin="round" strokeWidth="5" />
      </svg>
      <div className="mt-3 flex flex-wrap gap-3 text-xs font-bold uppercase tracking-[0.08em]">
        <span className="text-blue-800">Planned</span>
        <span className="text-emerald-600">Actual</span>
        <span className="text-amber-600">Forecast</span>
      </div>
    </div>
  );
}

function PhysicalForm({ projectId }: { projectId: string }) {
  return (
    <form action={createPhysicalProgressAction} className="space-y-5">
      <input name="projectId" type="hidden" value={projectId} />
      <div className="grid gap-4 md:grid-cols-3">
        <Field label="Periodo"><Input name="periodLabel" placeholder="Semana 01 / Ene 2026" required /></Field>
        <Field label="Fecha inicio"><Input name="periodStart" required type="date" /></Field>
        <Field label="Fecha termino"><Input name="periodEnd" required type="date" /></Field>
        <Field label="Avance planificado %"><Input min="0" max="100" name="plannedProgress" required step="0.01" type="number" /></Field>
        <Field label="Avance real %"><Input min="0" max="100" name="actualProgress" required step="0.01" type="number" /></Field>
        <Field label="Avance forecast %"><Input min="0" max="100" name="forecastProgress" required step="0.01" type="number" /></Field>
      </div>
      <Field label="Comentario"><Textarea name="comments" placeholder="Observaciones del periodo." /></Field>
      <Button type="submit"><Plus className="h-4 w-4" /> Guardar avance</Button>
    </form>
  );
}

function FinancialForm({ projectId }: { projectId: string }) {
  return (
    <form action={createFinancialControlAction} className="space-y-5">
      <input name="projectId" type="hidden" value={projectId} />
      <div className="grid gap-4 md:grid-cols-3">
        <Field label="Periodo"><Input name="periodLabel" placeholder="Semana 01 / Ene 2026" required /></Field>
        <Field label="BAC"><Input min="0" name="bac" required step="0.01" type="number" /></Field>
        <Field label="PV"><Input min="0" name="pv" required step="0.01" type="number" /></Field>
        <Field label="EV"><Input min="0" name="ev" required step="0.01" type="number" /></Field>
        <Field label="AC"><Input min="0" name="ac" required step="0.01" type="number" /></Field>
        <Field label="EAC"><Input min="0" name="eac" required step="0.01" type="number" /></Field>
      </div>
      <Field label="Comentario"><Textarea name="comments" placeholder="Supuestos, forecast o desviaciones financieras." /></Field>
      <Button type="submit"><Plus className="h-4 w-4" /> Guardar control financiero</Button>
    </form>
  );
}

function HoursForm({ projectId }: { projectId: string }) {
  return (
    <form action={createHoursControlAction} className="space-y-5">
      <input name="projectId" type="hidden" value={projectId} />
      <div className="grid gap-4 md:grid-cols-3">
        <Field label="Periodo"><Input name="periodLabel" placeholder="Semana 01 / Ene 2026" required /></Field>
        <Field label="Disciplina">
          <Select name="discipline" required>
            <option value="">Selecciona disciplina</option>
            <option>Civil</option>
            <option>Mecanica</option>
            <option>Electrica</option>
            <option>Instrumentacion</option>
            <option>Obras generales</option>
          </Select>
        </Field>
        <Field label="HH planificadas"><Input min="0" name="plannedHours" required step="0.01" type="number" /></Field>
        <Field label="HH reales"><Input min="0" name="actualHours" required step="0.01" type="number" /></Field>
        <Field label="HH forecast"><Input min="0" name="forecastHours" required step="0.01" type="number" /></Field>
      </div>
      <Field label="Comentario"><Textarea name="comments" placeholder="Causas de variacion o productividad." /></Field>
      <Button type="submit"><Plus className="h-4 w-4" /> Guardar HH</Button>
    </form>
  );
}

function PhysicalRows({ rows }: { rows: PhysicalProgressRow[] }) {
  if (rows.length === 0) return <EmptyState>No hay periodos de avance fisico cargados.</EmptyState>;

  return (
    <div className="grid gap-3">
      {rows.map((row) => (
        <div className="nexus-control-card grid gap-3 rounded-md border border-slate-300 bg-white p-4 md:grid-cols-5" key={row.id}>
          <div className="font-bold text-slate-950">{row.period_label}</div>
          <div className="text-sm font-medium text-slate-600">{row.period_start} / {row.period_end}</div>
          <div className="text-sm font-semibold text-blue-800">Plan {formatPercent(row.planned_progress)}</div>
          <div className="text-sm font-semibold text-emerald-700">Real {formatPercent(row.actual_progress)}</div>
          <div className="text-sm font-semibold text-amber-700">Forecast {formatPercent(row.forecast_progress)}</div>
        </div>
      ))}
    </div>
  );
}

function FinancialRows({ rows }: { rows: FinancialControlRow[] }) {
  if (rows.length === 0) return <EmptyState>No hay registros financieros cargados.</EmptyState>;

  return (
    <div className="grid gap-3">
      {rows.map((row) => {
        const metrics = getFinancialMetrics(row);
        return (
          <div className="nexus-control-card rounded-md border border-slate-300 bg-white p-4" key={row.id}>
            <div className="flex flex-col justify-between gap-2 md:flex-row md:items-start">
              <div>
                <div className="font-bold text-slate-950">{row.period_label}</div>
                <div className="text-sm font-medium text-slate-500">SPI {formatNumber(metrics.spi)} · CPI {formatNumber(metrics.cpi)}</div>
              </div>
              <Badge tone={metrics.vac < 0 ? "red" : "green"}>VAC {formatMoney(metrics.vac)}</Badge>
            </div>
            <div className="mt-4 grid gap-2 text-sm font-semibold text-slate-700 sm:grid-cols-5">
              <span>BAC {formatMoney(row.bac)}</span>
              <span>PV {formatMoney(row.pv)}</span>
              <span>EV {formatMoney(row.ev)}</span>
              <span>AC {formatMoney(row.ac)}</span>
              <span>EAC {formatMoney(row.eac)}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function HoursRows({ rows }: { rows: HoursControlRow[] }) {
  if (rows.length === 0) return <EmptyState>No hay registros HH cargados.</EmptyState>;

  return (
    <div className="grid gap-3">
      {rows.map((row) => {
        const planned = Number(row.planned_hours ?? 0);
        const actual = Number(row.actual_hours ?? 0);
        const variance = actual - planned;
        const performance = actual > 0 ? planned / actual : null;
        return (
          <div className="nexus-control-card grid gap-3 rounded-md border border-slate-300 bg-white p-4 md:grid-cols-5" key={row.id}>
            <div className="font-bold text-slate-950">{row.period_label}</div>
            <div className="text-sm font-semibold text-slate-700">{row.discipline}</div>
            <div className="text-sm font-medium text-slate-600">Plan {formatNumber(row.planned_hours, 0)}</div>
            <div className="text-sm font-medium text-slate-600">Real {formatNumber(row.actual_hours, 0)}</div>
            <div className="text-sm font-bold text-slate-950">Var {formatNumber(variance, 0)} · Rend {formatNumber(performance)}</div>
          </div>
        );
      })}
    </div>
  );
}

function ForecastPanel({
  financial,
  hours,
  physical,
}: {
  financial?: FinancialControlRow;
  hours: ReturnType<typeof getHoursMetrics>;
  physical?: PhysicalProgressRow;
}) {
  const financialMetrics = getFinancialMetrics(financial);
  const forecastProgress = Number(physical?.forecast_progress ?? 0);
  const actualProgress = Number(physical?.actual_progress ?? 0);
  const forecastDelta = physical ? forecastProgress - actualProgress : null;
  const forecastMetrics = [
    {
      hint: "Forecast del ultimo periodo fisico.",
      label: "Avance forecast",
      value: physical ? formatPercent(physical.forecast_progress) : "S/I",
    },
    {
      hint: "Forecast menos avance real.",
      label: "Delta forecast",
      value: forecastDelta === null ? "S/I" : formatPercent(forecastDelta),
    },
    {
      hint: "Estimate at completion.",
      label: "EAC",
      value: formatMoney(financialMetrics.eac),
    },
    {
      hint: "HH forecast acumuladas.",
      label: "HH forecast",
      value: formatNumber(hours.forecast, 0),
    },
  ];

  return (
    <Card className="nexus-motion-in">
      <CardHeader>
        <div className="flex items-center gap-2">
          <LineChart className="h-5 w-5 text-blue-800" />
          <CardTitle>Forecast</CardTitle>
        </div>
        <CardDescription>
          Proyeccion ejecutiva desde avance fisico, EAC financiero y HH forecast.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-4 md:grid-cols-4">
          {forecastMetrics.map((metric) => (
            <div
              className="nexus-control-card rounded-md border border-slate-300 bg-white px-4 py-4"
              key={metric.label}
            >
              <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
                {metric.label}
              </div>
              <div className="mt-1 truncate text-2xl font-bold text-slate-950">
                {metric.value}
              </div>
              <p className="mt-1 text-xs font-medium text-slate-500">
                {metric.hint}
              </p>
            </div>
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <div className="nexus-control-card rounded-md border border-slate-300 bg-white p-4">
            <div className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">
              Tendencia plazo
            </div>
            <div className="mt-2 text-xl font-bold text-slate-950">
              {forecastDelta === null
                ? "Sin datos"
                : forecastDelta >= 0
                  ? "Recuperacion probable"
                  : "Riesgo de atraso"}
            </div>
            <p className="mt-2 text-sm font-medium text-slate-600">
              Comparacion entre avance real y forecast del ultimo periodo.
            </p>
          </div>
          <div className="nexus-control-card rounded-md border border-slate-300 bg-white p-4">
            <div className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">
              Tendencia costo
            </div>
            <div className="mt-2 text-xl font-bold text-slate-950">
              {financial
                ? financialMetrics.vac >= 0
                  ? "Costo bajo control"
                  : "Presion en costo"
                : "Sin datos"}
            </div>
            <p className="mt-2 text-sm font-medium text-slate-600">
              VAC calculado como BAC menos EAC.
            </p>
          </div>
          <div className="nexus-control-card rounded-md border border-slate-300 bg-white p-4">
            <div className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">
              Tendencia HH
            </div>
            <div className="mt-2 text-xl font-bold text-slate-950">
              {hours.forecast > 0
                ? hours.forecast <= hours.planned
                  ? "HH alineadas"
                  : "Sobregiro proyectado"
                : "Sin datos"}
            </div>
            <p className="mt-2 text-sm font-medium text-slate-600">
              Comparacion de HH forecast contra HH planificadas.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function DemoProjectControlPage({
  project,
  tab,
}: {
  project: DemoPortfolioProject;
  tab: string;
}) {
  const hhVariance = project.actualHours - project.plannedHours;
  const hhPerformance = project.actualHours > 0 ? project.plannedHours / project.actualHours : null;
  const demoIssues = [
    { label: "Issues abiertos", value: project.openIssues },
    { label: "Desviaciones criticas", value: project.criticalDeviations },
    { label: "QC pendientes", value: project.pendingQc },
    { label: "Inspecciones abiertas", value: project.openInspections },
  ];

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <section className="nexus-hero-tower rounded-lg border border-slate-300/90 bg-[linear-gradient(135deg,#ffffff_0%,#f8fafc_42%,#dbeafe_100%)] p-7 shadow-[0_1px_2px_rgba(15,23,42,0.07),0_26px_68px_rgba(15,23,42,0.13)]">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-xs font-bold uppercase tracking-[0.08em] text-blue-800">
                Control de Proyecto
              </p>
              <Badge tone="blue">Demo data</Badge>
            </div>
            <h1 className="mt-2 text-3xl font-bold tracking-normal text-slate-950">
              {project.name}
            </h1>
            <p className="mt-2 text-sm font-medium text-slate-600">
              {project.client} · Owner {project.owner}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge tone="amber">Solo lectura</Badge>
            <Button asChild variant="outline">
              <Link href={`/projects/${project.id}`}>
                <ArrowLeft className="h-4 w-4" />
                Volver proyecto
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <div className="rounded-md border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-900">
        Este proyecto utiliza datos demo. No se guardaran cambios en Supabase.
      </div>

      <nav className="flex flex-wrap gap-2">
        {tabs.map((item) => (
          <Button asChild key={item.id} size="sm" variant={tab === item.id ? "default" : "outline"}>
            <Link href={`/projects/${project.id}/control?tab=${item.id}`}>{item.label}</Link>
          </Button>
        ))}
      </nav>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
        <MetricCard hint="Schedule Performance Index demo." label="SPI" value={project.spi.toFixed(2)} />
        <MetricCard hint="Cost Performance Index demo." label="CPI" value={project.cpi.toFixed(2)} />
        <MetricCard hint="Avance real demo." label="Avance real" value={`${project.actualProgress}%`} />
        <MetricCard hint="Variance at completion demo." label="VAC" value={formatMoney(project.vac)} />
        <MetricCard hint="Desviacion HH demo." label="HH var" value={formatNumber(hhVariance, 0)} />
        <MetricCard hint="Issues abiertos demo." label="Issues" value={project.openIssues} />
      </section>

      {(tab === "summary" || tab === "curve") ? (
        <Card className="nexus-motion-in overflow-hidden">
          <CardHeader>
            <div className="flex items-center gap-2">
              <LineChart className="h-5 w-5 text-blue-800" />
              <CardTitle>Curva S demo</CardTitle>
            </div>
            <CardDescription>Planned, Actual y Forecast desde dataset demo centralizado.</CardDescription>
          </CardHeader>
          <CardContent>
            <SCurveChart project={project} />
          </CardContent>
        </Card>
      ) : null}

      {tab === "physical" ? (
        <Card className="nexus-motion-in">
          <CardHeader>
            <CardTitle>Avance Fisico demo</CardTitle>
            <CardDescription>Vista de solo lectura. No hay formulario de guardado para proyectos demo.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 md:grid-cols-3">
              <Badge tone="blue">Plan {project.plannedProgress}%</Badge>
              <Badge tone="green">Real {project.actualProgress}%</Badge>
              <Badge tone="amber">Forecast {project.curve.at(-1)?.forecast ?? 0}%</Badge>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {tab === "financial" || tab === "summary" ? (
        <Card className="nexus-motion-in">
          <CardHeader>
            <CardTitle>Control financiero demo</CardTitle>
            <CardDescription>Indicadores EVM demo de solo lectura.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 md:grid-cols-5">
            <Badge tone="slate">BAC {formatMoney(project.bac)}</Badge>
            <Badge tone="slate">PV {formatMoney(project.pv)}</Badge>
            <Badge tone="slate">EV {formatMoney(project.ev)}</Badge>
            <Badge tone="slate">AC {formatMoney(project.ac)}</Badge>
            <Badge tone={project.vac < 0 ? "red" : "green"}>VAC {formatMoney(project.vac)}</Badge>
          </CardContent>
        </Card>
      ) : null}

      {tab === "hours" || tab === "summary" ? (
        <Card className="nexus-motion-in">
          <CardHeader>
            <CardTitle>HH demo</CardTitle>
            <CardDescription>Horas planificadas, reales y rendimiento demo.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 md:grid-cols-4">
            <Badge tone="slate">Plan {project.plannedHours.toLocaleString("es-CL")}</Badge>
            <Badge tone="blue">Real {project.actualHours.toLocaleString("es-CL")}</Badge>
            <Badge tone={hhVariance > 0 ? "red" : "green"}>Var {formatNumber(hhVariance, 0)}</Badge>
            <Badge tone="amber">Rend {formatNumber(hhPerformance)}</Badge>
          </CardContent>
        </Card>
      ) : null}

      {tab === "issues" || tab === "summary" ? (
        <Card className="nexus-motion-in">
          <CardHeader>
            <CardTitle>Issues demo</CardTitle>
            <CardDescription>Resumen demo de issues operacionales.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 md:grid-cols-4">
            {demoIssues.map((issue) => (
              <div className="nexus-control-card rounded-md border border-slate-300 bg-white p-4" key={issue.label}>
                <div className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">{issue.label}</div>
                <div className="mt-1 text-3xl font-bold text-slate-950">{issue.value}</div>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {tab === "forecast" || tab === "summary" ? (
        <Card className="nexus-motion-in">
          <CardHeader>
            <CardTitle>Forecast demo</CardTitle>
            <CardDescription>Proyeccion demo de plazo, costo y HH.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 md:grid-cols-4">
            <Badge tone="amber">Avance forecast {project.curve.at(-1)?.forecast ?? 0}%</Badge>
            <Badge tone={project.vac < 0 ? "red" : "green"}>VAC {formatMoney(project.vac)}</Badge>
            <Badge tone="slate">EAC {formatMoney(project.eac)}</Badge>
            <Badge tone="blue">HH real {project.actualHours.toLocaleString("es-CL")}</Badge>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

export default async function ProjectControlPage({
  params,
  searchParams,
}: ProjectControlPageProps) {
  const { projectId } = await params;
  const query = await searchParams;
  const tab = query.tab ?? "summary";
  const companyId = await getActiveCompanyId();
  const projectResult = await getProjectByIdOrDemo(projectId, companyId);

  if (!projectResult) {
    return (
      <div className="mx-auto max-w-4xl rounded-lg border border-dashed bg-white p-8 text-center text-sm text-muted-foreground">
        Proyecto no encontrado para la empresa activa.
      </div>
    );
  }

  if (projectResult.demo) {
    return <DemoProjectControlPage project={projectResult.project} tab={tab} />;
  }

  if (!companyId) {
    return (
      <div className="mx-auto max-w-4xl rounded-lg border border-dashed bg-white p-8 text-center text-sm text-muted-foreground">
        Proyecto no encontrado para la empresa activa.
      </div>
    );
  }

  const project = projectResult.project;
  const control = await getProjectControlData(projectId, companyId);
  const latestPhysical = getLatestPhysicalProgress(control.physical);
  const latestFinancial = getLatestFinancialControl(control.financial);
  const financialMetrics = getFinancialMetrics(latestFinancial);
  const hoursMetrics = getHoursMetrics(control.hours);
  const hasRealControlData =
    control.physical.length > 0 || control.financial.length > 0 || control.hours.length > 0;
  const controlDimensions = [
    {
      action: "Abrir Costo y Plazo",
      href: `/projects/${projectId}/control?tab=financial`,
      label: "Costo y Plazo",
      signal: `SPI ${formatNumber(financialMetrics.spi)} · CPI ${formatNumber(financialMetrics.cpi)}`,
      status: financialMetrics.spi !== null && financialMetrics.spi < 0.9 ? "Critico" : "Operativo",
    },
    {
      action: "Abrir Terreno / ITO",
      href: `/projects/${projectId}/services/ito`,
      label: "Terreno / ITO",
      signal: `${control.issues.filter((issue) => issue.type === "Inspeccion").length} inspecciones · ${control.issues.filter((issue) => issue.type === "Desviacion").length} desviaciones`,
      status: control.issues.some((issue) => issue.type === "Desviacion") ? "Atencion" : "Operativo",
    },
    {
      action: "Ver calidad",
      href: `/projects/${projectId}/services/ito?tab=quality`,
      label: "Calidad",
      signal: `${control.issues.filter((issue) => issue.type === "QC").length} QC pendientes`,
      status: control.issues.some((issue) => issue.type === "QC") ? "Atencion" : "Operativo",
    },
    {
      action: "HSE pendiente",
      label: "HSE",
      signal: "Incidentes 0 · permisos S/I",
      status: "Sin modulo",
    },
    {
      action: "Documental pendiente",
      label: "Documental",
      signal: "Pendientes S/I · flujo S/I",
      status: "Sin modulo",
    },
    {
      action: "Productividad pendiente",
      label: "Productividad",
      signal: `HH var ${formatNumber(hoursMetrics.variance, 0)} · rend ${formatNumber(hoursMetrics.performance)}`,
      status: hoursMetrics.actual > 0 ? "Operativo" : "Sin datos",
    },
    {
      action: "Permisos pendiente",
      label: "Permisos",
      signal: "Criticos 0 · vencidos S/I",
      status: "Sin modulo",
    },
  ];

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <section className="nexus-hero-tower rounded-lg border border-slate-300/90 bg-[linear-gradient(135deg,#ffffff_0%,#f8fafc_42%,#dbeafe_100%)] p-7 shadow-[0_1px_2px_rgba(15,23,42,0.07),0_26px_68px_rgba(15,23,42,0.13)]">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.08em] text-blue-800">
              Control de Proyecto
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-normal text-slate-950">
              {project.name}
            </h1>
            <p className="mt-2 text-sm font-medium text-slate-600">
              {project.client_name ?? "Mandante sin registrar"} · {project.code}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {!hasRealControlData ? <Badge tone="amber">Sin datos reales</Badge> : <Badge tone="green">Datos reales</Badge>}
            <Button asChild variant="outline">
              <Link href={`/projects/${projectId}`}><ArrowLeft className="h-4 w-4" /> Volver proyecto</Link>
            </Button>
          </div>
        </div>
      </section>

      {query.error ? (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
          {query.error}
        </div>
      ) : null}
      {query.success ? (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800" role="status">
          {query.success}
        </div>
      ) : null}

      <nav className="flex flex-wrap gap-2">
        {tabs.map((item) => (
          <Button asChild key={item.id} size="sm" variant={tab === item.id ? "default" : "outline"}>
            <Link href={`/projects/${projectId}/control?tab=${item.id}`}>{item.label}</Link>
          </Button>
        ))}
      </nav>

      {tab === "summary" ? (
        <Card className="overflow-hidden border-slate-300 bg-[radial-gradient(circle_at_20%_0%,rgba(30,64,175,0.10),transparent_22rem),linear-gradient(135deg,#ffffff_0%,#f8fafc_55%,#eef6ff_100%)] shadow-[0_18px_54px_rgba(15,23,42,0.1)]">
          <CardHeader className="border-b border-slate-200 bg-white/70">
            <CardTitle>Dimensiones de Control</CardTitle>
            <CardDescription>
              El proyecto como nucleo operacional: costo, plazo, terreno, calidad, HSE, documental, productividad y permisos.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {controlDimensions.map((dimension) => (
                <div className="rounded-lg border border-slate-300 bg-white/90 p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-blue-300 hover:bg-white" key={dimension.label}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold uppercase tracking-[0.08em] text-blue-800">
                        Dimension
                      </div>
                      <h3 className="mt-1 text-xl font-bold text-slate-950">{dimension.label}</h3>
                    </div>
                    <Badge tone={dimension.status === "Critico" ? "red" : dimension.status === "Atencion" ? "amber" : dimension.status === "Operativo" ? "green" : "slate"}>
                      {dimension.status}
                    </Badge>
                  </div>
                  <p className="mt-3 text-sm font-medium leading-6 text-slate-600">{dimension.signal}</p>
                  <div className="mt-4">
                    {dimension.href ? (
                      <Button asChild className="w-full" size="sm" variant="outline">
                        <Link href={dimension.href}>{dimension.action}</Link>
                      </Button>
                    ) : (
                      <Button className="w-full" disabled size="sm" type="button" variant="outline">
                        {dimension.action}
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : null}

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
        <MetricCard hint="EV / PV ultimo periodo." label="SPI" value={formatNumber(financialMetrics.spi)} />
        <MetricCard hint="EV / AC ultimo periodo." label="CPI" value={formatNumber(financialMetrics.cpi)} />
        <MetricCard hint="Avance real ultimo periodo." label="Avance real" value={formatPercent(latestPhysical?.actual_progress)} />
        <MetricCard hint="Variance at completion." label="VAC" value={formatMoney(financialMetrics.vac)} />
        <MetricCard hint="Desviacion HH acumulada." label="HH var" value={formatNumber(hoursMetrics.variance, 0)} />
        <MetricCard hint="Issues abiertos consolidados." label="Issues" value={control.issues.length} />
      </section>

      {(tab === "summary" || tab === "curve") ? (
        <Card className="nexus-motion-in overflow-hidden">
          <CardHeader>
            <div className="flex items-center gap-2">
              <LineChart className="h-5 w-5 text-blue-800" />
              <CardTitle>Curva S</CardTitle>
            </div>
            <CardDescription>Avance planificado, real y forecast cargado por usuarios.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <ControlCurve rows={control.physical} />
          </CardContent>
        </Card>
      ) : null}

      {tab === "physical" ? (
        <Card className="nexus-motion-in">
          <CardHeader>
            <div className="flex items-center gap-2">
              <LineChart className="h-5 w-5 text-blue-800" />
              <CardTitle>Avance Fisico</CardTitle>
            </div>
            <CardDescription>
              Carga de periodos para alimentar Curva S, avance real y forecast.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <PhysicalForm projectId={projectId} />
            <PhysicalRows rows={control.physical} />
          </CardContent>
        </Card>
      ) : null}

      {tab === "financial" || tab === "summary" ? (
        <Card className="nexus-motion-in">
          <CardHeader>
            <div className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-blue-800" />
              <CardTitle>Control financiero</CardTitle>
            </div>
            <CardDescription>Registro EVM por periodo con calculos SPI, CPI, SV, CV y VAC.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {tab === "financial" ? <FinancialForm projectId={projectId} /> : null}
            <div className="grid gap-3 md:grid-cols-5">
              <Badge tone="blue">SV {formatMoney(financialMetrics.sv)}</Badge>
              <Badge tone={financialMetrics.cv < 0 ? "red" : "green"}>CV {formatMoney(financialMetrics.cv)}</Badge>
              <Badge tone={financialMetrics.vac < 0 ? "red" : "green"}>VAC {formatMoney(financialMetrics.vac)}</Badge>
              <Badge tone="slate">PV {formatMoney(financialMetrics.pv)}</Badge>
              <Badge tone="slate">EV {formatMoney(financialMetrics.ev)}</Badge>
            </div>
            <FinancialRows rows={control.financial} />
          </CardContent>
        </Card>
      ) : null}

      {tab === "hours" || tab === "summary" ? (
        <Card className="nexus-motion-in">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Clock3 className="h-5 w-5 text-blue-800" />
              <CardTitle>HH</CardTitle>
            </div>
            <CardDescription>Horas planificadas, reales, forecast, desviacion y rendimiento.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {tab === "hours" ? <HoursForm projectId={projectId} /> : null}
            <div className="grid gap-3 md:grid-cols-4">
              <Badge tone="slate">Plan {formatNumber(hoursMetrics.planned, 0)}</Badge>
              <Badge tone="blue">Real {formatNumber(hoursMetrics.actual, 0)}</Badge>
              <Badge tone="amber">Forecast {formatNumber(hoursMetrics.forecast, 0)}</Badge>
              <Badge tone={hoursMetrics.variance > 0 ? "red" : "green"}>Var {formatNumber(hoursMetrics.variance, 0)}</Badge>
            </div>
            <HoursRows rows={control.hours} />
          </CardContent>
        </Card>
      ) : null}

      {tab === "issues" || tab === "summary" ? (
        <Card className="nexus-motion-in">
          <CardHeader>
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-blue-800" />
              <CardTitle>Issues consolidados</CardTitle>
            </div>
            <CardDescription>Desviaciones ITO, QC e inspecciones abiertas.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3">
            {control.issues.map((issue) => (
              <Link className="nexus-control-card block rounded-md border border-slate-300 bg-white px-4 py-3 shadow-sm transition-all hover:-translate-y-px hover:border-blue-300 hover:bg-blue-50" href={issue.href} key={`${issue.type}-${issue.id}`}>
                <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                  <div className="min-w-0">
                    <div className="text-xs font-bold uppercase tracking-[0.08em] text-blue-800">{issue.type}</div>
                    <div className="mt-1 truncate font-semibold text-slate-950">{issue.title}</div>
                  </div>
                  <Badge tone={issue.priority.toLowerCase().includes("crit") ? "red" : "amber"}>{issue.priority}</Badge>
                </div>
                <div className="mt-2 grid gap-2 text-xs font-medium text-slate-600 sm:grid-cols-3">
                  <span>Estado: {issue.status}</span>
                  <span>Compromiso: {issue.dueDate ?? "S/I"}</span>
                  <span>Responsable: {issue.responsible}</span>
                </div>
              </Link>
            ))}
            {control.issues.length === 0 ? <EmptyState>Sin issues abiertos consolidados.</EmptyState> : null}
          </CardContent>
        </Card>
      ) : null}

      {tab === "forecast" || tab === "summary" ? (
        <ForecastPanel
          financial={latestFinancial}
          hours={hoursMetrics}
          physical={latestPhysical}
        />
      ) : null}
    </div>
  );
}
