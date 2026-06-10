import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Database,
  LineChart,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  WbsImportWorkspace,
  type WbsImportRow,
} from "@/components/wbs/wbs-import-workspace";
import {
  DEMO_MODE,
  getDemoProject,
  type DemoHealth,
  type DemoPortfolioProject,
} from "@/lib/demo/portfolio-demo-data";
import { SCurveChart, SCurveContext, SCurveInterpretation } from "@/components/demo/s-curve-chart";
import { getActiveCompanyId } from "@/lib/companies/active-company";
import { calculateProjectHealth } from "@/lib/project-controls/health";
import {
  calculateProjectSCurve,
  getProjectSCurveMetrics,
} from "@/lib/project-controls/s-curve";
import {
  getFinancialMetrics,
  getHoursMetrics,
  getLatestFinancialControl,
  getLatestPhysicalProgress,
  getProjectControlData,
  type PhysicalProgressRow,
} from "@/lib/project-control/data";
import { createClient } from "@/lib/supabase/server";

type ControlTowerPageProps = {
  params: Promise<{ projectId: string }>;
};

function formatIndex(value?: number | null) {
  return value === null || value === undefined ? "S/I" : value.toFixed(2);
}

function formatPercent(value?: number | null) {
  return value === null || value === undefined ? "S/I" : `${Number(value).toFixed(1)}%`;
}

function formatMoney(value?: number | null) {
  if (value === null || value === undefined) {
    return "S/I";
  }

  return new Intl.NumberFormat("es-CL", {
    currency: "USD",
    maximumFractionDigits: 0,
    notation: "compact",
    style: "currency",
  }).format(value);
}

function healthFromMetrics({
  cpi,
  issues,
  spi,
}: {
  cpi: number | null;
  issues: number;
  spi: number | null;
}): DemoHealth {
  if ((spi !== null && spi < 0.9) || (cpi !== null && cpi < 0.9) || issues > 0) {
    return "Critico";
  }

  if ((spi !== null && spi < 0.98) || (cpi !== null && cpi < 0.98)) {
    return "Atencion";
  }

  return "Saludable";
}

function HealthBadge({ health }: { health: DemoHealth }) {
  const className =
    health === "Critico"
      ? "border-red-300 bg-red-50 text-red-700"
      : health === "Atencion"
        ? "border-amber-300 bg-amber-50 text-amber-700"
        : "border-emerald-300 bg-emerald-50 text-emerald-700";

  return (
    <span className={`inline-flex items-center rounded-full border px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.08em] shadow-sm ${className}`}>
      {health}
    </span>
  );
}

type ControlDimension = {
  actionLabel: string;
  activity: string;
  href?: string;
  kpis: { label: string; value: string | number }[];
  label: string;
  ownerRole: "Inspector" | "Planner" | "HSE" | "PM" | "Gerencia";
  source: string;
  status: "Operativo" | "Atencion" | "Critico" | "Sin datos";
};

type WbsRow = {
  activity: string;
  activityId: string;
  actualFinish: string;
  actualStart: string;
  discipline: string;
  durationDays: number;
  hhActual: number;
  hhPlanned: number;
  owner: string;
  plannedFinish: string;
  plannedStart: string;
  predecessor: string;
  progress: number;
  status: "En curso" | "Planificada" | "Atrasada" | "Completada" | "Critica";
  wbsCode: string;
};

const demoWbsRows: WbsRow[] = [
  {
    activity: "Movilizacion y habilitacion de faena",
    activityId: "A-1000",
    actualFinish: "2026-02-12",
    actualStart: "2026-01-20",
    discipline: "Civil",
    durationDays: 23,
    hhActual: 2450,
    hhPlanned: 2600,
    owner: "PM Construccion",
    plannedFinish: "2026-02-10",
    plannedStart: "2026-01-18",
    predecessor: "-",
    progress: 100,
    status: "Completada",
    wbsCode: "1.0",
  },
  {
    activity: "Obras civiles fundaciones principales",
    activityId: "A-2000",
    actualFinish: "-",
    actualStart: "2026-02-16",
    discipline: "Civil",
    durationDays: 74,
    hhActual: 18400,
    hhPlanned: 17200,
    owner: "Jefe Civil",
    plannedFinish: "2026-04-30",
    plannedStart: "2026-02-15",
    predecessor: "1.0",
    progress: 72,
    status: "En curso",
    wbsCode: "2.0",
  },
  {
    activity: "Montaje estructuras y equipos mecanicos",
    activityId: "A-3000",
    actualFinish: "-",
    actualStart: "2026-04-08",
    discipline: "Mecanica",
    durationDays: 110,
    hhActual: 22100,
    hhPlanned: 19800,
    owner: "Jefe Mecanico",
    plannedFinish: "2026-07-20",
    plannedStart: "2026-04-01",
    predecessor: "2.0",
    progress: 38,
    status: "Critica",
    wbsCode: "3.0",
  },
  {
    activity: "Canalizaciones electricas e instrumentacion",
    activityId: "A-4000",
    actualFinish: "-",
    actualStart: "-",
    discipline: "Electrica",
    durationDays: 76,
    hhActual: 1200,
    hhPlanned: 14600,
    owner: "Jefe E&I",
    plannedFinish: "2026-08-25",
    plannedStart: "2026-06-10",
    predecessor: "3.0",
    progress: 8,
    status: "Planificada",
    wbsCode: "4.0",
  },
  {
    activity: "Precomisionamiento y punch list",
    activityId: "A-5000",
    actualFinish: "-",
    actualStart: "-",
    discipline: "Comisionamiento",
    durationDays: 42,
    hhActual: 0,
    hhPlanned: 8200,
    owner: "Comisionamiento",
    plannedFinish: "2026-10-12",
    plannedStart: "2026-09-01",
    predecessor: "4.0",
    progress: 0,
    status: "Planificada",
    wbsCode: "5.0",
  },
];

