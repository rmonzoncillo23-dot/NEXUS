import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ProjectForm } from "@/components/projects/project-form";
import { getActiveCompanyId } from "@/lib/companies/active-company";
import { createClient } from "@/lib/supabase/server";
import type { ProjectSummary } from "@/types/database";

type EditProjectPageProps = {
  params: Promise<{
    projectId: string;
  }>;
  searchParams: Promise<{
    error?: string;
  }>;
};

async function getProject(projectId: string) {
  const activeCompanyId = await getActiveCompanyId();

  if (!activeCompanyId) {
    return null;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    .select(
      "id,company_id,name,code,description,location,client_name,start_date,end_date,status,baseline_budget,currency",
    )
    .eq("company_id", activeCompanyId)
    .eq("id", projectId)
    .maybeSingle();

  if (error) {
    return null;
  }

  return data as ProjectSummary | null;
}

export default async function EditProjectPage({
  params,
  searchParams,
}: EditProjectPageProps) {
  const { projectId } = await params;
  const query = await searchParams;
  const project = await getProject(projectId);

  if (!project) {
    return (
      <div className="mx-auto max-w-4xl rounded-lg border border-dashed bg-white p-8 text-center text-sm text-muted-foreground">
        Proyecto no encontrado para la empresa activa.
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <section className="rounded-lg border border-slate-300/90 bg-[linear-gradient(135deg,#ffffff_0%,#f8fafc_46%,#dbeafe_100%)] p-7 shadow-[0_1px_2px_rgba(15,23,42,0.07),0_22px_58px_rgba(15,23,42,0.1)]">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">
              Editar proyecto
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-normal text-slate-950">
              {project.name}
            </h1>
          </div>
          <Button asChild variant="outline">
            <Link href={`/projects/${project.id}`}>Volver</Link>
          </Button>
        </div>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Datos base</CardTitle>
          <CardDescription>
            Actualiza la informacion principal del proyecto.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProjectForm error={query.error} project={project} />
        </CardContent>
      </Card>
    </div>
  );
}
