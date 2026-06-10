import { createClient } from "@/lib/supabase/server";

export type PhysicalProgressRow = {
  id: string;
  period_label: string;
  period_start: string;
  period_end: string;
  planned_progress: number | null;
  actual_progress: number | null;
  forecast_progress: number | null;
  comments: string | null;
  created_at: string | null;
};

export type FinancialControlRow = {
  id: string;
  period_label: string;
  bac: number | null;
  pv: number | null;
  ev: number | null;
  ac: number | null;
  eac: number | null;
  comments: string | null;
  created_at: string | null;
};

export type HoursControlRow = {
  id: string;
  period_label: string;
  discipline: string;
  planned_hours: number | null;
  actual_hours: number | null;
  forecast_hours: number | null;
  comments: string | null;
  created_at: string | null;
};

export type ControlIssue = {
  id: string;
  type: "Desviacion" | "QC" | "Inspeccion";
  title: string;
  priority: string;
  status: string;
  responsible: string;
  dueDate: string | null;
  href: string;
};

type InspectionRow = {
  id: string;
  inspected_activity: string | null;
  priority: string | null;
  responsible_name: string | null;
  commitment_date: string | null;
  status: string | null;
};

type QualityRow = {
  id: string;
  record_type: string | null;
  reference_code: string | null;
  responsible_name: string | null;
  commitment_date: string | null;
  status: string | null;
};

type DeviationRow = {
  id: string;
  description: string | null;
  priority: string | null;
  responsible: string | null;
  detection_date: string | null;
  status: string | null;
};

export function normalizeStatus(value?: string | null) {
  return (value ?? "").trim().toLowerCase();
}

export function isOpenInspection(status?: string | null) {
  const value = normalizeStatus(status);
  return value === "abierta" || value === "en seguimiento";
}

export function isOpenDeviation(status?: string | null) {
  const value = normalizeStatus(status);
  return value === "abierta" || value === "en seguimiento";
}

export function isPendingQuality(status?: string | null) {
  const value = normalizeStatus(status);
  return value === "abierto" || value === "en revision" || value === "en revisión";
}

export function getLatestPhysicalProgress(rows: PhysicalProgressRow[]) {
  return [...rows].sort((first, second) =>
    String(second.period_end ?? "").localeCompare(String(first.period_end ?? "")),
  )[0];
}

export function getLatestFinancialControl(rows: FinancialControlRow[]) {
  return [...rows].sort((first, second) =>
    String(second.created_at ?? "").localeCompare(String(first.created_at ?? "")),
  )[0];
}

export function getFinancialMetrics(row?: FinancialControlRow) {
  const bac = Number(row?.bac ?? 0);
  const pv = Number(row?.pv ?? 0);
  const ev = Number(row?.ev ?? 0);
  const ac = Number(row?.ac ?? 0);
  const eac = Number(row?.eac ?? 0);

  return {
    ac,
    bac,
    cpi: ac > 0 ? ev / ac : null,
    cv: ev - ac,
    eac,
    ev,
    pv,
    spi: pv > 0 ? ev / pv : null,
    sv: ev - pv,
    vac: bac - eac,
  };
}

export function getHoursMetrics(rows: HoursControlRow[]) {
  const planned = rows.reduce((sum, row) => sum + Number(row.planned_hours ?? 0), 0);
  const actual = rows.reduce((sum, row) => sum + Number(row.actual_hours ?? 0), 0);
  const forecast = rows.reduce((sum, row) => sum + Number(row.forecast_hours ?? 0), 0);

  return {
    actual,
    forecast,
    performance: actual > 0 ? planned / actual : null,
    planned,
    variance: actual - planned,
  };
}

export async function getProjectControlData(projectId: string, companyId?: string) {
  if (!companyId) {
    return {
      financial: [] as FinancialControlRow[],
      hours: [] as HoursControlRow[],
      issues: [] as ControlIssue[],
      physical: [] as PhysicalProgressRow[],
    };
  }

  const supabase = await createClient();
  const [physical, financial, hours, deviations, quality, inspections] =
    await Promise.all([
      supabase
        .from("project_physical_progress")
        .select("id,period_label,period_start,period_end,planned_progress,actual_progress,forecast_progress,comments,created_at")
        .eq("company_id", companyId)
        .eq("project_id", projectId)
        .order("period_start", { ascending: true }),
      supabase
        .from("project_financial_control")
        .select("id,period_label,bac,pv,ev,ac,eac,comments,created_at")
        .eq("company_id", companyId)
        .eq("project_id", projectId)
        .order("created_at", { ascending: false }),
      supabase
        .from("project_hours_control")
        .select("id,period_label,discipline,planned_hours,actual_hours,forecast_hours,comments,created_at")
        .eq("company_id", companyId)
        .eq("project_id", projectId)
        .order("created_at", { ascending: false }),
      supabase
        .from("ito_deviations")
        .select("id,description,priority,responsible,detection_date,status")
        .eq("company_id", companyId)
        .eq("project_id", projectId)
        .limit(80),
      supabase
        .from("ito_quality_records")
        .select("id,record_type,reference_code,responsible_name,commitment_date,status")
        .eq("company_id", companyId)
        .eq("project_id", projectId)
        .limit(80),
      supabase
        .from("ito_inspections")
        .select("id,inspected_activity,priority,responsible_name,commitment_date,status")
        .eq("company_id", companyId)
        .eq("project_id", projectId)
        .limit(80),
    ]);

  const openDeviations = ((deviations.data ?? []) as DeviationRow[])
    .filter((deviation) => isOpenDeviation(deviation.status))
    .map((deviation) => ({
      dueDate: deviation.detection_date,
      href: `/projects/${projectId}/services/ito?tab=deviations&deviationId=${deviation.id}&drawer=detail`,
      id: deviation.id,
      priority: deviation.priority ?? "Media",
      responsible: deviation.responsible ?? "Sin responsable",
      status: deviation.status ?? "Abierta",
      title: deviation.description ?? "Desviacion tecnica abierta",
      type: "Desviacion" as const,
    }));
  const pendingQuality = ((quality.data ?? []) as QualityRow[])
    .filter((record) => isPendingQuality(record.status))
    .map((record) => ({
      dueDate: record.commitment_date,
      href: `/projects/${projectId}/services/ito?tab=quality&qualityId=${record.id}&drawer=detail`,
      id: record.id,
      priority: record.record_type ?? "QC",
      responsible: record.responsible_name ?? "Sin responsable",
      status: record.status ?? "Abierto",
      title: `${record.record_type ?? "QC"} ${record.reference_code ?? ""}`.trim(),
      type: "QC" as const,
    }));
  const openInspections = ((inspections.data ?? []) as InspectionRow[])
    .filter((inspection) => isOpenInspection(inspection.status))
    .map((inspection) => ({
      dueDate: inspection.commitment_date,
      href: `/projects/${projectId}/services/ito?tab=inspections&inspectionId=${inspection.id}&drawer=detail`,
      id: inspection.id,
      priority: inspection.priority ?? "Media",
      responsible: inspection.responsible_name ?? "Sin responsable",
      status: inspection.status ?? "Abierta",
      title: inspection.inspected_activity ?? "Inspeccion abierta",
      type: "Inspeccion" as const,
    }));

  return {
    financial: (financial.data ?? []) as FinancialControlRow[],
    hours: (hours.data ?? []) as HoursControlRow[],
    issues: [...openDeviations, ...pendingQuality, ...openInspections],
    physical: (physical.data ?? []) as PhysicalProgressRow[],
  };
}
