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

async function getContext(formData: FormData) {
  const activeCompanyId = await getActiveCompanyId();
  const projectId = getString(formData, "projectId");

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
    supabase,
    userId: user.id,
    redirectPath: `/projects/${projectId}/control`,
  };
}

export async function createPhysicalProgressAction(formData: FormData) {
  const { activeCompanyId, projectId, supabase, userId, redirectPath } =
    await getContext(formData);

  const periodLabel = getString(formData, "periodLabel");
  const periodStart = getString(formData, "periodStart");
  const periodEnd = getString(formData, "periodEnd");

  if (!periodLabel || !periodStart || !periodEnd) {
    redirect(`${redirectPath}?tab=physical&error=Completa+periodo+y+fechas.`);
  }

  const { error } = await supabase.from("project_physical_progress").insert({
    company_id: activeCompanyId,
    project_id: projectId,
    period_label: periodLabel,
    period_start: periodStart,
    period_end: periodEnd,
    planned_progress: getNumber(formData, "plannedProgress"),
    actual_progress: getNumber(formData, "actualProgress"),
    forecast_progress: getNumber(formData, "forecastProgress"),
    comments: getString(formData, "comments") || null,
    created_by: userId,
  });

  if (error) {
    redirect(`${redirectPath}?tab=physical&error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath(redirectPath);
  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/dashboard");
  redirect(`${redirectPath}?tab=physical&success=Avance+fisico+registrado.`);
}

export async function createFinancialControlAction(formData: FormData) {
  const { activeCompanyId, projectId, supabase, userId, redirectPath } =
    await getContext(formData);

  const periodLabel = getString(formData, "periodLabel");

  if (!periodLabel) {
    redirect(`${redirectPath}?tab=financial&error=Indica+el+periodo+financiero.`);
  }

  const { error } = await supabase.from("project_financial_control").insert({
    company_id: activeCompanyId,
    project_id: projectId,
    period_label: periodLabel,
    bac: getNumber(formData, "bac"),
    pv: getNumber(formData, "pv"),
    ev: getNumber(formData, "ev"),
    ac: getNumber(formData, "ac"),
    eac: getNumber(formData, "eac"),
    comments: getString(formData, "comments") || null,
    created_by: userId,
  });

  if (error) {
    redirect(`${redirectPath}?tab=financial&error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath(redirectPath);
  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/dashboard");
  redirect(`${redirectPath}?tab=financial&success=Control+financiero+registrado.`);
}

export async function createHoursControlAction(formData: FormData) {
  const { activeCompanyId, projectId, supabase, userId, redirectPath } =
    await getContext(formData);

  const periodLabel = getString(formData, "periodLabel");
  const discipline = getString(formData, "discipline");

  if (!periodLabel || !discipline) {
    redirect(`${redirectPath}?tab=hours&error=Indica+periodo+y+disciplina.`);
  }

  const { error } = await supabase.from("project_hours_control").insert({
    company_id: activeCompanyId,
    project_id: projectId,
    period_label: periodLabel,
    discipline,
    planned_hours: getNumber(formData, "plannedHours"),
    actual_hours: getNumber(formData, "actualHours"),
    forecast_hours: getNumber(formData, "forecastHours"),
    comments: getString(formData, "comments") || null,
    created_by: userId,
  });

  if (error) {
    redirect(`${redirectPath}?tab=hours&error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath(redirectPath);
  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/dashboard");
  redirect(`${redirectPath}?tab=hours&success=HH+registradas.`);
}
