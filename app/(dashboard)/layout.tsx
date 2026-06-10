import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Header } from "@/components/layout/header";
import { Sidebar } from "@/components/layout/sidebar";
import { createClient } from "@/lib/supabase/server";
import type { Company } from "@/types/database";

async function getCompanies() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("companies")
    .select("id,name")
    .eq("status", "active")
    .order("name");

  if (error) {
    return [];
  }

  return data as Pick<Company, "id" | "name">[];
}

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const companies = await getCompanies();
  const cookieStore = await cookies();
  const selectedCompanyId = cookieStore.get("nexus_active_company_id")?.value;
  const hasSelectedCompany = companies.some(
    (company) => company.id === selectedCompanyId,
  );
  const activeCompanyId = hasSelectedCompany
    ? selectedCompanyId
    : companies[0]?.id;

  return (
    <div className="min-h-screen bg-[#EEF3F8]">
      <div className="flex min-h-screen">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <Header
            activeCompanyId={activeCompanyId}
            companies={companies}
            email={user.email}
          />
          <main className="flex-1 px-4 py-7 lg:px-8 xl:px-10">{children}</main>
        </div>
      </div>
    </div>
  );
}
