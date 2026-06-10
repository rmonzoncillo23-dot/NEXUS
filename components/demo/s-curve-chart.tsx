import type { DemoPortfolioProject } from "@/lib/demo/portfolio-demo-data";

type ChartVariant = "premium" | "mini";

const SERIES = [
  { key: "planned", label: "Planned / Linea base", color: "#1E40AF" },
  { key: "actual", label: "Actual / Avance real", color: "#16A34A" },
  { key: "forecast", label: "Forecast / Proyeccion", color: "#F59E0B" },
] as const;

function buildPath(points: string[]) {
  return points.length > 0 ? `M ${points.join(" L ")}` : "";
}

function formatPercent(value: number) {
  return `${Math.round(value)}%`;
}

export function EmptySCurveState({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`flex ${compact ? "h-40" : "min-h-[380px]"} flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-100/80 px-6 text-center`}>
      <div className="text-sm font-bold text-slate-700">Sin curva cargada</div>
      <div className="mt-1 max-w-sm text-sm font-medium text-slate-500">
        Carga avance fisico para habilitar seguimiento de Curva S.
      </div>
    </div>
  );
}

export function SCurveChart({
  project,
  variant = "premium",
}: {
  project: DemoPortfolioProject;
  variant?: ChartVariant;
}) {
  const compact = variant === "mini";
  const width = compact ? 520 : 960;
  const height = compact ? 230 : 430;
  const padding = compact ? 34 : 58;
  const plotWidth = width - padding * 2;
  const plotHeight = height - padding * 2;
  const xStep = plotWidth / Math.max(project.curve.length - 1, 1);
  const hasActual = project.curve.some((point) => point.actual > 0);
  const lastActualIndex = Math.max(
    0,
    project.curve.reduce(
      (lastIndex, point, index) => (point.actual > 0 ? index : lastIndex),
      -1,
    ),
  );

  if (project.curve.length === 0 || !hasActual) {
    return <EmptySCurveState compact={compact} />;
  }

  const getPoint = (value: number, index: number) => {
    const x = padding + index * xStep;
    const y = height - padding - (Math.min(Math.max(value, 0), 100) / 100) * plotHeight;
    return { x, y };
  };

  const seriesPoints = SERIES.map((series) => {
    const visiblePoints = project.curve
      .map((point, index) => ({ point, index }))
      .filter(({ point }) => series.key !== "actual" || point.actual > 0)
      .map(({ point, index }) => {
        const coordinates = getPoint(point[series.key], index);
        return {
          ...coordinates,
          period: point.period,
          value: point[series.key],
        };
      });

    return {
      ...series,
      path: buildPath(visiblePoints.map((point) => `${point.x},${point.y}`)),
      points: visiblePoints,
    };
  });

  return (
    <div className={compact ? "nexus-s-curve-shell rounded-lg border border-slate-300 bg-white p-3 shadow-sm" : "nexus-s-curve-shell rounded-xl border border-slate-300 bg-[linear-gradient(180deg,#ffffff_0%,#f8fafc_100%)] p-5 shadow-[0_1px_2px_rgba(15,23,42,0.08),0_24px_60px_rgba(15,23,42,0.10)]"}>
      <div className={compact ? "mb-3 flex flex-wrap items-center justify-between gap-2" : "mb-5 flex flex-col justify-between gap-3 md:flex-row md:items-start"}>
        <div>
          <div className={compact ? "text-sm font-bold text-slate-950" : "text-xl font-bold text-slate-950"}>
            Curva S
          </div>
          <div className="mt-1 text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">
            Planned vs Actual vs Forecast
          </div>
        </div>
        <div className="flex flex-wrap gap-3 text-xs font-bold text-slate-600">
          {SERIES.map((series) => (
            <span className="flex items-center gap-1.5" key={series.key}>
              <span className="h-2.5 w-6 rounded-full" style={{ backgroundColor: series.color }} />
              {compact ? series.label.split(" / ")[0] : series.label}
            </span>
          ))}
        </div>
      </div>

      <svg
        aria-label={`Curva S ${project.name}`}
        className={compact ? "h-auto w-full" : "min-h-[360px] w-full"}
        role="img"
        viewBox={`0 0 ${width} ${height}`}
      >
        <defs>
          <filter id={`line-glow-${project.id}`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <linearGradient id={`actual-area-${project.id}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#16A34A" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#16A34A" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`forecast-zone-${project.id}`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.03" />
          </linearGradient>
        </defs>
        <rect fill="#F8FAFC" height={height} rx="14" width={width} />
        <rect
          fill={`url(#forecast-zone-${project.id})`}
          height={plotHeight}
          rx="10"
          width={Math.max(width - padding - (padding + lastActualIndex * xStep), 0)}
          x={padding + lastActualIndex * xStep}
          y={padding}
        />
        {[0, 20, 40, 60, 80, 100].map((tick) => {
          const y = height - padding - (tick / 100) * plotHeight;
          return (
            <g key={tick}>
              <line stroke="#CBD5E1" strokeDasharray="4 7" x1={padding} x2={width - padding} y1={y} y2={y} />
              <text fill="#64748B" fontSize={compact ? 11 : 12} fontWeight="700" x={compact ? 4 : 14} y={y + 4}>
                {tick}%
              </text>
            </g>
          );
        })}
        {project.curve.map((point, index) => {
          const x = padding + index * xStep;
          return (
            <g key={point.period}>
              <line stroke="#E2E8F0" x1={x} x2={x} y1={padding} y2={height - padding} />
              {(!compact || index % 2 === 0) ? (
                <text fill="#64748B" fontSize={compact ? 10 : 12} fontWeight="700" textAnchor="middle" x={x} y={height - 18}>
                  {point.period}
                </text>
              ) : null}
            </g>
          );
        })}

        {seriesPoints.map((series) => (
          <g key={series.key}>
            <path
              className="nexus-s-curve-line"
              d={series.path}
              fill="none"
              filter={series.key === "actual" ? `url(#line-glow-${project.id})` : undefined}
              stroke={series.color}
              strokeDasharray={series.key === "forecast" ? "10 8" : undefined}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={compact ? 4 : 5}
            />
            {series.points.map((point) => (
              <g key={`${series.key}-${point.period}`}>
                <circle
                  className="nexus-s-curve-point"
                  cx={point.x}
                  cy={point.y}
                  fill="#FFFFFF"
                  r={compact ? 4 : 6}
                  stroke={series.color}
                  strokeWidth={compact ? 3 : 4}
                >
                  <title>
                    {series.label} · {point.period}: {formatPercent(point.value)}
                  </title>
                </circle>
              </g>
            ))}
          </g>
        ))}
      </svg>
    </div>
  );
}

export function SCurveContext({ project }: { project: DemoPortfolioProject }) {
  const deviation = project.actualProgress - project.plannedProgress;

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      <div className="nexus-control-card rounded-md border border-slate-300 bg-white px-4 py-3 shadow-sm">
        <div className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">Avance planificado</div>
        <div className="mt-1 text-2xl font-bold text-slate-950">{project.plannedProgress}%</div>
      </div>
      <div className="nexus-control-card nexus-health-saludable rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 shadow-sm">
        <div className="text-xs font-bold uppercase tracking-[0.08em] text-emerald-700">Avance real</div>
        <div className="mt-1 text-2xl font-bold text-emerald-700">{project.actualProgress}%</div>
      </div>
      <div className="nexus-control-card rounded-md border border-slate-300 bg-white px-4 py-3 shadow-sm">
        <div className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">Desviacion</div>
        <div className={`mt-1 text-2xl font-bold ${deviation < 0 ? "text-red-700" : "text-emerald-700"}`}>
          {deviation > 0 ? "+" : ""}{deviation}%
        </div>
      </div>
      <div className="nexus-control-card rounded-md border border-blue-200 bg-blue-50 px-4 py-3 shadow-sm">
        <div className="text-xs font-bold uppercase tracking-[0.08em] text-blue-800">SPI / CPI</div>
        <div className="mt-1 text-2xl font-bold text-blue-900">{project.spi.toFixed(2)} / {project.cpi.toFixed(2)}</div>
      </div>
      <div className="nexus-control-card rounded-md border border-slate-300 bg-white px-4 py-3 shadow-sm">
        <div className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">Fecha corte</div>
        <div className="mt-1 text-2xl font-bold text-slate-950">Jul 2026</div>
      </div>
    </div>
  );
}

export function SCurveInterpretation({ project }: { project: DemoPortfolioProject }) {
  const scheduleState =
    project.spi < 0.9 ? "Critico" : project.spi < 0.98 ? "Atencion" : "Saludable";
  const costState =
    project.cpi < 0.9 ? "Critico" : project.cpi < 0.98 ? "Atencion" : "Saludable";
  const trend = project.curve.at(-1)?.forecast && project.curve.at(-1)!.forecast >= project.plannedProgress
    ? "Recuperacion posible"
    : "Tendencia desfavorable";
  const forecastRisk =
    project.criticalDeviations > 0 || project.spi < 0.9 ? "Alto" : project.spi < 0.98 ? "Medio" : "Bajo";

  const cards = [
    {
      label: "Estado plazo",
      value: scheduleState,
      detail:
        project.spi < 0.98
          ? "Proyecto con atraso respecto a linea base."
          : "Proyecto alineado con la linea base.",
    },
    {
      label: "Estado costo",
      value: costState,
      detail:
        project.cpi < 0.98
          ? "Costo con presion frente al valor ganado."
          : "Costo bajo control frente al valor ganado.",
    },
    {
      label: "Tendencia",
      value: trend,
      detail: "Lectura basada en forecast demo de avance fisico.",
    },
    {
      label: "Riesgo forecast",
      value: forecastRisk,
      detail: "Riesgo proyectado segun SPI y desviaciones criticas.",
    },
  ];

  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <div className="nexus-control-card rounded-lg border border-slate-300 bg-white p-4 shadow-sm" key={card.label}>
          <div className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">{card.label}</div>
          <div className="mt-2 text-xl font-bold text-slate-950">{card.value}</div>
          <p className="mt-2 text-sm font-medium leading-6 text-slate-600">{card.detail}</p>
        </div>
      ))}
    </div>
  );
}
