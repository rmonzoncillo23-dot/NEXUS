import Link from "next/link";
import {
  BarChart3,
  ClipboardCheck,
  FileClock,
  Gauge,
  HardHat,
  MapPin,
  Plus,
  Settings,
  ShieldAlert,
  TrendingUp,
} from "lucide-react";
import { EmptySCurveState, SCurveChart } from "@/components/demo/s-curve-chart";
import { ProjectOsmMap } from "@/components/portfolio/project-osm-map";
import { PortfolioMiniSCurve } from "@/components/portfolio/portfolio-mini-s-curve";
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
  type DemoPortfolioProject,
} from "@/lib/demo/portfolio-demo-data";
import { getProjectSCurveData, type ProjectSCurveMetrics, type ProjectSCurvePoint } from "@/lib/project-controls/s-curve";
import type { ProjectHealthScore } from "@/lib/project-controls/health";
import { getVisibleProjects, type VisibleProject } from "@/lib/projects/visible-projects";
import { createClient } from "@/lib/supabase/server";
import type { ProjectService } from "@/types/database";

type PageProps = {
  searchParams?: Promise<{ project?: string; tab?: string }>;
};

type PortfolioSCurveData = {
  activitiesCount: number;
  curve: ProjectSCurvePoint[];
  hasWbs: boolean;
  health: ProjectHealthScore;
  metrics: ProjectSCurveMetrics;
};

type PortfolioRole = "admin_owner" | "operational" | "reader";

type PortfolioTab = {
  description: string;
  href?: string;
  icon: React.ComponentType<{ className?: string }>;
  id: string;
  label: string;
  required: "base" | "ito" | "quality" | "hsse" | "documental" | "productivity" | "permits" | "config";
  writeAction?: string;
};

function statusLabel(status?: string | null) {
  if (!status) return "Sin estado";
  return status.replaceAll("_", " ");
}

function healthTone(health: "Saludable" | "Atencion" | "Critico") {
  if (health === "Critico") return "red";
  if (health === "Atencion") return "amber";
  return "green";
}

function formatIndex(value?: number | null) {
  return value === null || value === undefined ? "S/I" : value.toFixed(2);
}

function formatPercent(value?: number | null) {
  return value === null || value === undefined ? "Sin WBS" : `${value.toFixed(0)}%`;
}

function normalizeText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function serviceTokens(services: ProjectService[]) {
  return services.map((service) =>
    normalizeText(
      [
        service.service_key,
        service.service_name,
        service.uds_group,
        service.discipline_name,
        ...(service.disciplines ?? []),
      ]
        .filter(Boolean)
        .join(" "),
    ),
  );
}

function hasService(tokens: string[], patterns: string[]) {
  return tokens.some((token) => patterns.some((pattern) => token.includes(pattern)));
}

