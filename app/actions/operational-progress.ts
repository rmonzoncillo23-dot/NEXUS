"use server";

import { revalidatePath } from "next/cache";
import { calculateProjectHealth, type ProjectHealthScore } from "@/lib/project-controls/health";
import {
  calculateProjectSCurve,
  getProjectSCurveMetrics,
  mapWbsActivityToSCurveActivity,
  type ProjectWbsActivityRecord,
} from "@/lib/project-controls/s-curve";
import { getActiveCompanyId } from "@/lib/companies/active-company";
import { createClient } from "@/lib/supabase/server";

export type OperationalProgressStatus = "En curso" | "Planificada" | "Atrasada" | "Completada" | "Critica";

export type OperationalProgressSaveRow = {
  actualFinish: string;
  actualStart: string;
  comment: string;
  hhActual: number;
  id: string;
  progress: number;
  restriction: string;
  status: OperationalProgressStatus;
};

type SnapshotMetricPayload = {
  activitiesCount: number;
  activeCount: number;
  criticalCount: number;
  delayedCount: number;
  hhActual: number;
  hhPlanned: number;
  upcomingCount: number;
};

type FullWbsRecord = ProjectWbsActivityRecord & {
  activity_id: string | null;
  activity_name: string | null;
  constraint_type: string | null;
  id: string;
  operational_comment: string | null;
  operational_restriction: string | null;
  total_float: number | null;
  wbs_code: string | null;
};

function cleanDate(value: string) {
  if (!value || value === "-") return null;
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : value;
}

function clampPercent(value: number) {
  return Math.min(Math.max(Number(value) || 0, 0), 100);
}

function normalizeStatus(value: string): OperationalProgressStatus {
  const normalized = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  if (normalized.includes("critic")) return "Critica";
  if (normalized.includes("atras")) return "Atrasada";
  if (normalized.includes("complet")) return "Completada";
  if (normalized.includes("curso")) return "En curso";
  return "Planificada";
}

function statusKey(status: string | null) {
  return normalizeStatus(String(status ?? "Planificada"));
}

function buildTrend(currentScore: number, previousScore?: number | null) {
  if (previousScore === null || previousScore === undefined) return "estable";
  if (currentScore >= previousScore + 3) return "mejorando";
  if (currentScore <= previousScore - 3) return "deteriorando";
  return "estable";
}

function buildMetrics(records: FullWbsRecord[], cutoffDate: string): SnapshotMetricPayload & {
  health: ProjectHealthScore;
  metrics: ReturnType<typeof getProjectSCurveMetrics>;
} {
  const activities = records.map(mapWbsActivityToSCurveActivity);
  const curve = calculateProjectSCurve(activities);
  const metrics = getProjectSCurveMetrics(activities, curve);
  const cutoff = new Date(`${cutoffDate}T00:00:00`);
  const upcomingLimit = new Date(cutoff);
  upcomingLimit.setDate(upcomingLimit.getDate() + 14);
  const delayedCount = records.filter((row) => {
    const status = statusKey(row.status);
    return status === "Atrasada" || (row.planned_finish ? new Date(`${row.planned_finish}T00:00:00`) < cutoff && Number(row.physical_progress_percent ?? 0) < 100 : false);
  }).length;
  const criticalCount = records.filter((row) => {
    const totalFloat = Number(row.total_float ?? Number.NaN);
    return statusKey(row.status) === "Critica" || Boolean(row.constraint_type) || (Number.isFinite(totalFloat) && totalFloat <= 0);
  }).length;
  const activeCount = records.filter((row) => {
    const status = statusKey(row.status);
    const progress = Number(row.physical_progress_percent ?? 0);
    return status === "En curso" || status === "Atrasada" || status === "Critica" || (status !== "Completada" && progress < 100);
  }).length;
  const upcomingCount = records.filter((row) => {
    if (!row.planned_finish || statusKey(row.status) === "Completada") return false;
    const plannedFinish = new Date(`${row.planned_finish}T00:00:00`);
    return plannedFinish >= cutoff && plannedFinish <= upcomingLimit;
  }).length;
  const hhPlanned = activities.reduce((sum, activity) => sum + activity.hhPlanned, 0);
  const hhActual = activities.reduce((sum, activity) => sum + activity.hhActual, 0);
  const health = calculateProjectHealth({
    actualProgress: metrics.actualProgress,
    cpi: metrics.cpi,
    delayedActivities: delayedCount + criticalCount,
    forecastCompletion: metrics.forecast,
    hhActual,
    hhPlanned,
    plannedProgress: metrics.plannedProgress,
    spi: metrics.spi,
    totalActivities: records.length,
  });

  return {
    activeCount,
    activitiesCount: records.length,
    criticalCount,
    delayedCount,
    health,
    hhActual,
    hhPlanned,
    metrics,
    upcomingCount,
  };
}

