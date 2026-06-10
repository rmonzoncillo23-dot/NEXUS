import Link from "next/link";
import { ArrowUpRight, BarChart3, ShieldAlert, TrendingUp } from "lucide-react";
import { EmptySCurveState, SCurveChart } from "@/components/demo/s-curve-chart";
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
import { getVisibleProjects, type VisibleProject } from "@/lib/projects/visible-projects";
import { ProjectOsmMap } from "@/components/portfolio/project-osm-map";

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

function statusLabel(status?: string | null) {
  if (!status) return "Sin estado";
  return status.replaceAll("_", " ");
}

function demoHealthLabel(health: "Saludable" | "Atencion" | "Critico") {
  if (health === "Atencion") return "Atención";
  if (health === "Critico") return "Crítico";
  return health;
}

function healthTone(health: "Saludable" | "Atencion" | "Critico") {
  if (health === "Critico") return "red";
  if (health === "Atencion") return "amber";
  return "green";
}

function LiveProjectCard({ project }: { project: VisibleProject }) {
  return (
    <div className="group relative overflow-hidden rounded-lg border border-slate-300 bg-[radial-gradient(circle_at_18%_0%,rgba(30,64,175,0.10),transparent_20rem),linear-gradient(135deg,#ffffff_0%,#f8fafc_58%,#eef6ff_100%)] p-5 shadow-[0_18px_54px_rgba(15,23,42,0.10)] transition-all hover:-translate-y-1 hover:border-blue-300 hover:shadow-[0_28px_76px_rgba(15,23,42,0.16)]">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={project.status === "active" ? "green" : "slate"}>
              {statusLabel(project.status)}
            </Badge>
            <Badge tone="slate">REAL</Badge>
            <span className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">
              {project.code}
            </span>
          </div>
          <h2 className="mt-3 truncate text-2xl font-bold text-slate-950">
            {project.name}
          </h2>
          <p className="mt-1 text-sm font-medium text-slate-600">
            {project.client_name ?? "Mandante sin registrar"}
          </p>
        </div>
        <Button asChild size="sm" variant="outline">
          <Link href={`/projects/${project.id}/control-tower`}>
            Abrir Torre de Control
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>

      <div className="mt-5">
        <EmptySCurveState compact />
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-4">
        <div className="rounded-md border border-slate-200 bg-white/80 px-3 py-3">
          <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">SPI</div>
          <div className="mt-1 text-lg font-bold text-slate-950">Sin datos</div>
        </div>
        <div className="rounded-md border border-slate-200 bg-white/80 px-3 py-3">
          <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">CPI</div>
          <div className="mt-1 text-lg font-bold text-slate-950">Sin datos</div>
        </div>
        <div className="rounded-md border border-slate-200 bg-white/80 px-3 py-3">
          <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">Forecast</div>
          <div className="mt-1 text-lg font-bold text-slate-950">Sin curva</div>
        </div>
        <div className="rounded-md border border-slate-200 bg-white/80 px-3 py-3">
          <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">Presupuesto</div>
          <div className="mt-1 truncate text-lg font-bold text-slate-950">
            {formatMoney(project.baseline_budget)}
          </div>
        </div>
      </div>
    </div>
  );
}

function DemoLiveProjectCard({ project }: { project: DemoPortfolioProject }) {
  const forecast = project.curve.at(-1)?.forecast ?? project.actualProgress;
  const deviation = project.actualProgress - project.plannedProgress;

  return (
    <div className="group relative overflow-hidden rounded-lg border border-slate-300 bg-[radial-gradient(circle_at_18%_0%,rgba(30,64,175,0.12),transparent_20rem),linear-gradient(135deg,#ffffff_0%,#f8fafc_58%,#eef6ff_100%)] p-5 shadow-[0_18px_54px_rgba(15,23,42,0.12)] transition-all hover:-translate-y-1 hover:border-blue-300 hover:shadow-[0_30px_82px_rgba(15,23,42,0.18)]">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={healthTone(project.health)}>
              {demoHealthLabel(project.health)}
            </Badge>
            <Badge tone="blue">DEMO DATA</Badge>
          </div>
          <h2 className="mt-3 truncate text-2xl font-bold text-slate-950">
            {project.name}
          </h2>
          <p className="mt-1 text-sm font-medium text-slate-600">
            {project.client} · Owner {project.owner}
          </p>
        </div>
        <Button asChild size="sm" variant="outline">
          <Link href={`/projects/${project.id}/control-tower`}>
            Abrir Torre de Control
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>

      <div className="mt-5">
        <SCurveChart project={project} variant="mini" />
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-4">
        <div className="rounded-md border border-blue-200 bg-blue-50 px-3 py-3">
          <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-blue-800">SPI</div>
          <div className="mt-1 text-xl font-bold text-blue-950">{project.spi.toFixed(2)}</div>
        </div>
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-3">
          <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-emerald-700">CPI</div>
          <div className="mt-1 text-xl font-bold text-emerald-800">{project.cpi.toFixed(2)}</div>
        </div>
        <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-3">
          <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-amber-700">Forecast</div>
          <div className="mt-1 text-xl font-bold text-amber-800">{forecast}%</div>
        </div>
        <div className="rounded-md border border-slate-200 bg-white/80 px-3 py-3">
          <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">Issues</div>
          <div className="mt-1 text-xl font-bold text-slate-950">{project.openIssues}</div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
        <TrendingUp className="h-4 w-4 text-blue-800" />
        Tendencia {deviation >= 0 ? "sobre plan" : "bajo plan"} · Avance real {project.actualProgress}%
      </div>
    </div>
  );
}