const wbsImportColumns = [
  "wbs_code",
  "activity_id",
  "activity_name",
  "discipline",
  "baseline_start",
  "baseline_finish",
  "early_start",
  "early_finish",
  "late_start",
  "late_finish",
  "forecast_start",
  "forecast_finish",
  "planned_start",
  "planned_finish",
  "actual_start",
  "actual_finish",
  "planned_duration_days",
  "physical_progress_percent",
  "hh_planned",
  "hh_actual",
  "responsible",
  "status",
  "predecessors",
  "successors",
  "total_float",
  "constraint_type",
  "area",
  "front",
];

const wbsTemplateCsv = [
  wbsImportColumns.join(","),
  "1.0,A-1000,Movilizacion y habilitacion,Civil,2026-01-18,2026-02-10,2026-01-20,2026-02-12,23,100,2600,2450,PM Construccion,Completada,,,0,,Area Norte,Frente 1",
  "2.0,A-2000,Fundaciones principales,Civil,2026-02-15,2026-04-30,2026-02-16,,74,72,17200,18400,Jefe Civil,En curso,A-1000,,4,,Area Planta,Frente Civil",
  "3.0,A-3000,Montaje mecanico,Mecanica,2026-04-01,2026-07-20,2026-04-08,,110,38,19800,22100,Jefe Mecanico,Atrasada,A-2000,,12,Must finish on,Area Chancado,Frente Mecanico",
].join("\n");

const wbsTemplateHref = `data:text/csv;charset=utf-8,${encodeURIComponent(wbsTemplateCsv)}`;

const wbsCurveData = [
  { actual: 4, forecast: null, period: "Ene", planned: 3 },
  { actual: 10, forecast: null, period: "Feb", planned: 12 },
  { actual: 22, forecast: null, period: "Mar", planned: 28 },
  { actual: 38, forecast: 38, period: "Abr", planned: 49 },
  { actual: null, forecast: 58, period: "May", planned: 68 },
  { actual: null, forecast: 78, period: "Jun", planned: 84 },
  { actual: null, forecast: 93, period: "Jul", planned: 95 },
  { actual: null, forecast: 100, period: "Ago", planned: 100 },
];

function getWbsDimension(): ControlDimension {
  const delayed = demoWbsRows.filter((row) => row.status === "Atrasada" || row.status === "Critica").length;
  const progress =
    demoWbsRows.reduce((sum, row) => sum + row.progress, 0) / Math.max(demoWbsRows.length, 1);

  return {
    actionLabel: "Abrir Carta Gantt / WBS",
    activity: "Linea base WBS, actividades, fechas planificadas/reales y predecesoras del proyecto.",
    href: "#wbs",
    kpis: [
      { label: "Actividades", value: demoWbsRows.length },
      { label: "Avance WBS", value: `${progress.toFixed(0)}%` },
      { label: "Atrasadas", value: delayed },
      { label: "Fuente", value: "Demo" },
    ],
    label: "Carta Gantt / WBS",
    ownerRole: "Planner",
    source: "WBS, Carta Gantt, actividades, linea base y predecesoras.",
    status: delayed > 0 ? "Atencion" : "Operativo",
  };
}

function getSummaryDimension({
  cpi,
  health,
  issues,
  progress,
  spi,
}: {
  cpi: string;
  health: DemoHealth;
  issues: number;
  progress: string;
  spi: string;
}): ControlDimension {
  return {
    actionLabel: "Ver resumen ejecutivo",
    activity: "Pulso operacional integrado del proyecto: salud, avance, SPI/CPI e issues consolidados.",
    href: "#resumen",
    kpis: [
      { label: "Salud", value: health },
      { label: "Avance", value: progress },
      { label: "SPI / CPI", value: `${spi} / ${cpi}` },
      { label: "Issues", value: issues },
    ],
    label: "Resumen",
    ownerRole: "Gerencia",
    source: "Consolidado desde dimensiones de control, curva S, EVM, ITO, QC y desviaciones.",
    status: health === "Critico" ? "Critico" : health === "Atencion" ? "Atencion" : "Operativo",
  };
}

