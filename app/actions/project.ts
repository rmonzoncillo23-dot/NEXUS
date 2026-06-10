"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getActiveCompanyId as getActiveCompanyIdFromSession } from "@/lib/companies/active-company";
import { createClient } from "@/lib/supabase/server";
import { BASE_SERVICES, type ProjectStatus } from "@/lib/projects/constants";

async function getActiveCompanyId() {
  const cookieStore = await cookies();
  return (
    cookieStore.get("nexus_active_company_id")?.value ??
    (await getActiveCompanyIdFromSession())
  );
}

function parseProjectForm(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const code = String(formData.get("code") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const location = String(formData.get("location") ?? "").trim();
  const clientName = String(formData.get("clientName") ?? "").trim();
  const startDate = String(formData.get("startDate") ?? "").trim();
  const endDate = String(formData.get("endDate") ?? "").trim();
  const baselineBudget = Number(formData.get("baselineBudget") ?? 0);
  const status = String(formData.get("status") ?? "active") as ProjectStatus;

  return {
    name,
    code,
    description: description || null,
    location: location || null,
    client_name: clientName || null,
    start_date: startDate || null,
    end_date: endDate || null,
    baseline_budget: Number.isFinite(baselineBudget) ? baselineBudget : 0,
    status,
  };
}

export async function createProjectAction(formData: FormData) {
  const activeCompanyId = await getActiveCompanyId();

  if (!activeCompanyId) {
    redirect("/projects?error=Selecciona+una+empresa+activa.");
  }

  const payload = parseProjectForm(formData);

  if (!payload.name || !payload.code) {
    redirect("/projects/new?error=Nombre+y+codigo+son+obligatorios.");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data, error } = await supabase
    .from("projects")
    .insert({
      ...payload,
      company_id: activeCompanyId,
      currency: "USD",
      created_by: user.id,
    })
    .select("id")
    .single();

  if (error || !data) {
    redirect(`/projects/new?error=${encodeURIComponent(error?.message ?? "No pudimos crear el proyecto.")}`);
  }

  revalidatePath("/projects");
  redirect(`/projects/${data.id}`);
}

export async function updateProjectAction(formData: FormData) {
  const activeCompanyId = await getActiveCompanyId();
  const projectId = String(formData.get("projectId") ?? "");

  if (!activeCompanyId || !projectId) {
    redirect("/projects?error=Proyecto+o+empresa+activa+no+disponible.");
  }

  const payload = parseProjectForm(formData);

  if (!payload.name || !payload.code) {
    redirect(`/projects/${projectId}/edit?error=Nombre+y+codigo+son+obligatorios.`);
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("projects")
    .update(payload)
    .eq("company_id", activeCompanyId)
    .eq("id", projectId);

  if (error) {
    redirect(`/projects/${projectId}/edit?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/projects");
  revalidatePath(`/projects/${projectId}`);
  redirect(`/projects/${projectId}`);
}

export async function updateProjectServicesAction(formData: FormData) {
  const activeCompanyId = await getActiveCompanyId();
  const projectId = String(formData.get("projectId") ?? "");

  console.info("[project-services] submit received", {
    projectId,
    activeCompanyId,
    selectedServiceKeys: formData.getAll("serviceKey").map((value) => String(value)),
  });

  if (!activeCompanyId || !projectId) {
    console.error("[project-services] missing active company or project", {
      projectId,
      activeCompanyId,
    });
    redirect("/projects?error=Proyecto+o+empresa+activa+no+disponible.");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    console.error("[project-services] unauthenticated submit", { projectId });
    redirect("/login");
  }

  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("id,company_id")
    .eq("id", projectId)
    .eq("company_id", activeCompanyId)
    .maybeSingle();

  if (projectError || !project) {
    console.error("[project-services] project validation failed", {
      projectId,
      activeCompanyId,
      error: projectError,
    });
    redirect(
      `/projects/${projectId}?error=${encodeURIComponent(
        projectError?.message ??
          "No pudimos validar el proyecto contra la empresa activa.",
      )}`,
    );
  }

  const { data: canUpdateProject, error: permissionError } = await supabase.rpc(
    "has_project_permission",
    {
      target_project_id: projectId,
      permission_key: "projects.update",
    },
  );

  if (permissionError || !canUpdateProject) {
    console.error("[project-services] permission check failed", {
      projectId,
      activeCompanyId,
      userId: user.id,
      canUpdateProject,
      error: permissionError,
    });
    redirect(
      `/projects/${projectId}?error=${encodeURIComponent(
        permissionError?.message ??
          "No tienes permiso projects.update para guardar servicios en este proyecto.",
      )}`,
    );
  }

  const selectedServiceKeys = new Set(
    formData.getAll("serviceKey").map((value) => String(value)),
  );

  BASE_SERVICES.forEach((service) => {
    if (formData.getAll(`disciplines:${service.key}`).length > 0) {
      selectedServiceKeys.add(service.key);
    }
  });

  const selectedServices = BASE_SERVICES.filter((service) =>
    selectedServiceKeys.has(service.key),
  );

  const rows = selectedServices.flatMap((service) => {
    const allowedDisciplines = new Set<string>(service.disciplines);
    const disciplines = formData
      .getAll(`disciplines:${service.key}`)
      .map((value) => String(value))
      .filter((discipline) => allowedDisciplines.has(discipline));

    return disciplines.map((discipline) => ({
      company_id: activeCompanyId,
      project_id: projectId,
      service_key: service.key,
      service_name: service.name,
      uds_group: service.name,
      discipline_name: discipline,
      status: "active",
      disciplines: [discipline],
      created_by: user.id,
    }));
  });

  if (selectedServices.length > 0 && rows.length === 0) {
    console.error("[project-services] no disciplines selected", {
      projectId,
      activeCompanyId,
      selectedServiceKeys: Array.from(selectedServiceKeys),
    });
    redirect(
      `/projects/${projectId}?mode=services&error=${encodeURIComponent(
        "Selecciona al menos una disciplina o servicio para asociar.",
      )}`,
    );
  }

  const { error: deleteError } = await supabase
    .from("project_services")
    .delete()
    .eq("company_id", activeCompanyId)
    .eq("project_id", projectId);

  if (deleteError) {
    console.error("[project-services] delete failed", {
      projectId,
      activeCompanyId,
      error: deleteError,
    });
    redirect(`/projects/${projectId}?error=${encodeURIComponent(deleteError.message)}`);
  }

  if (rows.length > 0) {
    console.info("[project-services] inserting rows", {
      projectId,
      activeCompanyId,
      count: rows.length,
      services: rows.map((row) => ({
        service_key: row.service_key,
        discipline_name: row.discipline_name,
      })),
    });

    const { error: insertError } = await supabase
      .from("project_services")
      .insert(rows);

    if (insertError) {
      console.error("[project-services] insert failed", {
        projectId,
        activeCompanyId,
        error: insertError,
      });
      redirect(`/projects/${projectId}?error=${encodeURIComponent(insertError.message)}`);
    }
  }

  revalidatePath(`/projects/${projectId}`);
  redirect(
    `/projects/${projectId}?success=${encodeURIComponent(
      rows.length > 0
        ? "Servicios guardados correctamente."
        : "Servicios desasociados correctamente.",
    )}`,
  );
}
