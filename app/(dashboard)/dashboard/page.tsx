import Link from "next/link";
import {
  AlertTriangle,
  BarChart3,
  BriefcaseBusiness,
  CircleDollarSign,
  Lightbulb,
  ShieldAlert,
  Target,
  TrendingUp,
  WalletCards,
} from "lucide-react";
import {
  FinancialDashboardCharts,
  type FinancialChartProject,
} from "@/components/dashboard/financial-dashboard-charts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DEMO_MODE, demoPortfolioProjects, type DemoHealth } from "@/lib/demo/portfolio-demo-data";
import { calculateProjectHealth } from "@/lib/project-controls/health";

function formatMoney(value: number) {
  return new Intl.NumberFormat("es-CL", {
    currency: "USD",
    maximumFractionDigits: 0,
    notation: "compact",
    style: "currency",
  }).format(value);
}

function formatIndex(value: number) {
  return value.toFixed(2);
}

function healthLabel(health: DemoHealth) {
  if (health === "Atencion") return "Atencion";
  if (health === "Critico") return "Critico";
  return "Saludable";
}

function average(values: number[]) {
  return values.reduce((sum, value) => sum + value, 0) / Math.max(values.length, 1);
}

function ExecutiveKpi({
  icon: Icon,
  label,
  tone = "blue",
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  tone?: "blue" | "green" | "amber" | "red";
  value: string | number;
}) {
  const toneClass =
    tone === "green"
      ? "border-emerald-300/60 bg-emerald-400/10 text-emerald-200"
      : tone === "amber"
        ? "border-amber-300/60 bg-amber-400/10 text-amber-100"
        : tone === "red"
          ? "border-red-300/60 bg-red-400/10 text-red-100"
          : "border-blue-300/60 bg-blue-400/10 text-blue-100";

  return (
    <div className={`rounded-xl border p-4 shadow-[0_18px_44px_rgba(2,6,23,0.24)] backdrop-blur ${toneClass}`}>
      <div className="flex items-center justify-between gap-3">
        <div className="text-[11px] font-bold uppercase tracking-[0.08em] opacity-80">
          {label}
        </div>
        <Icon className="h-4 w-4 opacity-80" />
      </div>
      <div className="mt-3 truncate text-4xl font-bold text-white" title={String(value)}>
        {value}
      </div>
    </div>
  );
}

function AlertPill({
  label,
  tone,
  value,
}: {
  label: string;
  tone: "green" | "amber" | "red";
  value: number | string;
}) {
  const toneClass =
    tone === "green"
      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
      : tone === "amber"
        ? "border-amber-200 bg-amber-50 text-amber-700"
        : "border-red-200 bg-red-50 text-red-700";

  return (
    <div className={`rounded-lg border p-4 ${toneClass}`}>
      <div className="text-xs font-bold uppercase tracking-[0.08em] opacity-80">{label}</div>
      <div className="mt-2 text-3xl font-bold text-slate-950">{value}</div>
    </div>
  );
}

