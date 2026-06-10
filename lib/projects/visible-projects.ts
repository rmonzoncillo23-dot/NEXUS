import { createClient } from "@/lib/supabase/server";
import type { ProjectSummary } from "@/types/database";

export type VisibleProject = ProjectSummary & {
  created_at?: string | null;
  created_by?: string | null;
};

export type ProjectMembershipSummary = {
  project_id: string;
  user_id: string;
  profiles:
    | { full_name: string | null; email: string | null }
    | { full_name: string | null; email: string | null }[]
    | null;
};

type CompanyRoleRow = {
  roles:
    | { key: string | null }
    | { key: string | null }[]
    | null;
};

export async function getVisibleProjects(companyId?: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!companyId || !user) {
    return {
      isPortfolioAdmin: false,
      memberships: [] as ProjectMembershipSummary[],
      projects: [] as VisibleProject[],
      userId: user?.id ?? null,
    };
  }

  const [companyRoles, memberships, projects] = await Promise.all([
    supabase
      .from("user_company_roles")
      .select("roles(key)")
      .eq("company_id", companyId)
      .eq("user_id", user.id),
    supabase
      .from("project_memberships")
      .select("project_id,user_id,profiles(full_name,email)")
      .eq("company_id", companyId)
      .eq("status", "active"),
    supabase
      .from("projects")
      .select("id,company_id,name,code,description,location,client_name,start_date,end_date,status,baseline_budget,currency,created_by,created_at")
      .eq("company_id", companyId)
      .order("created_at", { ascending: false }),
  ]);

  const roles = (companyRoles.data ?? []) as CompanyRoleRow[];
  const isPortfolioAdmin = roles.some((roleRow) => {
    const role = Array.isArray(roleRow.roles) ? roleRow.roles[0] : roleRow.roles;
    return role?.key === "company_owner" || role?.key === "company_admin";
  });
  const allProjects = (projects.data ?? []) as VisibleProject[];
  const allMemberships = (memberships.data ?? []) as ProjectMembershipSummary[];
  const assignedProjectIds = new Set(
    allMemberships
      .filter((membership) => membership.user_id === user.id)
      .map((membership) => membership.project_id),
  );
  const visibleProjects = isPortfolioAdmin
    ? allProjects
    : allProjects.filter(
        (project) =>
          assignedProjectIds.has(project.id) || project.created_by === user.id,
      );

  return {
    isPortfolioAdmin,
    memberships: allMemberships,
    projects: visibleProjects,
    userId: user.id,
  };
}
