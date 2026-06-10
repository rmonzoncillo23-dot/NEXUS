import Link from "next/link";
import {
  AlertTriangle,
  ClipboardCheck,
  FileCheck2,
  FileText,
  Gauge,
  HardHat,
  ListChecks,
  ShieldAlert,
} from "lucide-react";
import {
  ItoDeviationActionForm,
  ItoDeviationClosureForm,
  ItoDeviationForm,
  ItoDeviationStatusForm,
  ItoInspectionActionForm,
  ItoInspectionClosureForm,
  ItoInspectionForm,
  ItoInspectionReassignForm,
  ItoQualityActionForm,
  ItoQualityClosureForm,
  ItoQualityRecordForm,
  ItoQualityStatusForm,
  ItoValidatedProgressForm,
} from "@/components/ito/ito-forms";
import { ProjectStatusBadge } from "@/components/projects/project-status-badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getActiveCompanyId } from "@/lib/companies/active-company";
import { ITO_REPORT_PLACEHOLDERS } from "@/lib/ito/constants";
import { createClient } from "@/lib/supabase/server";
import type { ProjectService, ProjectSummary } from "@/types/database";

type ItoPageProps = {
  params: Promise<{
    projectId: string;
  }>;
  searchParams: Promise<{
    tab?: string;
    inspectionId?: string;
    qualityId?: string;
    deviationId?: string;
    drawer?: "detail" | "manage" | "close";
    error?: string;
    success?: string;
  }>;
};

type ItoInspection = {
  id: string;
  inspection_date: string;
  discipline: string;
  work_front: string;
  area: string | null;
  contractor: string | null;
  inspected_activity: string;
  activity_description: string | null;
  technical_reference: string | null;
  reference_document: string | null;
  inspector_name: string;
  result: string;
  observations: string | null;
  risks_detected: string | null;
  technical_recommendation: string | null;
  priority: string;
  assigned_to: string | null;
  responsible_name: string | null;
  commitment_date: string | null;
  status: string;
  closed_by: string | null;
  closed_at: string | null;
  closure_comment: string | null;
  final_result: string | null;
};

type ItoInspectionActionItem = {
  id: string;
  inspection_id: string;
  action_description: string;
  responsible_name: string;
  commitment_date: string | null;
  status: string;
  progress_comment: string | null;
  created_at: string;
};

type AuditLogEntry = {
  id: string;
  action: string;
  operation: string;
  resource_type: string;
  resource_id: string;
  user_id: string | null;
  old_data: Record<string, unknown> | null;
  new_data: Record<string, unknown> | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
  profiles?:
    | {
        full_name: string | null;
        email: string | null;
      }
    | {
        full_name: string | null;
        email: string | null;
      }[]
    | null;
};

type ProjectUserOption = {
  id: string;
  label: string;
};

type ItoQualityRecord = {
  id: string;
  record_type: string;
  reference_code: string;
  contractor: string;
  discipline: string;
  activity: string;
  work_front: string | null;
  result: string;
  status: string;
  responsible_name: string;
  commitment_date: string | null;
  observations: string | null;
  technical_recommendation: string | null;
  closed_by: string | null;
  closed_at: string | null;
  closure_comment: string | null;
  final_result: string | null;
};

type ItoQualityActionItem = {
  id: string;
  quality_record_id: string;
  action_description: string;
  responsible: string;
  due_date: string | null;
  status: string;
  progress_comment: string | null;
  created_at: string;
};

type ItoDeviation = {
  id: string;
  detection_date: string;
  discipline: string | null;
  work_front: string | null;
  location: string;
  impact_type: string;
  description: string;
  preliminary_cause?: string | null;
  potential_impact?: string | null;
  recommended_action?: string | null;
  responsible: string;
  commitment_date?: string | null;
  priority: string | null;
  status: string;
  comments?: string | null;
  closed_by?: string | null;
  closed_at?: string | null;
  closure_comment?: string | null;
  final_result?: string | null;
};

type ItoDeviationActionItem = {
  id: string;
  deviation_id: string;
  action_description: string;
  responsible_name: string;
  commitment_date: string | null;
  status: string;
  progress_comment: string | null;
  created_at: string;
};

type ItoValidatedProgress = {
  id: string;
  progress_date: string;
  activity_name: string;
  contractor_reported_progress: number;
  ito_validated_progress: number;
  progress_difference: number;
  linked_to_payment_status: boolean;
  status: string;
};

