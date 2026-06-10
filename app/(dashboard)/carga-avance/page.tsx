import Link from "next/link";
import { ArrowLeft, RefreshCw } from "lucide-react";
import {
  OperationalProgressWorkspace,
  type OperationalProgressRow,
  type OperationalSnapshot,
} from "@/components/operational-progress/operational-progress-workspace";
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
import { Select } from "@/components/ui/select";
import { getActiveCompanyId } from "@/lib/companies/active-company";
import { calculateProjectHealth } from "@/lib/project-controls/health";
import {
  calculateProjectSCurve,
  getProjectSCurveMetrics,
  mapWbsActivityToSCurveActivity,
  type ProjectWbsActivityRecord,
} from "@/lib/project-controls/s-curve";
import { getVisibleProjects } from "@/lib/projects/visible-projects";
import { createClient } from "@/lib/supabase/server";

type PageProps = {
  searchParams?: Promise<{
    cutoff?: string;
    project?: string;
    week?: string;
  }>;
};

type WbsActivityRecord = ProjectWbsActivityRecord & {
  activity_id: string | null;
  activity_name: string | null;
  constraint_type: string | null;
  discipline: string | null;
  id: string;
  operational_comment: string | null;
  operational_restriction: string | null;
  total_float: number | null;
  wbs_code: string | null;
};