function buildTabs(projectId: string, services: ProjectService[], role: PortfolioRole): PortfolioTab[] {
  const tokens = serviceTokens(services);
  const canConfigure = role === "admin_owner";
  const tabCandidates: PortfolioTab[] = [
    {
      description: "Salud, curva, avance, forecast, issues y lectura ejecutiva.",
      icon: BarChart3,
      id: "resumen",
      label: "Resumen",
      required: "base",
    },
    {
      description: "Linea base, Gantt, importacion WBS y carga de avance operacional.",
      href: `/carga-avance?project=${projectId}`,
      icon: TrendingUp,
      id: "wbs",
      label: "WBS / Gantt",
      required: "base",
      writeAction: "Cargar avance",
    },
    {
      description: "SPI, CPI, HH, forecast y control semanal de costo/plazo.",
      href: `/projects/${projectId}/control`,
      icon: Gauge,
      id: "costo-plazo",
      label: "Costo y Plazo",
      required: "base",
      writeAction: "Cargar HH",
    },
    {
      description: "Inspecciones, desviaciones, terreno e ITO por frentes.",
      href: `/projects/${projectId}/services/ito`,
      icon: HardHat,
      id: "ito",
      label: "Terreno / ITO",
      required: "ito",
      writeAction: "Cargar inspeccion",
    },
    {
      description: "QC, protocolos, punch, PNC/NC y evidencias de calidad.",
      href: `/projects/${projectId}/services/ito?tab=quality`,
      icon: ClipboardCheck,
      id: "calidad",
      label: "Calidad",
      required: "quality",
      writeAction: "Cargar QC",
    },
    {
      description: "Incidentes, observaciones, riesgos y permisos criticos HSS+E.",
      icon: ShieldAlert,
      id: "hsse",
      label: "HSS+E",
      required: "hsse",
    },
    {
      description: "Documentos pendientes, aprobaciones, revisiones y flujos criticos.",
      icon: FileClock,
      id: "documental",
      label: "Control Documental",
      required: "documental",
    },
    {
      description: "HH plan/reales, rendimiento, productividad y variaciones.",
      href: `/projects/${projectId}/control?tab=hours`,
      icon: Gauge,
      id: "productividad",
      label: "Productividad",
      required: "productivity",
      writeAction: "Cargar HH",
    },
    {
      description: "Permisos operacionales, vencimientos, criticidad y bloqueo.",
      icon: MapPin,
      id: "permisos",
      label: "Permisos",
      required: "permits",
    },
    {
      description: "Datos base, UDS, usuarios, ubicacion, owner y estado del proyecto.",
      href: `/projects/${projectId}`,
      icon: Settings,
      id: "configuracion",
      label: "Configuracion",
      required: "config",
      writeAction: "Configurar",
    },
  ];

  return tabCandidates.filter((tab) => {
    if (tab.required === "base") return true;
    if (tab.required === "config") return canConfigure;
    if (tab.required === "ito") return hasService(tokens, ["ito"]);
    if (tab.required === "quality") return hasService(tokens, ["calidad", "quality"]);
    if (tab.required === "hsse") return hasService(tokens, ["hss", "hse", "seguridad"]);
    if (tab.required === "documental") return hasService(tokens, ["documental", "document"]);
    if (tab.required === "productivity") return hasService(tokens, ["productividad", "productivity"]);
    if (tab.required === "permits") return hasService(tokens, ["permiso", "permit"]);
    return false;
  });
}

function roleLabel(role: PortfolioRole) {
  if (role === "admin_owner") return "ADMIN / OWNER";
  if (role === "operational") return "USUARIO OPERACIONAL";
  return "LECTURA / CLIENTE";
}

function canWrite(role: PortfolioRole) {
  return role === "admin_owner" || role === "operational";
}

