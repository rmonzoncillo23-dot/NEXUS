import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";

export async function getActiveCompanyId() {
  const cookieStore = await cookies();
  const selectedCompanyId = cookieStore.get("nexus_active_company_id")?.value;

  if (selectedCompanyId) {
    return selectedCompanyId;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("companies")
    .select("id")
    .eq("status", "active")
    .order("name")
    .limit(1)
    .maybeSingle();

  if (error) {
    return undefined;
  }

  return data?.id as string | undefined;
}
