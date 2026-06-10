import Link from "next/link";
import {
  Activity,
  ArrowRight,
  ClipboardList,
  FileText,
  Gauge,
  LineChart,
  Pencil,
  Settings,
  TriangleAlert,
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
import { ProjectServicesForm } from "@/components/projects/project-services-form";
import { ProjectStatusBadge } from "@/components/projects/project-status-badge";
import { getActiveCompanyId } from "@/lib/companies/active-company";
import {
  DEMO_MODE,
  getDemoProject,
  type DemoHealth,
  type DemoPortfolioProject,
} from "@/lib/demo/portfolio-demo-data";
import {
  SCurveChart,
  SCurveContext,
  SCurveInterpretation,
} from "@/components/demo/s-curve-chart";
import {
  getFinancialMetrics,
  getHoursMetrics,
  getLatestFinancialControl,
  getLatestPhysicalProgress,
  getProjectControlData,
} from "@/lib/project-control/data";
import {
  normalizeProjectServices,
  type OperationalProjectService,
} from "@/lib/projects/services";
import { createClient } from "@/lib/supabase/server";
import type { ProjectService, ProjectSummary } from "@/types/database";

type ProjectDetailPageProps = {
  params: Promise<{
    projectId: string;
  }>;
  searchParams: Promise<{
    error?: string;
    success?: string;
    mode?: string;
  }>;
};

type RecentActivity = {
  id: string;
  label: string;
  detail: string;
  date: string;
};

type ProjectMetrics = {
  activeWorkFronts: number;
  dailyReports: number;
  pendingDocuments: number;
  recentActivity: RecentActivity[];
};

async function getProject(projectId: string, companyId?: string) {
  if (!companyId) {
    return null;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    .select(
      "id,company_id,name,code,description,location,client_name,start_date,end_date,status,baseline_budget,currency",
    )
    .eq("company_id", companyId)
    .eq("id", projectId)
    .maybeSingle();

  if (error) {
    return null;
  }

  return data as ProjectSummary | null;
}

async function getProjectServices(projectId: string, companyId?: string) {
  if (!companyId) {
    return [];
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("project_services")
    .select("id,company_id,project_id,service_key,service_name,uds_group,discipline_name,status,disciplines")
    .eq("company_id", companyId)
    .eq("project_id", projectId)
    .order("uds_group")
    .order("discipline_name");

  if (error) {
    return [];
  }

  return data as ProjectService[];
}

async function canManageProjectServices(projectId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("has_project_permission", {
    target_project_id: projectId,
    permission_key: "projects.update",
  });

  if (error) {
    return false;
  }

  return Boolean(data);
}

async function getProjectMetrics(projectId: string, companyId?: string): Promise<ProjectMetrics> {
  if (!companyId) {
    return {
      activeWorkFronts: 0,
      dailyReports: 0,
      pendingDocuments: 0,
      recentActivity: [],
    };
  }

  const supabase = await createClient();
  const [
    dailyReportsResult,
    itoFrontsResult,
    pendingDocumentsResult,
    recentDailyReportsResult,
  ] = await Promise.all([
    supabase
      .from("daily_reports")
      .select("id", { count: "exact", head: true })
      .eq("company_id", companyId)
      .eq("project_id", projectId),
    supabase
      .from("ito_inspections")
      .select("work_front,status,created_at")
      .eq("company_id", companyId)
      .eq("project_id", projectId)
      .order("created_at", { ascending: false })
      .limit(80),
    supabase
      .from("documents")
      .select("id", { count: "exact", head: true })
      .eq("company_id", companyId)
      .eq("project_id", projectId)
      .neq("status", "approved"),
    supabase
      .from("daily_reports")
      .select("id,report_date,discipline,status,created_at")
      .eq("company_id", companyId)
      .eq("project_id", projectId)
      .order("created_at", { ascending: false })
      .limit(3),
  ]);

  const recentActivity = (recentDailyReportsResult.data ?? []).map((report) => ({
    id: String(report.id),
    label: "Daily Report registrado",
    detail: `${report.discipline} · ${report.status}`,
    date: String(report.report_date),
  }));
  const activeWorkFronts = new Set(
    ((itoFrontsResult.data ?? []) as {
      status?: string | null;
      work_front?: string | null;
    }[])
      .filter((inspection) => {
        const status = (inspection.status ?? "").trim().toLowerCase();
        return status === "abierta" || status === "en seguimiento";
      })
      .map((inspection) => inspection.work_front)
      .filter(Boolean),
  ).size;

  return {
    activeWorkFronts,
    dailyReports: dailyReportsResult.count ?? 0,
    pendingDocuments: pendingDocumentsResult.count ?? 0,
    recentActivity,
  };
}

function DemoBadge() {
  return (
    <span className="rounded-full border border-blue-300 bg-blue-50 px-2.5 py-1 text-xs font-bold uppercase tracking-[0.08em] text-blue-800">
      Demo data
    </span>
  );
}

function DemoHealthBadge({ health }: { health: DemoHealth }) {
  const className =
    health === "Critico"
      ? "border-red-300 bg-red-50 text-red-700"
      : health === "Atencion"
        ? "border-amber-300 bg-amber-50 text-amber-700"
        : "border-emerald-300 bg-emerald-50 text-emerald-700";

  return (
    <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${className}`}>
      {health}
    </span>
  );
}

function formatDemoMoney(value: number) {
  return new Intl.NumberFormat("es-CL", {
    currency: "USD",
    maximumFractionDigits: 0,
    notation: "compact",
    style: "currency",
  }).format(value);
}

function DemoKpiCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint: string;
}) {
  return (
    <Card className="nexus-control-card nexus-motion-in">
      <CardHeader>
        <CardDescription className="font-bold uppercase tracking-[0.08em]">
          {label}
        </CardDescription>
        <CardTitle className="nexus-kpi-number text-4xl font-bold text-slate-950">{value}</CardTitle>
        <p className="text-sm font-medium text-slate-600">{hint}</p>
      </CardHeader>
    </Card>
  );
}

type ServiceHubContext = {
  activeWorkFronts: number;
  actualProgress: string;
  cpi: string;
  dailyReports: number;
  forecastProgress: string;
  hhTrend: string;
  itoDeviations: number;
  itoInspections: number;
  lastActivity: string;
  pendingDocuments: number;
  pendingQc: number;
  projectId: string;
  spi: string;
  timeline: {
    date: string;
    detail: string;
    label: string;
    tone: "green" | "amber" | "slate" | "red" | "blue";
  }[];
};

type ServiceCardProfile = {
  actionLabel: string;
  href?: string;
  insight: string;
  stats: {
    label: string;
    tone?: "green" | "amber" | "slate" | "red" | "blue";
    value: string | number;
  }[];
};

function formatOptionalNumber(value?: number | null, digits = 2) {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "S/I";
  }

  return value.toLocaleString("es-CL", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  });
}

function normalizeServiceName(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function isCoreService(service: OperationalProjectService) {
  const name = normalizeServiceName(service.discipline);

  return (
    name === "ito" ||
    name === "control costo y plazo" ||
    name === "control de costo y plazo" ||
    name === "hss+e" ||
    name === "control documental"
  );
}

function getServiceProfile(
  service: OperationalProjectService,
  context: ServiceHubContext,
): ServiceCardProfile {
  const name = normalizeServiceName(service.discipline);

  if (name === "ito") {
    return {
      actionLabel: "Ir a Terreno / ITO",
      href: `/projects/${context.projectId}/services/ito`,
      insight: `Ultima actividad: ${context.lastActivity}.`,
      stats: [
        { label: "Inspecciones abiertas", tone: "blue", value: context.itoInspections },
        { label: "Desviaciones", tone: context.itoDeviations > 0 ? "amber" : "green", value: context.itoDeviations },
        { label: "QC pendientes", tone: context.pendingQc > 0 ? "amber" : "green", value: context.pendingQc },
        { label: "Avance validado", tone: "slate", value: context.actualProgress },
      ],
    };
  }

  if (name === "control costo y plazo" || name === "control de costo y plazo") {
    return {
      actionLabel: "Ir a Costo y Plazo",
      href: `/projects/${context.projectId}/control`,
      insight: "Lectura desde cortes de control, avance fisico y EVM.",
      stats: [
        { label: "SPI", tone: "blue", value: context.spi },
        { label: "CPI", tone: "blue", value: context.cpi },
        { label: "Forecast", tone: "amber", value: context.forecastProgress },
        { label: "HH", tone: "slate", value: context.hhTrend },
        { label: "Tendencia", tone: "green", value: context.actualProgress },
      ],
    };
  }

  if (name === "hss+e") {
    return {
      actionLabel: "Ir a HSE",
      insight: "Modulo operacional pendiente. Sin registros HSS+E cargados.",
      stats: [
        { label: "Incidentes", tone: "green", value: 0 },
        { label: "Observaciones", tone: "slate", value: 0 },
        { label: "Permisos criticos", tone: "slate", value: 0 },
        { label: "Riesgos", tone: "slate", value: "S/I" },
      ],
    };
  }

  if (name === "control documental") {
    return {
      actionLabel: "Ir a Documental",
      insight: "Lectura desde documentos pendientes del proyecto.",
      stats: [
        { label: "Pendientes", tone: context.pendingDocuments > 0 ? "amber" : "green", value: context.pendingDocuments },
        { label: "Aprobaciones", tone: "slate", value: "S/I" },
        { label: "Flujos criticos", tone: "blue", value: context.pendingDocuments > 0 ? "Activo" : "Sin cola" },
      ],
    };
  }

  return {
    actionLabel: `Ir a Dimension ${service.discipline}`,
    insight: "Servicio asociado sin modulo operacional activo todavia.",
    stats: [
      { label: "Estado", tone: service.status === "active" ? "green" : "slate", value: service.status === "active" ? "Activo" : "Inactivo" },
      { label: "Grupo UDS", tone: "blue", value: service.groupUds },
      { label: "Actividad", tone: "slate", value: "Sin registros" },
    ],
  };
}

function getServiceHeat(service: OperationalProjectService, context: ServiceHubContext) {
  const name = normalizeServiceName(service.discipline);

  if (name === "ito") {
    if (context.itoDeviations > 0 || context.pendingQc > 0) return "Atención";
    return "Saludable";
  }

  if (name === "control costo y plazo" || name === "control de costo y plazo") {
    const spi = Number(context.spi.replace(",", "."));
    const cpi = Number(context.cpi.replace(",", "."));

    if ((!Number.isNaN(spi) && spi < 0.9) || (!Number.isNaN(cpi) && cpi < 0.9)) {
      return "Crítico";
    }

    if ((!Number.isNaN(spi) && spi < 0.98) || (!Number.isNaN(cpi) && cpi < 0.98)) {
      return "Atención";
    }

    return "Saludable";
  }

  if (name === "control documental") {
    return context.pendingDocuments > 5 ? "Atención" : "Saludable";
  }

  return service.status === "active" ? "Saludable" : "Atención";
}

function heatTone(heat: string): "green" | "amber" | "red" {
  if (heat === "Crítico") return "red";
  if (heat === "Atención") return "amber";
  return "green";
}

function ServiceStat({
  label,
  tone = "slate",
  value,
}: {
  label: string;
  tone?: "green" | "amber" | "slate" | "red" | "blue";
  value: string | number;
}) {
  return (
    <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-3">
      <div className="truncate text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
        {label}
      </div>
      <div className="mt-1 truncate text-lg font-bold text-slate-950">
        {value}
      </div>
      <div
        className={
          tone === "red"
            ? "mt-2 h-1 rounded-full bg-red-500"
            : tone === "amber"
              ? "mt-2 h-1 rounded-full bg-amber-500"
              : tone === "green"
                ? "mt-2 h-1 rounded-full bg-emerald-500"
                : tone === "blue"
                  ? "mt-2 h-1 rounded-full bg-blue-800"
                  : "mt-2 h-1 rounded-full bg-slate-300"
        }
      />
    </div>
  );
}

function CoreServiceCard({
  context,
  service,
}: {
  context: ServiceHubContext;
  service: OperationalProjectService;
}) {
  const profile = getServiceProfile(service, context);
  const heat = getServiceHeat(service, context);

  return (
    <div className="relative overflow-hidden rounded-lg border border-slate-300 bg-[radial-gradient(circle_at_20%_0%,rgba(30,64,175,0.12),transparent_18rem),linear-gradient(135deg,#ffffff_0%,#f8fafc_55%,#eef6ff_100%)] p-5 shadow-[0_18px_54px_rgba(15,23,42,0.12)] transition-all hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-[0_28px_74px_rgba(15,23,42,0.16)]">
      <div className="absolute left-6 top-0 h-full w-px bg-gradient-to-b from-transparent via-blue-200 to-transparent" />
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="min-w-0 pl-5">
          <p className="text-xs font-bold uppercase tracking-[0.08em] text-blue-800">
            {service.groupUds}
          </p>
          <div className="mt-2 flex items-center gap-3">
            <span className="h-3 w-3 rounded-full bg-blue-800 shadow-[0_0_0_6px_rgba(30,64,175,0.12)]" />
            <h3 className="truncate text-2xl font-bold text-slate-950">
              {service.discipline}
            </h3>
          </div>
          <p className="mt-3 text-sm font-medium leading-6 text-slate-600">
            {profile.insight}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge tone={heatTone(heat)}>{heat}</Badge>
          <Badge tone={service.status === "active" ? "green" : "slate"}>
            {service.status === "active" ? "Activo" : "Inactivo"}
          </Badge>
        </div>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {profile.stats.map((stat) => (
          <ServiceStat
            key={`${service.id}-${stat.label}`}
            label={stat.label}
            tone={stat.tone}
            value={stat.value}
          />
        ))}
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2">
        <Button disabled size="sm" type="button" variant="outline">
          <ClipboardList className="h-4 w-4" />
          Daily Report
        </Button>
        <Button disabled size="sm" type="button" variant="outline">
          <TriangleAlert className="h-4 w-4" />
          Hallazgos
        </Button>
        <Button disabled size="sm" type="button" variant="outline">
          <FileText className="h-4 w-4" />
          Documentos
        </Button>
        <Button disabled size="sm" type="button" variant="outline">
          <Gauge className="h-4 w-4" />
          KPI
        </Button>
      </div>

      <div className="mt-5">
        {profile.href ? (
          <Button asChild className="w-full">
            <Link href={profile.href}>
              {profile.actionLabel}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        ) : (
          <Button disabled type="button" className="w-full">
            {profile.actionLabel}
            <ArrowRight className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
}

function CompactServiceCard({
  context,
  service,
}: {
  context: ServiceHubContext;
  service: OperationalProjectService;
}) {
  const profile = getServiceProfile(service, context);
  const heat = getServiceHeat(service, context);

  return (
    <div className="relative rounded-lg border border-slate-200 bg-white/90 p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-blue-200 hover:bg-white">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 gap-3">
          <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-slate-500 shadow-[0_0_0_5px_rgba(100,116,139,0.12)]" />
          <div className="min-w-0">
          <p className="truncate text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
            {service.groupUds}
          </p>
          <h3 className="mt-1 truncate text-base font-bold text-slate-950">
            {service.discipline}
          </h3>
          </div>
        </div>
        <Badge tone={heatTone(heat)}>{heat}</Badge>
      </div>
      <p className="mt-3 line-clamp-2 text-sm font-medium leading-6 text-slate-600">
        {profile.insight}
      </p>
      <div className="mt-4 grid grid-cols-3 gap-2">
        {profile.stats.slice(0, 3).map((stat) => (
          <div className="min-w-0 rounded-md border border-slate-200 bg-slate-50 px-2 py-2" key={`${service.id}-${stat.label}`}>
            <div className="truncate text-[10px] font-bold uppercase tracking-[0.08em] text-slate-500">
              {stat.label}
            </div>
            <div className="mt-1 truncate text-sm font-bold text-slate-950">
              {stat.value}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-4">
        {profile.href ? (
          <Button asChild className="w-full" size="sm" variant="outline">
            <Link href={profile.href}>
              {profile.actionLabel}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        ) : (
          <Button disabled className="w-full" size="sm" type="button" variant="outline">
            {profile.actionLabel}
            <ArrowRight className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function DemoProjectControlPage({ project }: { project: DemoPortfolioProject }) {
  const healthClass =
    project.health === "Saludable"
      ? "nexus-health-saludable"
      : project.health === "Atencion"
        ? "nexus-health-atencion"
        : "nexus-health-critico";
  const scheduleStatus =
    project.spi >= 0.98 ? "En linea base" : project.spi >= 0.9 ? "Atencion plazo" : "Riesgo plazo";
  const costStatus =
    project.cpi >= 0.98 ? "Costo controlado" : project.cpi >= 0.9 ? "Atencion costo" : "Riesgo costo";
  const hhVariance = project.actualHours - project.plannedHours;
  const forecastRisk =
    project.curve.at(-1)?.forecast && project.curve.at(-1)!.forecast < 100
      ? "Forecast bajo cierre objetivo"
      : "Forecast alineado";

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-7">
      <section className={`nexus-hero-tower ${healthClass} overflow-hidden rounded-lg border border-slate-300/90 bg-[linear-gradient(135deg,#ffffff_0%,#f8fafc_42%,#dbeafe_100%)] p-7 shadow-[0_1px_2px_rgba(15,23,42,0.07),0_26px_68px_rgba(15,23,42,0.13)]`}>
        <div className="grid gap-7 xl:grid-cols-[1.1fr_0.9fr] xl:items-end">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-xs font-bold uppercase tracking-[0.08em] text-blue-800">
                Centro de Proyecto en Portfolio
              </p>
              <DemoBadge />
              <DemoHealthBadge health={project.health} />
            </div>
            <h1 className="mt-3 text-3xl font-bold tracking-normal text-slate-950 md:text-5xl">
              {project.name}
            </h1>
            <p className="mt-2 max-w-2xl text-sm font-medium text-slate-600">
              {project.client} · Owner {project.owner}
            </p>
            <div className="mt-7 grid gap-3 sm:grid-cols-3">
              <div className="rounded-md border border-slate-300 bg-white/80 px-4 py-4 shadow-sm">
                <div className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">Salud dominante</div>
                <div className="mt-2 text-3xl font-bold text-slate-950">{project.health}</div>
              </div>
              <div className="rounded-md border border-slate-300 bg-white/80 px-4 py-4 shadow-sm">
                <div className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">Riesgo operativo</div>
                <div className="mt-2 text-3xl font-bold text-slate-950">{project.openIssues}</div>
              </div>
              <div className="rounded-md border border-slate-300 bg-white/80 px-4 py-4 shadow-sm">
                <div className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">Avance real</div>
                <div className="mt-2 text-3xl font-bold text-slate-950">{project.actualProgress}%</div>
              </div>
            </div>
          </div>

          <div className="nexus-control-card rounded-lg border border-slate-300 bg-white/90 p-5 shadow-[0_18px_44px_rgba(15,23,42,0.1)]">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">Command stack</div>
                <div className="mt-1 text-lg font-bold text-slate-950">Pulso de control</div>
              </div>
              <Button asChild variant="outline">
                <Link href="/dashboard">Volver portfolio</Link>
              </Button>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-md border border-slate-300 bg-slate-50 px-4 py-4">
                <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">SPI</div>
                <div className="mt-1 text-4xl font-bold text-slate-950">{project.spi.toFixed(2)}</div>
                <div className="mt-1 text-xs font-semibold text-slate-600">{scheduleStatus}</div>
              </div>
              <div className="rounded-md border border-slate-300 bg-slate-50 px-4 py-4">
                <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">CPI</div>
                <div className="mt-1 text-4xl font-bold text-slate-950">{project.cpi.toFixed(2)}</div>
                <div className="mt-1 text-xs font-semibold text-slate-600">{costStatus}</div>
              </div>
              <div className="rounded-md border border-slate-300 bg-slate-50 px-4 py-4">
                <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">VAC</div>
                <div className="mt-1 text-2xl font-bold text-slate-950">{formatDemoMoney(project.vac)}</div>
                <div className="mt-1 text-xs font-semibold text-slate-600">Variance at completion</div>
              </div>
              <div className="rounded-md border border-slate-300 bg-slate-50 px-4 py-4">
                <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">Forecast</div>
                <div className="mt-1 text-2xl font-bold text-slate-950">{project.curve.at(-1)?.forecast ?? 0}%</div>
                <div className="mt-1 text-xs font-semibold text-slate-600">{forecastRisk}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <Card className="nexus-motion-in nexus-s-curve-shell overflow-hidden border-slate-300 bg-white/95 shadow-[0_24px_70px_rgba(15,23,42,0.12)]">
          <CardHeader className="border-b border-slate-200 bg-[linear-gradient(180deg,#ffffff_0%,#f8fafc_100%)]">
            <div className="flex flex-col justify-between gap-3 md:flex-row md:items-start">
              <div>
                <div className="flex items-center gap-2">
                  <LineChart className="h-5 w-5 text-blue-800" />
                  <CardTitle>Curva S cinematica</CardTitle>
                </div>
                <CardDescription>
                  Planned, Actual y Forecast como instrumento principal de lectura ejecutiva.
                </CardDescription>
              </div>
              <div className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-bold uppercase tracking-[0.08em] text-blue-800">
                Fecha corte demo
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            <SCurveChart project={project} />
            <SCurveContext project={project} />
            <SCurveInterpretation project={project} />
          </CardContent>
        </Card>

        <div className="grid gap-4">
          <DemoKpiCard hint="Schedule Performance Index demo." label="SPI" value={project.spi.toFixed(2)} />
          <DemoKpiCard hint="Cost Performance Index demo." label="CPI" value={project.cpi.toFixed(2)} />
          <DemoKpiCard hint="Issues abiertos demo." label="Issues abiertos" value={project.openIssues} />
          <DemoKpiCard hint="Desviaciones criticas demo." label="Desv. criticas" value={project.criticalDeviations} />
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-3">
        <Card className="nexus-control-card nexus-motion-in">
          <CardHeader>
            <CardTitle>Control de valor ganado</CardTitle>
            <CardDescription>BAC, PV, EV, AC, EAC y VAC demo.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              ["BAC", project.bac],
              ["PV", project.pv],
              ["EV", project.ev],
              ["AC", project.ac],
              ["EAC", project.eac],
              ["VAC", project.vac],
            ].map(([label, value]) => (
              <div className="nexus-control-card flex items-center justify-between rounded-md border border-slate-300 bg-white px-4 py-3 text-sm" key={label}>
                <span className="font-bold text-slate-600">{label}</span>
                <span className="font-semibold text-slate-950">{formatDemoMoney(Number(value))}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="nexus-control-card nexus-motion-in">
          <CardHeader>
            <CardTitle>HH trend</CardTitle>
            <CardDescription>Horas planificadas, reales y variacion demo.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex justify-between text-xs font-bold uppercase tracking-[0.08em] text-slate-500">
                <span>Plan</span>
                <span>{project.plannedHours.toLocaleString("es-CL")}</span>
              </div>
              <div className="mt-2 h-3 rounded-full bg-slate-200">
                <div className="h-3 rounded-full bg-blue-800" style={{ width: "78%" }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs font-bold uppercase tracking-[0.08em] text-slate-500">
                <span>Real</span>
                <span>{project.actualHours.toLocaleString("es-CL")}</span>
              </div>
              <div className="mt-2 h-3 rounded-full bg-slate-200">
                <div className="h-3 rounded-full bg-emerald-500" style={{ width: `${Math.min(100, Math.max(12, (project.actualHours / project.plannedHours) * 78))}%` }} />
              </div>
            </div>
            <div className="rounded-md border border-slate-300 bg-slate-50 px-4 py-3">
              <div className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">Variacion HH</div>
              <div className="mt-1 text-2xl font-bold text-slate-950">{hhVariance.toLocaleString("es-CL")}</div>
            </div>
          </CardContent>
        </Card>

        <Card className="nexus-control-card nexus-motion-in">
          <CardHeader>
            <CardTitle>Risk intelligence</CardTitle>
            <CardDescription>Senales vivas del proyecto demo.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              ["Desviaciones criticas", project.criticalDeviations],
              ["QC pendientes", project.pendingQc],
              ["Inspecciones abiertas", project.openInspections],
              ["Issues abiertos", project.openIssues],
            ].map(([label, value]) => (
              <div className="flex items-center justify-between rounded-md border border-slate-300 bg-slate-50 px-4 py-3" key={label}>
                <span className="text-sm font-semibold text-slate-700">{label}</span>
                <span className="text-xl font-bold text-slate-950">{value}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

function DemoProjectAdminPage({ project }: { project: DemoPortfolioProject }) {
  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <section className="rounded-lg border border-slate-300/90 bg-[linear-gradient(135deg,#ffffff_0%,#f8fafc_46%,#dbeafe_100%)] p-7 shadow-[0_1px_2px_rgba(15,23,42,0.07),0_22px_58px_rgba(15,23,42,0.1)]">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-xs font-bold uppercase tracking-[0.08em] text-blue-800">
                Proyecto demo
              </p>
              <DemoBadge />
              <DemoHealthBadge health={project.health} />
            </div>
            <h1 className="mt-2 text-3xl font-semibold tracking-normal text-slate-950">
              {project.name}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              Vista administrativa demo con datos base. La vista ejecutiva vive en Portfolio.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link href="/projects">Volver</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href={`/portfolio?project=${project.id}&tab=costo-plazo`}>
                <LineChart className="h-4 w-4" />
                Control de Proyecto
              </Link>
            </Button>
            <Button asChild>
              <Link href={`/portfolio?project=${project.id}`}>
                Abrir en Portfolio
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-5">
        <Card>
          <CardHeader>
            <CardDescription>Mandante</CardDescription>
            <CardTitle className="text-base">{project.client}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Owner</CardDescription>
            <CardTitle className="text-base">{project.owner}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Estado</CardDescription>
            <CardTitle className="text-base">{project.status.replace("_", " ")}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Presupuesto base</CardDescription>
            <CardTitle className="text-base">{formatDemoMoney(project.bac)}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Dimensiones demo</CardDescription>
            <CardTitle className="text-base">Control / EVM / HH</CardTitle>
          </CardHeader>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Configuracion demo</CardTitle>
          <CardDescription>
            Proyecto ficticio centralizado para demostracion comercial. No existe en Supabase.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-3">
            <div className="rounded-md border border-slate-300 bg-slate-50 px-4 py-3">
              <div className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">SPI</div>
              <div className="mt-1 text-2xl font-bold text-slate-950">{project.spi.toFixed(2)}</div>
            </div>
            <div className="rounded-md border border-slate-300 bg-slate-50 px-4 py-3">
              <div className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">CPI</div>
              <div className="mt-1 text-2xl font-bold text-slate-950">{project.cpi.toFixed(2)}</div>
            </div>
            <div className="rounded-md border border-slate-300 bg-slate-50 px-4 py-3">
              <div className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">Avance real</div>
              <div className="mt-1 text-2xl font-bold text-slate-950">{project.actualProgress}%</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default async function ProjectDetailPage({
  params,
  searchParams,
}: ProjectDetailPageProps) {
  const { projectId } = await params;
  const query = await searchParams;
  const activeCompanyId = await getActiveCompanyId();

  if (DEMO_MODE) {
    const demoProject = getDemoProject(projectId);

    if (demoProject) {
      return <DemoProjectAdminPage project={demoProject} />;
    }
  }

  const project = await getProject(projectId, activeCompanyId);
  const services = await getProjectServices(projectId, activeCompanyId);
  const metrics = await getProjectMetrics(projectId, activeCompanyId);
  const controlData = await getProjectControlData(projectId, activeCompanyId);
  const canManageServices = await canManageProjectServices(projectId);
  const isServicesMode = query.mode === "services";
  const serviceCards = normalizeProjectServices(services);
  const hasServices = serviceCards.length > 0;
  const latestPhysicalProgress = getLatestPhysicalProgress(controlData.physical);
  const latestFinancialControl = getLatestFinancialControl(controlData.financial);
  const financialMetrics = getFinancialMetrics(latestFinancialControl);
  const hoursMetrics = getHoursMetrics(controlData.hours);
  const coreServices = serviceCards.filter(isCoreService);
  const complementaryServices = serviceCards.filter((service) => !isCoreService(service));
  const operationalTimeline = [
    ...controlData.issues.slice(0, 6).map((issue) => ({
      date: issue.dueDate ?? "S/I",
      detail: `${issue.status} · ${issue.responsible}`,
      label: `${issue.type}: ${issue.title}`,
      tone:
        issue.priority.toLowerCase().includes("crit")
          ? ("red" as const)
          : issue.type === "QC"
            ? ("amber" as const)
            : ("blue" as const),
    })),
    ...metrics.recentActivity.map((activity) => ({
      date: activity.date,
      detail: activity.detail,
      label: activity.label,
      tone: "green" as const,
    })),
    ...controlData.physical.slice(-2).map((period) => ({
      date: period.period_end,
      detail: `Plan ${Number(period.planned_progress ?? 0).toFixed(1)}% · Real ${Number(period.actual_progress ?? 0).toFixed(1)}%`,
      label: `Corte de avance ${period.period_label}`,
      tone: "slate" as const,
    })),
  ].slice(0, 8);
  const serviceHubContext: ServiceHubContext = {
    activeWorkFronts: metrics.activeWorkFronts,
    actualProgress: latestPhysicalProgress
      ? `${Number(latestPhysicalProgress.actual_progress ?? 0).toFixed(1)}%`
      : "S/I",
    cpi: formatOptionalNumber(financialMetrics.cpi),
    dailyReports: metrics.dailyReports,
    forecastProgress: latestPhysicalProgress
      ? `${Number(latestPhysicalProgress.forecast_progress ?? 0).toFixed(1)}%`
      : "S/I",
    hhTrend:
      hoursMetrics.actual > 0
        ? `${formatOptionalNumber(hoursMetrics.performance)}x`
        : "S/I",
    itoDeviations: controlData.issues.filter((issue) => issue.type === "Desviacion").length,
    itoInspections: controlData.issues.filter((issue) => issue.type === "Inspeccion").length,
    lastActivity: metrics.recentActivity[0]?.date ?? "Sin actividad registrada",
    pendingDocuments: metrics.pendingDocuments,
    pendingQc: controlData.issues.filter((issue) => issue.type === "QC").length,
    projectId,
    spi: formatOptionalNumber(financialMetrics.spi),
    timeline: operationalTimeline,
  };

  if (!project) {
    return (
      <div className="mx-auto max-w-4xl rounded-lg border border-dashed bg-white p-8 text-center text-sm text-muted-foreground">
        Proyecto no encontrado para la empresa activa.
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <section className="rounded-lg border border-slate-300/90 bg-[linear-gradient(135deg,#ffffff_0%,#f8fafc_46%,#dbeafe_100%)] p-7 shadow-[0_1px_2px_rgba(15,23,42,0.07),0_22px_58px_rgba(15,23,42,0.1)]">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">
              {project.code}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <h1 className="text-3xl font-semibold tracking-normal text-slate-950">
                {project.name}
              </h1>
              <ProjectStatusBadge status={project.status} />
            </div>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              {project.description ?? "Sin descripcion registrada."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link href="/projects">Volver</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href={`/portfolio?project=${project.id}&tab=costo-plazo`}>
                <LineChart className="h-4 w-4" />
                Control de Proyecto
              </Link>
            </Button>
            {canManageServices ? (
              <Button asChild variant="outline">
                <Link href={`/projects/${project.id}?mode=services`}>
                  <Settings className="h-4 w-4" />
                  Editar dimensiones
                </Link>
              </Button>
            ) : null}
            <Button asChild>
              <Link href={`/projects/${project.id}/edit`}>
                <Pencil className="h-4 w-4" />
                Editar
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {query.error ? (
        <div
          className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          role="alert"
        >
          {query.error}
        </div>
      ) : null}

      {query.success ? (
        <div
          className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
          role="status"
        >
          {query.success}
        </div>
      ) : null}

      {isServicesMode && !canManageServices ? (
        <div
          className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          role="alert"
        >
          No tienes permisos para editar las dimensiones de control de este proyecto.
        </div>
      ) : null}

      <section className="grid gap-4 md:grid-cols-5">
        <Card>
          <CardHeader>
            <CardDescription>Mandante</CardDescription>
            <CardTitle className="text-base">
              {project.client_name ?? "No definido"}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Estado</CardDescription>
            <CardTitle className="text-base">
              {project.status.replace("_", " ")}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Periodo</CardDescription>
            <CardTitle className="text-base">
              {project.start_date ?? "S/I"} - {project.end_date ?? "S/I"}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Presupuesto base</CardDescription>
            <CardTitle className="text-base">
              {new Intl.NumberFormat("es-CL", {
                style: "currency",
                currency: project.currency,
                maximumFractionDigits: 0,
              }).format(Number(project.baseline_budget))}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Ubicacion</CardDescription>
            <CardTitle className="text-base">
              {project.location ?? "No definida"}
            </CardTitle>
          </CardHeader>
        </Card>
      </section>

      {isServicesMode && canManageServices ? (
        <Card>
          <CardHeader>
            <CardTitle>Configurar dimensiones de control</CardTitle>
            <CardDescription>
              Accion administrativa para asociar o modificar UDS como dimensiones de control del proyecto.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ProjectServicesForm projectId={project.id} services={services} />
          </CardContent>
        </Card>
      ) : (
        <>
          <section className="overflow-hidden rounded-lg border border-slate-300 bg-[radial-gradient(circle_at_20%_0%,rgba(30,64,175,0.12),transparent_24rem),linear-gradient(135deg,#ffffff_0%,#f8fafc_52%,#eaf2ff_100%)] p-6 shadow-[0_20px_60px_rgba(15,23,42,0.12)]">
            <div className="grid gap-6 lg:grid-cols-[1fr_360px] lg:items-center">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.08em] text-blue-800">
                  Project Heat
                </p>
                <h2 className="mt-2 text-3xl font-bold tracking-normal text-slate-950">
                  Centro operacional vivo
                </h2>
                <p className="mt-2 max-w-3xl text-sm font-medium leading-6 text-slate-600">
                  Mapa de dimensiones conectadas: costo, plazo, terreno, calidad, HSE, documental e issues en una sola lectura.
                </p>
                <div className="mt-6 grid gap-3 sm:grid-cols-4">
                  <ServiceStat label="Dimensiones" tone="blue" value={serviceCards.length} />
                  <ServiceStat label="Issues vivos" tone={controlData.issues.length > 0 ? "amber" : "green"} value={controlData.issues.length} />
                  <ServiceStat label="Documentos" tone={metrics.pendingDocuments > 0 ? "amber" : "green"} value={metrics.pendingDocuments} />
                  <ServiceStat label="Avance real" tone="green" value={serviceHubContext.actualProgress} />
                </div>
              </div>
              <div className="rounded-lg border border-slate-300 bg-white/80 p-4 shadow-inner">
                <div className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">
                  Salud de modulos
                </div>
                <div className="mt-4 space-y-3">
                  {coreServices.map((service) => {
                    const heat = getServiceHeat(service, serviceHubContext);

                    return (
                      <div className="flex items-center justify-between gap-3" key={service.id}>
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className={
                              heat === "Crítico"
                                ? "h-3 w-3 rounded-full bg-red-500 shadow-[0_0_0_6px_rgba(239,68,68,0.12)]"
                                : heat === "Atención"
                                  ? "h-3 w-3 rounded-full bg-amber-500 shadow-[0_0_0_6px_rgba(245,158,11,0.14)]"
                                  : "h-3 w-3 rounded-full bg-emerald-500 shadow-[0_0_0_6px_rgba(34,197,94,0.14)]"
                            }
                          />
                          <span className="truncate text-sm font-bold text-slate-800">
                            {service.discipline}
                          </span>
                        </div>
                        <Badge tone={heatTone(heat)}>{heat}</Badge>
                      </div>
                    );
                  })}
                  {coreServices.length === 0 ? (
                    <div className="rounded-md border border-dashed border-slate-300 bg-slate-50 p-4 text-sm font-medium text-slate-600">
                      Sin dimensiones core configuradas.
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          </section>

          <Card className="overflow-hidden border-slate-300 bg-[linear-gradient(180deg,#ffffff_0%,#f8fafc_100%)] shadow-[0_18px_54px_rgba(15,23,42,0.1)]">
            <CardHeader className="border-b border-slate-200 bg-white/70">
              <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
                <div>
                  <CardTitle>Dimensiones de Control</CardTitle>
                  <CardDescription>
                    Costo, plazo, terreno, calidad, HSE, documental, productividad y permisos como sistema conectado.
                  </CardDescription>
                </div>
                {canManageServices && hasServices ? (
                  <Button asChild variant="outline">
                    <Link href={`/projects/${project.id}?mode=services`}>
                      <Settings className="h-4 w-4" />
                      Editar dimensiones
                    </Link>
                  </Button>
                ) : null}
              </div>
            </CardHeader>
            <CardContent>
              {hasServices ? (
                <div className="relative space-y-8">
                  <div className="pointer-events-none absolute left-6 top-4 hidden h-[calc(100%-2rem)] w-px bg-gradient-to-b from-blue-200 via-slate-300 to-transparent lg:block" />
                  {coreServices.length > 0 ? (
                    <section>
                      <div className="mb-4 flex flex-col justify-between gap-2 md:flex-row md:items-end">
                        <div>
                          <h3 className="text-lg font-bold text-slate-950">
                            Dimensiones Core
                          </h3>
                          <p className="text-sm font-medium text-slate-600">
                            Costo/plazo, terreno, calidad, HSE y documental como control vivo del proyecto.
                          </p>
                        </div>
                        <Badge tone="blue">{coreServices.length} core</Badge>
                      </div>
                      <div className="grid gap-5 xl:grid-cols-2">
                        {coreServices.map((service) => (
                          <CoreServiceCard
                            context={serviceHubContext}
                            key={service.id}
                            service={service}
                          />
                        ))}
                      </div>
                    </section>
                  ) : null}

                  {complementaryServices.length > 0 ? (
                    <section>
                      <div className="mb-4 flex flex-col justify-between gap-2 md:flex-row md:items-end">
                        <div>
                          <h3 className="text-lg font-bold text-slate-950">
                            Dimensiones Complementarias
                          </h3>
                          <p className="text-sm font-medium text-slate-600">
                            Productividad, permisos y capacidades de soporte conectadas al control.
                          </p>
                        </div>
                        <Badge tone="slate">{complementaryServices.length} dimensiones</Badge>
                      </div>
                      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {complementaryServices.map((service) => (
                          <CompactServiceCard
                            context={serviceHubContext}
                            key={service.id}
                            service={service}
                          />
                        ))}
                      </div>
                    </section>
                  ) : null}
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500">
                    <Settings className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-slate-950">
                    Dimensiones de control sin configurar
                  </h3>
                  <p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground">
                    Configura UDS como dimensiones de control para activar la lectura operacional del proyecto.
                  </p>
                  {canManageServices ? (
                    <Button asChild className="mt-5">
                      <Link href={`/projects/${project.id}?mode=services`}>
                        Configurar dimensiones de control
                      </Link>
                    </Button>
                  ) : null}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="overflow-hidden border-slate-300 bg-white/95 shadow-[0_18px_54px_rgba(15,23,42,0.1)]">
            <CardHeader className="border-b border-slate-200 bg-[linear-gradient(180deg,#ffffff_0%,#f8fafc_100%)]">
              <CardTitle>Operational Timeline</CardTitle>
              <CardDescription>
                Ultimas actividades, desviaciones, QC, inspecciones y cortes del proyecto.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {serviceHubContext.timeline.length > 0 ? (
                <div className="relative space-y-4 pl-5">
                  <div className="absolute left-[9px] top-2 h-[calc(100%-1rem)] w-px bg-gradient-to-b from-blue-200 via-slate-300 to-transparent" />
                  {serviceHubContext.timeline.map((activity, index) => (
                    <div
                      className="relative rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm shadow-sm"
                      key={`${activity.label}-${index}`}
                    >
                      <span
                        className={
                          activity.tone === "red"
                            ? "absolute -left-[21px] top-5 h-3 w-3 rounded-full bg-red-500 shadow-[0_0_0_6px_rgba(239,68,68,0.12)]"
                            : activity.tone === "amber"
                              ? "absolute -left-[21px] top-5 h-3 w-3 rounded-full bg-amber-500 shadow-[0_0_0_6px_rgba(245,158,11,0.14)]"
                              : activity.tone === "green"
                                ? "absolute -left-[21px] top-5 h-3 w-3 rounded-full bg-emerald-500 shadow-[0_0_0_6px_rgba(34,197,94,0.14)]"
                                : activity.tone === "blue"
                                  ? "absolute -left-[21px] top-5 h-3 w-3 rounded-full bg-blue-800 shadow-[0_0_0_6px_rgba(30,64,175,0.14)]"
                                  : "absolute -left-[21px] top-5 h-3 w-3 rounded-full bg-slate-400 shadow-[0_0_0_6px_rgba(100,116,139,0.12)]"
                        }
                      />
                      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-start">
                        <div className="flex items-start gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-blue-50 text-blue-700">
                            <Activity className="h-4 w-4" />
                          </div>
                          <div>
                            <div className="font-semibold text-slate-950">
                              {activity.label}
                            </div>
                            <div className="text-muted-foreground">{activity.detail}</div>
                          </div>
                        </div>
                        <div className="text-xs font-medium text-muted-foreground">
                          {activity.date}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-md border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-muted-foreground">
                  No hay señales operacionales recientes para este proyecto.
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