export default function DashboardPage() {
  const projects = demoPortfolioProjects.map((project) => {
    const forecast = project.curve.at(-1)?.forecast ?? project.actualProgress;
    const healthScore = calculateProjectHealth({
      actualProgress: project.actualProgress,
      cpi: project.cpi,
      delayedActivities: project.criticalDeviations + (project.openIssues > 10 ? 10 : 0),
      forecastCompletion: forecast,
      hhActual: project.actualHours,
      hhPlanned: project.plannedHours,
      plannedProgress: project.plannedProgress,
      spi: project.spi,
      totalActivities: 40,
    });

    return {
      ...project,
      health: healthScore.health,
      healthScore,
    };
  });
  const financialProjects: FinancialChartProject[] = projects.map((project) => ({
    ac: project.ac,
    bac: project.bac,
    cpi: project.cpi,
    eac: project.eac,
    ev: project.ev,
    health: project.health,
    name: project.name,
    pv: project.pv,
    spi: project.spi,
    vac: project.vac,
  }));
  const criticalProjects = projects.filter((project) => project.health === "Critico");
  const attentionProjects = projects.filter((project) => project.health === "Atencion");
  const portfolioHealth =
    criticalProjects.length > 0 ? "Critico" : attentionProjects.length > 0 ? "Atencion" : "Saludable";
  const spiAverage = average(projects.map((project) => project.spi));
  const cpiAverage = average(projects.map((project) => project.cpi));
  const totalVac = projects.reduce((sum, project) => sum + project.vac, 0);
  const totalIssues = projects.reduce((sum, project) => sum + project.openIssues, 0);
  const forecastAverage = average(
    projects.map((project) => project.curve.at(-1)?.forecast ?? project.actualProgress),
  );
  const forecastDelayProjects = projects.filter(
    (project) => (project.curve.at(-1)?.forecast ?? project.actualProgress) < project.plannedProgress,
  );
  const lowSpiProjects = projects.filter((project) => project.spi < 0.9);
  const lowCpiProjects = projects.filter((project) => project.cpi < 0.9);
  const criticalQc = projects.reduce((sum, project) => sum + project.pendingQc, 0);
  const criticalIssues = projects.reduce(
    (sum, project) => sum + project.openIssues + project.criticalDeviations,
    0,
  );
  const relevantIssues = projects.filter(
    (project) =>
      project.health === "Critico" ||
      project.criticalDeviations > 0 ||
      project.openIssues >= 12 ||
      project.pendingQc >= 10,
  );
  const topCriticalProjects = [...projects]
    .sort(
      (first, second) =>
        second.criticalDeviations * 4 +
        second.openIssues +
        second.pendingQc +
        Math.max(0, 0.98 - second.spi) * 100 -
        (first.criticalDeviations * 4 +
          first.openIssues +
          first.pendingQc +
          Math.max(0, 0.98 - first.spi) * 100),
    )
    .slice(0, 5);

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <section className="relative overflow-hidden rounded-2xl border border-slate-800 bg-[radial-gradient(circle_at_16%_0%,rgba(59,130,246,0.35),transparent_24rem),radial-gradient(circle_at_82%_28%,rgba(34,197,94,0.16),transparent_20rem),linear-gradient(135deg,#020617_0%,#0f172a_56%,#172554_100%)] p-7 text-white shadow-[0_34px_100px_rgba(15,23,42,0.3)]">
        <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-blue-300/70 to-transparent" />
        <div className="absolute right-8 top-8 hidden h-40 w-40 rounded-full border border-white/10 bg-white/5 shadow-inner lg:block" />
        <div className="relative flex flex-col justify-between gap-8 xl:flex-row xl:items-end">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-xs font-bold uppercase tracking-[0.08em] text-blue-200">
                PMO Boardroom
              </p>
              {DEMO_MODE ? <Badge tone="blue">Demo data</Badge> : null}
            </div>
            <h1 className="mt-3 text-4xl font-bold tracking-normal text-white md:text-6xl">
              Dashboard Ejecutivo
            </h1>
            <p className="mt-4 max-w-3xl text-sm font-semibold leading-6 text-slate-300">
              Control financiero y ejecutivo del portafolio: salud, SPI, CPI,
              VAC, forecast, criticidad e issues para gerencia y directorio.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:min-w-[760px] xl:grid-cols-3">
            <ExecutiveKpi
              icon={BriefcaseBusiness}
              label="Portfolio Health"
              tone={portfolioHealth === "Critico" ? "red" : portfolioHealth === "Atencion" ? "amber" : "green"}
              value={healthLabel(portfolioHealth)}
            />
            <ExecutiveKpi icon={TrendingUp} label="SPI promedio" tone={spiAverage < 0.9 ? "red" : "blue"} value={formatIndex(spiAverage)} />
            <ExecutiveKpi icon={Target} label="CPI promedio" tone={cpiAverage < 0.9 ? "red" : "green"} value={formatIndex(cpiAverage)} />
            <ExecutiveKpi icon={CircleDollarSign} label="VAC total" tone={totalVac < 0 ? "red" : "green"} value={formatMoney(totalVac)} />
            <ExecutiveKpi icon={ShieldAlert} label="Proyectos críticos" tone={criticalProjects.length > 0 ? "red" : "green"} value={criticalProjects.length} />
            <ExecutiveKpi icon={BarChart3} label="Forecast global" tone={forecastDelayProjects.length > 0 ? "amber" : "green"} value={`${forecastAverage.toFixed(0)}%`} />
          </div>
        </div>
      </section>

      <FinancialDashboardCharts demo projects={financialProjects} />

      <Card className="nexus-control-card overflow-hidden">
        <CardHeader className="border-b border-slate-200 bg-[linear-gradient(135deg,#ffffff_0%,#f8fafc_52%,#dbeafe_100%)]">
          <div className="flex items-center gap-2">
            <Lightbulb className="h-5 w-5 text-blue-800" />
            <CardTitle>NEXUS Intelligence</CardTitle>
          </div>
          <CardDescription>
            Recomendaciones ejecutivas demo para priorizar decisiones de portafolio.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {[
              {
                detail: `${forecastDelayProjects.length} proyectos requieren plan de recuperación y revisión de ruta de compromiso.`,
                label: "Recuperación de plazo",
                tone: "border-amber-200 bg-amber-50 text-amber-800",
              },
              {
                detail: `${projects.filter((project) => project.vac < 0).length} proyectos con VAC negativo deben revisar EAC y contingencias.`,
                label: "Revisión EAC",
                tone: "border-red-200 bg-red-50 text-red-700",
              },
              {
                detail: `${criticalProjects.length} proyectos críticos concentran desviaciones, QC e issues ejecutivos.`,
                label: "Riesgos críticos",
                tone: "border-red-200 bg-red-50 text-red-700",
              },
              {
                detail: `${projects.filter((project) => project.actualHours > project.plannedHours).length} proyectos presentan sobreconsumo HH frente al plan.`,
                label: "Sobreconsumo HH",
                tone: "border-blue-200 bg-blue-50 text-blue-800",
              },
            ].map((item) => (
              <div className={`rounded-xl border p-4 shadow-sm ${item.tone}`} key={item.label}>
                <div className="text-xs font-bold uppercase tracking-[0.08em] opacity-80">
                  {item.label}
                </div>
                <p className="mt-3 text-sm font-semibold leading-6 text-slate-700">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <section className="grid gap-5 xl:grid-cols-[1.05fr_0.95fr]">
        <Card className="nexus-control-card overflow-hidden">
          <CardHeader className="border-b border-slate-200 bg-[linear-gradient(180deg,#ffffff_0%,#f8fafc_100%)]">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-red-600" />
              <CardTitle>Proyectos críticos TOP 5</CardTitle>
            </div>
            <CardDescription>
              Ranking ejecutivo por SPI, CPI, forecast atraso, VAC e issues.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {topCriticalProjects.map((project) => {
              const forecast = project.curve.at(-1)?.forecast ?? project.actualProgress;
              const forecastDelay = project.plannedProgress - forecast;

              return (
                <Link
                  className="block rounded-lg border border-slate-300 bg-white px-4 py-3 shadow-sm transition-all hover:-translate-y-px hover:border-blue-300 hover:bg-blue-50"
                  href={`/portfolio?project=${project.id}`}
                  key={project.id}
                >
                  <div className="grid gap-3 lg:grid-cols-[1fr_72px_72px_96px_104px_70px] lg:items-center">
                    <div className="min-w-0">
                      <div className="truncate font-bold text-slate-950">{project.name}</div>
                      <div className="mt-1 truncate text-xs font-semibold text-slate-500">{project.client}</div>
                    </div>
                    <div className="text-sm font-bold text-slate-950">SPI {project.spi.toFixed(2)}</div>
                    <div className="text-sm font-bold text-slate-950">CPI {project.cpi.toFixed(2)}</div>
                    <div className={forecastDelay > 0 ? "text-sm font-bold text-amber-700" : "text-sm font-bold text-emerald-700"}>
                      {forecastDelay > 0 ? `F -${forecastDelay.toFixed(0)}%` : "F OK"}
                    </div>
                    <div className={project.vac < 0 ? "truncate text-sm font-bold text-red-700" : "truncate text-sm font-bold text-emerald-700"}>
                      {formatMoney(project.vac)}
                    </div>
                    <div className="text-sm font-bold text-slate-950">{project.openIssues}</div>
                  </div>
                </Link>
              );
            })}
          </CardContent>
        </Card>

        <Card className="nexus-control-card overflow-hidden">
          <CardHeader>
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-700" />
              <CardTitle>Riesgos y Alertas Ejecutivas</CardTitle>
            </div>
            <CardDescription>
              Semáforo corporativo de costo, plazo, calidad, forecast e issues.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <AlertPill label="SPI bajo" tone={lowSpiProjects.length > 0 ? "red" : "green"} value={lowSpiProjects.length} />
              <AlertPill label="CPI bajo" tone={lowCpiProjects.length > 0 ? "red" : "green"} value={lowCpiProjects.length} />
              <AlertPill label="QC vencidos" tone={criticalQc > 0 ? "amber" : "green"} value={criticalQc} />
              <AlertPill label="Forecast atraso" tone={forecastDelayProjects.length > 0 ? "amber" : "green"} value={forecastDelayProjects.length} />
              <div className="sm:col-span-2">
                <AlertPill label="Issues críticos" tone={criticalIssues > 0 ? "red" : "green"} value={criticalIssues} />
              </div>
            </div>
            <div className="space-y-3">
              <div className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">
                Issues vencidos / relevantes
              </div>
              {relevantIssues.slice(0, 5).map((project) => (
                <div className="rounded-lg border border-slate-300 bg-white px-4 py-3 shadow-sm" key={project.id}>
                  <div className="flex items-center justify-between gap-3">
                    <span className="min-w-0 truncate font-bold text-slate-950">{project.name}</span>
                    <span className="text-xl font-bold text-slate-950">{project.openIssues}</span>
                  </div>
                  <div className="mt-1 text-xs font-semibold text-slate-500">
                    Desv. críticas {project.criticalDeviations} · QC {project.pendingQc}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>

      <Card className="nexus-control-card overflow-hidden">
        <CardHeader>
          <div className="flex items-center gap-2">
            <WalletCards className="h-5 w-5 text-blue-800" />
            <CardTitle>Lectura ejecutiva PMO</CardTitle>
          </div>
          <CardDescription>
            Señales consolidadas para sesión de directorio y gerencia.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 xl:grid-cols-[1fr_260px] xl:items-center">
          <div className="rounded-xl border border-slate-800 bg-slate-950 p-5 text-white">
            <div className="text-xs font-bold uppercase tracking-[0.08em] text-blue-200">
              Board brief
            </div>
            <div className="mt-3 text-3xl font-bold">{projects.length} proyectos monitoreados</div>
            <p className="mt-2 max-w-4xl text-sm font-medium leading-6 text-slate-300">
              {totalIssues} issues abiertos, {criticalProjects.length} proyectos críticos,
              forecast promedio {forecastAverage.toFixed(0)}% y VAC acumulado {formatMoney(totalVac)}.
              El detalle comparativo y la carga operacional viven en Portfolio.
            </p>
          </div>
          <Button asChild className="w-full">
            <Link href="/portfolio">
              <BarChart3 className="h-4 w-4" />
              Abrir Portfolio
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
