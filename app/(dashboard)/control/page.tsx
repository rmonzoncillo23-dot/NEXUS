import Link from "next/link";
import {
  Activity,
  ClipboardCheck,
  Database,
  FileClock,
  Gauge,
  HardHat,
  ListChecks,
  Plus,
  ShieldAlert,
  TrendingUp,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getActiveCompanyId } from "@/lib/companies/active-company";
import {
  DEMO_MODE,
  demoPortfolioProjects,
  type DemoHealth,
} from "@/lib/demo/portfolio-demo-data";
import { getVisibleProjects, type VisibleProject } from "@/lib/projects/visible-projects";

type ControlProject = {
  client: string;
  cpi: number | null;
  health: DemoHealth;
  href: string;
  id: string;
  issues: number;
  name: string;
  progress: number | null;
  spi: number | null;
  status: string;
  type: "real" | "demo";
  vac: number | null;
};

type ControlPageProps = {
  searchParams?: Promise<{ project?: string }>;
};

function formatIndex(value: number | null) {
  return value === null ? "S/I" : value.toFixed(2);
}

function formatMoney(value: number | null) {
  if (value === null) return "S/I";

  return new Intl.NumberFormat("es-CL", {
    currency: "USD",
    maximumFractionDigits: 0,
    notation: "compact",
    style: "currency",
  }).format(value);
}

function healthLabel(health: DemoHealth) {
  if (health === "Atencion") return "Atención";
  if (health === "Critico") return "Crítico";
  return "Saludable";
}

function healthTone(health: DemoHealth) {
  if (health === "Critico") return "red";
  if (health === "Atencion") return "amber";
  return "green";
}

function projectStatusLabel(status: string) {
  return status.replaceAll("_", " ");
}

function buildProjects(realProjects: VisibleProject[], includeDemo: boolean): ControlProject[] {
  const realItems = realProjects.map((project) => ({
    client: project.client_name ?? "Mandante sin registrar",
    cpi: null,
    health: "Saludable" as const,
    href: `/projects/${project.id}/control-tower`,
    id: project.id,
    issues: 0,
    name: project.name,
    progress: null,
    spi: null,
    status: project.status ?? "Sin estado",
    type: "real" as const,
    vac: null,
  }));
  const demoItems = includeDemo
    ? demoPortfolioProjects.map((project) => ({
        client: project.client,
        cpi: project.cpi,
        health: project.health,
        href: `/projects/${project.id}/control-tower`,
        id: project.id,
        issues: project.openIssues,
        name: project.name,
        progress: project.actualProgress,
        spi: project.spi,
        status: project.status,
        type: "demo" as const,
        vac: project.vac,
      }))
    : [];

  return [...realItems, ...demoItems];
}

function DimensionRow({
  actionHref,
  icon: Icon,
  indicators,
  lastActivity,
  name,
  status,
}: {
  actionHref: string;
  icon: React.ComponentType<{ className?: string }>;
  indicators: string;
  lastActivity: string;
  name: string;
  status: DemoHealth | "Operativo" | "Sin datos";
}) {
  const tone = status === "Critico" ? "red" : status === "Atencion" ? "amber" : status === "Sin datos" ? "slate" : "green";

  return (
    <div className="grid gap-3 border-b border-slate-200 px-4 py-4 last:border-b-0 lg:grid-cols-[220px_1fr_180px_110px] lg:items-center">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-md border border-blue-200 bg-blue-50 text-blue-800">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <div className="font-bold text-slate-950">{name}</div>
          <Badge tone={tone}>{status}</Badge>
        </div>
      </div>
      <div>
        <div className="text-sm font-semibold text-slate-950">{indicators}</div>
        <div className="mt-1 text-xs font-medium text-slate-500">{lastActivity}</div>
      </div>
      <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
        Fuente operacional
      </div>
      <Button asChild size="sm">
        <Link href={actionHref}>Ingresar</Link>
      </Button>
    </div>
  );
}