async function getProject(projectId: string, companyId?: string) {
  if (!companyId) {
    return null;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    .select("id,company_id,name,code,description,location,client_name,start_date,end_date,status,baseline_budget,currency")
    .eq("company_id", companyId)
    .eq("id", projectId)
    .maybeSingle();

  if (error) {
    return null;
  }

  return data as ProjectSummary | null;
}

async function getItoService(projectId: string, companyId?: string) {
  if (!companyId) {
    return null;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("project_services")
    .select("id,company_id,project_id,service_key,service_name,uds_group,discipline_name,status,disciplines")
    .eq("company_id", companyId)
    .eq("project_id", projectId)
    .eq("discipline_name", "ITO")
    .maybeSingle();

  if (error) {
    return null;
  }

  return data as ProjectService | null;
}

async function getItoData(projectId: string, companyId?: string) {
  if (!companyId) {
    return {
      inspections: [],
      inspectionActions: [],
      qualityRecords: [],
      qualityActions: [],
      deviations: [],
      deviationsError: null,
      deviationActions: [],
      progress: [],
      auditLogs: [],
      projectUsers: [],
      reportsCount: 0,
      currentUserId: null,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const [inspections, inspectionActions, qualityRecords, qualityActions, deviations, deviationActions, progress, reports, auditLogs, projectUsers] =
    await Promise.all([
      supabase
        .from("ito_inspections")
        .select("id,inspection_date,discipline,work_front,area,contractor,inspected_activity,activity_description,technical_reference,reference_document,inspector_name,result,observations,risks_detected,technical_recommendation,priority,assigned_to,responsible_name,commitment_date,status,closed_by,closed_at,closure_comment,final_result")
        .eq("company_id", companyId)
        .eq("project_id", projectId)
        .order("inspection_date", { ascending: false })
        .limit(20),
      supabase
        .from("ito_inspection_actions")
        .select("id,inspection_id,action_description,responsible_name,commitment_date,status,progress_comment,created_at")
        .eq("company_id", companyId)
        .eq("project_id", projectId)
        .order("created_at", { ascending: false })
        .limit(100),
      supabase
        .from("ito_quality_records")
        .select("id,record_type,reference_code,contractor,discipline,activity,work_front,result,status,responsible_name,commitment_date,observations,technical_recommendation,closed_by,closed_at,closure_comment,final_result")
        .eq("company_id", companyId)
        .eq("project_id", projectId)
        .order("created_at", { ascending: false })
        .limit(20),
      supabase
        .from("ito_quality_actions")
        .select("id,quality_record_id,action_description,responsible,due_date,status,progress_comment,created_at")
        .eq("company_id", companyId)
        .eq("project_id", projectId)
        .order("created_at", { ascending: false })
        .limit(100),
      supabase
        .from("ito_deviations")
        .select("id,detection_date,discipline,impact_type,priority,responsible,status,work_front,location,description")
        .eq("company_id", companyId)
        .eq("project_id", projectId)
        .order("detection_date", { ascending: false })
        .limit(20),
      supabase
        .from("ito_deviation_actions")
        .select("id,deviation_id,action_description,responsible_name,commitment_date,status,progress_comment,created_at")
        .eq("company_id", companyId)
        .eq("project_id", projectId)
        .order("created_at", { ascending: false })
        .limit(100),
      supabase
        .from("ito_validated_progress")
        .select("id,progress_date,activity_name,contractor_reported_progress,ito_validated_progress,progress_difference,linked_to_payment_status,status")
        .eq("company_id", companyId)
        .eq("project_id", projectId)
        .order("progress_date", { ascending: false })
        .limit(20),
      supabase
        .from("ito_reports")
        .select("id", { count: "exact", head: true })
        .eq("company_id", companyId)
        .eq("project_id", projectId),
      supabase
        .from("audit_logs")
        .select("id,action,operation,resource_type,resource_id,user_id,old_data,new_data,metadata,created_at,profiles(full_name,email)")
        .eq("company_id", companyId)
        .eq("project_id", projectId)
        .in("resource_type", ["ito_inspections", "ito_inspection_actions", "ito_quality_records", "ito_quality_actions", "ito_deviations", "ito_deviation_actions"])
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("project_memberships")
        .select("user_id,profiles(id,full_name,email)")
        .eq("company_id", companyId)
        .eq("project_id", projectId)
        .eq("status", "active"),
    ]);

  const userOptions = ((projectUsers.data ?? []) as Array<{
    user_id: string;
    profiles:
      | { id: string; full_name: string | null; email: string | null }
      | { id: string; full_name: string | null; email: string | null }[]
      | null;
  }>).map((membership) => {
    const profile = Array.isArray(membership.profiles)
      ? membership.profiles[0]
      : membership.profiles;

    return {
      id: membership.user_id,
      label: profile?.full_name || profile?.email || membership.user_id,
    };
  });

  return {
    inspections: (inspections.data ?? []) as ItoInspection[],
    inspectionActions: (inspectionActions.data ?? []) as ItoInspectionActionItem[],
    qualityRecords: (qualityRecords.data ?? []) as ItoQualityRecord[],
    qualityActions: (qualityActions.data ?? []) as ItoQualityActionItem[],
    deviations: (deviations.data ?? []) as ItoDeviation[],
    deviationsError: deviations.error?.message ?? null,
    deviationActions: (deviationActions.data ?? []) as ItoDeviationActionItem[],
    progress: (progress.data ?? []) as ItoValidatedProgress[],
    auditLogs: (auditLogs.data ?? []) as AuditLogEntry[],
    projectUsers: userOptions as ProjectUserOption[],
    reportsCount: reports.count ?? 0,
    currentUserId: user?.id ?? null,
  };
}

function TabLink({
  active,
  href,
  label,
}: {
  active: boolean;
  href: string;
  label: string;
}) {
  return (
    <Link
      className={
        active
          ? "rounded-md bg-blue-800 px-3 py-2 text-sm font-semibold text-white shadow-[0_8px_22px_rgba(30,64,175,0.24)]"
          : "rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm transition-all hover:-translate-y-px hover:border-blue-300 hover:bg-blue-50 hover:text-blue-900"
      }
      href={href}
    >
      {label}
    </Link>
  );
}

function KpiCard({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string | number;
}) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <CardDescription className="font-bold uppercase tracking-[0.08em]">{label}</CardDescription>
          <div className="flex h-10 w-10 items-center justify-center rounded-md border border-blue-200 bg-blue-50 text-blue-800 shadow-inner">
            <Icon className="h-4 w-4" />
          </div>
        </div>
        <CardTitle className="text-5xl font-bold text-slate-950">{value}</CardTitle>
      </CardHeader>
    </Card>
  );
}

function StatusBadge({ status }: { status: string }) {
  const className =
    status === "Cerrada"
      ? "border-emerald-300 bg-emerald-50 text-emerald-700"
      : status === "En seguimiento"
        ? "border-amber-300 bg-amber-50 text-amber-700"
        : "border-blue-300 bg-blue-50 text-blue-800";

  return (
    <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold shadow-[0_1px_1px_rgba(15,23,42,0.04)] ${className}`}>
      {status}
    </span>
  );
}

function normalizeDeviationStatus(status?: string | null) {
  const normalized = (status ?? "").trim().toLowerCase();

  if (normalized === "abierta") {
    return "Abierta";
  }

  if (normalized === "en seguimiento") {
    return "En seguimiento";
  }

  if (normalized === "mitigada") {
    return "Mitigada";
  }

  if (normalized === "cerrada") {
    return "Cerrada";
  }

  return status || "Abierta";
}

function isOpenDeviationStatus(status?: string | null) {
  const normalized = normalizeDeviationStatus(status);
  return normalized === "Abierta" || normalized === "En seguimiento";
}

function PriorityBadge({ priority }: { priority: string }) {
  const className =
    priority === "Crítica"
      ? "border-red-300 bg-red-50 text-red-700"
      : priority === "Alta"
        ? "border-orange-300 bg-orange-50 text-orange-700"
        : priority === "Media"
          ? "border-amber-300 bg-amber-50 text-amber-700"
          : "border-slate-300 bg-slate-100 text-slate-700";

  return (
    <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold shadow-[0_1px_1px_rgba(15,23,42,0.04)] ${className}`}>
      {priority}
    </span>
  );
}

function ResultBadge({ result }: { result: string }) {
  const className =
    result === "Conforme"
      ? "border-emerald-300 bg-emerald-50 text-emerald-700"
      : result === "Observado"
        ? "border-amber-300 bg-amber-50 text-amber-700"
        : "border-red-300 bg-red-50 text-red-700";

  return (
    <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold shadow-[0_1px_1px_rgba(15,23,42,0.04)] ${className}`}>
      {result}
    </span>
  );
}

function QualityTypeBadge({ type }: { type: string }) {
  const className =
    type === "PNC" || type === "NC"
      ? "border-red-300 bg-red-50 text-red-700"
      : type === "HP" || type === "WP"
        ? "border-violet-300 bg-violet-50 text-violet-700"
        : type === "PIE"
          ? "border-blue-300 bg-blue-50 text-blue-800"
          : "border-slate-300 bg-slate-100 text-slate-700";

  return (
    <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold shadow-[0_1px_1px_rgba(15,23,42,0.04)] ${className}`}>
      {type}
    </span>
  );
}

function QualityStatusBadge({ status }: { status: string }) {
  const className =
    status === "Aprobado" || status === "Cerrado"
      ? "border-emerald-300 bg-emerald-50 text-emerald-700"
      : status === "Rechazado"
        ? "border-red-300 bg-red-50 text-red-700"
        : status === "En revisión"
          ? "border-amber-300 bg-amber-50 text-amber-700"
          : "border-blue-300 bg-blue-50 text-blue-800";

  return (
    <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold shadow-[0_1px_1px_rgba(15,23,42,0.04)] ${className}`}>
      {status}
    </span>
  );
}

function ActionStatusBadge({ status }: { status: string }) {
  const className =
    status === "Completada"
      ? "border-emerald-300 bg-emerald-50 text-emerald-700"
      : status === "En ejecución"
        ? "border-amber-300 bg-amber-50 text-amber-700"
        : "border-blue-300 bg-blue-50 text-blue-800";

  return (
    <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold shadow-[0_1px_1px_rgba(15,23,42,0.04)] ${className}`}>
      {status}
    </span>
  );
}

function DetailItem({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="rounded-md border border-slate-300 bg-white px-3 py-2 shadow-[0_1px_2px_rgba(15,23,42,0.05)]">
      <div className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">
        {label}
      </div>
      <div className="mt-1 text-sm font-medium text-slate-950">{value || "No definido"}</div>
    </div>
  );
}

function getAuditValue(data: Record<string, unknown> | null, key: string) {
  const value = data?.[key];
  return typeof value === "string" && value.trim() ? value : null;
}

function getAuditUserLabel(log: AuditLogEntry) {
  const profile = Array.isArray(log.profiles) ? log.profiles[0] : log.profiles;
  return profile?.full_name || profile?.email || "Usuario no disponible";
}