function statusTone(status: ControlDimension["status"]) {
  if (status === "Critico") return "red";
  if (status === "Atencion") return "amber";
  if (status === "Operativo") return "green";
  return "slate";
}

function DimensionNode({ dimension }: { dimension: ControlDimension }) {
  return (
    <div className="relative overflow-hidden rounded-lg border border-slate-300 bg-[radial-gradient(circle_at_18%_0%,rgba(30,64,175,0.10),transparent_18rem),linear-gradient(135deg,#ffffff_0%,#f8fafc_58%,#eef6ff_100%)] p-5 shadow-[0_18px_54px_rgba(15,23,42,0.10)] transition-all hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-[0_28px_76px_rgba(15,23,42,0.16)]">
      <div className="absolute left-6 top-0 h-full w-px bg-gradient-to-b from-transparent via-blue-200 to-transparent" />
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="min-w-0 pl-5">
          <div className="flex items-center gap-3">
            <span className="h-3 w-3 rounded-full bg-blue-800 shadow-[0_0_0_6px_rgba(30,64,175,0.12)]" />
            <p className="text-xs font-bold uppercase tracking-[0.08em] text-blue-800">
              Dimension de Control
            </p>
          </div>
          <h3 className="mt-2 truncate text-2xl font-bold text-slate-950">
            {dimension.label}
          </h3>
          <p className="mt-2 text-sm font-medium leading-6 text-slate-600">
            {dimension.activity}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge tone={statusTone(dimension.status)}>{dimension.status}</Badge>
          <Badge tone="blue">{dimension.ownerRole}</Badge>
        </div>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {dimension.kpis.map((kpi) => (
          <div className="rounded-md border border-slate-200 bg-white/85 px-3 py-3" key={`${dimension.label}-${kpi.label}`}>
            <div className="truncate text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
              {kpi.label}
            </div>
            <div className="mt-1 truncate text-xl font-bold text-slate-950">
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5 rounded-md border border-blue-200 bg-blue-50 px-4 py-3">
        <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-blue-800">
          Fuente de datos operacional
        </div>
        <div className="mt-1 text-sm font-semibold text-blue-950">
          {dimension.source}
        </div>
      </div>

      <div className="mt-5">
        {dimension.href ? (
          <Button asChild className="w-full">
            <Link href={dimension.href}>{dimension.actionLabel}</Link>
          </Button>
        ) : (
          <Button className="w-full" disabled type="button">
            {dimension.actionLabel}
          </Button>
        )}
      </div>
    </div>
  );
}

function OperationalCore({
  dimensions,
  health,
  projectName,
}: {
  dimensions: ControlDimension[];
  health: DemoHealth;
  projectName: string;
}) {
  const criticalCount = dimensions.filter((dimension) => dimension.status === "Critico").length;
  const attentionCount = dimensions.filter((dimension) => dimension.status === "Atencion").length;

  return (
    <section className="overflow-hidden rounded-lg border border-slate-300 bg-[radial-gradient(circle_at_18%_0%,rgba(30,64,175,0.14),transparent_24rem),linear-gradient(135deg,#ffffff_0%,#f8fafc_52%,#eaf2ff_100%)] p-6 shadow-[0_22px_68px_rgba(15,23,42,0.13)]" id="resumen">
      <div className="grid gap-6 xl:grid-cols-[1fr_360px] xl:items-center">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.08em] text-blue-800">
            Torre de Control Operacional
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-normal text-slate-950">
            {projectName}
          </h2>
          <p className="mt-2 max-w-3xl text-sm font-medium leading-6 text-slate-600">
            Nucleo operacional del proyecto: las dimensiones alimentan Dashboard y Portfolio desde datos imputados por terreno, planificacion, HSE, PM y gerencia.
          </p>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="rounded-md border border-slate-200 bg-white/80 px-4 py-3">
              <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">Dimensiones</div>
              <div className="mt-1 text-3xl font-bold text-slate-950">{dimensions.length}</div>
            </div>
            <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3">
              <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-amber-700">Atencion</div>
              <div className="mt-1 text-3xl font-bold text-amber-800">{attentionCount}</div>
            </div>
            <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3">
              <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-red-700">Criticas</div>
              <div className="mt-1 text-3xl font-bold text-red-800">{criticalCount}</div>
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-slate-300 bg-white/85 p-4 shadow-inner">
          <div className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">
            Roles preparados
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {["Inspector", "Planner", "HSE", "PM", "Gerencia"].map((role) => (
              <Badge key={role} tone="blue">{role}</Badge>
            ))}
          </div>
          <div className="mt-5 flex items-center justify-between gap-3 rounded-md border border-slate-200 bg-slate-50 px-4 py-3">
            <span className="text-sm font-bold text-slate-700">Salud proyecto</span>
            <HealthBadge health={health} />
          </div>
        </div>
      </div>
    </section>
  );
}

function DimensionMatrix({ dimensions }: { dimensions: ControlDimension[] }) {
  return (
    <section className="relative">
      <div className="pointer-events-none absolute left-6 top-5 hidden h-[calc(100%-2rem)] w-px bg-gradient-to-b from-blue-200 via-slate-300 to-transparent lg:block" />
      <div className="grid gap-5 xl:grid-cols-2">
        {dimensions.map((dimension) => (
          <DimensionNode dimension={dimension} key={dimension.label} />
        ))}
      </div>
    </section>
  );
}

type ProjectWbsActivityRow = {
  activity_id: string | null;
  activity_name: string | null;
  actual_finish: string | null;
  actual_start: string | null;
  area: string | null;
  baseline_finish: string | null;
  baseline_start: string | null;
  discipline: string | null;
  early_finish: string | null;
  early_start: string | null;
  forecast_finish: string | null;
  forecast_start: string | null;
  front: string | null;
  hh_actual: number | null;
  hh_planned: number | null;
  late_finish: string | null;
  late_start: string | null;
  physical_progress_percent: number | null;
  planned_duration_days: number | null;
  planned_finish: string | null;
  planned_start: string | null;
  predecessors: string | null;
  responsible: string | null;
  status: string | null;
  wbs_code: string | null;
};

function normalizePersistedStatus(status: string | null, progress: number): WbsImportRow["status"] {
  const normalized = String(status ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  if (normalized.includes("critic")) return "Critica";
  if (normalized.includes("atras")) return "Atrasada";
  if (normalized.includes("complet") || progress >= 100) return "Completada";
  if (normalized.includes("curso")) return "En curso";
  return progress > 0 ? "En curso" : "Planificada";
}

function mapPersistedWbsRow(row: ProjectWbsActivityRow): WbsImportRow {
  const progress = Number(row.physical_progress_percent ?? 0);

  return {
    activity: row.activity_name ?? "Actividad sin nombre",
    activityId: row.activity_id ?? "",
    actualFinish: row.actual_finish ?? "-",
    actualStart: row.actual_start ?? "-",
    area: row.area ?? undefined,
    baselineFinish: row.baseline_finish ?? undefined,
    baselineStart: row.baseline_start ?? undefined,
    discipline: row.discipline ?? "Sin disciplina",
    durationDays: Number(row.planned_duration_days ?? 0),
    earlyFinish: row.early_finish ?? undefined,
    earlyStart: row.early_start ?? undefined,
    forecastFinish: row.forecast_finish ?? undefined,
    forecastStart: row.forecast_start ?? undefined,
    front: row.front ?? undefined,
    hhActual: Number(row.hh_actual ?? 0),
    hhPlanned: Number(row.hh_planned ?? 0),
    lateFinish: row.late_finish ?? undefined,
    lateStart: row.late_start ?? undefined,
    owner: row.responsible ?? "Sin responsable",
    plannedFinish: row.planned_finish ?? "-",
    plannedStart: row.planned_start ?? "-",
    predecessor: row.predecessors ?? "-",
    progress,
    status: normalizePersistedStatus(row.status, progress),
    wbsCode: row.wbs_code ?? "",
  };
}

function WbsSection({
  persistedRows = [],
  projectId,
}: {
  persistedRows?: WbsImportRow[];
  projectId?: string;
}) {
  return (
    <WbsImportWorkspace
      demoCurveData={wbsCurveData}
      demoRows={demoWbsRows}
      importColumns={wbsImportColumns}
      persistedRows={persistedRows}
      projectId={projectId}
      templateHref={wbsTemplateHref}
    />
  );
}
function RealCurve({ rows }: { rows: PhysicalProgressRow[] }) {
  if (rows.length === 0) {
    return (
      <div className="flex min-h-[360px] items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-center">
        <div>
          <div className="text-lg font-bold text-slate-950">Sin curva cargada</div>
          <p className="mt-2 text-sm font-medium text-slate-500">
            Carga cortes de control para habilitar la Curva S ejecutiva.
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
    rows.map((row, index) => `${index === 0 ? "M" : "L"} ${getPoint(Number(row[key] ?? 0), index)}`).join(" ");

  return (
    <div className="nexus-s-curve-shell overflow-hidden rounded-lg border border-slate-300 bg-white p-4 shadow-inner">
      <svg aria-label="Curva S real del proyecto" className="h-[380px] w-full" role="img" viewBox={`0 0 ${width} ${height}`}>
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
        <path className="nexus-s-curve-line" d={buildPath("planned_progress")} fill="none" stroke="#1E40AF" strokeLinecap="round" strokeLinejoin="round" strokeWidth="5" />
        <path className="nexus-s-curve-line" d={buildPath("actual_progress")} fill="none" stroke="#22C55E" strokeLinecap="round" strokeLinejoin="round" strokeWidth="5" />
        <path className="nexus-s-curve-line" d={buildPath("forecast_progress")} fill="none" stroke="#F59E0B" strokeDasharray="10 8" strokeLinecap="round" strokeLinejoin="round" strokeWidth="5" />
      </svg>
    </div>
  );
}

function DemoControlTower({ project }: { project: DemoPortfolioProject }) {
  const healthClass =
    project.health === "Saludable"
      ? "nexus-health-saludable"
      : project.health === "Atencion"
        ? "nexus-health-atencion"
        : "nexus-health-critico";
  const dimensions: ControlDimension[] = [
    getSummaryDimension({
      cpi: project.cpi.toFixed(2),
      health: project.health,
      issues: project.openIssues,
      progress: `${project.actualProgress}%`,
      spi: project.spi.toFixed(2),
    }),
    getWbsDimension(),
    {
      actionLabel: "Imputar Costo y Plazo",
      activity: `SPI ${project.spi.toFixed(2)} · CPI ${project.cpi.toFixed(2)} · Forecast ${project.curve.at(-1)?.forecast ?? project.actualProgress}%`,
      href: `/projects/${project.id}/control`,
      kpis: [
        { label: "SPI", value: project.spi.toFixed(2) },
        { label: "CPI", value: project.cpi.toFixed(2) },
        { label: "VAC", value: formatMoney(project.vac) },
        { label: "HH", value: project.actualHours.toLocaleString("es-CL") },
      ],
      label: "Costo y Plazo",
      ownerRole: "Planner",
      source: "Cortes de control, curva S, EVM y HH.",
      status: project.spi < 0.9 || project.cpi < 0.9 ? "Critico" : project.spi < 0.98 || project.cpi < 0.98 ? "Atencion" : "Operativo",
    },
    {
      actionLabel: "Abrir Terreno / ITO",
      activity: `${project.openInspections} inspecciones abiertas · ${project.criticalDeviations} desviaciones criticas`,
      href: `/projects/${project.id}/control`,
      kpis: [
        { label: "Inspecciones", value: project.openInspections },
        { label: "Desviaciones", value: project.criticalDeviations },
        { label: "Avance validado", value: `${project.actualProgress}%` },
        { label: "Issues", value: project.openIssues },
      ],
      label: "Terreno / ITO",
      ownerRole: "Inspector",
      source: "Inspecciones, desviaciones y avance validado por terreno.",
      status: project.criticalDeviations > 0 ? "Critico" : project.openInspections > 0 ? "Atencion" : "Operativo",
    },
    {
      actionLabel: "Imputar Calidad",
      activity: `${project.pendingQc} QC pendientes · protocolos y PNC/NC bajo control`,
      href: `/projects/${project.id}/control`,
      kpis: [
        { label: "QC pendientes", value: project.pendingQc },
        { label: "Protocolos", value: "Demo" },
        { label: "PNC / NC", value: project.criticalDeviations },
        { label: "Estado", value: project.pendingQc > 0 ? "Atencion" : "OK" },
      ],
      label: "Calidad",
      ownerRole: "Inspector",
      source: "QC, protocolos, PIE, HP/WP, PNC y NC.",
      status: project.pendingQc > 0 ? "Atencion" : "Operativo",
    },
    {
      actionLabel: "Imputar HSS+E",
      activity: "Incidentes 0 · permisos criticos demo bajo seguimiento",
      kpis: [
        { label: "Incidentes", value: 0 },
        { label: "Observaciones", value: "Demo" },
        { label: "Permisos criticos", value: 0 },
        { label: "Riesgos", value: project.health === "Critico" ? "Alto" : "Medio" },
      ],
      label: "HSS+E",
      ownerRole: "HSE",
      source: "Incidentes, observaciones, permisos y riesgos HSE.",
      status: project.health === "Critico" ? "Atencion" : "Operativo",
    },
    {
      actionLabel: "Imputar Documental",
      activity: `${project.pendingQc} flujos criticos demo vinculados a revisiones`,
      kpis: [
        { label: "Pendientes", value: project.pendingQc },
        { label: "Aprobaciones", value: "Demo" },
        { label: "Flujos", value: project.pendingQc > 0 ? "Activos" : "Sin cola" },
        { label: "Estado", value: "Controlado" },
      ],
      label: "Control Documental",
      ownerRole: "PM",
      source: "Documentos pendientes, aprobaciones y flujos de revision.",
      status: project.pendingQc > 0 ? "Atencion" : "Operativo",
    },
    {
      actionLabel: "Imputar Productividad",
      activity: `HH reales ${project.actualHours.toLocaleString("es-CL")} · plan ${project.plannedHours.toLocaleString("es-CL")}`,
      href: `/projects/${project.id}/control?tab=hours`,
      kpis: [
        { label: "HH plan", value: project.plannedHours.toLocaleString("es-CL") },
        { label: "HH real", value: project.actualHours.toLocaleString("es-CL") },
        { label: "Var", value: (project.actualHours - project.plannedHours).toLocaleString("es-CL") },
        { label: "Tendencia", value: project.actualHours > project.plannedHours ? "Sobregiro" : "OK" },
      ],
      label: "Productividad",
      ownerRole: "Planner",
      source: "HH planificadas, reales, forecast y rendimiento.",
      status: project.actualHours > project.plannedHours ? "Atencion" : "Operativo",
    },
    {
      actionLabel: "Imputar Permisos",
      activity: "Permisos criticos preparados como fuente operacional futura",
      kpis: [
        { label: "Criticos", value: 0 },
        { label: "Vencidos", value: 0 },
        { label: "En tramite", value: "Demo" },
        { label: "Riesgo", value: "Bajo" },
      ],
      label: "Permisos",
      ownerRole: "PM",
      source: "Permisos operacionales, criticidad y vencimientos.",
      status: "Operativo",
    },
  ];

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-7">
      <section className={`nexus-hero-tower ${healthClass} rounded-lg border border-slate-300/90 bg-[linear-gradient(135deg,#ffffff_0%,#f8fafc_42%,#dbeafe_100%)] p-7 shadow-[0_1px_2px_rgba(15,23,42,0.07),0_26px_68px_rgba(15,23,42,0.13)]`}>
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-xs font-bold uppercase tracking-[0.08em] text-blue-800">Torre de Control</p>
              <Badge tone="blue">Demo data</Badge>
              <HealthBadge health={project.health} />
            </div>
            <h1 className="mt-3 text-3xl font-bold tracking-normal text-slate-950 md:text-5xl">{project.name}</h1>
            <p className="mt-2 text-sm font-medium text-slate-600">{project.client} · Owner {project.owner}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline"><Link href="/dashboard"><ArrowLeft className="h-4 w-4" /> Dashboard</Link></Button>
            <Button asChild><Link href={`/carga-avance?project=${project.id}`}><Database className="h-4 w-4" /> Cargar avance</Link></Button>
          </div>
        </div>
      </section>

      <OperationalCore dimensions={dimensions} health={project.health} projectName={project.name} />
      <DimensionMatrix dimensions={dimensions} />
      <WbsSection />

      <Card className="nexus-motion-in nexus-s-curve-shell overflow-hidden">
        <CardHeader>
          <CardTitle>Curva S ejecutiva</CardTitle>
          <CardDescription>Planned, Actual y Forecast.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <SCurveChart project={project} />
          <SCurveContext project={project} />
          <SCurveInterpretation project={project} />
        </CardContent>
      </Card>
    </div>
  );
}

export default async function ProjectControlTowerPage({ params }: ControlTowerPageProps) {
  const { projectId } = await params;

  if (DEMO_MODE) {
    const demoProject = getDemoProject(projectId);

    if (demoProject) {
      return <DemoControlTower project={demoProject} />;
    }
  }

  const companyId = await getActiveCompanyId();
  const supabase = await createClient();
  const { data: project } = await supabase
    .from("projects")
    .select("id,name,code,client_name,status")
    .eq("company_id", companyId ?? "")
    .eq("id", projectId)
    .maybeSingle();

  if (!project || !companyId) {
    return (
      <div className="mx-auto max-w-4xl rounded-lg border border-dashed bg-white p-8 text-center text-sm text-muted-foreground">
        Proyecto no encontrado para la empresa activa.
      </div>
    );
  }

  const control = await getProjectControlData(projectId, companyId);
  const { data: persistedWbsRows } = await supabase
    .from("project_wbs_activities")
    .select("wbs_code,activity_id,activity_name,discipline,baseline_start,baseline_finish,early_start,early_finish,late_start,late_finish,forecast_start,forecast_finish,planned_start,planned_finish,actual_start,actual_finish,planned_duration_days,physical_progress_percent,hh_planned,hh_actual,responsible,status,predecessors,area,front")
    .eq("company_id", companyId)
    .eq("project_id", projectId)
    .order("wbs_code", { ascending: true })
    .order("activity_id", { ascending: true });
  const mappedPersistedWbsRows = ((persistedWbsRows ?? []) as ProjectWbsActivityRow[]).map(mapPersistedWbsRow);
  const latestPhysical = getLatestPhysicalProgress(control.physical);
  const latestFinancial = getLatestFinancialControl(control.financial);
  const financialMetrics = getFinancialMetrics(latestFinancial);
  const hoursMetrics = getHoursMetrics(control.hours);
  const wbsCurve = calculateProjectSCurve(mappedPersistedWbsRows);
  const wbsMetrics = getProjectSCurveMetrics(mappedPersistedWbsRows, wbsCurve);
  const wbsHealth =
    mappedPersistedWbsRows.length > 0
      ? calculateProjectHealth({
          actualProgress: wbsMetrics.actualProgress,
          cpi: wbsMetrics.cpi,
          delayedActivities: mappedPersistedWbsRows.filter((row) => row.status === "Atrasada" || row.status === "Critica").length,
          forecastCompletion: wbsMetrics.forecast,
          hhActual: mappedPersistedWbsRows.reduce((sum, row) => sum + row.hhActual, 0),
          hhPlanned: mappedPersistedWbsRows.reduce((sum, row) => sum + row.hhPlanned, 0),
          plannedProgress: wbsMetrics.plannedProgress,
          spi: wbsMetrics.spi,
          totalActivities: mappedPersistedWbsRows.length,
        })
      : null;
  const health = wbsHealth?.health ?? healthFromMetrics({
    cpi: financialMetrics.cpi,
    issues: control.issues.length,
    spi: financialMetrics.spi,
  });
  const healthClass =
    health === "Saludable"
      ? "nexus-health-saludable"
      : health === "Atencion"
        ? "nexus-health-atencion"
        : "nexus-health-critico";
  const inspectionIssues = control.issues.filter((issue) => issue.type === "Inspeccion");
  const deviationIssues = control.issues.filter((issue) => issue.type === "Desviacion");
  const qualityIssues = control.issues.filter((issue) => issue.type === "QC");
  const dimensions: ControlDimension[] = [
    getSummaryDimension({
      cpi: formatIndex(financialMetrics.cpi),
      health,
      issues: control.issues.length,
      progress: formatPercent(latestPhysical?.actual_progress),
      spi: formatIndex(financialMetrics.spi),
    }),
    getWbsDimension(),
    {
      actionLabel: "Imputar Costo y Plazo",
      activity: `SPI ${formatIndex(financialMetrics.spi)} · CPI ${formatIndex(financialMetrics.cpi)} · Forecast ${formatPercent(latestPhysical?.forecast_progress)}`,
      href: `/projects/${projectId}/control`,
      kpis: [
        { label: "SPI", value: formatIndex(financialMetrics.spi) },
        { label: "CPI", value: formatIndex(financialMetrics.cpi) },
        { label: "VAC", value: formatMoney(financialMetrics.vac) },
        { label: "HH", value: hoursMetrics.actual.toLocaleString("es-CL") },
      ],
      label: "Costo y Plazo",
      ownerRole: "Planner",
      source: "Cortes de control, curva S, EVM y HH.",
      status:
        (financialMetrics.spi !== null && financialMetrics.spi < 0.9) ||
        (financialMetrics.cpi !== null && financialMetrics.cpi < 0.9)
          ? "Critico"
          : financialMetrics.spi === null && financialMetrics.cpi === null
            ? "Sin datos"
            : "Operativo",
    },
    {
      actionLabel: "Abrir Terreno / ITO",
      activity: `${inspectionIssues.length} inspecciones · ${deviationIssues.length} desviaciones abiertas`,
      href: `/projects/${projectId}/services/ito`,
      kpis: [
        { label: "Inspecciones", value: inspectionIssues.length },
        { label: "Desviaciones", value: deviationIssues.length },
        { label: "Avance validado", value: formatPercent(latestPhysical?.actual_progress) },
        { label: "Issues", value: inspectionIssues.length + deviationIssues.length },
      ],
      label: "Terreno / ITO",
      ownerRole: "Inspector",
      source: "Inspecciones, desviaciones y avance validado por terreno.",
      status: deviationIssues.length > 0 ? "Atencion" : inspectionIssues.length > 0 ? "Operativo" : "Sin datos",
    },
    {
      actionLabel: "Imputar Calidad",
      activity: `${qualityIssues.length} QC pendientes · protocolos y PNC/NC`,
      href: `/projects/${projectId}/services/ito?tab=quality`,
      kpis: [
        { label: "QC pendientes", value: qualityIssues.length },
        { label: "Protocolos", value: "S/I" },
        { label: "PNC / NC", value: qualityIssues.length },
        { label: "Estado", value: qualityIssues.length > 0 ? "Atencion" : "OK" },
      ],
      label: "Calidad",
      ownerRole: "Inspector",
      source: "QC, protocolos, PIE, HP/WP, PNC y NC.",
      status: qualityIssues.length > 0 ? "Atencion" : "Sin datos",
    },
    {
      actionLabel: "Imputar HSS+E",
      activity: "Incidentes, observaciones y permisos HSE preparados para carga operacional.",
      kpis: [
        { label: "Incidentes", value: 0 },
        { label: "Observaciones", value: "S/I" },
        { label: "Permisos criticos", value: "S/I" },
        { label: "Riesgos", value: "S/I" },
      ],
      label: "HSS+E",
      ownerRole: "HSE",
      source: "Incidentes, observaciones, permisos y riesgos HSE.",
      status: "Sin datos",
    },
    {
      actionLabel: "Imputar Documental",
      activity: "Pendientes, aprobaciones y flujos criticos preparados para control documental.",
      kpis: [
        { label: "Pendientes", value: "S/I" },
        { label: "Aprobaciones", value: "S/I" },
        { label: "Flujos", value: "S/I" },
        { label: "Estado", value: "Sin datos" },
      ],
      label: "Control Documental",
      ownerRole: "PM",
      source: "Documentos pendientes, aprobaciones y flujos de revision.",
      status: "Sin datos",
    },
    {
      actionLabel: "Imputar Productividad",
      activity: `HH reales ${hoursMetrics.actual.toLocaleString("es-CL")} · rendimiento ${formatIndex(hoursMetrics.performance)}`,
      href: `/projects/${projectId}/control?tab=hours`,
      kpis: [
        { label: "HH plan", value: hoursMetrics.planned.toLocaleString("es-CL") },
        { label: "HH real", value: hoursMetrics.actual.toLocaleString("es-CL") },
        { label: "Var", value: hoursMetrics.variance.toLocaleString("es-CL") },
        { label: "Rend", value: formatIndex(hoursMetrics.performance) },
      ],
      label: "Productividad",
      ownerRole: "Planner",
      source: "HH planificadas, reales, forecast y rendimiento.",
      status: hoursMetrics.actual > 0 ? "Operativo" : "Sin datos",
    },
    {
      actionLabel: "Imputar Permisos",
      activity: "Permisos operacionales, criticidad y vencimientos preparados como fuente futura.",
      kpis: [
        { label: "Criticos", value: "S/I" },
        { label: "Vencidos", value: "S/I" },
        { label: "En tramite", value: "S/I" },
        { label: "Riesgo", value: "S/I" },
      ],
      label: "Permisos",
      ownerRole: "PM",
      source: "Permisos operacionales, criticidad y vencimientos.",
      status: "Sin datos",
    },
  ];

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-7">
      <section className={`nexus-hero-tower ${healthClass} rounded-lg border border-slate-300/90 bg-[linear-gradient(135deg,#ffffff_0%,#f8fafc_42%,#dbeafe_100%)] p-7 shadow-[0_1px_2px_rgba(15,23,42,0.07),0_26px_68px_rgba(15,23,42,0.13)]`}>
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-xs font-bold uppercase tracking-[0.08em] text-blue-800">Torre de Control</p>
              <HealthBadge health={health} />
              {wbsHealth ? <Badge tone={wbsHealth.health === "Critico" ? "red" : wbsHealth.health === "Atencion" ? "amber" : "green"}>{wbsHealth.score}/100 · {wbsHealth.trend}</Badge> : null}
            </div>
            <h1 className="mt-3 text-3xl font-bold tracking-normal text-slate-950 md:text-5xl">{project.name}</h1>
            <p className="mt-2 text-sm font-medium text-slate-600">{project.client_name ?? "Mandante sin registrar"} · {project.code}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline"><Link href="/dashboard"><ArrowLeft className="h-4 w-4" /> Dashboard</Link></Button>
            <Button asChild variant="outline"><Link href={`/projects/${projectId}`}>Admin proyecto</Link></Button>
            <Button asChild><Link href={`/carga-avance?project=${projectId}`}><Database className="h-4 w-4" /> Cargar avance</Link></Button>
          </div>
        </div>
      </section>

      <OperationalCore dimensions={dimensions} health={health} projectName={project.name} />
      <DimensionMatrix dimensions={dimensions} />
      <WbsSection persistedRows={mappedPersistedWbsRows} projectId={projectId} />

      <section className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <Card className="nexus-motion-in nexus-s-curve-shell overflow-hidden">
          <CardHeader>
            <div className="flex items-center gap-2">
              <LineChart className="h-5 w-5 text-blue-800" />
              <CardTitle>Curva S ejecutiva</CardTitle>
            </div>
            <CardDescription>Avance planificado, real y forecast desde Control de Proyecto.</CardDescription>
          </CardHeader>
          <CardContent>
            <RealCurve rows={control.physical} />
          </CardContent>
        </Card>

        <Card className="nexus-control-card nexus-motion-in">
          <CardHeader>
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-blue-800" />
              <CardTitle>Alertas</CardTitle>
            </div>
            <CardDescription>Issues operacionales consolidados.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {control.issues.slice(0, 6).map((issue) => (
              <Link className="block rounded-md border border-slate-300 bg-white px-4 py-3 text-sm shadow-sm transition-all hover:-translate-y-px hover:border-blue-300 hover:bg-blue-50" href={issue.href} key={`${issue.type}-${issue.id}`}>
                <div className="text-xs font-bold uppercase tracking-[0.08em] text-blue-800">{issue.type}</div>
                <div className="mt-1 truncate font-semibold text-slate-950">{issue.title}</div>
                <div className="mt-1 text-xs font-medium text-slate-500">{issue.status} · {issue.responsible}</div>
              </Link>
            ))}
            {control.issues.length === 0 ? (
              <div className="rounded-md border border-dashed border-slate-300 bg-white/70 p-6 text-center text-sm font-medium text-slate-600">
                Sin issues abiertos consolidados.
              </div>
            ) : null}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
