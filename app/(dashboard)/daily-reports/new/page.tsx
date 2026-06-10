import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DailyReportForm } from "@/components/daily-reports/daily-report-form";
import { getActiveCompanyId } from "@/lib/companies/active-company";
import { createClient } from "@/lib/supabase/server";
import type { ProjectSummary } from "@/types/database";

type NewDailyReportPageProps = {
  searchParams: Promise<{
    error?: string;
  }>;
};

async function getProjects(companyId?: string) {
  if (!companyId) {
    return [];
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    .select("id,company_id,name,code,status,baseline_budget,currency")
    .eq("company_id", companyId)
    .in("status", ["active", "on_hold"])
    .order("name");

  if (error) {
    return [];
  }

  return data as ProjectSummary[];
}

export default async function NewDailyReportPage({
  searchParams,
}: NewDailyReportPageProps) {
  const params = await searchParams;
  const activeCompanyId = await getActiveCompanyId();
  const projects = await getProjects(activeCompanyId);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <section className="rounded-lg border border-slate-300/90 bg-[linear-gradient(135deg,#ffffff_0%,#f8fafc_46%,#dbeafe_100%)] p-7 shadow-[0_1px_2px_rgba(15,23,42,0.07),0_22px_58px_rgba(15,23,42,0.1)]">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">
              Nuevo reporte operacional
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-normal text-slate-950">
              Crear Daily Report
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              Completa las secciones operacionales del turno.
            </p>
          </div>
          <Button asChild variant="outline">
            <Link href="/daily-reports">Volver</Link>
          </Button>
        </div>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Formulario Daily Report</CardTitle>
          <CardDescription>
            Agrupado por informacion general, dotacion, equipos, actividades,
            restricciones, condiciones y comentarios.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {projects.length === 0 ? (
            <div className="rounded-md border border-dashed p-8 text-center text-sm text-muted-foreground">
              Crea un proyecto activo antes de registrar Daily Reports.
            </div>
          ) : (
            <DailyReportForm error={params.error} projects={projects} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