export default async function PortfolioPage() {
  const activeCompanyId = await getActiveCompanyId();
  const { projects } = await getVisibleProjects(activeCompanyId);
  const demoProjects = DEMO_MODE ? demoPortfolioProjects : [];
  const totalProjects = projects.length + demoProjects.length;
  const activeProjects = projects.filter((project) => project.status === "active").length;
  const criticalDemoProjects = demoProjects.filter((project) => project.health === "Critico").length;
  const attentionDemoProjects = demoProjects.filter((project) => project.health === "Atencion").length;

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <section className="nexus-hero-tower rounded-lg border border-slate-300/90 bg-[linear-gradient(135deg,#ffffff_0%,#f8fafc_42%,#dbeafe_100%)] p-7 shadow-[0_1px_2px_rgba(15,23,42,0.07),0_26px_68px_rgba(15,23,42,0.13)]">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.08em] text-blue-800">
              Portfolio
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-normal text-slate-950 md:text-5xl">
              Portafolio operacional
            </h1>
            <p className="mt-3 max-w-3xl text-sm font-medium text-slate-600">
              Vista de proyectos visibles para abrir su Torre de Control y comparar desempeño operacional.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {DEMO_MODE ? <Badge tone="blue">Demo data disponible</Badge> : null}
            <Button asChild>
              <Link href="/projects/new">Crear proyecto</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-4">
        <Card className="nexus-control-card">
          <CardHeader>
            <CardDescription>Proyectos visibles</CardDescription>
            <CardTitle className="text-4xl">{totalProjects}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="nexus-control-card">
          <CardHeader>
            <CardDescription>Reales activos</CardDescription>
            <CardTitle className="text-4xl">{activeProjects}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="nexus-control-card">
          <CardHeader>
            <CardDescription>En atención demo</CardDescription>
            <CardTitle className="text-4xl">{attentionDemoProjects}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="nexus-control-card">
          <CardHeader>
            <CardDescription>Críticos demo</CardDescription>
            <CardTitle className="text-4xl">{criticalDemoProjects}</CardTitle>
          </CardHeader>
        </Card>
      </section>

      <Card className="nexus-control-card overflow-hidden">
        <CardHeader className="border-b border-slate-200 bg-[linear-gradient(135deg,#ffffff_0%,#f8fafc_50%,#dbeafe_100%)]">
          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-start">
            <div>
              <CardTitle>Mapa de Proyectos</CardTitle>
              <CardDescription>
                Mapa real con OpenStreetMap. Haz click en un marcador para ver datos del proyecto.
              </CardDescription>
            </div>
            <Badge tone="green">OpenStreetMap</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <ProjectOsmMap demoProjects={demoProjects} projects={projects} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
            <div>
              <CardTitle>Proyectos vivos</CardTitle>
              <CardDescription>
                Comparación visual por proyecto: mini Curva S, SPI/CPI, salud, forecast, issues y tendencia.
              </CardDescription>
            </div>
            <Button asChild variant="outline">
              <Link href="/control">
                <BarChart3 className="h-4 w-4" />
                Torre de Control
              </Link>
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-5 xl:grid-cols-2">
            {projects.map((project) => (
              <LiveProjectCard key={project.id} project={project} />
            ))}

            {demoProjects.map((project) => (
              <DemoLiveProjectCard key={project.id} project={project} />
            ))}
          </div>

          {totalProjects === 0 ? (
            <div className="rounded-md border border-dashed border-slate-300 bg-white/70 p-8 text-center">
              <ShieldAlert className="mx-auto h-8 w-8 text-slate-500" />
              <h3 className="mt-3 text-lg font-bold text-slate-950">
                No hay proyectos visibles
              </h3>
              <p className="mt-2 text-sm font-medium text-slate-600">
                Crea un proyecto o solicita asignación para verlo en el portafolio.
              </p>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