type SnapshotRecord = {
  actual_progress: number | null;
  control_week: string;
  cpi: number | null;
  cutoff_date: string;
  health_score: number;
  health_status: string;
  hh_variance: number;
  id: string;
  spi: number | null;
  trend: string;
};

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function isoWeekLabel(dateValue: string) {
  const date = new Date(`${dateValue}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "Semana sin definir";
  const target = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNumber = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - dayNumber);
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((target.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${target.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

function normalizeStatus(status: string | null, progress: number): OperationalProgressRow["status"] {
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

function isStatusCompleted(status: string | null) {
  return String(status ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .includes("complet");
}

function dateFromIso(value: string | null) {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function buildInclusion(row: WbsActivityRecord, cutoffDate: string) {
  const progress = Number(row.physical_progress_percent ?? 0);
  const status = normalizeStatus(row.status, progress);
  const statusIsNotCompleted = !isStatusCompleted(row.status);
  const cutoff = dateFromIso(cutoffDate);
  const plannedStart = dateFromIso(row.planned_start);
  const plannedFinish = dateFromIso(row.planned_finish);
  const upcomingLimit = cutoff ? new Date(cutoff) : null;
  const totalFloat = Number(row.total_float ?? Number.NaN);
  const inclusion: string[] = [];

  if (upcomingLimit) upcomingLimit.setDate(upcomingLimit.getDate() + 14);
  if (statusIsNotCompleted) inclusion.push("no completada");
  if (status === "En curso") inclusion.push("activa");
  if (status === "Critica") inclusion.push("critica");
  if (row.constraint_type || (Number.isFinite(totalFloat) && totalFloat <= 0)) inclusion.push("critica");
  if (Number.isFinite(totalFloat) && totalFloat > 0 && totalFloat <= 5) inclusion.push("float bajo");
  if (status === "Atrasada" || (cutoff && plannedFinish && plannedFinish < cutoff && progress < 100)) inclusion.push("atrasada");
  if (cutoff && upcomingLimit && plannedFinish && plannedFinish >= cutoff && plannedFinish <= upcomingLimit && status !== "Completada") {
    inclusion.push("14 dias");
  }
  if (cutoff && plannedStart && plannedFinish && plannedStart <= cutoff && plannedFinish >= cutoff && progress < 100) {
    inclusion.push("activa");
  }
  if (progress < 100) inclusion.push("avance pendiente");

  return Array.from(new Set(inclusion));
}

function mapRow(row: WbsActivityRecord, cutoffDate: string): OperationalProgressRow | null {
  const inclusion = buildInclusion(row, cutoffDate);

  if (inclusion.length === 0) return null;

  const progress = Number(row.physical_progress_percent ?? 0);

  return {
    activityId: row.activity_id ?? "",
    activityName: row.activity_name ?? "Actividad sin nombre",
    actualFinish: row.actual_finish ?? "",
    actualStart: row.actual_start ?? "",
    comment: row.operational_comment ?? "",
    discipline: row.discipline ?? "Sin disciplina",
    hhActual: Number(row.hh_actual ?? 0),
    hhPlanned: Number(row.hh_planned ?? 0),
    id: row.id,
    inclusion,
    plannedFinish: row.planned_finish ?? "",
    plannedStart: row.planned_start ?? "",
    progress,
    restriction: row.operational_restriction ?? "",
    status: normalizeStatus(row.status, progress),
    wbsCode: row.wbs_code ?? "",
  };
}

function mapSnapshot(row: SnapshotRecord): OperationalSnapshot {
  return {
    actualProgress: row.actual_progress,
    controlWeek: row.control_week,
    cpi: row.cpi,
    cutoffDate: row.cutoff_date,
    healthScore: Number(row.health_score ?? 0),
    healthStatus: row.health_status,
    hhVariance: Number(row.hh_variance ?? 0),
    id: row.id,
    spi: row.spi,
    trend: row.trend,
  };
}

function calculateCurrentComparison(records: WbsActivityRecord[], previous: SnapshotRecord | null) {
  const activities = records.map(mapWbsActivityToSCurveActivity);
  const curve = calculateProjectSCurve(activities);
  const metrics = getProjectSCurveMetrics(activities, curve);
  const hhPlanned = activities.reduce((sum, activity) => sum + activity.hhPlanned, 0);
  const hhActual = activities.reduce((sum, activity) => sum + activity.hhActual, 0);
  const delayedActivities = records.filter((row) => {
    const status = normalizeStatus(row.status, Number(row.physical_progress_percent ?? 0));
    return status === "Atrasada" || status === "Critica";
  }).length;
  const health = calculateProjectHealth({
    actualProgress: metrics.actualProgress,
    cpi: metrics.cpi,
    delayedActivities,
    forecastCompletion: metrics.forecast,
    hhActual,
    hhPlanned,
    plannedProgress: metrics.plannedProgress,
    spi: metrics.spi,
    totalActivities: records.length,
  });
  const hhVariance = hhActual - hhPlanned;

  return {
    actualDelta:
      previous?.actual_progress !== null && previous?.actual_progress !== undefined && metrics.actualProgress !== null
        ? metrics.actualProgress - Number(previous.actual_progress)
        : null,
    healthDelta: previous ? health.score - Number(previous.health_score ?? 0) : null,
    hhVarianceDelta: previous ? hhVariance - Number(previous.hh_variance ?? 0) : null,
    spiDelta:
      previous?.spi !== null && previous?.spi !== undefined && metrics.spi !== null
        ? metrics.spi - Number(previous.spi)
        : null,
  };
}

export default async function OperationalProgressLoadPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const cutoffDate = params?.cutoff || todayIso();
  const controlWeek = params?.week || isoWeekLabel(cutoffDate);
  const companyId = await getActiveCompanyId();
  const { projects } = await getVisibleProjects(companyId);
  const selectedProject = projects.find((project) => project.id === params?.project) ?? projects[0] ?? null;
  const supabase = await createClient();
  let rows: OperationalProgressRow[] = [];
  let history: OperationalSnapshot[] = [];
  let comparison = {
    actualDelta: null as number | null,
    healthDelta: null as number | null,
    hhVarianceDelta: null as number | null,
    spiDelta: null as number | null,
  };

  if (companyId && selectedProject) {
    const { data: wbsRows } = await supabase
      .from("project_wbs_activities")
      .select("id,wbs_code,activity_id,activity_name,discipline,planned_start,planned_finish,baseline_start,baseline_finish,early_start,early_finish,late_start,late_finish,forecast_start,forecast_finish,actual_start,actual_finish,planned_duration_days,physical_progress_percent,hh_planned,hh_actual,status,total_float,constraint_type,operational_comment,operational_restriction")
      .eq("project_id", selectedProject.id)
      .order("planned_finish", { ascending: true });
    const records = (wbsRows ?? []) as WbsActivityRecord[];
    rows = records
      .map((row) => mapRow(row, cutoffDate))
      .filter((row): row is OperationalProgressRow => Boolean(row));

    const { data: snapshots } = await supabase
      .from("project_operational_progress_snapshots")
      .select("id,cutoff_date,control_week,spi,cpi,actual_progress,hh_variance,health_score,health_status,trend")
      .eq("company_id", companyId)
      .eq("project_id", selectedProject.id)
      .order("cutoff_date", { ascending: false })
      .limit(10);
    const snapshotRecords = (snapshots ?? []) as SnapshotRecord[];
    const previousSnapshot =
      snapshotRecords.find((snapshot) => snapshot.cutoff_date < cutoffDate) ?? snapshotRecords[0] ?? null;

    history = snapshotRecords.map(mapSnapshot);
    comparison = calculateCurrentComparison(records, previousSnapshot);
  }

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <section className="overflow-hidden rounded-lg border border-slate-300/90 bg-[linear-gradient(135deg,#ffffff_0%,#f8fafc_48%,#dbeafe_100%)] p-7 shadow-[0_24px_72px_rgba(15,23,42,0.13)]">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="blue">PMO enterprise</Badge>
              <Badge tone="slate">Operacion semanal</Badge>
            </div>
            <h1 className="mt-3 text-4xl font-bold tracking-normal text-slate-950 md:text-5xl">
              Carga de Avance Operacional
            </h1>
            <p className="mt-3 max-w-3xl text-sm font-semibold leading-6 text-slate-600">
              Convierte la WBS estatica en control operacional vivo: avance fisico, HH reales, restricciones, forecast y salud por corte.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link href="/portfolio">
                <ArrowLeft className="h-4 w-4" />
                Portfolio
              </Link>
            </Button>
            {selectedProject ? (
              <Button asChild>
                <Link href={`/portfolio?project=${selectedProject.id}`}>Abrir proyecto</Link>
              </Button>
            ) : null}
          </div>
        </div>
      </section>

      <Card className="nexus-control-card">
        <CardHeader>
          <CardTitle>Parametros del corte</CardTitle>
          <CardDescription>Fecha, semana de control y proyecto operativo.</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4 lg:grid-cols-[1fr_180px_180px_auto] lg:items-end">
            <label className="grid gap-2">
              <span className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">Proyecto</span>
              <Select defaultValue={selectedProject?.id ?? ""} name="project" required>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.code} - {project.name}
                  </option>
                ))}
              </Select>
            </label>
            <label className="grid gap-2">
              <span className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">Fecha corte</span>
              <Input defaultValue={cutoffDate} name="cutoff" type="date" />
            </label>
            <label className="grid gap-2">
              <span className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">Semana control</span>
              <Input defaultValue={controlWeek} name="week" />
            </label>
            <Button type="submit">
              <RefreshCw className="h-4 w-4" />
              Aplicar
            </Button>
          </form>
        </CardContent>
      </Card>

      {selectedProject ? (
        <OperationalProgressWorkspace
          comparison={comparison}
          controlWeek={controlWeek}
          cutoffDate={cutoffDate}
          history={history}
          projectId={selectedProject.id}
          rows={rows}
        />
      ) : (
        <Card className="nexus-control-card">
          <CardContent className="p-10 text-center text-sm font-semibold text-slate-600">
            No hay proyectos visibles para cargar avance.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
