import Link from "next/link";
import { ArrowUpRight, CalendarDays, MapPin, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ProjectStatusBadge } from "@/components/projects/project-status-badge";
import { getActiveCompanyId } from "@/lib/companies/active-company";
import { DEMO_MODE, demoPortfolioProjects } from "@/lib/demo/portfolio-demo-data";
import { normalizeProjectServices } from "@/lib/projects/services";
import { getVisibleProjects } from "@/lib/projects/visible-projects";
import { createClient } from "@/lib/supabase/server";
import type { ProjectService } from "@/types/database";

type ProjectsPageProps = {
  searchParams: Promise<{
    error?: string;
  }>;
};

type Health = "Saludable" | "Atencion" | "Critico";

async function getProjectServices(companyId: string | undefined, projectIds: string[]) {
  if (!companyId || projectIds.length === 0) {
    return new Map<string, ReturnType<typeof normalizeProjectServices>>();
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("project_services")
    .select("id,company_id,project_id,service_key,service_name,uds_group,discipline_name,status,disciplines")
    .eq("company_id", companyId)
    .in("project_id", projectIds)
    .order("uds_group")
    .order("discipline_name");

  if (error) {
    return new Map<string, ReturnType<typeof normalizeProjectServices>>();
  }

  const servicesByProject = new Map<string, ReturnType<typeof normalizeProjectServices>>();

  normalizeProjectServices(data as ProjectService[]).forEach((service) => {
    const services = servicesByProject.get(service.projectId) ?? [];
    services.push(service);
    servicesByProject.set(service.projectId, services);
  });

  return servicesByProject;
}

function HealthBadge({ health }: { health: Health }) {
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

function formatMoney(value: number, currency = "USD") {
  return new Intl.NumberFormat("es-CL", {
    currency,
    maximumFractionDigits: 0,
    notation: "compact",
    style: "currency",
  }).format(value);
}

export default async function ProjectsPage({ searchParams }: ProjectsPageProps) {
  const params = await searchParams;
  const activeCompanyId = await getActiveCompanyId();
  const { projects } = await getVisibleProjects(activeCompanyId);
  const servicesByProject = await getProjectServices(
    activeCompanyId,
    projects.map((project) => project.id),
  );

  const realCards = projects.map((project) => {
    const projectServices = servicesByProject.get(project.id) ?? [];
    const serviceGroups = Array.from(
      new Set(projectServices.map((service) => service.groupUds)),
    );

    return {
      actualProgress: null as number | null,
      budget: Number(project.baseline_budget),
      client: project.client_name ?? "No definido",
      code: project.code,
      cpi: null as number | null,
      currency: project.currency,
      demo: false,
      health: null as Health | null,
      href: `/projects/${project.id}`,
      id: project.id,
      issues: null as number | null,
      location: project.location ?? "Sin ubicacion",
      name: project.name,
      period: `${project.start_date ?? "S/I"} - ${project.end_date ?? "S/I"}`,
      serviceCount: projectServices.length,
      serviceGroups,
      spi: null as number | null,
      status: project.status,
    };
  });
  const demoCards = DEMO_MODE
    ? demoPortfolioProjects.map((project) => ({
        actualProgress: project.actualProgress,
        budget: project.bac,
        client: project.client,
        code: "DEMO",
        cpi: project.cpi,
        currency: "USD",
        demo: true,
        health: project.health,
        href: `/projects/${project.id}`,
        id: project.id,
        issues: project.openIssues,
        location: "Demo portfolio",
        name: project.name,
        period: `Plan ${project.plannedProgress}% / Real ${project.actualProgress}%`,
        serviceCount: 3,
        serviceGroups: ["Control de Proyecto", "Curva S", "EVM"],
        spi: project.spi,
        status: project.status,
      }))
    : [];
  const projectCards = [...realCards, ...demoCards];

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <section className="rounded-lg border border-slate-300/90 bg-[linear-gradient(135deg,#ffffff_0%,#f8fafc_46%,#dbeafe_100%)] p-7 shadow-[0_1px_2px_rgba(15,23,42,0.07),0_22px_58px_rgba(15,23,42,0.1)]">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">
              Gestion de proyectos
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-normal text-slate-950">
              Proyectos
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              Portfolio operacional integrado para proyectos reales y demos controladas.
            </p>
          </div>
          <Button asChild>
            <Link href="/projects/new">
              <Plus className="h-4 w-4" />
              Crear proyecto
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

      <Card>
        <CardHeader>
          <CardTitle>Portfolio operacional</CardTitle>
          <CardDescription>
            Reales primero por empresa activa y permisos; demos despues con badge discreto.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!activeCompanyId && projectCards.length === 0 ? (
            <div className="rounded-md border border-dashed p-8 text-center text-sm text-muted-foreground">
              Selecciona o crea una empresa activa para comenzar.
            </div>
          ) : projectCards.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {projectCards.map((project) => (
                <Link
                  className={`nexus-control-card group rounded-lg border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.05),0_10px_28px_rgba(15,23,42,0.04)] transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_8px_30px_rgba(15,23,42,0.09)] ${
                    project.health === "Critico"
                      ? "nexus-health-critico"
                      : project.health === "Atencion"
                        ? "nexus-health-atencion"
                        : project.health === "Saludable"
                          ? "nexus-health-saludable"
                          : ""
                  }`}
                  href={project.href}
                  key={project.id}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">
                          {project.code}
                        </p>
                        {project.demo ? (
                          <span className="rounded-full border border-blue-300 bg-blue-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-blue-800">
                            Demo data
                          </span>
                        ) : null}
                      </div>
                      <h3 className="mt-2 line-clamp-2 text-lg font-semibold leading-6 text-slate-950">
                        {project.name}
                      </h3>
                    </div>
                    <div className="rounded-md border border-slate-200 bg-slate-50 p-2 text-slate-500 transition-colors group-hover:border-slate-300 group-hover:text-slate-950">
                      <ArrowUpRight className="h-4 w-4" />
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    {project.health ? (
                      <HealthBadge health={project.health} />
                    ) : (
                      <ProjectStatusBadge status={project.status} />
                    )}
                    {project.demo ? (
                      <span className="rounded-full border border-slate-300 bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                        {project.status.replace("_", " ")}
                      </span>
                    ) : null}
                  </div>

                  <div className="mt-5 space-y-3 text-sm text-slate-600">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-slate-400" />
                      <span className="truncate">{project.location}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CalendarDays className="h-4 w-4 text-slate-400" />
                      <span className="truncate">{project.period}</span>
                    </div>
                  </div>

                  <div className="mt-5 border-t border-slate-100 pt-4">
                    <p className="text-xs font-medium text-muted-foreground">Mandante</p>
                    <p className="mt-1 truncate text-sm font-medium text-slate-800">
                      {project.client}
                    </p>
                  </div>

                  <div className="mt-4 rounded-md bg-slate-50 px-3 py-2">
                    <p className="text-xs font-medium text-muted-foreground">Presupuesto base</p>
                    <p className="mt-1 text-sm font-semibold text-slate-950">
                      {formatMoney(project.budget, project.currency)}
                    </p>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 text-sm">
                    <div className="rounded-md bg-slate-50 px-3 py-2">
                      <p className="text-xs font-medium text-muted-foreground">SPI</p>
                      <p className="font-semibold text-slate-950">
                        {project.spi === null ? "S/I" : project.spi.toFixed(2)}
                      </p>
                    </div>
                    <div className="rounded-md bg-slate-50 px-3 py-2">
                      <p className="text-xs font-medium text-muted-foreground">CPI</p>
                      <p className="font-semibold text-slate-950">
                        {project.cpi === null ? "S/I" : project.cpi.toFixed(2)}
                      </p>
                    </div>
                    <div className="rounded-md bg-slate-50 px-3 py-2">
                      <p className="text-xs font-medium text-muted-foreground">Real</p>
                      <p className="font-semibold text-slate-950">
                        {project.actualProgress === null ? "S/I" : `${project.actualProgress}%`}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 border-t border-slate-100 pt-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-xs font-medium text-muted-foreground">
                        Servicios asociados
                      </p>
                      <span className="text-sm font-semibold text-slate-950">
                        {project.serviceCount}
                      </span>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {project.serviceGroups.length > 0 ? (
                        project.serviceGroups.map((group) => (
                          <span
                            className="rounded-full border border-blue-100 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-800"
                            key={group}
                          >
                            {group}
                          </span>
                        ))
                      ) : (
                        <span className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-muted-foreground">
                          Sin servicios
                        </span>
                      )}
                    </div>
                  </div>

                  {project.demo ? (
                    <div className="mt-4 text-xs font-medium text-slate-500">
                      Issues {project.issues} · demo controlado
                    </div>
                  ) : null}
                </Link>
              ))}
            </div>
          ) : (
            <div className="rounded-md border border-dashed p-8 text-center text-sm text-muted-foreground">
              No existen proyectos reales creados o visibles para este usuario en la empresa activa.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
