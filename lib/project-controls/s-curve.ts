export type ProjectSCurveActivity = {
  actualFinish: string;
  actualStart: string;
  baselineFinish?: string;
  baselineStart?: string;
  durationDays: number;
  earlyFinish?: string;
  earlyStart?: string;
  forecastFinish?: string;
  forecastStart?: string;
  hhActual: number;
  hhPlanned: number;
  lateFinish?: string;
  lateStart?: string;
  plannedFinish: string;
  plannedStart: string;
  progress: number;
};

export type ProjectSCurvePoint = {
  actual: number | null;
  baseline?: number;
  early?: number | null;
  forecast: number | null;
  late?: number | null;
  period: string;
  planned: number;
};

export type ProjectSCurveMetrics = {
  actualProgress: number | null;
  cpi: number | null;
  forecast: number | null;
  plannedProgress: number | null;
  spi: number | null;
};

function parseDateValue(value: string) {
  if (!value || value === "-") return null;
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function smoothstep(value: number) {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

function activityWeight(activity: ProjectSCurveActivity) {
  if (activity.hhPlanned > 0) return activity.hhPlanned;
  if (activity.durationDays > 0) return activity.durationDays;
  return 1;
}

function pickDate(value: string | undefined, fallback: string) {
  return value && value !== "-" ? value : fallback;
}

function dateFraction(date: Date, start: Date, finish: Date) {
  const duration = Math.max(finish.getTime() - start.getTime(), 1);
  return smoothstep((date.getTime() - start.getTime()) / duration);
}

function formatCurvePeriod(date: Date) {
  return new Intl.DateTimeFormat("es-CL", {
    day: "2-digit",
    month: "short",
  }).format(date);
}

export function calculateProjectSCurve(activities: ProjectSCurveActivity[]): ProjectSCurvePoint[] {
  const scheduledActivities = activities
    .map((activity) => {
      const baselineStart = parseDateValue(pickDate(activity.baselineStart, activity.plannedStart));
      const baselineFinish = parseDateValue(pickDate(activity.baselineFinish, activity.plannedFinish));
      const plannedStart = baselineStart ?? parseDateValue(activity.plannedStart);
      const plannedFinish = baselineFinish ?? parseDateValue(activity.plannedFinish);

      if (!plannedStart || !plannedFinish) return null;

      return {
        ...activity,
        baselineFinish: baselineFinish && baselineFinish >= plannedStart ? baselineFinish : plannedFinish < plannedStart ? plannedStart : plannedFinish,
        baselineStart: baselineStart ?? plannedStart,
        earlyFinish: parseDateValue(activity.earlyFinish ?? ""),
        earlyStart: parseDateValue(activity.earlyStart ?? ""),
        forecastFinishDate: parseDateValue(activity.forecastFinish ?? ""),
        forecastStartDate: parseDateValue(activity.forecastStart ?? ""),
        lateFinish: parseDateValue(activity.lateFinish ?? ""),
        lateStart: parseDateValue(activity.lateStart ?? ""),
        plannedFinish: plannedFinish < plannedStart ? plannedStart : plannedFinish,
        plannedStart,
        weight: activityWeight(activity),
      };
    })
    .filter((activity): activity is ProjectSCurveActivity & {
      baselineFinish: Date;
      baselineStart: Date;
      earlyFinish: Date | null;
      earlyStart: Date | null;
      forecastFinishDate: Date | null;
      forecastStartDate: Date | null;
      lateFinish: Date | null;
      lateStart: Date | null;
      plannedFinish: Date;
      plannedStart: Date;
      weight: number;
    } => Boolean(activity));

  if (scheduledActivities.length === 0) return [];

  const allDateCandidates = scheduledActivities.flatMap((activity) => [
    activity.baselineStart,
    activity.baselineFinish,
    activity.earlyStart,
    activity.earlyFinish,
    activity.forecastStartDate,
    activity.forecastFinishDate,
    activity.lateStart,
    activity.lateFinish,
    activity.plannedStart,
    activity.plannedFinish,
  ]).filter((date): date is Date => Boolean(date));
  const start = new Date(Math.min(...allDateCandidates.map((date) => date.getTime())));
  const finish = new Date(Math.max(...allDateCandidates.map((date) => date.getTime())));
  const totalWeight = scheduledActivities.reduce((sum, activity) => sum + activity.weight, 0);
  const earnedWeight = scheduledActivities.reduce(
    (sum, activity) => sum + activity.weight * (clamp(activity.progress, 0, 100) / 100),
    0,
  );
  const actualFinishCandidates = scheduledActivities
    .flatMap((activity) => [parseDateValue(activity.actualFinish), parseDateValue(activity.actualStart)])
    .filter((date): date is Date => Boolean(date));
  const fallbackProgressDate = addDays(
    start,
    Math.round(((finish.getTime() - start.getTime()) / 86_400_000) * clamp(earnedWeight / totalWeight, 0, 1)),
  );
  const today = new Date();
  const dataDate =
    actualFinishCandidates.length > 0
      ? new Date(Math.max(...actualFinishCandidates.map((date) => date.getTime())))
      : today >= start && today <= finish
        ? today
        : fallbackProgressDate;
  const clippedDataDate = new Date(clamp(dataDate.getTime(), start.getTime(), finish.getTime()));
  const points: Date[] = [];

  for (let cursor = new Date(start); cursor <= finish; cursor = addDays(cursor, 7)) {
    points.push(new Date(cursor));
  }

  if (!points.some((point) => point.toDateString() === clippedDataDate.toDateString())) {
    points.push(clippedDataDate);
  }

  if (!points.some((point) => point.toDateString() === finish.toDateString())) {
    points.push(finish);
  }

  const sortedPoints = points.sort((first, second) => first.getTime() - second.getTime());
  const actualAtDataDate = (earnedWeight / totalWeight) * 100;

  function scheduleValue(
    point: Date,
    startKey: "baselineStart" | "earlyStart" | "lateStart" | "forecastStartDate" | "plannedStart",
    finishKey: "baselineFinish" | "earlyFinish" | "lateFinish" | "forecastFinishDate" | "plannedFinish",
  ) {
    const value =
      (scheduledActivities.reduce((sum, activity) => {
        const seriesStart = activity[startKey] ?? activity.plannedStart;
        const seriesFinish = activity[finishKey] ?? activity.plannedFinish;
        return sum + activity.weight * dateFraction(point, seriesStart, seriesFinish < seriesStart ? seriesStart : seriesFinish);
      }, 0) /
        totalWeight) *
      100;
    return clamp(value, 0, 100);
  }

  return sortedPoints.map((point) => {
    const planned = scheduleValue(point, "baselineStart", "baselineFinish");
    const early = scheduleValue(point, "earlyStart", "earlyFinish");
    const late = scheduleValue(point, "lateStart", "lateFinish");
    const isActualPoint = point <= clippedDataDate;
    const actual =
      isActualPoint
        ? (scheduledActivities.reduce((sum, activity) => {
            const actualStart = parseDateValue(activity.actualStart) ?? activity.plannedStart;
            const actualFinish = parseDateValue(activity.actualFinish) ?? clippedDataDate;
            const earned = activity.weight * (clamp(activity.progress, 0, 100) / 100);
            return sum + earned * dateFraction(point, actualStart, actualFinish < actualStart ? actualStart : actualFinish);
          }, 0) /
            totalWeight) *
          100
        : null;
    const explicitForecast = scheduleValue(point, "forecastStartDate", "forecastFinishDate");
    const forecast =
      scheduledActivities.some((activity) => activity.forecastStartDate || activity.forecastFinishDate)
        ? explicitForecast
        : point < clippedDataDate
          ? null
          : actualAtDataDate +
            (100 - actualAtDataDate) * smoothstep((point.getTime() - clippedDataDate.getTime()) / Math.max(finish.getTime() - clippedDataDate.getTime(), 1));

    return {
      actual: actual === null ? null : clamp(actual, 0, 100),
      baseline: planned,
      early,
      forecast: forecast === null ? null : clamp(forecast, 0, 100),
      late,
      period: formatCurvePeriod(point),
      planned: clamp(planned, 0, 100),
    };
  });
}

export function getProjectSCurveMetrics(
  activities: ProjectSCurveActivity[],
  curve: ProjectSCurvePoint[],
): ProjectSCurveMetrics {
  const currentCurvePoint = [...curve].reverse().find((point) => point.actual !== null);
  const earnedPlannedHours = activities.reduce(
    (sum, activity) => sum + activityWeight(activity) * (clamp(activity.progress, 0, 100) / 100),
    0,
  );
  const actualHours = activities.reduce((sum, activity) => sum + Math.max(activity.hhActual, 0), 0);

  return {
    actualProgress: currentCurvePoint?.actual ?? null,
    cpi: actualHours > 0 ? earnedPlannedHours / actualHours : null,
    forecast: curve.at(-1)?.forecast ?? null,
    plannedProgress: currentCurvePoint?.planned ?? null,
    spi:
      currentCurvePoint && currentCurvePoint.planned > 0 && currentCurvePoint.actual !== null
        ? currentCurvePoint.actual / currentCurvePoint.planned
        : null,
  };
}

type SupabaseLikeClient = {
  from: (table: string) => {
    select: (columns: string) => {
      eq: (column: string, value: string) => {
        eq: (column: string, value: string) => {
          order: (
            column: string,
            options?: { ascending?: boolean },
          ) => Promise<{
            data: ProjectWbsActivityRecord[] | null;
            error: { message: string } | null;
          }>;
        };
      };
    };
  };
};

export type ProjectWbsActivityRecord = {
  actual_finish: string | null;
  actual_start: string | null;
  baseline_finish?: string | null;
  baseline_start?: string | null;
  early_finish?: string | null;
  early_start?: string | null;
  forecast_finish?: string | null;
  forecast_start?: string | null;
  hh_actual: number | null;
  hh_planned: number | null;
  late_finish?: string | null;
  late_start?: string | null;
  physical_progress_percent: number | null;
  planned_duration_days: number | null;
  planned_finish: string | null;
  planned_start: string | null;
  status: string | null;
};

export function mapWbsActivityToSCurveActivity(
  activity: ProjectWbsActivityRecord,
): ProjectSCurveActivity {
  return {
    actualFinish: activity.actual_finish ?? "-",
    actualStart: activity.actual_start ?? "-",
    baselineFinish: activity.baseline_finish ?? activity.planned_finish ?? "-",
    baselineStart: activity.baseline_start ?? activity.planned_start ?? "-",
    durationDays: Number(activity.planned_duration_days ?? 0),
    earlyFinish: activity.early_finish ?? "-",
    earlyStart: activity.early_start ?? "-",
    forecastFinish: activity.forecast_finish ?? "-",
    forecastStart: activity.forecast_start ?? "-",
    hhActual: Number(activity.hh_actual ?? 0),
    hhPlanned: Number(activity.hh_planned ?? 0),
    lateFinish: activity.late_finish ?? "-",
    lateStart: activity.late_start ?? "-",
    plannedFinish: activity.planned_finish ?? "-",
    plannedStart: activity.planned_start ?? "-",
    progress: Number(activity.physical_progress_percent ?? 0),
  };
}

export async function getProjectSCurveData({
  companyId,
  projectId,
  supabase,
}: {
  companyId: string;
  projectId: string;
  supabase: unknown;
}) {
  const client = supabase as SupabaseLikeClient;
  const { data, error } = await client
    .from("project_wbs_activities")
    .select("planned_start,planned_finish,baseline_start,baseline_finish,early_start,early_finish,late_start,late_finish,forecast_start,forecast_finish,actual_start,actual_finish,planned_duration_days,physical_progress_percent,hh_planned,hh_actual,status")
    .eq("company_id", companyId)
    .eq("project_id", projectId)
    .order("planned_finish", { ascending: true });

  if (error) {
    return {
      activitiesCount: 0,
      curve: [],
      error: error.message,
      hasWbs: false,
      health: calculateProjectHealth({}),
      metrics: getProjectSCurveMetrics([], []),
    };
  }

  const activities = (data ?? []).map(mapWbsActivityToSCurveActivity);
  const curve = calculateProjectSCurve(activities);
  const metrics = getProjectSCurveMetrics(activities, curve);
  const delayedActivities = (data ?? []).filter((activity) => {
    const status = String(activity.status ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
    return status.includes("atras") || status.includes("critic");
  }).length;
  const hhPlanned = activities.reduce((sum, activity) => sum + activity.hhPlanned, 0);
  const hhActual = activities.reduce((sum, activity) => sum + activity.hhActual, 0);

  return {
    activitiesCount: activities.length,
    curve,
    error: null,
    hasWbs: activities.length > 0,
    health: calculateProjectHealth({
      actualProgress: metrics.actualProgress,
      cpi: metrics.cpi,
      delayedActivities,
      forecastCompletion: metrics.forecast,
      hhActual,
      hhPlanned,
      plannedProgress: metrics.plannedProgress,
      spi: metrics.spi,
      totalActivities: activities.length,
    }),
    metrics,
  };
}
import { calculateProjectHealth } from "@/lib/project-controls/health";
