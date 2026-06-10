export type ProjectHealthStatus = "Saludable" | "Atencion" | "Critico";
export type ProjectHealthTrend = "mejorando" | "estable" | "deteriorando";

export type ProjectHealthInput = {
  actualProgress?: number | null;
  cpi?: number | null;
  criticalDelayedMilestones?: number;
  delayedActivities?: number;
  forecastCompletion?: number | null;
  hhActual?: number | null;
  hhPlanned?: number | null;
  plannedProgress?: number | null;
  spi?: number | null;
  totalActivities?: number;
};

export type ProjectHealthScore = {
  delayedPercent: number;
  health: ProjectHealthStatus;
  hhVariancePercent: number;
  progressDeviation: number | null;
  score: number;
  summary: string;
  trend: ProjectHealthTrend;
};

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function metricScore(value: number | null | undefined, healthy = 0.95, critical = 0.8) {
  if (value === null || value === undefined || Number.isNaN(value)) return 70;
  if (value >= healthy) return 100;
  if (value <= critical) return 25;
  return 25 + ((value - critical) / (healthy - critical)) * 75;
}

function inversePercentScore(value: number, attention = 10, critical = 25) {
  if (value < attention) return 100;
  if (value > critical) return 20;
  return 20 + ((critical - value) / (critical - attention)) * 80;
}

function buildSummary(health: ProjectHealthStatus, input: ProjectHealthInput, delayedPercent: number, hhVariancePercent: number) {
  if (health === "Critico") {
    if ((input.spi ?? 1) < 0.8 && (input.cpi ?? 1) < 0.8) {
      return "Proyecto con atraso y sobreconsumo relevante. Se recomienda plan de recuperacion de productividad, revision de ruta critica y control semanal de HH.";
    }

    if (hhVariancePercent > 10) {
      return "Proyecto con sobreconsumo de HH y riesgo de costo. Se recomienda revisar cuadrillas, productividad y forecast de cierre.";
    }

    return "Proyecto en condicion critica por desviacion operacional. Se recomienda activar gestion ejecutiva de recuperacion.";
  }

  if (health === "Atencion") {
    return "Proyecto con desviaciones controlables. Se recomienda seguimiento de SPI/CPI, actividades atrasadas y compromisos de corto plazo.";
  }

  return "Proyecto alineado con umbrales de control. Mantener seguimiento preventivo de productividad, hitos y forecast.";
}

export function calculateProjectHealth(input: ProjectHealthInput): ProjectHealthScore {
  const totalActivities = Math.max(input.totalActivities ?? 0, 0);
  const delayedActivities = Math.max(input.delayedActivities ?? 0, 0);
  const delayedPercent = totalActivities > 0 ? (delayedActivities / totalActivities) * 100 : 0;
  const hhPlanned = Number(input.hhPlanned ?? 0);
  const hhActual = Number(input.hhActual ?? 0);
  const hhVariancePercent = hhPlanned > 0 ? ((hhActual - hhPlanned) / hhPlanned) * 100 : 0;
  const progressDeviation =
    input.actualProgress !== null &&
    input.actualProgress !== undefined &&
    input.plannedProgress !== null &&
    input.plannedProgress !== undefined
      ? input.actualProgress - input.plannedProgress
      : null;

  const isCritical =
    (input.spi !== null && input.spi !== undefined && input.spi < 0.8) ||
    (input.cpi !== null && input.cpi !== undefined && input.cpi < 0.8) ||
    delayedPercent > 25 ||
    hhVariancePercent > 10 ||
    (input.criticalDelayedMilestones ?? 0) > 0;
  const isAttention =
    !isCritical &&
    (((input.spi ?? 1) >= 0.8 && (input.spi ?? 1) < 0.95) ||
      ((input.cpi ?? 1) >= 0.8 && (input.cpi ?? 1) < 0.95) ||
      (delayedPercent >= 10 && delayedPercent <= 25) ||
      (progressDeviation !== null && progressDeviation < -5));
  const health: ProjectHealthStatus = isCritical ? "Critico" : isAttention ? "Atencion" : "Saludable";
  const score = Math.round(
    clamp(
      metricScore(input.spi) * 0.25 +
        metricScore(input.cpi) * 0.25 +
        inversePercentScore(delayedPercent) * 0.2 +
        inversePercentScore(Math.max(hhVariancePercent, 0), 5, 10) * 0.15 +
        (progressDeviation === null ? 70 : clamp(100 + progressDeviation * 4, 10, 100)) * 0.1 +
        (input.forecastCompletion === null || input.forecastCompletion === undefined ? 70 : clamp(input.forecastCompletion, 0, 100)) * 0.05,
      0,
      100,
    ),
  );
  const trend: ProjectHealthTrend =
    health === "Critico" || hhVariancePercent > 10 || (progressDeviation !== null && progressDeviation < -8)
      ? "deteriorando"
      : health === "Saludable" && (progressDeviation ?? 0) >= 0
        ? "mejorando"
        : "estable";

  return {
    delayedPercent,
    health,
    hhVariancePercent,
    progressDeviation,
    score,
    summary: buildSummary(health, input, delayedPercent, hhVariancePercent),
    trend,
  };
}
