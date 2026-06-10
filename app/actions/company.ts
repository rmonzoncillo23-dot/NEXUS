"use server";

import { createClient } from "@/lib/supabase/server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

async function persistActiveCompany(companyId: string) {
  if (!companyId) {
    return;
  }

  const cookieStore = await cookies();
  cookieStore.set("nexus_active_company_id", companyId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });

  revalidatePath("/", "layout");
}

export async function setActiveCompanyAction(formData: FormData) {
  const companyId = String(formData.get("companyId") ?? "");
  await persistActiveCompany(companyId);
}

export async function createCompanyAction(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const legalName = String(formData.get("legalName") ?? "").trim();
  const taxId = String(formData.get("taxId") ?? "").trim();
  const industry = String(formData.get("industry") ?? "").trim();
  const country = String(formData.get("country") ?? "CL").trim() || "CL";

  if (!name) {
    redirect("/companies?error=Ingresa+el+nombre+de+la+empresa.");
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_company_for_current_user", {
    company_name: name,
    company_legal_name: legalName || null,
    company_tax_id: taxId || null,
    company_industry: industry || null,
    company_country: country,
  });

  if (error || !data) {
    const message = encodeURIComponent(
      error?.message ?? "No pudimos crear la empresa.",
    );
    redirect(`/companies?error=${message}`);
  }

  await persistActiveCompany(String(data));
  redirect("/dashboard");
}
