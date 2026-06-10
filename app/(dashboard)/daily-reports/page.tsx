import Link from "next/link";
import { CalendarDays, Plus } from "lucide-react";
import { DailyReportStatusBadge } from "@/components/daily-reports/daily-report-status-badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import {
  DAILY_REPORT_STATUS_OPTIONS,
} from "@/lib/daily-reports/constants";
import { getActiveCompanyId } from "@/lib/companies/active-company";
import { createClient } from "@/lib/supabase/server";
import type { DailyReport, ProjectSummary } from "@/types/database";

type DailyReportsPageProps = {
  searchParams: Promise<{
    projectId?: string;
    reportDate?: string;
    status?: string;
    error?: string;
  }>;
};

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

async function getProjects(companyId?: string) {
  if (!companyId) {
    return [];
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    .select("id,company_id,name,code,status,baseline_budget,currency")
    .eq("company_id", companyId)
    .in("status", ["active", "on_hold"])
    .order("name");

  if (error) {
    return [];
  }

  return data as ProjectSummary[];
}

async function getDailyReports(
  companyId: string | undefined,
  filters: {
    projectId?: string;
    reportDate?: string;
    status?: string;
  },
) {
  if (!companyId) {
    return [];
  }

  const supabase = await createClient();
  let query = supabase
    .from("daily_reports")
    .select(
      "id,company_id,project_id,report_date,shift,discipline,responsible_name,own_personnel,contractor_personnel,total_personnel,equipment,activities,restrictions,weather,temperature,conditions_observations,general_comments,status,created_at,projects(id,name,code)",
    )
    .eq("company_id", companyId)
    .order("report_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (filters.projectId) {
    query = query.eq("project_id", filters.projectId);
  }

  if (filters.reportDate) {
    query = query.eq("report_date", filters.reportDate);
  }

  if (filters.status) {
    query = query.eq("status", filters.status);
  }

  const { data, error } = await query.limit(50);

  if (error) {
    return [];
  }

  return data as unknown as DailyReport[];
}

function getProjectLabel(report: DailyReport) {
  const project = Array.isArray(report.projects)
    ? report.projects[0]
    : report.projects;

  if (!project) {
    return "Proyecto no disponible";
  }

  return `${project.code} - ${project.name}`;
}

export default async function DailyReportsPage({
  searchParams,
}: DailyReportsPageProps) {
  const params = await searchParams;
  const activeCompanyId = await getActiveCompanyId();
  const projects = await getProjects(activeCompanyId);
  const reports = await getDailyReports(activeCompanyId, params);
  const today = todayIsoDate();
  const reportsToday = reports.filter((report) => report.report_date === today);
  const pendingApproval = reports.filter(
    (report) => report.status === "submitted",
  );
  const latestReports = reports.slice(0, 5);

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <section className="rounded-lg border border-slate-300/90 bg-[linear-gradient(135deg,#ffffff_0%,#f8fafc_46%,#dbeafe_100%)] p-7 shadow-[0_1px_2px_rgba(15,23,42,0.07),0_22px_58px_rgba(15,23,42,0.1)]">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">
              Daily Report Engine
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-normal text-slate-950">
              Daily Reports
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              Registra reportes diarios por proyecto, disciplina y fecha.
            </p>
          </div>
          <Button asChild>
            <Link href="/daily-reports/new">
              <Plus className="h-4 w-4" />
              Crear Daily Report
            </Link>
          </Button>
        </div>
      </section>

      {params.error ? (
        <div
          className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          role="alert"
        >
          {params.error}
        </div>
      ) : null}

      <section className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>Reportes generados hoy</CardDescription>
            <CardTitle className="text-4xl">{reportsToday.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Pendientes aprobacion</CardDescription>
            <CardTitle className="text-4xl">{pendingApproval.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Ultimos reportes</CardDescription>
            <CardTitle className="text-4xl">{latestReports.length}</CardTitle>
          </CardHeader>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Filtros</CardTitle>
          <CardDescription>
            Busca reportes por proyecto, fecha y estado.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4 md:grid-cols-[1fr_180px_180px_auto]">
            <Select defaultValue={params.projectId ?? ""} name="projectId">
              <option value="">Todos los proyectos</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.code} - {project.name}
                </option>
              ))}
            </Select>
            <Input defaultValue={params.reportDate ?? ""} name="reportDate" type="date" />
            <Select defaultValue={params.status ?? ""} name="status">
              <option value="">Todos los estados</option>
              {DAILY_REPORT_STATUS_OPTIONS.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </Select>
            <Button type="submit" variant="outline">
              Filtrar
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Listado Daily Reports</CardTitle>
          <CardDescription>Orden descendente por fecha.</CardDescription>
        </CardHeader>
        <CardContent>
          {!activeCompanyId ? (
            <div className="rounded-md border border-dashed p-8 text-center text-sm text-muted-foreground">
              Selecciona o crea una empresa activa para comenzar.
            </div>
          ) : reports.length > 0 ? (
            <div className="grid gap-4">
              {reports.map((report) => (
                <div
                  className="rounded-lg border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.05),0_10px_28px_rgba(15,23,42,0.04)] transition-all hover:border-slate-300 hover:shadow-[0_8px_30px_rgba(15,23,42,0.08)]"
                  key={report.id}
                >
                  <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <DailyReportStatusBadge status={report.status} />
                        <span className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">
                          {report.shift}
                        </span>
                      </div>
                      <h3 className="mt-3 text-lg font-semibold text-slate-950">
                        {getProjectLabel(report)}
                      </h3>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {report.discipline} · Responsable:{" "}
                        {report.responsible_name}
                      </p>
                    </div>
                    <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
                      <div className="flex items-center gap-2 font-medium">
                        <CalendarDays className="h-4 w-4 text-slate-400" />
                        {report.report_date}
                      </div>
                      <div className="mt-1 text-xs text-muted-foreground">
                        Dotacion total: {report.total_personnel}
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 text-sm md:grid-cols-3">
                    <div className="rounded-md bg-slate-50 px-3 py-2">
                      Equipos: {report.equipment.length}
                    </div>
                    <div className="rounded-md bg-slate-50 px-3 py-2">
                      Actividades: {report.activities.length}
                    </div>
                    <div className="rounded-md bg-slate-50 px-3 py-2">
                      Restricciones: {report.restrictions.length}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-md border border-dashed p-8 text-center text-sm text-muted-foreground">
              No hay Daily Reports para los filtros seleccionados.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