function formatAuditDate(value: string) {
  return new Intl.DateTimeFormat("es-CL", {
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(value));
}

function buildAuditEvent(log: AuditLogEntry) {
  const previousStatus = getAuditValue(log.old_data, "status");
  const newStatus = getAuditValue(log.new_data, "status");
  const previousResponsible = getAuditValue(log.old_data, "responsible_name");
  const newResponsible =
    getAuditValue(log.new_data, "responsible_name") ||
    getAuditValue(log.new_data, "responsible");
  const previousPriority = getAuditValue(log.old_data, "priority");
  const newPriority = getAuditValue(log.new_data, "priority");
  const finalResult = getAuditValue(log.new_data, "final_result");
  const closureComment = getAuditValue(log.new_data, "closure_comment");
  const actionDescription = getAuditValue(log.new_data, "action_description");
  const progressComment = getAuditValue(log.new_data, "progress_comment");

  if (
    log.resource_type === "ito_inspection_actions" ||
    log.resource_type === "ito_quality_actions" ||
    log.resource_type === "ito_deviation_actions"
  ) {
    const isQualityAction = log.resource_type === "ito_quality_actions";
    const isDeviationAction = log.resource_type === "ito_deviation_actions";

    if (log.operation === "insert") {
      return {
        comment: actionDescription || progressComment,
        label: isQualityAction
          ? "Acción QC agregada"
          : isDeviationAction
            ? "Acción de desviación agregada"
            : "Acción de seguimiento agregada",
        previousStatus,
        newStatus,
        tone: "blue",
      };
    }

    if (previousStatus !== newStatus && newStatus === "Completada") {
      return {
        comment: progressComment || actionDescription,
        label: "Acción completada",
        previousStatus,
        newStatus,
        tone: "emerald",
      };
    }

    return {
      comment: progressComment || actionDescription,
      label: isQualityAction
        ? "Acción QC actualizada"
        : isDeviationAction
          ? "Acción de desviación actualizada"
          : "Acción de seguimiento actualizada",
      previousStatus,
      newStatus,
      tone: "slate",
    };
  }

  if (log.operation === "insert") {
    const isQualityRecord = log.resource_type === "ito_quality_records";
    const isDeviation = log.resource_type === "ito_deviations";

    return {
      comment: isQualityRecord
        ? getAuditValue(log.new_data, "reference_code")
        : isDeviation
          ? getAuditValue(log.new_data, "description")
          : getAuditValue(log.new_data, "inspected_activity"),
      label: isQualityRecord
        ? "Registro QC creado"
        : isDeviation
          ? "Desviación creada"
          : "Inspección creada",
      previousStatus,
      newStatus,
      tone: "emerald",
    };
  }

  if (finalResult || newStatus === "Cerrada") {
    const isQualityRecord = log.resource_type === "ito_quality_records";
    const isDeviation = log.resource_type === "ito_deviations";

    return {
      comment: finalResult
        ? `Resultado final: ${finalResult}`
        : closureComment,
      label: isQualityRecord
        ? "Registro QC cerrado"
        : isDeviation
          ? "Desviación cerrada"
          : "Inspección cerrada",
      previousStatus,
      newStatus,
      tone: "emerald",
    };
  }

  if (previousStatus !== newStatus && newStatus) {
    return {
      comment: null,
      label: "Estado actualizado",
      previousStatus,
      newStatus,
      tone: "amber",
    };
  }

  if (previousResponsible !== newResponsible && newResponsible) {
    return {
      comment: `Responsable: ${newResponsible}`,
      label: "Responsable actualizado",
      previousStatus: previousResponsible,
      newStatus: newResponsible,
      tone: "blue",
    };
  }

  if (previousPriority !== newPriority && newPriority) {
    return {
      comment: `Prioridad: ${newPriority}`,
      label: "Prioridad actualizada",
      previousStatus: previousPriority,
      newStatus: newPriority,
      tone: "amber",
    };
  }

  return {
    comment: getAuditValue(log.metadata, "comment"),
    label:
      log.resource_type === "ito_quality_records"
        ? "Registro QC actualizado"
        : log.resource_type === "ito_deviations"
          ? "Desviación actualizada"
          : "Inspección actualizada",
    previousStatus,
    newStatus,
    tone: "slate",
  };
}

function TimelineDot({ tone }: { tone: string }) {
  const className =
    tone === "emerald"
      ? "border-emerald-200 bg-emerald-600"
      : tone === "amber"
        ? "border-amber-200 bg-amber-500"
        : tone === "blue"
          ? "border-blue-200 bg-blue-600"
          : "border-slate-200 bg-slate-500";

  return (
    <span className={`mt-1 h-3 w-3 rounded-full border-2 ${className}`} />
  );
}

export default async function ItoServicePage({
  params,
  searchParams,
}: ItoPageProps) {
  const { projectId } = await params;
  const query = await searchParams;
  const activeCompanyId = await getActiveCompanyId();
  const project = await getProject(projectId, activeCompanyId);
  const itoService = await getItoService(projectId, activeCompanyId);
  const tab = query.tab ?? "summary";

  if (!project) {
    return (
      <div className="mx-auto max-w-4xl rounded-lg border border-dashed bg-white p-8 text-center text-sm text-muted-foreground">
        Proyecto no encontrado para la empresa activa.
      </div>
    );
  }

  if (!itoService) {
    return (
      <div className="mx-auto flex max-w-4xl flex-col gap-4 rounded-lg border border-dashed bg-white p-8 text-center">
        <h1 className="text-xl font-semibold text-slate-950">
          ITO no está asociado a este proyecto
        </h1>
        <p className="text-sm text-muted-foreground">
          Para abrir el módulo operacional ITO, primero asocia la disciplina ITO
          en Servicios Base del proyecto.
        </p>
        <div className="flex justify-center gap-2">
          <Button asChild variant="outline">
            <Link href={`/projects/${project.id}`}>Volver al proyecto</Link>
          </Button>
          <Button asChild>
            <Link href={`/projects/${project.id}?mode=services`}>
              Editar servicios
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  const data = await getItoData(projectId, activeCompanyId);
  const drawerMode = query.drawer ?? null;
  const selectedInspection =
    drawerMode && query.inspectionId
      ? data.inspections.find((inspection) => inspection.id === query.inspectionId) ?? null
      : null;
  const selectedInspectionActions = selectedInspection
    ? data.inspectionActions.filter(
        (action) => action.inspection_id === selectedInspection.id,
      )
    : [];
  const selectedInspectionAudit = selectedInspection
    ? data.auditLogs.filter(
        (log) =>
          log.resource_id === selectedInspection.id ||
          selectedInspectionActions.some((action) => action.id === log.resource_id),
      )
    : [];
  const selectedQualityRecord =
    drawerMode && query.qualityId
      ? data.qualityRecords.find((record) => record.id === query.qualityId) ?? null
      : null;
  const selectedQualityActions = selectedQualityRecord
    ? data.qualityActions.filter(
        (action) => action.quality_record_id === selectedQualityRecord.id,
      )
    : [];
  const selectedQualityAudit = selectedQualityRecord
    ? data.auditLogs.filter(
        (log) =>
          log.resource_id === selectedQualityRecord.id ||
          selectedQualityActions.some((action) => action.id === log.resource_id),
      )
    : [];
  const canCloseSelectedQuality =
    selectedQualityRecord?.status === "Aprobado" ||
    (selectedQualityRecord?.status === "Abierto" &&
      selectedQualityActions.length === 0);
  const selectedDeviation =
    drawerMode && query.deviationId
      ? data.deviations.find((deviation) => deviation.id === query.deviationId) ?? null
      : null;
  const selectedDeviationActions = selectedDeviation
    ? data.deviationActions.filter(
        (action) => action.deviation_id === selectedDeviation.id,
      )
    : [];
  const selectedDeviationAudit = selectedDeviation
    ? data.auditLogs.filter(
        (log) =>
          log.resource_id === selectedDeviation.id ||
          selectedDeviationActions.some((action) => action.id === log.resource_id),
      )
    : [];
  const selectedDeviationStatus = normalizeDeviationStatus(selectedDeviation?.status);
  const canCloseSelectedDeviation =
    selectedDeviationStatus === "Mitigada" ||
    selectedDeviationStatus === "En seguimiento" ||
    (selectedDeviationStatus === "Abierta" &&
      selectedDeviationActions.length === 0);
  const inspectionsPending = data.inspections.filter(
    (inspection) => inspection.status !== "Cerrada",
  ).length;
  const openInspectionRisks = data.inspections.filter(
    (inspection) =>
      inspection.status !== "Cerrada" &&
      (inspection.result !== "Conforme" ||
        Boolean(inspection.risks_detected?.trim())),
  ).length;
  const openNonConformities = data.qualityRecords.filter(
    (record) => ["PNC", "NC"].includes(record.record_type) && record.status !== "Cerrado",
  ).length;
  const openDeviations = data.deviations.filter((deviation) =>
    isOpenDeviationStatus(deviation.status),
  ).length;
  const reviewedProtocols = data.qualityRecords.filter(
    (record) =>
      record.record_type === "Protocolo" &&
      ["Aprobado", "Rechazado", "Cerrado"].includes(record.status),
  ).length;
  const hpWpAttended = data.qualityRecords.filter((record) =>
    ["HP", "WP"].includes(record.record_type) &&
      ["Aprobado", "Cerrado"].includes(record.status),
  ).length;
  const validatedProgress =
    data.progress.length > 0
      ? Math.round(
          data.progress.reduce(
            (sum, item) => sum + Number(item.ito_validated_progress),
            0,
          ) / data.progress.length,
        )
      : 0;
  const today = new Date().toISOString().slice(0, 10);
  const myInspections = data.currentUserId
    ? data.inspections.filter(
        (inspection) =>
          inspection.assigned_to === data.currentUserId ||
          inspection.closed_by === data.currentUserId,
      )
    : [];
  const myOpenInspections = myInspections.filter(
    (inspection) => inspection.status === "Abierta",
  ).length;
  const myFollowUpInspections = myInspections.filter(
    (inspection) => inspection.status === "En seguimiento",
  ).length;
  const pendingActions = data.inspectionActions.filter(
    (action) => action.status !== "Completada",
  );
  const dueSoonActions = pendingActions.filter(
    (action) => action.commitment_date && action.commitment_date >= today,
  ).length;
  const overdueInspections = data.inspections.filter(
    (inspection) =>
      inspection.status !== "Cerrada" &&
      inspection.commitment_date &&
      inspection.commitment_date < today,
  ).length;

  const basePath = `/projects/${project.id}/services/ito`;

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <section className="rounded-lg border border-slate-300/90 bg-[linear-gradient(135deg,#ffffff_0%,#f8fafc_46%,#dbeafe_100%)] p-7 shadow-[0_1px_2px_rgba(15,23,42,0.07),0_22px_58px_rgba(15,23,42,0.1)]">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">
              ITO / Inspección Técnica de Obras
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <h1 className="text-3xl font-semibold tracking-normal text-slate-950">
                Centro de control ITO
              </h1>
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                {itoService.status === "active" ? "Servicio activo" : "Servicio inactivo"}
              </span>
            </div>
            <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
              {project.name} · Mandante: {project.client_name ?? "No definido"}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link href={`/projects/${project.id}`}>Volver al proyecto</Link>
            </Button>
            <ProjectStatusBadge status={project.status} />
          </div>
        </div>
      </section>

      {query.error ? (
        <div
          className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          role="alert"
        >
          {query.error}
        </div>
      ) : null}

      {query.success ? (
        <div
          className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
          role="status"
        >
          {query.success}
        </div>
      ) : null}

      <section className="grid gap-4 md:grid-cols-4">
        <KpiCard icon={HardHat} label="Inspecciones ejecutadas" value={data.inspections.length} />
        <KpiCard icon={ListChecks} label="Inspecciones pendientes" value={inspectionsPending} />
        <KpiCard icon={ShieldAlert} label="Riesgos técnicos abiertos" value={openInspectionRisks + openNonConformities + openDeviations} />
        <KpiCard icon={AlertTriangle} label="Desviaciones abiertas" value={openDeviations} />
        <KpiCard icon={FileCheck2} label="Protocolos revisados" value={reviewedProtocols} />
        <KpiCard icon={ClipboardCheck} label="HP/WP atendidos" value={hpWpAttended} />
        <KpiCard icon={Gauge} label="Avance físico validado" value={`${validatedProgress}%`} />
        <KpiCard icon={FileText} label="Reportes emitidos" value={data.reportsCount} />
      </section>

      <nav className="flex flex-wrap gap-2">
        <TabLink active={tab === "summary"} href={basePath} label="Resumen" />
        <TabLink active={tab === "inspections"} href={`${basePath}?tab=inspections`} label="Inspecciones" />
        <TabLink active={tab === "quality"} href={`${basePath}?tab=quality`} label="QC / Protocolos" />
        <TabLink active={tab === "deviations"} href={`${basePath}?tab=deviations`} label="Desviaciones" />
        <TabLink active={tab === "progress"} href={`${basePath}?tab=progress`} label="Avance Validado" />
        <TabLink active={tab === "reports"} href={`${basePath}?tab=reports`} label="Reportes" />
      </nav>

      {tab === "summary" ? (
        <section className="grid gap-4 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle>Riesgos técnicos abiertos</CardTitle>
              <CardDescription>NC, PNC y desviaciones no cerradas.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-semibold text-slate-950">
                {openInspectionRisks + openNonConformities + openDeviations}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Últimas inspecciones</CardTitle>
              <CardDescription>Actividad ITO reciente en terreno.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.inspections.slice(0, 3).map((inspection) => (
                <div className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm" key={inspection.id}>
                  <div className="font-semibold text-slate-950">{inspection.inspected_activity}</div>
                  <div className="text-muted-foreground">{inspection.work_front} · {inspection.result}</div>
                </div>
              ))}
              {data.inspections.length === 0 ? (
                <div className="text-sm text-muted-foreground">Sin inspecciones registradas.</div>
              ) : null}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Foco operacional</CardTitle>
              <CardDescription>Control de calidad, avance y desviaciones.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-slate-700">
              <div className="rounded-md bg-slate-50 px-3 py-2">Protocolos / PIE bajo revisión: {reviewedProtocols}</div>
              <div className="rounded-md bg-slate-50 px-3 py-2">HP/WP atendidos: {hpWpAttended}</div>
              <div className="rounded-md bg-slate-50 px-3 py-2">Avance validado promedio: {validatedProgress}%</div>
            </CardContent>
          </Card>
        </section>
      ) : null}

      {tab === "inspections" ? (
        <>
        <section className="grid gap-4 md:grid-cols-3 xl:grid-cols-6">
          <Card>
            <CardHeader>
              <CardDescription>Mis inspecciones</CardDescription>
              <CardTitle className="text-3xl">{myInspections.length}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader>
              <CardDescription>Abiertas</CardDescription>
              <CardTitle className="text-3xl">{myOpenInspections}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader>
              <CardDescription>En seguimiento</CardDescription>
              <CardTitle className="text-3xl">{myFollowUpInspections}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader>
              <CardDescription>Acciones pendientes</CardDescription>
              <CardTitle className="text-3xl">{pendingActions.length}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader>
              <CardDescription>Compromisos activos</CardDescription>
              <CardTitle className="text-3xl">{dueSoonActions}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader>
              <CardDescription>Vencidas</CardDescription>
              <CardTitle className="text-3xl">{overdueInspections}</CardTitle>
            </CardHeader>
          </Card>
        </section>

        <section className="grid gap-5 lg:grid-cols-[1fr_1.2fr]">
          <ItoInspectionForm projectId={project.id} serviceId={itoService.id} />
          <Card>
            <CardHeader>
              <CardTitle>Inspecciones terreno</CardTitle>
              <CardDescription>Listado operacional de inspecciones ITO registradas.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-hidden rounded-md border border-slate-200">
                <table className="w-full text-sm">
                  <thead>
                    <tr>
                      <th className="px-4 py-3 text-left">Fecha</th>
                      <th className="px-4 py-3 text-left">Disciplina</th>
                      <th className="px-4 py-3 text-left">Frente</th>
                      <th className="px-4 py-3 text-left">Actividad</th>
                      <th className="px-4 py-3 text-left">Inspector</th>
                      <th className="px-4 py-3 text-left">Resultado</th>
                      <th className="px-4 py-3 text-left">Estado</th>
                      <th className="px-4 py-3 text-left">Prioridad</th>
                      <th className="px-4 py-3 text-left">Gestión</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.inspections.map((inspection) => (
                      <tr className="border-t border-slate-100 bg-white transition-colors hover:bg-slate-50" key={inspection.id}>
                        <td className="px-4 py-3">{inspection.inspection_date}</td>
                        <td className="px-4 py-3">{inspection.discipline}</td>
                        <td className="px-4 py-3">
                          <div className="font-medium">{inspection.work_front}</div>
                          <div className="text-xs text-muted-foreground">
                            {inspection.area ?? "Sin área"}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium">{inspection.inspected_activity}</div>
                          <div className="text-xs text-muted-foreground">
                            {inspection.contractor ?? "Sin contratista"}
                          </div>
                        </td>
                        <td className="px-4 py-3">{inspection.inspector_name}</td>
                        <td className="px-4 py-3">
                          <ResultBadge result={inspection.result} />
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={inspection.status} />
                        </td>
                        <td className="px-4 py-3">
                          <PriorityBadge priority={inspection.priority} />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-2">
                            <Button asChild size="sm" variant="outline">
                              <Link href={`${basePath}?tab=inspections&inspectionId=${inspection.id}&drawer=detail`}>
                                Ver detalle
                              </Link>
                            </Button>
                            {inspection.status !== "Cerrada" ? (
                              <Button asChild size="sm" variant="outline">
                                <Link href={`${basePath}?tab=inspections&inspectionId=${inspection.id}&drawer=manage`}>
                                  Gestionar
                                </Link>
                              </Button>
                            ) : null}
                            {inspection.status === "En seguimiento" ||
                            (inspection.status === "Abierta" &&
                              !data.inspectionActions.some(
                                (action) => action.inspection_id === inspection.id,
                              )) ? (
                              <Button asChild size="sm">
                                <Link href={`${basePath}?tab=inspections&inspectionId=${inspection.id}&drawer=close`}>
                                  Cerrar
                                </Link>
                              </Button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {data.inspections.length === 0 ? (
                <div className="mt-4 rounded-md border border-dashed p-8 text-center text-sm text-muted-foreground">
                  Sin inspecciones ITO registradas.
                </div>
              ) : null}
            </CardContent>
          </Card>
        </section>
        {selectedInspection ? (
          <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/35 backdrop-blur-[1px]">
            <Link
              aria-label="Cerrar detalle"
              className="absolute inset-0"
              href={`${basePath}?tab=inspections`}
            />
            <aside className="relative flex h-full w-full max-w-5xl flex-col overflow-hidden border-l border-slate-200 bg-slate-50 shadow-2xl md:w-[82vw] xl:w-[72vw]">
              <div className="flex flex-col gap-3 border-b border-slate-200 bg-white px-6 py-5 md:flex-row md:items-start md:justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">
                    Inspección ITO
                  </p>
                  <h2 className="mt-1 text-2xl font-semibold text-slate-950">
                    {selectedInspection.inspected_activity}
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {selectedInspection.work_front} · {selectedInspection.inspection_date}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={selectedInspection.status} />
                  <PriorityBadge priority={selectedInspection.priority} />
                  <ResultBadge result={selectedInspection.result} />
                  <Button asChild size="sm" variant="outline">
                    <Link href={`${basePath}?tab=inspections`}>Cerrar</Link>
                  </Button>
                </div>
              </div>

              <div className="flex-1 space-y-5 overflow-y-auto p-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Detalle de inspección</CardTitle>
                    <CardDescription>Datos generales y hallazgos técnicos.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-5">
                    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                      <DetailItem label="Fecha" value={selectedInspection.inspection_date} />
                      <DetailItem label="Disciplina" value={selectedInspection.discipline} />
                      <DetailItem label="Frente" value={selectedInspection.work_front} />
                      <DetailItem label="Área" value={selectedInspection.area} />
                      <DetailItem label="Actividad" value={selectedInspection.inspected_activity} />
                      <DetailItem label="Inspector" value={selectedInspection.inspector_name} />
                      <DetailItem label="Resultado" value={<ResultBadge result={selectedInspection.result} />} />
                      <DetailItem label="Estado" value={<StatusBadge status={selectedInspection.status} />} />
                      <DetailItem label="Prioridad" value={<PriorityBadge priority={selectedInspection.priority} />} />
                      <DetailItem label="Responsable" value={selectedInspection.responsible_name} />
                      <DetailItem label="Fecha compromiso" value={selectedInspection.commitment_date} />
                      <DetailItem label="Contratista" value={selectedInspection.contractor} />
                    </div>
                    <div className="grid gap-3">
                      <DetailItem label="Observaciones técnicas" value={selectedInspection.observations} />
                      <DetailItem label="Riesgos detectados" value={selectedInspection.risks_detected} />
                      <DetailItem label="Recomendación técnica" value={selectedInspection.technical_recommendation} />
                      <DetailItem label="Comentario de cierre" value={selectedInspection.closure_comment} />
                      <DetailItem label="Resultado final" value={selectedInspection.final_result} />
                      <DetailItem label="Fecha de cierre" value={selectedInspection.closed_at} />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Acciones de seguimiento</CardTitle>
                    <CardDescription>Acciones operacionales asociadas a esta inspección.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {selectedInspectionActions.map((action) => (
                      <div className="rounded-md border border-slate-200 bg-white p-4 text-sm" key={action.id}>
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="font-semibold text-slate-950">{action.action_description}</div>
                          <ActionStatusBadge status={action.status} />
                        </div>
                        <div className="mt-2 text-muted-foreground">
                          Responsable: {action.responsible_name} · Compromiso: {action.commitment_date ?? "Sin fecha"}
                        </div>
                        {action.progress_comment ? (
                          <div className="mt-2 rounded-md bg-slate-50 px-3 py-2 text-slate-700">
                            {action.progress_comment}
                          </div>
                        ) : null}
                      </div>
                    ))}
                    {selectedInspectionActions.length === 0 ? (
                      <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
                        Sin acciones de seguimiento registradas.
                      </div>
                    ) : null}
                  </CardContent>
                </Card>

                {selectedInspection.status === "Cerrada" ? (
                  <div className="rounded-md border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700">
                    Inspección cerrada. La edición operacional está bloqueada y esta vista queda solo lectura.
                  </div>
                ) : null}

                {drawerMode === "manage" && selectedInspection.status !== "Cerrada" ? (
                  <section className="grid gap-5 xl:grid-cols-2">
                    <ItoInspectionActionForm
                      inspectionId={selectedInspection.id}
                      projectId={project.id}
                      serviceId={itoService.id}
                    />
                    <ItoInspectionReassignForm
                      currentResponsible={selectedInspection.responsible_name}
                      inspectionId={selectedInspection.id}
                      projectId={project.id}
                      serviceId={itoService.id}
                      users={data.projectUsers}
                    />
                  </section>
                ) : null}

                {drawerMode === "close" &&
                (selectedInspection.status === "En seguimiento" ||
                  (selectedInspection.status === "Abierta" &&
                    selectedInspectionActions.length === 0)) ? (
                  <ItoInspectionClosureForm
                    inspectionId={selectedInspection.id}
                    projectId={project.id}
                    serviceId={itoService.id}
                  />
                ) : null}

                {drawerMode === "detail" &&
                selectedInspection.status === "Abierta" &&
                selectedInspectionActions.length === 0 ? (
                  <div className="rounded-md border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
                    Esta inspección puede cerrarse directamente desde la acción Cerrar cuando no requiere seguimiento.
                  </div>
                ) : null}

                <Card>
                  <CardHeader>
                    <CardTitle>Historial de gestión</CardTitle>
                    <CardDescription>Timeline auditado de la inspección.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div>
                      {[...selectedInspectionAudit].reverse().map((log, index, timeline) => {
                        const event = buildAuditEvent(log);

                        return (
                          <div className="grid grid-cols-[20px_1fr] gap-3" key={log.id}>
                            <div className="flex flex-col items-center">
                              <TimelineDot tone={event.tone} />
                              {index < timeline.length - 1 ? (
                                <span className="mt-1 h-full min-h-10 w-px bg-slate-200" />
                              ) : null}
                            </div>
                            <div className="pb-5">
                              <div className="rounded-md border border-slate-200 bg-white px-4 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                                <div className="flex flex-col gap-1 md:flex-row md:items-start md:justify-between">
                                  <div className="font-semibold text-slate-950">{event.label}</div>
                                  <div className="text-xs font-medium text-muted-foreground">
                                    {formatAuditDate(log.created_at)} · {getAuditUserLabel(log)}
                                  </div>
                                </div>
                                {event.previousStatus && event.newStatus && event.previousStatus !== event.newStatus ? (
                                  <div className="mt-2 text-sm font-medium text-slate-700">
                                    {event.previousStatus} → {event.newStatus}
                                  </div>
                                ) : null}
                                {event.comment ? (
                                  <div className="mt-2 rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-700">
                                    {event.comment}
                                  </div>
                                ) : null}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    {selectedInspectionAudit.length === 0 ? (
                      <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
                        Historial no disponible para este usuario o sin cambios registrados.
                      </div>
                    ) : null}
                  </CardContent>
                </Card>
              </div>
            </aside>
          </div>
        ) : null}
        </>
      ) : null}

      {tab === "quality" ? (
        <>
        <section className="grid gap-5 lg:grid-cols-[1fr_1.2fr]">
          <ItoQualityRecordForm projectId={project.id} serviceId={itoService.id} />
          <Card>
            <CardHeader>
              <CardTitle>Control QC / Calidad</CardTitle>
              <CardDescription>Protocolos, PIE, HP/WP, PNC y NC asociados al servicio ITO.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-hidden rounded-md border border-slate-200">
                <table className="w-full text-sm">
                  <thead>
                    <tr>
                      <th className="px-4 py-3 text-left">Tipo</th>
                      <th className="px-4 py-3 text-left">Código</th>
                      <th className="px-4 py-3 text-left">Contratista</th>
                      <th className="px-4 py-3 text-left">Disciplina</th>
                      <th className="px-4 py-3 text-left">Actividad</th>
                      <th className="px-4 py-3 text-left">Resultado</th>
                      <th className="px-4 py-3 text-left">Estado</th>
                      <th className="px-4 py-3 text-left">Responsable</th>
                      <th className="px-4 py-3 text-left">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.qualityRecords.map((record) => (
                      <tr className="border-t border-slate-100 bg-white transition-colors hover:bg-slate-50" key={record.id}>
                        <td className="px-4 py-3">
                          <QualityTypeBadge type={record.record_type} />
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-950">
                          {record.reference_code}
                        </td>
                        <td className="px-4 py-3">{record.contractor}</td>
                        <td className="px-4 py-3">{record.discipline}</td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-950">{record.activity}</div>
                          <div className="text-xs text-muted-foreground">
                            {record.work_front ?? "Sin frente de trabajo"}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <ResultBadge result={record.result} />
                        </td>
                        <td className="px-4 py-3">
                          <QualityStatusBadge status={record.status} />
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-950">{record.responsible_name}</div>
                          <div className="text-xs text-muted-foreground">
                            {record.commitment_date ?? "Sin compromiso"}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-2">
                            <Button asChild size="sm" variant="outline">
                              <Link href={`${basePath}?tab=quality&qualityId=${record.id}&drawer=detail`}>
                                Ver detalle
                              </Link>
                            </Button>
                            {record.status !== "Cerrado" ? (
                              <Button asChild size="sm" variant="outline">
                                <Link href={`${basePath}?tab=quality&qualityId=${record.id}&drawer=manage`}>
                                  Gestionar
                                </Link>
                              </Button>
                            ) : null}
                            {record.status === "Aprobado" ||
                            (record.status === "Abierto" &&
                              !data.qualityActions.some(
                                (action) => action.quality_record_id === record.id,
                              )) ? (
                              <Button asChild size="sm">
                                <Link href={`${basePath}?tab=quality&qualityId=${record.id}&drawer=close`}>
                                  Cerrar
                                </Link>
                              </Button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {data.qualityRecords.length === 0 ? (
                <div className="mt-4 rounded-md border border-dashed p-8 text-center text-sm text-muted-foreground">
                  Sin registros QC.
                </div>
              ) : null}
            </CardContent>
          </Card>
        </section>
        {selectedQualityRecord ? (
          <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/35 backdrop-blur-[1px]">
            <Link
              aria-label="Cerrar detalle QC"
              className="absolute inset-0"
              href={`${basePath}?tab=quality`}
            />
            <aside className="relative flex h-full w-full max-w-5xl flex-col overflow-hidden border-l border-slate-200 bg-slate-50 shadow-2xl md:w-[82vw] xl:w-[72vw]">
              <div className="flex flex-col gap-3 border-b border-slate-200 bg-white px-6 py-5 md:flex-row md:items-start md:justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">
                    QC / Protocolos ITO
                  </p>
                  <h2 className="mt-1 text-2xl font-semibold text-slate-950">
                    {selectedQualityRecord.record_type} · {selectedQualityRecord.reference_code}
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {selectedQualityRecord.contractor} · {selectedQualityRecord.activity}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <QualityTypeBadge type={selectedQualityRecord.record_type} />
                  <QualityStatusBadge status={selectedQualityRecord.status} />
                  <ResultBadge result={selectedQualityRecord.result} />
                  <Button asChild size="sm" variant="outline">
                    <Link href={`${basePath}?tab=quality`}>Cerrar</Link>
                  </Button>
                </div>
              </div>

              <div className="flex-1 space-y-5 overflow-y-auto p-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Detalle QC / Protocolo</CardTitle>
                    <CardDescription>Datos generales y control operacional del registro.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-5">
                    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                      <DetailItem label="Tipo de registro" value={<QualityTypeBadge type={selectedQualityRecord.record_type} />} />
                      <DetailItem label="Código / referencia" value={selectedQualityRecord.reference_code} />
                      <DetailItem label="Contratista" value={selectedQualityRecord.contractor} />
                      <DetailItem label="Disciplina" value={selectedQualityRecord.discipline} />
                      <DetailItem label="Actividad" value={selectedQualityRecord.activity} />
                      <DetailItem label="Frente de trabajo" value={selectedQualityRecord.work_front} />
                      <DetailItem label="Resultado" value={<ResultBadge result={selectedQualityRecord.result} />} />
                      <DetailItem label="Estado" value={<QualityStatusBadge status={selectedQualityRecord.status} />} />
                      <DetailItem label="Responsable" value={selectedQualityRecord.responsible_name} />
                      <DetailItem label="Fecha compromiso" value={selectedQualityRecord.commitment_date} />
                      <DetailItem label="Resultado final" value={selectedQualityRecord.final_result} />
                      <DetailItem label="Fecha de cierre" value={selectedQualityRecord.closed_at} />
                    </div>
                    <div className="grid gap-3">
                      <DetailItem label="Observaciones" value={selectedQualityRecord.observations} />
                      <DetailItem label="Recomendación técnica" value={selectedQualityRecord.technical_recommendation} />
                      <DetailItem label="Comentario de cierre" value={selectedQualityRecord.closure_comment} />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Acciones QC</CardTitle>
                    <CardDescription>Seguimiento asociado al registro QC / Protocolo.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {selectedQualityActions.map((action) => (
                      <div className="rounded-md border border-slate-200 bg-white p-4 text-sm" key={action.id}>
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="font-semibold text-slate-950">{action.action_description}</div>
                          <ActionStatusBadge status={action.status} />
                        </div>
                        <div className="mt-2 text-muted-foreground">
                          Responsable: {action.responsible} · Compromiso: {action.due_date ?? "Sin fecha"}
                        </div>
                        {action.progress_comment ? (
                          <div className="mt-2 rounded-md bg-slate-50 px-3 py-2 text-slate-700">
                            {action.progress_comment}
                          </div>
                        ) : null}
                      </div>
                    ))}
                    {selectedQualityActions.length === 0 ? (
                      <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
                        Sin acciones QC registradas.
                      </div>
                    ) : null}
                  </CardContent>
                </Card>

                {selectedQualityRecord.status === "Cerrado" ? (
                  <div className="rounded-md border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700">
                    Registro QC cerrado. La edición operacional está bloqueada y esta vista queda solo lectura.
                  </div>
                ) : null}

                {drawerMode === "manage" && selectedQualityRecord.status !== "Cerrado" ? (
                  <section className="grid gap-5 xl:grid-cols-2">
                    <ItoQualityActionForm
                      projectId={project.id}
                      qualityRecordId={selectedQualityRecord.id}
                      serviceId={itoService.id}
                    />
                    <ItoQualityStatusForm
                      currentStatus={selectedQualityRecord.status}
                      projectId={project.id}
                      qualityRecordId={selectedQualityRecord.id}
                      serviceId={itoService.id}
                    />
                  </section>
                ) : null}

                {drawerMode === "close" && canCloseSelectedQuality ? (
                  <ItoQualityClosureForm
                    projectId={project.id}
                    qualityRecordId={selectedQualityRecord.id}
                    serviceId={itoService.id}
                  />
                ) : null}

                <Card>
                  <CardHeader>
                    <CardTitle>Historial de gestión QC</CardTitle>
                    <CardDescription>Timeline auditado del registro QC.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div>
                      {[...selectedQualityAudit].reverse().map((log, index, timeline) => {
                        const event = buildAuditEvent(log);

                        return (
                          <div className="grid grid-cols-[20px_1fr] gap-3" key={log.id}>
                            <div className="flex flex-col items-center">
                              <TimelineDot tone={event.tone} />
                              {index < timeline.length - 1 ? (
                                <span className="mt-1 h-full min-h-10 w-px bg-slate-200" />
                              ) : null}
                            </div>
                            <div className="pb-5">
                              <div className="rounded-md border border-slate-200 bg-white px-4 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                                <div className="flex flex-col gap-1 md:flex-row md:items-start md:justify-between">
                                  <div className="font-semibold text-slate-950">{event.label}</div>
                                  <div className="text-xs font-medium text-muted-foreground">
                                    {formatAuditDate(log.created_at)} · {getAuditUserLabel(log)}
                                  </div>
                                </div>
                                {event.previousStatus && event.newStatus && event.previousStatus !== event.newStatus ? (
                                  <div className="mt-2 text-sm font-medium text-slate-700">
                                    {event.previousStatus} → {event.newStatus}
                                  </div>
                                ) : null}
                                {event.comment ? (
                                  <div className="mt-2 rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-700">
                                    {event.comment}
                                  </div>
                                ) : null}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    {selectedQualityAudit.length === 0 ? (
                      <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
                        Historial QC no disponible para este usuario o sin cambios registrados.
                      </div>
                    ) : null}
                  </CardContent>
                </Card>
              </div>
            </aside>
          </div>
        ) : null}
        </>
      ) : null}

      {tab === "deviations" ? (
        <>
        {data.deviationsError ? (
          <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            No se pudieron cargar las desviaciones técnicas: {data.deviationsError}
          </div>
        ) : null}
        <section className="grid gap-5 lg:grid-cols-[1fr_1.2fr]">
          <ItoDeviationForm projectId={project.id} serviceId={itoService.id} />
          <Card>
            <CardHeader>
              <CardTitle>Desviaciones técnicas</CardTitle>
              <CardDescription>Gestión operacional de desviaciones técnicas ITO.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-hidden rounded-md border border-slate-200">
                <table className="w-full text-sm">
                  <thead>
                    <tr>
                      <th className="px-4 py-3 text-left">Fecha</th>
                      <th className="px-4 py-3 text-left">Disciplina</th>
                      <th className="px-4 py-3 text-left">Impacto</th>
                      <th className="px-4 py-3 text-left">Prioridad</th>
                      <th className="px-4 py-3 text-left">Responsable</th>
                      <th className="px-4 py-3 text-left">Estado</th>
                      <th className="px-4 py-3 text-left">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.deviations.map((deviation) => {
                      const status = normalizeDeviationStatus(deviation.status);

                      return (
                      <tr className="border-t border-slate-100 bg-white transition-colors hover:bg-slate-50" key={deviation.id}>
                        <td className="px-4 py-3">{deviation.detection_date}</td>
                        <td className="px-4 py-3">{deviation.discipline ?? "Sin disciplina"}</td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-950">{deviation.impact_type}</div>
                          <div className="text-xs text-muted-foreground">{deviation.location}</div>
                        </td>
                        <td className="px-4 py-3">
                          <PriorityBadge priority={deviation.priority ?? "Media"} />
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-950">{deviation.responsible}</div>
                          <div className="text-xs text-muted-foreground">
                            {deviation.commitment_date ?? "Sin compromiso"}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={status} />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-2">
                            <Button asChild size="sm" variant="outline">
                              <Link href={`${basePath}?tab=deviations&deviationId=${deviation.id}&drawer=detail`}>
                                Ver detalle
                              </Link>
                            </Button>
                            {status !== "Cerrada" ? (
                              <Button asChild size="sm" variant="outline">
                                <Link href={`${basePath}?tab=deviations&deviationId=${deviation.id}&drawer=manage`}>
                                  Gestionar
                                </Link>
                              </Button>
                            ) : null}
                            {status === "Mitigada" ||
                            status === "En seguimiento" ||
                            (status === "Abierta" &&
                              !data.deviationActions.some(
                                (action) => action.deviation_id === deviation.id,
                              )) ? (
                              <Button asChild size="sm">
                                <Link href={`${basePath}?tab=deviations&deviationId=${deviation.id}&drawer=close`}>
                                  Cerrar
                                </Link>
                              </Button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {data.deviations.length === 0 ? (
                <div className="mt-4 rounded-md border border-dashed p-8 text-center text-sm text-muted-foreground">
                  Sin desviaciones técnicas.
                </div>
              ) : null}
            </CardContent>
          </Card>
        </section>

        {selectedDeviation ? (
          <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/35 backdrop-blur-[1px]">
            <Link
              aria-label="Cerrar detalle desviación"
              className="absolute inset-0"
              href={`${basePath}?tab=deviations`}
            />
            <aside className="relative flex h-full w-full max-w-5xl flex-col overflow-hidden border-l border-slate-200 bg-slate-50 shadow-2xl md:w-[82vw] xl:w-[72vw]">
              <div className="flex flex-col gap-3 border-b border-slate-200 bg-white px-6 py-5 md:flex-row md:items-start md:justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">
                    Desviación Técnica ITO
                  </p>
                  <h2 className="mt-1 text-2xl font-semibold text-slate-950">
                    {selectedDeviation.impact_type} · {selectedDeviation.location}
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {selectedDeviation.discipline ?? "Sin disciplina"} · {selectedDeviation.detection_date}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={selectedDeviationStatus} />
                  <PriorityBadge priority={selectedDeviation.priority ?? "Media"} />
                  <Button asChild size="sm" variant="outline">
                    <Link href={`${basePath}?tab=deviations`}>Cerrar</Link>
                  </Button>
                </div>
              </div>

              <div className="flex-1 space-y-5 overflow-y-auto p-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Detalle de desviación</CardTitle>
                    <CardDescription>Datos técnicos, impacto y gestión.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-5">
                    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                      <DetailItem label="Fecha detección" value={selectedDeviation.detection_date} />
                      <DetailItem label="Disciplina" value={selectedDeviation.discipline} />
                      <DetailItem label="Frente de trabajo" value={selectedDeviation.work_front} />
                      <DetailItem label="Ubicación" value={selectedDeviation.location} />
                      <DetailItem label="Tipo impacto" value={selectedDeviation.impact_type} />
                      <DetailItem label="Prioridad" value={<PriorityBadge priority={selectedDeviation.priority ?? "Media"} />} />
                      <DetailItem label="Estado" value={<StatusBadge status={selectedDeviationStatus} />} />
                      <DetailItem label="Responsable" value={selectedDeviation.responsible} />
                      <DetailItem label="Fecha compromiso" value={selectedDeviation.commitment_date} />
                      <DetailItem label="Resultado final" value={selectedDeviation.final_result} />
                      <DetailItem label="Fecha de cierre" value={selectedDeviation.closed_at} />
                    </div>
                    <div className="grid gap-3">
                      <DetailItem label="Descripción desviación" value={selectedDeviation.description} />
                      <DetailItem label="Causa preliminar" value={selectedDeviation.preliminary_cause} />
                      <DetailItem label="Impacto potencial" value={selectedDeviation.potential_impact} />
                      <DetailItem label="Recomendación técnica" value={selectedDeviation.recommended_action} />
                      <DetailItem label="Comentarios" value={selectedDeviation.comments} />
                      <DetailItem label="Comentario de cierre" value={selectedDeviation.closure_comment} />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Acciones de desviación</CardTitle>
                    <CardDescription>Seguimiento operacional asociado a la desviación.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {selectedDeviationActions.map((action) => (
                      <div className="rounded-md border border-slate-200 bg-white p-4 text-sm" key={action.id}>
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="font-semibold text-slate-950">{action.action_description}</div>
                          <ActionStatusBadge status={action.status} />
                        </div>
                        <div className="mt-2 text-muted-foreground">
                          Responsable: {action.responsible_name} · Compromiso: {action.commitment_date ?? "Sin fecha"}
                        </div>
                        {action.progress_comment ? (
                          <div className="mt-2 rounded-md bg-slate-50 px-3 py-2 text-slate-700">
                            {action.progress_comment}
                          </div>
                        ) : null}
                      </div>
                    ))}
                    {selectedDeviationActions.length === 0 ? (
                      <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
                        Sin acciones de desviación registradas.
                      </div>
                    ) : null}
                  </CardContent>
                </Card>

                {selectedDeviationStatus === "Cerrada" ? (
                  <div className="rounded-md border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700">
                    Desviación cerrada. La edición operacional está bloqueada y esta vista queda solo lectura.
                  </div>
                ) : null}

                {drawerMode === "manage" && selectedDeviationStatus !== "Cerrada" ? (
                  <section className="grid gap-5 xl:grid-cols-2">
                    <ItoDeviationActionForm
                      deviationId={selectedDeviation.id}
                      projectId={project.id}
                      serviceId={itoService.id}
                    />
                    <ItoDeviationStatusForm
                      currentStatus={selectedDeviationStatus}
                      deviationId={selectedDeviation.id}
                      projectId={project.id}
                      serviceId={itoService.id}
                    />
                  </section>
                ) : null}

                {drawerMode === "close" && canCloseSelectedDeviation ? (
                  <ItoDeviationClosureForm
                    deviationId={selectedDeviation.id}
                    projectId={project.id}
                    serviceId={itoService.id}
                  />
                ) : null}

                <Card>
                  <CardHeader>
                    <CardTitle>Historial de gestión</CardTitle>
                    <CardDescription>Timeline auditado de la desviación.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div>
                      {[...selectedDeviationAudit].reverse().map((log, index, timeline) => {
                        const event = buildAuditEvent(log);

                        return (
                          <div className="grid grid-cols-[20px_1fr] gap-3" key={log.id}>
                            <div className="flex flex-col items-center">
                              <TimelineDot tone={event.tone} />
                              {index < timeline.length - 1 ? (
                                <span className="mt-1 h-full min-h-10 w-px bg-slate-200" />
                              ) : null}
                            </div>
                            <div className="pb-5">
                              <div className="rounded-md border border-slate-200 bg-white px-4 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                                <div className="flex flex-col gap-1 md:flex-row md:items-start md:justify-between">
                                  <div className="font-semibold text-slate-950">{event.label}</div>
                                  <div className="text-xs font-medium text-muted-foreground">
                                    {formatAuditDate(log.created_at)} · {getAuditUserLabel(log)}
                                  </div>
                                </div>
                                {event.previousStatus && event.newStatus && event.previousStatus !== event.newStatus ? (
                                  <div className="mt-2 text-sm font-medium text-slate-700">
                                    {event.previousStatus} → {event.newStatus}
                                  </div>
                                ) : null}
                                {event.comment ? (
                                  <div className="mt-2 rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-700">
                                    {event.comment}
                                  </div>
                                ) : null}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    {selectedDeviationAudit.length === 0 ? (
                      <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
                        Historial no disponible para este usuario o sin cambios registrados.
                      </div>
                    ) : null}
                  </CardContent>
                </Card>
              </div>
            </aside>
          </div>
        ) : null}
        </>
      ) : null}

      {tab === "progress" ? (
        <section className="grid gap-5 lg:grid-cols-[1fr_1.2fr]">
          <ItoValidatedProgressForm projectId={project.id} serviceId={itoService.id} />
          <Card>
            <CardHeader>
              <CardTitle>Avance validado</CardTitle>
              <CardDescription>Control de avance físico validado por ITO.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.progress.map((item) => (
                <div className="rounded-md border border-slate-200 bg-white p-4 text-sm" key={item.id}>
                  <div className="flex justify-between gap-3">
                    <div className="font-semibold text-slate-950">{item.activity_name}</div>
                    <div className="text-muted-foreground">{item.progress_date}</div>
                  </div>
                  <div className="mt-1 text-muted-foreground">
                    Contratista {item.contractor_reported_progress}% · ITO {item.ito_validated_progress}% · Dif. {item.progress_difference}%
                  </div>
                </div>
              ))}
              {data.progress.length === 0 ? (
                <div className="rounded-md border border-dashed p-8 text-center text-sm text-muted-foreground">
                  Sin avance validado.
                </div>
              ) : null}
            </CardContent>
          </Card>
        </section>
      ) : null}

      {tab === "reports" ? (
        <Card>
          <CardHeader>
            <CardTitle>Reportabilidad ITO</CardTitle>
            <CardDescription>Plantillas y salidas futuras del módulo ITO.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {ITO_REPORT_PLACEHOLDERS.map((report) => (
                <div className="rounded-md border border-slate-200 bg-white p-4" key={report}>
                  <div className="font-semibold text-slate-950">{report}</div>
                  <div className="mt-1 text-sm text-muted-foreground">Placeholder preparado para implementación futura.</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