export default async function ControlIndexPage({ searchParams }: ControlPageProps) {
  const params = await searchParams;
  const activeCompanyId = await getActiveCompanyId();
  const { projects: realProjects } = await getVisibleProjects(activeCompanyId);
  const projects = buildProjects(realProjects, DEMO_MODE);
  const selectedProject =
    projects.find((project) => project.id === params?.project) ?? projects[0] ?? null;

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <section className="overflow-hidden rounded-lg border border-slate-300/90 bg-[radial-gradient(circle_at_20%_0%,rgba(30,64,175,0.22),transparent_24rem),linear-gradient(135deg,#ffffff_0%,#f8fafc_46%,#dbeafe_100%)] p-7 shadow-[0_28px_80px_rgba(15,23,42,0.14)]">
        <p className="text-xs font-bold uppercase tracking-[0.08em] text-blue-800">
          Torre de Control Operacional
        </p>
        <h1 className="mt-2 text-4xl font-bold tracking-normal text-slate-950 md:text-6xl">
          Torre de Control Operacional
        </h1>
        <p className="mt-3 max-w-3xl text-sm font-semibold leading-6 text-slate-600">
          Seleccione un proyecto para operar sus dimensiones de control.
        </p>
      </section>

      <section className="grid gap-6 xl:grid-cols-[380px_1fr]">
        <Card className="nexus-control-card overflow-hidden">
          <CardHeader className="border-b border-slate-200 bg-slate-950 text-white">
            <CardTitle className="text-white">Command center</CardTitle>
            <CardDescription className="text-slate-300">
              Proyectos visibles para operación.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {projects.map((project) => {
              const isSelected = selectedProject?.id === project.id;

              return (
                <Link
                  className={`block border-b border-slate-200 px-4 py-4 transition-colors last:border-b-0 ${
                    isSelected ? "bg-blue-50" : "bg-white hover:bg-slate-50"
                  }`}
                  href={`/control?project=${project.id}`}
                  key={project.id}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-slate-950">{project.name}</div>
                      <div className="mt-1 truncate text-xs font-semibold text-slate-500">{project.client}</div>
                    </div>
                    <Badge tone={healthTone(project.health)}>{healthLabel(project.health)}</Badge>
                  </div>
                  <div className="mt-3 grid grid-cols-4 gap-2 text-xs">
                    <div>
                      <div className="font-bold text-slate-950">{formatIndex(project.spi)}</div>
                      <div className="font-semibold text-slate-500">SPI</div>
                    </div>
                    <div>
                      <div className="font-bold text-slate-950">{formatIndex(project.cpi)}</div>
                      <div className="font-semibold text-slate-500">CPI</div>
                    </div>
                    <div>
                      <div className="font-bold text-slate-950">{project.issues}</div>
                      <div className="font-semibold text-slate-500">Issues</div>
                    </div>
                    <div>
                      <div className="truncate font-bold text-slate-950">{projectStatusLabel(project.status)}</div>
                      <div className="font-semibold text-slate-500">Estado</div>
                    </div>
                  </div>
                </Link>
              );
            })}
            {projects.length === 0 ? (
              <div className="p-8 text-center text-sm font-medium text-slate-600">
                No hay proyectos visibles para operar.
              </div>
            ) : null}
          </CardContent>
        </Card>

        {selectedProject ? (
          <div className="flex flex-col gap-6">
            <Card className="nexus-control-card overflow-hidden">
              <CardHeader className="border-b border-slate-200 bg-[linear-gradient(135deg,#ffffff_0%,#f8fafc_55%,#dbeafe_100%)]">
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={healthTone(selectedProject.health)}>{healthLabel(selectedProject.health)}</Badge>
                      {selectedProject.type === "demo" ? <Badge tone="blue">Demo data</Badge> : <Badge tone="slate">Real</Badge>}
                    </div>
                    <CardTitle className="mt-3 text-3xl">{selectedProject.name}</CardTitle>
                    <CardDescription className="mt-1">{selectedProject.client}</CardDescription>
                  </div>
                  <Button asChild variant="outline">
                    <Link href={selectedProject.href}>Vista ejecutiva completa</Link>
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid gap-3 md:grid-cols-5">
                  <div className="rounded-lg border border-slate-300 bg-white p-4 shadow-sm">
                    <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">Salud</div>
                    <div className="mt-2 text-2xl font-bold text-slate-950">{healthLabel(selectedProject.health)}</div>
                  </div>
                  <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
                    <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-blue-800">SPI / CPI</div>
                    <div className="mt-2 text-2xl font-bold text-slate-950">{formatIndex(selectedProject.spi)} / {formatIndex(selectedProject.cpi)}</div>
                  </div>
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
                    <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-emerald-700">Avance real</div>
                    <div className="mt-2 text-2xl font-bold text-slate-950">{selectedProject.progress ?? "S/I"}%</div>
                  </div>
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
                    <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-amber-700">VAC</div>
                    <div className="mt-2 text-2xl font-bold text-slate-950">{formatMoney(selectedProject.vac)}</div>
                  </div>
                  <div className="rounded-lg border border-red-200 bg-red-50 p-4">
                    <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-red-700">Issues abiertos</div>
                    <div className="mt-2 text-2xl font-bold text-slate-950">{selectedProject.issues}</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="nexus-control-card overflow-hidden">
              <CardHeader>
                <CardTitle>Dimensiones de control</CardTitle>
                <CardDescription>
                  Módulos operacionales conectados al ciclo de gestión del proyecto.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <DimensionRow actionHref={`/carga-avance?project=${selectedProject.id}`} icon={ListChecks} indicators="Actividades WBS, avance y predecesoras" lastActivity="Ultimo corte operacional disponible" name="Carga de Avance" status="Atencion" />
                <DimensionRow actionHref={`/projects/${selectedProject.id}/control`} icon={TrendingUp} indicators={`SPI ${formatIndex(selectedProject.spi)} · CPI ${formatIndex(selectedProject.cpi)} · VAC ${formatMoney(selectedProject.vac)}`} lastActivity="Corte de control disponible para carga" name="Costo y Plazo" status={selectedProject.health} />
                <DimensionRow actionHref={`/projects/${selectedProject.id}/services/ito`} icon={HardHat} indicators={`Inspecciones ${selectedProject.type === "demo" ? selectedProject.issues : 0} · Desviaciones abiertas`} lastActivity="Última inspección / desviación consolidada" name="Terreno / ITO" status={selectedProject.issues > 10 ? "Atencion" : "Operativo"} />
                <DimensionRow actionHref={`/projects/${selectedProject.id}/services/ito?tab=quality`} icon={ClipboardCheck} indicators="QC, protocolos, PIE, HP/WP, PNC y NC" lastActivity="Registros QC pendientes de revisión" name="Calidad" status={selectedProject.issues > 8 ? "Atencion" : "Operativo"} />
                <DimensionRow actionHref={selectedProject.href} icon={ShieldAlert} indicators="Incidentes, observaciones, permisos críticos y riesgos" lastActivity="Fuente HSS+E preparada para carga operacional" name="HSS+E" status="Sin datos" />
                <DimensionRow actionHref={selectedProject.href} icon={FileClock} indicators="Documentos pendientes, aprobaciones y flujos críticos" lastActivity="Control documental preparado para implementación" name="Control Documental" status="Sin datos" />
                <DimensionRow actionHref={`/projects/${selectedProject.id}/control?tab=hours`} icon={Gauge} indicators="HH planificadas, reales, forecast y rendimiento" lastActivity="Carga HH conectada a Control de Proyecto" name="Productividad" status={selectedProject.type === "demo" ? "Operativo" : "Sin datos"} />
                <DimensionRow actionHref={selectedProject.href} icon={Database} indicators="Permisos operacionales, vencimientos y criticidad" lastActivity="Fuente permisos preparada para carga futura" name="Permisos" status="Sin datos" />
              </CardContent>
            </Card>

            <section className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
              <Card className="nexus-control-card">
                <CardHeader>
                  <CardTitle>Entradas operacionales</CardTitle>
                  <CardDescription>Accesos de carga para alimentar Dashboard y Portfolio.</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-3 sm:grid-cols-2">
                  {[
                    ["Nuevo corte de control", `/carga-avance?project=${selectedProject.id}`],
                    ["Nueva inspección ITO", `/projects/${selectedProject.id}/services/ito?tab=inspections`],
                    ["Nuevo registro QC", `/projects/${selectedProject.id}/services/ito?tab=quality`],
                    ["Nueva desviación", `/projects/${selectedProject.id}/services/ito?tab=deviations`],
                    ["Cargar avance WBS", `/carga-avance?project=${selectedProject.id}`],
                    ["Cargar HH", `/projects/${selectedProject.id}/control?tab=hours`],
                  ].map(([label, href]) => (
                    <Button asChild className="justify-start" key={label} variant="outline">
                      <Link href={href}>
                        <Plus className="h-4 w-4" />
                        {label}
                      </Link>
                    </Button>
                  ))}
                </CardContent>
              </Card>

              <Card className="nexus-control-card">
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <Activity className="h-5 w-5 text-blue-800" />
                    <CardTitle>Actividad reciente</CardTitle>
                  </div>
                  <CardDescription>Timeline operacional del proyecto seleccionado.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {[
                    ["Corte de control actualizado", `SPI ${formatIndex(selectedProject.spi)} · CPI ${formatIndex(selectedProject.cpi)}`],
                    ["Desviación técnica revisada", `${selectedProject.issues} issues abiertos en seguimiento`],
                    ["QC / Protocolos", "Registros pendientes conectados a Calidad"],
                    ["WBS", "Avance y predecesoras preparados para carga"],
                  ].map(([title, detail]) => (
                    <div className="relative border-l border-blue-200 pl-5" key={title}>
                      <span className="absolute -left-1.5 top-1 h-3 w-3 rounded-full bg-blue-800 shadow-[0_0_0_5px_rgba(30,64,175,0.12)]" />
                      <div className="font-bold text-slate-950">{title}</div>
                      <div className="mt-1 text-sm font-medium text-slate-500">{detail}</div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </section>
          </div>
        ) : (
          <Card className="nexus-control-card">
            <CardContent className="p-10 text-center text-sm font-medium text-slate-600">
              No hay proyecto seleccionado.
            </CardContent>
          </Card>
        )}
      </section>
    </div>
  );
}
