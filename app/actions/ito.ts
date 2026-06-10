"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getActiveCompanyId } from "@/lib/companies/active-company";
import { createClient } from "@/lib/supabase/server";

function getString(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function getNumber(formData: FormData, key: string) {
  const value = Number(formData.get(key) ?? 0);
  return Number.isFinite(value) ? value : 0;
}

function getInspectionRedirectPath(projectId: string, inspectionId: string) {
  return `/projects/${projectId}/services/ito?tab=inspections&inspectionId=${inspectionId}`;
}

function getQualityRedirectPath(projectId: string, qualityRecordId: string) {
  return `/projects/${projectId}/services/ito?tab=quality&qualityId=${qualityRecordId}`;
}

function getDeviationRedirectPath(projectId: string, deviationId: string) {
  return `/projects/${projectId}/services/ito?tab=deviations&deviationId=${deviationId}`;
}

function isAllowedQualityTransition(currentStatus: string, nextStatus: string) {
  return (
    (currentStatus === "Abierto" &&
      (nextStatus === "En revisión" || nextStatus === "Cerrado")) ||
    (currentStatus === "En revisión" &&
      (nextStatus === "Aprobado" || nextStatus === "Rechazado")) ||
    (currentStatus === "Aprobado" && nextStatus === "Cerrado") ||
    (currentStatus === "Rechazado" && nextStatus === "En revisión")
  );
}

function isAllowedDeviationTransition(currentStatus: string, nextStatus: string) {
  return (
    (currentStatus === "Abierta" &&
      (nextStatus === "En seguimiento" || nextStatus === "Cerrada")) ||
    (currentStatus === "En seguimiento" &&
      (nextStatus === "Mitigada" || nextStatus === "Cerrada")) ||
    (currentStatus === "Mitigada" && nextStatus === "Cerrada")
  );
}

async function getContext(formData: FormData) {
  const activeCompanyId = await getActiveCompanyId();
  const projectId = getString(formData, "projectId");
  const serviceId = getString(formData, "serviceId") || null;

  if (!activeCompanyId || !projectId) {
    redirect("/projects?error=Proyecto+o+empresa+activa+no+disponible.");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return {
    activeCompanyId,
    projectId,
    serviceId,
    supabase,
    userId: user.id,
    redirectPath: `/projects/${projectId}/services/ito`,
  };
}

export async function createItoInspectionAction(formData: FormData) {
  const { activeCompanyId, projectId, serviceId, supabase, userId, redirectPath } =
    await getContext(formData);

  const inspectionDate = getString(formData, "inspectionDate");
  const discipline = getString(formData, "discipline");
  const workFront = getString(formData, "workFront");
  const area = getString(formData, "area");
  const contractor = getString(formData, "contractor");
  const inspectedActivity = getString(formData, "inspectedActivity");
  const inspectorName = getString(formData, "inspectorName");
  const result = getString(formData, "result");
  const status = getString(formData, "status");
  const priority = getString(formData, "priority");
  const responsibleName = getString(formData, "responsibleName");

  if (!inspectionDate || !discipline || !workFront || !area || !contractor || !inspectedActivity || !inspectorName || !result || !status || !priority || !responsibleName) {
    redirect(`${redirectPath}?tab=inspections&error=Completa+los+campos+obligatorios+de+inspeccion.`);
  }

  const { error } = await supabase.from("ito_inspections").insert({
    company_id: activeCompanyId,
    project_id: projectId,
    service_id: serviceId,
    inspection_date: inspectionDate,
    discipline,
    work_front: workFront,
    area,
    contractor,
    inspected_activity: inspectedActivity,
    activity_description: getString(formData, "activityDescription") || null,
    technical_reference: getString(formData, "technicalReference") || null,
    reference_document: getString(formData, "referenceDocument") || null,
    inspector_name: inspectorName,
    result,
    observations: getString(formData, "observations") || null,
    risks_detected: getString(formData, "risksDetected") || null,
    technical_recommendation:
      getString(formData, "technicalRecommendation") || null,
    priority,
    responsible_name: responsibleName,
    commitment_date: getString(formData, "commitmentDate") || null,
    status,
    assigned_to: userId,
    created_by: userId,
  });

  if (error) {
    redirect(`${redirectPath}?tab=inspections&error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath(redirectPath);
  redirect(`${redirectPath}?tab=inspections&success=Inspeccion+ITO+creada.`);
}

export async function createItoQualityRecordAction(formData: FormData) {
  const { activeCompanyId, projectId, serviceId, supabase, userId, redirectPath } =
    await getContext(formData);

  const recordType = getString(formData, "recordType");
  const referenceCode = getString(formData, "referenceCode");
  const contractor = getString(formData, "contractor");
  const discipline = getString(formData, "discipline");
  const activity = getString(formData, "activity");
  const workFront = getString(formData, "workFront");
  const result = getString(formData, "result");
  const status = getString(formData, "status");
  const responsibleName = getString(formData, "responsibleName");

  if (!recordType || !referenceCode || !contractor || !discipline || !activity || !workFront || !result || !status || !responsibleName) {
    redirect(`${redirectPath}?tab=quality&error=Completa+los+campos+obligatorios+QC.`);
  }

  const { error } = await supabase.from("ito_quality_records").insert({
    company_id: activeCompanyId,
    project_id: projectId,
    service_id: serviceId,
    record_type: recordType,
    reference_code: referenceCode,
    contractor,
    discipline,
    activity,
    work_front: workFront,
    result,
    status,
    responsible_name: responsibleName,
    commitment_date: getString(formData, "commitmentDate") || null,
    observations: getString(formData, "observations") || null,
    technical_recommendation:
      getString(formData, "technicalRecommendation") || null,
    created_by: userId,
  });

  if (error) {
    redirect(`${redirectPath}?tab=quality&error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath(redirectPath);
  redirect(`${redirectPath}?tab=quality&success=Registro+QC+creado.`);
}

export async function createItoQualityActionAction(formData: FormData) {
  const { activeCompanyId, projectId, supabase, userId, redirectPath } =
    await getContext(formData);

  const qualityRecordId = getString(formData, "qualityRecordId");
  const actionDescription = getString(formData, "actionDescription");
  const responsible = getString(formData, "responsible");
  const status = getString(formData, "status");

  if (!qualityRecordId || !actionDescription || !responsible || !status) {
    redirect(`${redirectPath}?tab=quality&error=Completa+los+campos+obligatorios+de+la+accion+QC.`);
  }

  const qualityPath = getQualityRedirectPath(projectId, qualityRecordId);
  const { data: qualityRecord, error: recordError } = await supabase
    .from("ito_quality_records")
    .select("id,status")
    .eq("company_id", activeCompanyId)
    .eq("project_id", projectId)
    .eq("id", qualityRecordId)
    .maybeSingle();

  if (recordError || !qualityRecord) {
    redirect(`${redirectPath}?tab=quality&error=Registro+QC+no+encontrado.`);
  }

  if (qualityRecord.status === "Cerrado") {
    redirect(`${qualityPath}&drawer=manage&error=No+puedes+gestionar+un+registro+QC+cerrado.`);
  }

  const { error } = await supabase.from("ito_quality_actions").insert({
    company_id: activeCompanyId,
    project_id: projectId,
    quality_record_id: qualityRecordId,
    action_description: actionDescription,
    responsible,
    due_date: getString(formData, "dueDate") || null,
    status,
    progress_comment: getString(formData, "progressComment") || null,
    created_by: userId,
  });

  if (error) {
    redirect(`${qualityPath}&drawer=manage&error=${encodeURIComponent(error.message)}`);
  }

  if (qualityRecord.status === "Abierto") {
    const { error: updateError } = await supabase
      .from("ito_quality_records")
      .update({ status: "En revisión" })
      .eq("company_id", activeCompanyId)
      .eq("project_id", projectId)
      .eq("id", qualityRecordId);

    if (updateError) {
      redirect(`${qualityPath}&drawer=manage&error=${encodeURIComponent(updateError.message)}`);
    }
  }

  revalidatePath(redirectPath);
  redirect(`${qualityPath}&drawer=manage&success=Accion+QC+agregada.`);
}

export async function updateItoQualityStatusAction(formData: FormData) {
  const { activeCompanyId, projectId, supabase, redirectPath } =
    await getContext(formData);

  const qualityRecordId = getString(formData, "qualityRecordId");
  const nextStatus = getString(formData, "nextStatus");

  if (!qualityRecordId || !nextStatus) {
    redirect(`${redirectPath}?tab=quality&error=Selecciona+el+nuevo+estado+QC.`);
  }

  if (nextStatus === "Cerrado") {
    redirect(`${redirectPath}?tab=quality&error=El+cierre+QC+requiere+formulario+de+cierre.`);
  }

  const qualityPath = getQualityRedirectPath(projectId, qualityRecordId);
  const { data: qualityRecord, error: recordError } = await supabase
    .from("ito_quality_records")
    .select("id,status")
    .eq("company_id", activeCompanyId)
    .eq("project_id", projectId)
    .eq("id", qualityRecordId)
    .maybeSingle();

  if (recordError || !qualityRecord) {
    redirect(`${redirectPath}?tab=quality&error=Registro+QC+no+encontrado.`);
  }

  if (!isAllowedQualityTransition(qualityRecord.status, nextStatus)) {
    redirect(`${qualityPath}&drawer=manage&error=Transicion+de+estado+QC+no+permitida.`);
  }

  const { error } = await supabase
    .from("ito_quality_records")
    .update({ status: nextStatus })
    .eq("company_id", activeCompanyId)
    .eq("project_id", projectId)
    .eq("id", qualityRecordId);

  if (error) {
    redirect(`${qualityPath}&drawer=manage&error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath(redirectPath);
  redirect(`${qualityPath}&drawer=manage&success=Estado+QC+actualizado.`);
}

export async function closeItoQualityRecordAction(formData: FormData) {
  const { activeCompanyId, projectId, supabase, userId, redirectPath } =
    await getContext(formData);

  const qualityRecordId = getString(formData, "qualityRecordId");
  const finalResult = getString(formData, "finalResult");
  const closureComment = getString(formData, "closureComment");
  const closedByName = getString(formData, "closedByName");
  const closedAt = getString(formData, "closedAt");

  if (!qualityRecordId || !finalResult || !closureComment || !closedByName || !closedAt) {
    redirect(`${redirectPath}?tab=quality&error=Completa+todos+los+campos+de+cierre+QC.`);
  }

  const qualityPath = getQualityRedirectPath(projectId, qualityRecordId);
  const { data: qualityRecord, error: recordError } = await supabase
    .from("ito_quality_records")
    .select("id,status")
    .eq("company_id", activeCompanyId)
    .eq("project_id", projectId)
    .eq("id", qualityRecordId)
    .maybeSingle();

  if (recordError || !qualityRecord) {
    redirect(`${redirectPath}?tab=quality&error=Registro+QC+no+encontrado.`);
  }

  if (qualityRecord.status === "Cerrado") {
    redirect(`${qualityPath}&drawer=detail&error=El+registro+QC+ya+esta+cerrado.`);
  }

  if (!isAllowedQualityTransition(qualityRecord.status, "Cerrado")) {
    redirect(`${qualityPath}&drawer=close&error=El+registro+QC+no+puede+cerrarse+desde+su+estado+actual.`);
  }

  const { error } = await supabase
    .from("ito_quality_records")
    .update({
      status: "Cerrado",
      final_result: finalResult,
      closure_comment: `${closureComment}\n\nCerrado por: ${closedByName}`,
      closed_by: userId,
      closed_at: closedAt,
    })
    .eq("company_id", activeCompanyId)
    .eq("project_id", projectId)
    .eq("id", qualityRecordId);

  if (error) {
    redirect(`${qualityPath}&drawer=close&error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath(redirectPath);
  redirect(`${qualityPath}&drawer=detail&success=Registro+QC+cerrado+correctamente.`);
}

export async function createItoInspectionActionItemAction(formData: FormData) {
  const { activeCompanyId, projectId, supabase, userId, redirectPath } =
    await getContext(formData);

  const inspectionId = getString(formData, "inspectionId");
  const actionDescription = getString(formData, "actionDescription");
  const responsibleName = getString(formData, "responsibleName");
  const status = getString(formData, "status");

  if (!inspectionId || !actionDescription || !responsibleName || !status) {
    redirect(`${redirectPath}?tab=inspections&error=Completa+los+campos+obligatorios+de+la+accion.`);
  }

  const inspectionPath = getInspectionRedirectPath(projectId, inspectionId);
  const { data: inspection, error: inspectionError } = await supabase
    .from("ito_inspections")
    .select("id,status")
    .eq("company_id", activeCompanyId)
    .eq("project_id", projectId)
    .eq("id", inspectionId)
    .maybeSingle();

  if (inspectionError || !inspection) {
    redirect(`${redirectPath}?tab=inspections&error=Inspeccion+no+encontrada.`);
  }

  if (inspection.status === "Cerrada") {
    redirect(`${inspectionPath}&error=No+puedes+agregar+acciones+a+una+inspeccion+cerrada.`);
  }

  const { error } = await supabase.from("ito_inspection_actions").insert({
    company_id: activeCompanyId,
    project_id: projectId,
    inspection_id: inspectionId,
    action_description: actionDescription,
    responsible_name: responsibleName,
    commitment_date: getString(formData, "commitmentDate") || null,
    status,
    progress_comment: getString(formData, "progressComment") || null,
    created_by: userId,
  });

  if (error) {
    redirect(`${inspectionPath}&error=${encodeURIComponent(error.message)}`);
  }

  if (inspection.status === "Abierta") {
    const { error: updateError } = await supabase
      .from("ito_inspections")
      .update({ status: "En seguimiento" })
      .eq("company_id", activeCompanyId)
      .eq("project_id", projectId)
      .eq("id", inspectionId);

    if (updateError) {
      redirect(`${inspectionPath}&error=${encodeURIComponent(updateError.message)}`);
    }
  }

  revalidatePath(redirectPath);
  redirect(`${inspectionPath}&success=Accion+de+seguimiento+agregada.`);
}

export async function reassignItoInspectionAction(formData: FormData) {
  const { activeCompanyId, projectId, supabase, redirectPath } =
    await getContext(formData);

  const inspectionId = getString(formData, "inspectionId");
  const responsibleName = getString(formData, "responsibleName");
  const assignedTo = getString(formData, "assignedTo") || null;

  if (!inspectionId || !responsibleName) {
    redirect(`${redirectPath}?tab=inspections&error=Indica+el+nuevo+responsable.`);
  }

  const inspectionPath = getInspectionRedirectPath(projectId, inspectionId);
  const { error } = await supabase
    .from("ito_inspections")
    .update({
      responsible_name: responsibleName,
      assigned_to: assignedTo,
    })
    .eq("company_id", activeCompanyId)
    .eq("project_id", projectId)
    .eq("id", inspectionId)
    .neq("status", "Cerrada");

  if (error) {
    redirect(`${inspectionPath}&error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath(redirectPath);
  redirect(`${inspectionPath}&success=Responsable+reasignado.`);
}

export async function closeItoInspectionAction(formData: FormData) {
  const { activeCompanyId, projectId, supabase, userId, redirectPath } =
    await getContext(formData);

  const inspectionId = getString(formData, "inspectionId");
  const closureComment = getString(formData, "closureComment");
  const finalResult = getString(formData, "finalResult");
  const closedByName = getString(formData, "closedByName");
  const closedAt = getString(formData, "closedAt");

  if (!inspectionId || !closureComment || !finalResult || !closedByName || !closedAt) {
    redirect(`${redirectPath}?tab=inspections&error=Completa+todos+los+campos+de+cierre.`);
  }

  const inspectionPath = getInspectionRedirectPath(projectId, inspectionId);
  const { data: inspection, error: inspectionError } = await supabase
    .from("ito_inspections")
    .select("id,status")
    .eq("company_id", activeCompanyId)
    .eq("project_id", projectId)
    .eq("id", inspectionId)
    .maybeSingle();

  if (inspectionError || !inspection) {
    redirect(`${redirectPath}?tab=inspections&error=Inspeccion+no+encontrada.`);
  }

  if (inspection.status === "Cerrada") {
    redirect(`${inspectionPath}&error=La+inspeccion+ya+esta+cerrada.`);
  }

  const { error } = await supabase
    .from("ito_inspections")
    .update({
      status: "Cerrada",
      closure_comment: `${closureComment}\n\nCerrado por: ${closedByName}`,
      final_result: finalResult,
      closed_by: userId,
      closed_at: closedAt,
    })
    .eq("company_id", activeCompanyId)
    .eq("project_id", projectId)
    .eq("id", inspectionId);

  if (error) {
    redirect(`${inspectionPath}&error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath(redirectPath);
  redirect(`${inspectionPath}&success=Inspeccion+cerrada+correctamente.`);
}

export async function createItoDeviationAction(formData: FormData) {
  const { activeCompanyId, projectId, serviceId, supabase, userId, redirectPath } =
    await getContext(formData);

  const detectedDate = getString(formData, "detectedDate");
  const discipline = getString(formData, "discipline");
  const workFront = getString(formData, "workFront");
  const location = getString(formData, "location");
  const impactType = getString(formData, "impactType");
  const description = getString(formData, "description");
  const responsibleName = getString(formData, "responsibleName");
  const priority = getString(formData, "priority");
  const status = getString(formData, "status");

  if (!detectedDate || !discipline || !workFront || !location || !impactType || !description || !responsibleName || !priority || !status) {
    redirect(`${redirectPath}?tab=deviations&error=Completa+los+campos+obligatorios+de+desviacion.`);
  }

  const { error } = await supabase.from("ito_deviations").insert({
    company_id: activeCompanyId,
    project_id: projectId,
    service_id: serviceId,
    detection_date: detectedDate,
    discipline,
    work_front: workFront,
    location,
    impact_type: impactType,
    description,
    responsible: responsibleName,
    priority,
    status,
    created_by: userId,
  });

  if (error) {
    redirect(`${redirectPath}?tab=deviations&error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath(redirectPath);
  redirect(`${redirectPath}?tab=deviations&success=Desviacion+tecnica+creada.`);
}

export async function createItoDeviationActionItemAction(formData: FormData) {
  const { activeCompanyId, projectId, supabase, userId, redirectPath } =
    await getContext(formData);

  const deviationId = getString(formData, "deviationId");
  const actionDescription = getString(formData, "actionDescription");
  const responsibleName = getString(formData, "responsibleName");
  const status = getString(formData, "status");

  if (!deviationId || !actionDescription || !responsibleName || !status) {
    redirect(`${redirectPath}?tab=deviations&error=Completa+los+campos+obligatorios+de+la+accion.`);
  }

  const deviationPath = getDeviationRedirectPath(projectId, deviationId);
  const { data: deviation, error: deviationError } = await supabase
    .from("ito_deviations")
    .select("id,status")
    .eq("company_id", activeCompanyId)
    .eq("project_id", projectId)
    .eq("id", deviationId)
    .maybeSingle();

  if (deviationError || !deviation) {
    redirect(`${redirectPath}?tab=deviations&error=Desviacion+no+encontrada.`);
  }

  if (deviation.status === "Cerrada") {
    redirect(`${deviationPath}&drawer=manage&error=No+puedes+gestionar+una+desviacion+cerrada.`);
  }

  const { error } = await supabase.from("ito_deviation_actions").insert({
    company_id: activeCompanyId,
    project_id: projectId,
    deviation_id: deviationId,
    action_description: actionDescription,
    responsible_name: responsibleName,
    commitment_date: getString(formData, "commitmentDate") || null,
    status,
    progress_comment: getString(formData, "progressComment") || null,
    created_by: userId,
  });

  if (error) {
    redirect(`${deviationPath}&drawer=manage&error=${encodeURIComponent(error.message)}`);
  }

  if (deviation.status === "Abierta") {
    const { error: updateError } = await supabase
      .from("ito_deviations")
      .update({ status: "En seguimiento" })
      .eq("company_id", activeCompanyId)
      .eq("project_id", projectId)
      .eq("id", deviationId);

    if (updateError) {
      redirect(`${deviationPath}&drawer=manage&error=${encodeURIComponent(updateError.message)}`);
    }
  }

  revalidatePath(redirectPath);
  redirect(`${deviationPath}&drawer=manage&success=Accion+de+desviacion+agregada.`);
}

export async function updateItoDeviationStatusAction(formData: FormData) {
  const { activeCompanyId, projectId, supabase, redirectPath } =
    await getContext(formData);

  const deviationId = getString(formData, "deviationId");
  const nextStatus = getString(formData, "nextStatus");
  const statusComment = getString(formData, "statusComment");

  if (!deviationId || !nextStatus) {
    redirect(`${redirectPath}?tab=deviations&error=Selecciona+el+nuevo+estado+de+desviacion.`);
  }

  if (nextStatus === "Cerrada") {
    redirect(`${redirectPath}?tab=deviations&error=El+cierre+requiere+formulario+de+cierre.`);
  }

  const deviationPath = getDeviationRedirectPath(projectId, deviationId);
  const { data: deviation, error: deviationError } = await supabase
    .from("ito_deviations")
    .select("id,status,comments")
    .eq("company_id", activeCompanyId)
    .eq("project_id", projectId)
    .eq("id", deviationId)
    .maybeSingle();

  if (deviationError || !deviation) {
    redirect(`${redirectPath}?tab=deviations&error=Desviacion+no+encontrada.`);
  }

  if (!isAllowedDeviationTransition(deviation.status, nextStatus)) {
    redirect(`${deviationPath}&drawer=manage&error=Transicion+de+estado+no+permitida.`);
  }

  const comments = statusComment
    ? [deviation.comments, statusComment].filter(Boolean).join("\n\n")
    : deviation.comments;

  const { error } = await supabase
    .from("ito_deviations")
    .update({ status: nextStatus, comments })
    .eq("company_id", activeCompanyId)
    .eq("project_id", projectId)
    .eq("id", deviationId);

  if (error) {
    redirect(`${deviationPath}&drawer=manage&error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath(redirectPath);
  redirect(`${deviationPath}&drawer=manage&success=Estado+de+desviacion+actualizado.`);
}

export async function closeItoDeviationAction(formData: FormData) {
  const { activeCompanyId, projectId, supabase, userId, redirectPath } =
    await getContext(formData);

  const deviationId = getString(formData, "deviationId");
  const finalResult = getString(formData, "finalResult");
  const closureComment = getString(formData, "closureComment");
  const closedByName = getString(formData, "closedByName");
  const closedAt = getString(formData, "closedAt");

  if (!deviationId || !finalResult || !closureComment || !closedByName || !closedAt) {
    redirect(`${redirectPath}?tab=deviations&error=Completa+todos+los+campos+de+cierre+de+desviacion.`);
  }

  const deviationPath = getDeviationRedirectPath(projectId, deviationId);
  const { data: deviation, error: deviationError } = await supabase
    .from("ito_deviations")
    .select("id,status")
    .eq("company_id", activeCompanyId)
    .eq("project_id", projectId)
    .eq("id", deviationId)
    .maybeSingle();

  if (deviationError || !deviation) {
    redirect(`${redirectPath}?tab=deviations&error=Desviacion+no+encontrada.`);
  }

  if (deviation.status === "Cerrada") {
    redirect(`${deviationPath}&drawer=detail&error=La+desviacion+ya+esta+cerrada.`);
  }

  if (!isAllowedDeviationTransition(deviation.status, "Cerrada")) {
    redirect(`${deviationPath}&drawer=close&error=La+desviacion+no+puede+cerrarse+desde+su+estado+actual.`);
  }

  const { error } = await supabase
    .from("ito_deviations")
    .update({
      status: "Cerrada",
      final_result: finalResult,
      closure_comment: `${closureComment}\n\nCerrado por: ${closedByName}`,
      closed_by: userId,
      closed_at: closedAt,
    })
    .eq("company_id", activeCompanyId)
    .eq("project_id", projectId)
    .eq("id", deviationId);

  if (error) {
    redirect(`${deviationPath}&drawer=close&error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath(redirectPath);
  redirect(`${deviationPath}&drawer=detail&success=Desviacion+cerrada+correctamente.`);
}

export async function createItoValidatedProgressAction(formData: FormData) {
  const { activeCompanyId, projectId, serviceId, supabase, userId, redirectPath } =
    await getContext(formData);

  const progressDate = getString(formData, "progressDate");
  const activityName = getString(formData, "activityName");

  if (!progressDate || !activityName) {
    redirect(`${redirectPath}?tab=progress&error=Completa+fecha+y+actividad.`);
  }

  const { error } = await supabase.from("ito_validated_progress").insert({
    company_id: activeCompanyId,
    project_id: projectId,
    service_id: serviceId,
    progress_date: progressDate,
    activity_name: activityName,
    contractor_reported_progress: getNumber(formData, "contractorReportedProgress"),
    ito_validated_progress: getNumber(formData, "itoValidatedProgress"),
    comments: getString(formData, "comments") || null,
    linked_to_payment_status: getString(formData, "linkedToPaymentStatus") === "yes",
    status: "Validado",
    created_by: userId,
  });

  if (error) {
    redirect(`${redirectPath}?tab=progress&error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath(redirectPath);
  redirect(`${redirectPath}?tab=progress&success=Avance+validado+registrado.`);
}
