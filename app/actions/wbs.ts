"use server";

import { revalidatePath } from "next/cache";
import { getActiveCompanyId } from "@/lib/companies/active-company";
import { createClient } from "@/lib/supabase/server";
import type { WbsImportRow } from "@/components/wbs/wbs-import-workspace";

function toDateOrNull(value: string) {
  if (!value || value === "-") return null;
  return Number.isNaN(new Date(value).getTime()) ? null : value;
}

export async function saveWbsImportAction({
  projectId,
  rows,
  sourceFileName,
}: {
  projectId: string;
  rows: WbsImportRow[];
  sourceFileName: string;
}) {
  const companyId = await getActiveCompanyId();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!companyId || !projectId) {
    return { error: "Empresa activa o proyecto no disponible.", inserted: 0, ok: false };
  }

  if (!user) {
    return { error: "Sesion no disponible.", inserted: 0, ok: false };
  }

  if (rows.length === 0) {
    return { error: "No hay actividades WBS para guardar.", inserted: 0, ok: false };
  }

  const importBatchId = crypto.randomUUID();
  const payload = rows.map((row) => ({
    actual_finish: toDateOrNull(row.actualFinish),
    actual_start: toDateOrNull(row.actualStart),
    activity_id: row.activityId,
    activity_name: row.activity,
    area: row.area || null,
    baseline_finish: toDateOrNull(row.baselineFinish ?? ""),
    baseline_start: toDateOrNull(row.baselineStart ?? ""),
    company_id: companyId,
    constraint_type: null,
    created_by: user.id,
    discipline: row.discipline || null,
    early_finish: toDateOrNull(row.earlyFinish ?? ""),
    early_start: toDateOrNull(row.earlyStart ?? ""),
    forecast_finish: toDateOrNull(row.forecastFinish ?? ""),
    forecast_start: toDateOrNull(row.forecastStart ?? ""),
    front: row.front || null,
    hh_actual: row.hhActual,
    hh_planned: row.hhPlanned,
    import_batch_id: importBatchId,
    late_finish: toDateOrNull(row.lateFinish ?? ""),
    late_start: toDateOrNull(row.lateStart ?? ""),
    physical_progress_percent: row.progress,
    planned_duration_days: row.durationDays || null,
    planned_finish: toDateOrNull(row.plannedFinish),
    planned_start: toDateOrNull(row.plannedStart),
    predecessors: row.predecessor === "-" ? null : row.predecessor,
    project_id: projectId,
    responsible: row.owner || null,
    source_file_name: sourceFileName || null,
    status: row.status,
    successors: null,
    total_float: null,
    wbs_code: row.wbsCode,
  }));

  const upsertResult = await supabase
    .from("project_wbs_activities")
    .upsert(payload, { onConflict: "company_id,project_id,activity_id" });

  if (!upsertResult.error) {
    revalidatePath(`/projects/${projectId}/control-tower`);
    revalidatePath(`/projects/${projectId}/control`);
    revalidatePath("/dashboard");
    revalidatePath("/portfolio");

    return { error: null, inserted: rows.length, ok: true };
  }

  const canFallbackToReplace =
    upsertResult.error.message.includes("unique") ||
    upsertResult.error.message.includes("constraint") ||
    upsertResult.error.message.includes("ON CONFLICT");

  if (!canFallbackToReplace) {
    return { error: upsertResult.error.message, inserted: 0, ok: false };
  }

  const activityIds = rows.map((row) => row.activityId).filter(Boolean);

  if (activityIds.length > 0) {
    const { error: deleteError } = await supabase
      .from("project_wbs_activities")
      .delete()
      .eq("company_id", companyId)
      .eq("project_id", projectId)
      .in("activity_id", activityIds);

    if (deleteError) {
      return {
        error: `No se pudieron reemplazar actividades existentes: ${deleteError.message}`,
        inserted: 0,
        ok: false,
      };
    }
  }

  const { error } = await supabase.from("project_wbs_activities").insert(payload);

  if (error) {
    return { error: error.message, inserted: 0, ok: false };
  }

  revalidatePath(`/projects/${projectId}/control-tower`);
  revalidatePath(`/projects/${projectId}/control`);
  revalidatePath("/dashboard");
  revalidatePath("/portfolio");

  return { error: null, inserted: rows.length, ok: true };
}
