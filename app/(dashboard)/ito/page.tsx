import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getActiveCompanyId } from "@/lib/companies/active-company";
import { getVisibleProjects } from "@/lib/projects/visible-projects";
import { createClient } from "@/lib/supabase/server";

function normalize(value?: string | null) {
  return (value ?? "").trim().toLowerCase();
}

export default async function ItoIndexPage() {
  const activeCompanyId = await getActiveCompanyId();
  const { projects } = await getVisibleProjects(activeCompanyId);
  const supabase = await createClient();
  const projectIds = projects.map((project) => project.id);
  const { data } =
    activeCompanyId && projectIds.length > 0
      ? await supabase
          .from("project_services")
          .select("project_id,discipline_name,service_key,status")
          .eq("company_id", activeCompanyId)
          .in("project_id", projectIds)
      : { data: [] };
  const itoProjectIds = new Set(
    (data ?? [])
      .filter(
        (service) =>
          normalize(service.status) !== "inactive" &&
          (normalize(service.discipline_name) === "ito" ||
            normalize(service.service_key).includes("technical")),
      )
      .map((service) => service.project_id),
  );
  const itoProjects = projects.filter((project) => itoProjectIds.has(project.id));

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <section className="rounded-lg border border-slate-300/90 bg-[linear-gradient(135deg,#ffffff_0%,#f8fafc_46%,#dbeafe_100%)] p-7 shadow-[0_1px_2px_rgba(15,23,42,0.07),0_22px_58px_rgba(15,23,42,0.1)]">
        <p className="text-xs font-bold uppercase tracking-[0.08em] text-blue-800">ITO</p>
        <h1 className="mt-2 text-3xl font-bold tracking-normal text-slate-950">
          Inspeccion Tecnica de Obras
        </h1>
        <p className="mt-2 max-w-3xl text-sm font-medium text-slate-600">
          Acceso directo a proyectos con servicio ITO asociado.
        </p>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Proyectos con ITO</CardTitle>
          <CardDescription>Respeta empresa activa, permisos y servicios asociados.</CardDescription>
        </CardHeader>
        <CardContent>
          {itoProjects.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {itoProjects.map((project) => (
                <Link className="nexus-control-card group rounded-lg border border-slate-300 bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-blue-300 hover:bg-blue-50" href={`/projects/${project.id}/services/ito`} key={project.id}>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">{project.code}</div>
                      <div className="mt-2 text-lg font-bold text-slate-950">{project.name}</div>
                      <div className="mt-1 text-sm font-medium text-slate-600">{project.client_name ?? "Mandante sin registrar"}</div>
                    </div>
                    <ArrowUpRight className="h-5 w-5 text-blue-800" />
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="rounded-md border border-dashed border-slate-300 bg-white/70 p-8 text-center text-sm font-medium text-slate-600">
              No hay proyectos visibles con ITO asociado.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
