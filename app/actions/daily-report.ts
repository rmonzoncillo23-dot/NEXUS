"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getActiveCompanyId } from "@/lib/companies/active-company";
import { createClient } from "@/lib/supabase/server";
import type { DailyReportStatus } from "@/lib/daily-reports/constants";

function getString(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function getNumber(formData: FormData, key: string) {
  const value = Number(formData.get(key) ?? 0);
  return Number.isFinite(value) ? value : 0;
}

function rowsFromTriplets(
  formData: FormData,
  firstKey: string,
  secondKey: string,
  thirdKey: string,
  mapRow: (a: string, b: string, c: string) => Record<string, unknown>,
) {
  const first = formData.getAll(firstKey).map((value) => String(value).trim());
  const second = formData.getAll(secondKey).map((value) => String(value).trim());
  const third = formData.getAll(thirdKey).map((value) => String(value).trim());

  return first
    .map((value, index) => mapRow(value, second[index] ?? "", third[index] ?? ""))
    .filter((row) => Object.values(row).some((value) => String(value ?? "").trim() !== ""));
}

export async function createDailyReportAction(formData: FormData) {
  const activeCompanyId = await getActiveCompanyId();

  if (!activeCompanyId) {
    redirect("/daily-reports?error=Selecciona+una+empresa+activa.");
  }

  const projectId = getString(formData, "projectId");
  const reportDate = getString(formData, "reportDate");
  const shift = getString(formData, "shift");
  const discipline = getString(formData, "discipline");
  const responsibleName = getString(formData, "responsibleName");

  if (!projectId || !reportDate || !shift || !discipline || !responsibleName) {
    redirect("/daily-reports/new?error=Completa+la+informacion+general.");
  }

  const status = getString(formData, "status") as DailyReportStatus;
  const ownPersonnel = getNumber(formData, "ownPersonnel");
  const contractorPersonnel = getNumber(formData, "contractorPersonnel");
  const temperature = getString(formData, "temperature");

  const equipment = rowsFromTriplets(
    formData,
    "equipmentName",
    "equipmentQuantity",
    "equipmentObservations",
    (equipmentName, quantity, observations) => ({
      equipment: equipmentName,
      quantity: Number.isFinite(Number(quantity)) ? Number(quantity) : 0,
      observations: observations || null,
    }),
  ).filter((row) => row.equipment);

  const activities = rowsFromTriplets(
    formData,
    "activityName",
    "activityProgress",
    "activityComments",
    (activityName, progress, comments) => ({
      activity: activityName,
      progress_percent: Number.isFinite(Number(progress)) ? Number(progress) : 0,
      comments: comments || null,
    }),
  ).filter((row) => row.activity);

  const restrictions = rowsFromTriplets(
    formData,
    "restrictionDescription",
    "restrictionImpact",
    "restrictionUnused",
    (description, impact) => ({
      description,
      impact: impact || null,
    }),
  ).filter((row) => row.description);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { error } = await supabase.from("daily_reports").insert({
    company_id: activeCompanyId,
    project_id: projectId,
    report_date: reportDate,
    shift,
    discipline,
    responsible_name: responsibleName,
    own_personnel: ownPersonnel,
    contractor_personnel: contractorPersonnel,
    equipment,
    activities,
    restrictions,
    weather: getString(formData, "weather") || null,
    temperature: temperature ? Number(temperature) : null,
    conditions_observations:
      getString(formData, "conditionsObservations") || null,
    general_comments: getString(formData, "generalComments") || null,
    status,
    submitted_by: status === "submitted" ? user.id : null,
    submitted_at: status === "submitted" ? new Date().toISOString() : null,
    created_by: user.id,
  });

  if (error) {
    redirect(`/daily-reports/new?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/daily-reports");
  redirect("/daily-reports");
}