function ProjectCard({
  isSelected,
  project,
  sCurve,
}: {
  isSelected: boolean;
  project: VisibleProject;
  sCurve?: PortfolioSCurveData;
}) {
  const hasWbs = Boolean(sCurve?.hasWbs);

  return (
    <Link
      className={`block rounded-lg border p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-blue-300 ${
        isSelected ? "border-blue-700 bg-blue-50" : "border-slate-300 bg-white"
      }`}
      href={`/portfolio?project=${project.id}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={project.status === "active" ? "green" : "slate"}>{statusLabel(project.status)}</Badge>
            <Badge tone={hasWbs ? "green" : "amber"}>{hasWbs ? "WBS cargada" : "Sin WBS"}</Badge>
          </div>
          <div className="mt-2 truncate text-lg font-bold text-slate-950">{project.name}</div>
          <div className="mt-1 truncate text-xs font-semibold text-slate-500">{project.code} · {project.client_name ?? "Mandante sin registrar"}</div>
        </div>
        {hasWbs && sCurve ? (
          <Badge tone={sCurve.health.health === "Critico" ? "red" : sCurve.health.health === "Atencion" ? "amber" : "green"}>
            {sCurve.health.score}/100
          </Badge>
        ) : null}
      </div>
      <div className="mt-4">
        {hasWbs && sCurve ? <PortfolioMiniSCurve data={sCurve.curve} /> : <EmptySCurveState compact />}
      </div>
      <div className="mt-4 grid grid-cols-4 gap-2 text-xs">
        <div><strong>SPI</strong><br />{formatIndex(sCurve?.metrics.spi)}</div>
        <div><strong>CPI</strong><br />{formatIndex(sCurve?.metrics.cpi)}</div>
        <div><strong>Forecast</strong><br />{formatPercent(sCurve?.metrics.forecast)}</div>
        <div><strong>Avance</strong><br />{formatPercent(sCurve?.metrics.actualProgress)}</div>
      </div>
    </Link>
  );
}

function DemoProjectCard({ isSelected, project }: { isSelected: boolean; project: DemoPortfolioProject }) {
  return (
    <Link
      className={`block rounded-lg border p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-blue-300 ${
        isSelected ? "border-blue-700 bg-blue-50" : "border-slate-300 bg-white"
      }`}
      href={`/portfolio?project=${project.id}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Badge tone={healthTone(project.health)}>{project.health}</Badge>
          <div className="mt-2 truncate text-lg font-bold text-slate-950">{project.name}</div>
          <div className="mt-1 truncate text-xs font-semibold text-slate-500">{project.client}</div>
        </div>
        <Badge tone="blue">DEMO</Badge>
      </div>
      <div className="mt-4">
        <SCurveChart project={project} variant="mini" />
      </div>
      <div className="mt-4 grid grid-cols-4 gap-2 text-xs">
        <div><strong>SPI</strong><br />{project.spi.toFixed(2)}</div>
        <div><strong>CPI</strong><br />{project.cpi.toFixed(2)}</div>
        <div><strong>Forecast</strong><br />{project.curve.at(-1)?.forecast ?? project.actualProgress}%</div>
        <div><strong>Issues</strong><br />{project.openIssues}</div>
      </div>
    </Link>
  );
}

function ProjectPanel({
  activeTab,
  project,
  role,
  sCurve,
  services,
}: {
  activeTab: string;
  project: VisibleProject;
  role: PortfolioRole;
  sCurve?: PortfolioSCurveData;
  services: ProjectService[];
}) {
  const tabs = buildTabs(project.id, services, role);
  const selectedTab = tabs.find((tab) => tab.id === activeTab) ?? tabs[0];
  const canEdit = canWrite(role);
  const SelectedIcon = selectedTab.icon;

  return (
    <Card className="nexus-control-card overflow-hidden">
      <CardHeader className="border-b border-slate-200 bg-[linear-gradient(135deg,#ffffff_0%,#f8fafc_52%,#dbeafe_100%)]">
        <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="blue">{roleLabel(role)}</Badge>
              <Badge tone={sCurve?.hasWbs ? "green" : "amber"}>{sCurve?.hasWbs ? "WBS operativa" : "WBS pendiente"}</Badge>
            </div>
            <CardTitle className="mt-3 text-3xl">{project.name}</CardTitle>
            <CardDescription>{project.client_name ?? "Mandante sin registrar"} · {project.code}</CardDescription>
          </div>
          {role === "admin_owner" ? (
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline"><Link href={`/projects/${project.id}/edit`}>Editar datos base</Link></Button>
              <Button asChild><Link href={`/projects/${project.id}`}>Configurar proyecto</Link></Button>
            </div>
          ) : null}
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {tabs.map((tab) => (
            <Link
              className={`whitespace-nowrap rounded-md border px-3 py-2 text-xs font-bold uppercase tracking-[0.08em] transition ${
                selectedTab.id === tab.id
                  ? "border-blue-800 bg-blue-800 text-white"
                  : "border-slate-300 bg-white text-slate-700 hover:border-blue-300 hover:bg-blue-50"
              }`}
              href={`/portfolio?project=${project.id}&tab=${tab.id}`}
              key={tab.id}
            >
              {tab.label}
            </Link>
          ))}
        </div>

        <section className="grid gap-5 xl:grid-cols-[1fr_330px]">
          <div className="rounded-lg border border-slate-300 bg-white p-5 shadow-sm">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-md border border-blue-200 bg-blue-50 text-blue-800">
                <SelectedIcon className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-2xl font-bold text-slate-950">{selectedTab.label}</h3>
                <p className="mt-2 text-sm font-semibold leading-6 text-slate-600">{selectedTab.description}</p>
              </div>
            </div>
            <div className="mt-5 grid gap-3 md:grid-cols-4">
              {[
                ["Salud", sCurve?.health.health ?? "Sin WBS"],
                ["SPI", formatIndex(sCurve?.metrics.spi)],
                ["CPI", formatIndex(sCurve?.metrics.cpi)],
                ["Forecast", formatPercent(sCurve?.metrics.forecast)],
              ].map(([label, value]) => (
                <div className="rounded-md border border-slate-200 bg-slate-50 p-3" key={label}>
                  <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">{label}</div>
                  <div className="mt-1 truncate text-lg font-bold text-slate-950">{value}</div>
                </div>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              {selectedTab.href ? (
                <Button asChild variant={canEdit ? "default" : "outline"}>
                  <Link href={selectedTab.href}>{canEdit ? selectedTab.writeAction ?? "Abrir modulo" : "Ver modulo"}</Link>
                </Button>
              ) : null}
              {!canEdit ? <Badge tone="slate">Solo lectura</Badge> : null}
            </div>
            <div className="mt-4 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold leading-5 text-amber-800">
              TODO permisos granulares: cuando existan permisos por dimension, reemplazar esta regla por permisos especificos de ITO, Calidad, HH, Avance, Documental, HSS+E y Permisos.
            </div>
          </div>
          <aside className="rounded-lg border border-slate-900 bg-slate-950 p-5 text-white">
            <div className="text-xs font-bold uppercase tracking-[0.08em] text-blue-200">Permisos efectivos</div>
            <div className="mt-4 space-y-3 text-sm font-semibold text-slate-300">
              <div>Crear proyecto: {role === "admin_owner" ? "Si" : "No"}</div>
              <div>Cargar avance/HH: {canEdit ? "Segun dimension asignada" : "No"}</div>
              <div>Configurar base: {role === "admin_owner" ? "Si" : "No"}</div>
              <div>Ver reportes: Si</div>
            </div>
          </aside>
        </section>
      </CardContent>
    </Card>
  );
}

export default async function PortfolioPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const activeCompanyId = await getActiveCompanyId();
  const { isPortfolioAdmin, memberships, projects, userId } = await getVisibleProjects(activeCompanyId);
  const supabase = await createClient();
  const demoProjects = DEMO_MODE ? demoPortfolioProjects : [];
  const selectedRealProject = projects.find((project) => project.id === params?.project) ?? projects[0] ?? null;
  const selectedDemoProject = !selectedRealProject ? demoProjects.find((project) => project.id === params?.project) ?? null : null;
  const selectedProjectId = selectedRealProject?.id ?? selectedDemoProject?.id ?? "";
  const projectSCurves = activeCompanyId
    ? await Promise.all(
        projects.map(async (project) => {
          const sCurve = await getProjectSCurveData({ companyId: activeCompanyId, projectId: project.id, supabase });
          return [project.id, sCurve] as const;
        }),
      )
    : [];
  const projectSCurveMap = new Map(projectSCurves);
  const { data: selectedServices } =
    activeCompanyId && selectedRealProject
      ? await supabase
          .from("project_services")
          .select("id,company_id,project_id,service_key,service_name,uds_group,discipline_name,status,disciplines")
          .eq("company_id", activeCompanyId)
          .eq("project_id", selectedRealProject.id)
          .eq("status", "active")
      : { data: [] };
  const assignedProjectIds = new Set(memberships.filter((membership) => membership.user_id === userId).map((membership) => membership.project_id));
  const selectedRole: PortfolioRole =
    selectedRealProject && (isPortfolioAdmin || selectedRealProject.created_by === userId)
      ? "admin_owner"
      : selectedRealProject && assignedProjectIds.has(selectedRealProject.id)
        ? "operational"
        : "reader";
  const activeProjects = projects.filter((project) => project.status === "active").length;
  const criticalProjects = [...projectSCurveMap.values()].filter((sCurve) => sCurve.health.health === "Critico").length;

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <section className="nexus-hero-tower rounded-lg border border-slate-300/90 bg-[linear-gradient(135deg,#ffffff_0%,#f8fafc_42%,#dbeafe_100%)] p-7 shadow-[0_1px_2px_rgba(15,23,42,0.07),0_26px_68px_rgba(15,23,42,0.13)]">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.08em] text-blue-800">Portfolio</p>
            <h1 className="mt-2 text-3xl font-bold tracking-normal text-slate-950 md:text-5xl">Centro unico de proyectos</h1>
            <p className="mt-3 max-w-3xl text-sm font-medium text-slate-600">
              Ver, seleccionar, configurar y controlar proyectos desde una sola consola PMO.
            </p>
          </div>
          {isPortfolioAdmin ? (
            <Button asChild>
              <Link href="/projects/new"><Plus className="h-4 w-4" /> Crear proyecto</Link>
            </Button>
          ) : null}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-4">
        <Card className="nexus-control-card"><CardHeader><CardDescription>Proyectos visibles</CardDescription><CardTitle className="text-4xl">{projects.length + demoProjects.length}</CardTitle></CardHeader></Card>
        <Card className="nexus-control-card"><CardHeader><CardDescription>Activos</CardDescription><CardTitle className="text-4xl">{activeProjects}</CardTitle></CardHeader></Card>
        <Card className="nexus-control-card"><CardHeader><CardDescription>Criticos</CardDescription><CardTitle className="text-4xl">{criticalProjects}</CardTitle></CardHeader></Card>
        <Card className="nexus-control-card"><CardHeader><CardDescription>Rol actual</CardDescription><CardTitle className="text-xl">{roleLabel(selectedRole)}</CardTitle></CardHeader></Card>
      </section>

      <Card className="nexus-control-card overflow-hidden">
        <CardHeader className="border-b border-slate-200 bg-[linear-gradient(135deg,#ffffff_0%,#f8fafc_50%,#dbeafe_100%)]">
          <CardTitle>Mapa de proyectos</CardTitle>
          <CardDescription>Selecciona un marcador para abrir su panel interno en Portfolio.</CardDescription>
        </CardHeader>
        <CardContent>
          <ProjectOsmMap demoProjects={demoProjects} projects={projects} />
        </CardContent>
      </Card>

      <section className="grid gap-6 xl:grid-cols-[420px_1fr]">
        <Card className="nexus-control-card">
          <CardHeader>
            <CardTitle>Vista general de proyectos</CardTitle>
            <CardDescription>Mini Curva S, salud, SPI/CPI, forecast, issues, WBS y avance.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {projects.map((project) => (
              <ProjectCard
                isSelected={selectedProjectId === project.id}
                key={project.id}
                project={project}
                sCurve={projectSCurveMap.get(project.id)}
              />
            ))}
            {demoProjects.map((project) => (
              <DemoProjectCard isSelected={selectedProjectId === project.id} key={project.id} project={project} />
            ))}
          </CardContent>
        </Card>

        {selectedRealProject ? (
          <ProjectPanel
            activeTab={params?.tab ?? "resumen"}
            project={selectedRealProject}
            role={selectedRole}
            sCurve={projectSCurveMap.get(selectedRealProject.id)}
            services={(selectedServices ?? []) as ProjectService[]}
          />
        ) : selectedDemoProject ? (
          <Card className="nexus-control-card">
            <CardHeader>
              <Badge tone="blue">DEMO</Badge>
              <CardTitle className="mt-3">{selectedDemoProject.name}</CardTitle>
              <CardDescription>{selectedDemoProject.client}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <SCurveChart project={selectedDemoProject} />
              <div className="grid gap-3 md:grid-cols-4">
                <Badge tone={healthTone(selectedDemoProject.health)}>{selectedDemoProject.health}</Badge>
                <div className="font-bold">SPI {selectedDemoProject.spi.toFixed(2)}</div>
                <div className="font-bold">CPI {selectedDemoProject.cpi.toFixed(2)}</div>
                <div className="font-bold">Issues {selectedDemoProject.openIssues}</div>
              </div>
            </CardContent>
          </Card>
        ) : null}
      </section>
    </div>
  );
}
