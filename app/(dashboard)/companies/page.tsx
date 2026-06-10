import { cookies } from "next/headers";
import { ActiveCompanyButton } from "@/components/company/active-company-button";
import { CreateCompanyForm } from "@/components/company/create-company-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import type { CompanyListItem } from "@/types/database";

type CompaniesPageProps = {
  searchParams: Promise<{
    error?: string;
  }>;
};

async function getCompanies() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("companies")
    .select("id,name,legal_name,tax_id,industry,country,status")
    .order("name");

  if (error) {
    return [];
  }

  return data as CompanyListItem[];
}

export default async function CompaniesPage({
  searchParams,
}: CompaniesPageProps) {
  const params = await searchParams;
  const companies = await getCompanies();
  const cookieStore = await cookies();
  const activeCompanyId = cookieStore.get("nexus_active_company_id")?.value;

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <section className="rounded-lg border border-slate-300/90 bg-[linear-gradient(135deg,#ffffff_0%,#f8fafc_46%,#dbeafe_100%)] p-7 shadow-[0_1px_2px_rgba(15,23,42,0.07),0_22px_58px_rgba(15,23,42,0.1)]">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">
              Onboarding empresa
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-normal text-slate-950">
              Empresas
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              Crea, revisa y selecciona la empresa activa para operar NEXUS.
            </p>
          </div>
        </div>
      </section>

      {params.error ? (
        <div
          className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          role="alert"
        >
          {params.error}
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Crear empresa</CardTitle>
          <CardDescription>
            El usuario creador quedara asociado como Company Owner.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CreateCompanyForm />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Empresas disponibles</CardTitle>
          <CardDescription>
            Listado filtrado por las membresias visibles para tu usuario.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {companies.length > 0 ? (
            <div className="overflow-hidden rounded-md border border-slate-200">
              <table className="w-full text-sm">
                <thead className="bg-slate-100 text-slate-700">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium">Empresa</th>
                    <th className="px-4 py-3 text-left font-medium">Industria</th>
                    <th className="px-4 py-3 text-left font-medium">Pais</th>
                    <th className="px-4 py-3 text-left font-medium">Estado</th>
                    <th className="px-4 py-3 text-right font-medium">Activa</th>
                  </tr>
                </thead>
                <tbody>
                  {companies.map((company) => (
                    <tr className="border-t border-slate-100 bg-white transition-colors hover:bg-blue-50/50" key={company.id}>
                      <td className="px-4 py-3">
                        <div className="font-medium">{company.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {company.legal_name ?? company.tax_id ?? "Sin datos legales"}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {company.industry ?? "No definida"}
                      </td>
                      <td className="px-4 py-3">{company.country}</td>
                      <td className="px-4 py-3 capitalize">{company.status}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end">
                          <ActiveCompanyButton
                            companyId={company.id}
                            isActive={company.id === activeCompanyId}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="rounded-md border border-dashed p-8 text-center text-sm text-muted-foreground">
              Aun no tienes empresas asociadas.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