export async function saveOperationalProgressAction({
  controlWeek,
  cutoffDate,
  projectId,
  rows,
}: {
  controlWeek: string;
  cutoffDate: string;
  projectId: string;
  rows: OperationalProgressSaveRow[];
}) {
  const companyId = await getActiveCompanyId();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!companyId || !projectId) {
    return { error: "Empresa activa o proyecto no disponible.", ok: false };
  }

  if (!user) {
    return { error: "Sesion no disponible.", ok: false };
  }

  if (!cutoffDate || Number.isNaN(new Date(`${cutoffDate}T00:00:00`).getTime())) {
    return { error: "Fecha de corte invalida.", ok: false };
  }

  if (rows.length === 0) {
    return { error: "No hay actividades para guardar.", ok: false };
  }

  for (const row of rows) {
    const { error } = await supabase
      .from("project_wbs_activities")
      .update({
        actual_finish: cleanDate(row.actualFinish),
        actual_start: cleanDate(row.actualStart),
        hh_actual: Math.max(Number(row.hhActual) || 0, 0),
        operational_comment: row.comment || null,
        operational_restriction: row.restriction || null,
        physical_progress_percent: clampPercent(row.progress),
        status: normalizeStatus(row.status),
        updated_by: user.id,
      })
      .eq("company_id", companyId)
      .eq("project_id", projectId)
      .eq("id", row.id);

    if (error) {
      return { error: error.message, ok: false };
    }
  }

  const { data: wbsRows, error: readError } = await supabase
    .from("project_wbs_activities")
    .select("id,wbs_code,activity_id,activity_name,planned_start,planned_finish,baseline_start,baseline_finish,early_start,early_finish,late_start,late_finish,forecast_start,forecast_finish,actual_start,actual_finish,planned_duration_days,physical_progress_percent,hh_planned,hh_actual,status,total_float,constraint_type,operational_comment,operational_restriction")
    .eq("company_id", companyId)
    .eq("project_id", projectId)
    .order("planned_finish", { ascending: true });

  if (readError) {
    return { error: readError.message, ok: false };
  }

  const records = (wbsRows ?? []) as FullWbsRecord[];
  const calculated = buildMetrics(records, cutoffDate);
  const { data: previousSnapshot } = await supabase
    .from("project_operational_progress_snapshots")
    .select("health_score")
    .eq("company_id", companyId)
    .eq("project_id", projectId)
    .lt("cutoff_date", cutoffDate)
    .order("cutoff_date", { ascending: false })
    .limit(1)
    .maybeSingle();
  const trend = buildTrend(calculated.health.score, Number(previousSnapshot?.health_score ?? Number.NaN));
  const hhVariance = calculated.hhActual - calculated.hhPlanned;
  const hhVariancePercent = calculated.hhPlanned > 0 ? (hhVariance / calculated.hhPlanned) * 100 : 0;

  const { data: snapshot, error: snapshotError } = await supabase
    .from("project_operational_progress_snapshots")
    .upsert(
      {
        active_count: calculated.activeCount,
        activities_count: calculated.activitiesCount,
        actual_progress: calculated.metrics.actualProgress,
        company_id: companyId,
        control_week: controlWeek || "Semana sin definir",
        cpi: calculated.metrics.cpi,
        created_by: user.id,
        critical_count: calculated.criticalCount,
        cutoff_date: cutoffDate,
        delayed_count: calculated.delayedCount,
        forecast_progress: calculated.metrics.forecast,
        health_score: calculated.health.score,
        health_status: calculated.health.health,
        hh_actual: calculated.hhActual,
        hh_planned: calculated.hhPlanned,
        hh_variance: hhVariance,
        hh_variance_percent: hhVariancePercent,
        metrics: {
          curveMetrics: calculated.metrics,
          health: calculated.health,
        },
        planned_progress: calculated.metrics.plannedProgress,
        project_id: projectId,
        spi: calculated.metrics.spi,
        trend,
        upcoming_count: calculated.upcomingCount,
      },
      { onConflict: "company_id,project_id,cutoff_date" },
    )
    .select("id")
    .single();

  if (snapshotError || !snapshot) {
    return { error: snapshotError?.message ?? "No fue posible guardar el snapshot.", ok: false };
  }

  const snapshotId = snapshot.id as string;
  const { error: deleteItemsError } = await supabase
    .from("project_operational_progress_snapshot_items")
    .delete()
    .eq("snapshot_id", snapshotId);

  if (deleteItemsError) {
    return { error: deleteItemsError.message, ok: false };
  }

  const snapshotItems = records.map((row) => ({
    actual_finish: row.actual_finish,
    actual_start: row.actual_start,
    activity_id: row.activity_id ?? "",
    activity_name: row.activity_name ?? "Actividad sin nombre",
    company_id: companyId,
    hh_actual: Number(row.hh_actual ?? 0),
    operational_comment: row.operational_comment,
    operational_restriction: row.operational_restriction,
    physical_progress_percent: Number(row.physical_progress_percent ?? 0),
    project_id: projectId,
    snapshot_id: snapshotId,
    status: statusKey(row.status),
    wbs_activity_id: row.id,
    wbs_code: row.wbs_code,
  }));

  const { error: itemsError } = await supabase
    .from("project_operational_progress_snapshot_items")
    .insert(snapshotItems);

  if (itemsError) {
    return { error: itemsError.message, ok: false };
  }

  revalidatePath("/dashboard");
  revalidatePath("/portfolio");
  revalidatePath("/control");
  revalidatePath("/carga-avance");
  revalidatePath(`/projects/${projectId}/control-tower`);
  revalidatePath(`/projects/${projectId}/control`);

  return {
    healthScore: calculated.health.score,
    ok: true,
    snapshotId,
    trend,
    updated: rows.length,
  };
}
