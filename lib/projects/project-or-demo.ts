import { DEMO_MODE, getDemoProject, type DemoPortfolioProject } from "@/lib/demo/portfolio-demo-data";
import { createClient } from "@/lib/supabase/server";
import type { ProjectSummary } from "@/types/database";

export type ProjectOrDemo =
  | {
      demo: false;
      project: ProjectSummary;
    }
  | {
      demo: true;
      project: DemoPortfolioProject;
    };

export async function getProjectByIdOrDemo(
  projectId: string,
  companyId?: string,
): Promise<ProjectOrDemo | null> {
  if (companyId) {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("projects")
      .select(
        "id,company_id,name,code,description,location,client_name,start_date,end_date,status,baseline_budget,currency",
      )
      .eq("company_id", companyId)
      .eq("id", projectId)
      .maybeSingle();

    if (!error && data) {
      return {
        demo: false,
        project: data as ProjectSummary,
      };
    }
  }

  if (DEMO_MODE) {
    const demoProject = getDemoProject(projectId);

    if (demoProject) {
      return {
        demo: true,
        project: demoProject,
      };
    }
  }

  return null;
}
