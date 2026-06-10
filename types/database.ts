export type Company = {
  id: string;
  name: string;
  legal_name: string | null;
  tax_id: string | null;
  industry: string | null;
  country: string;
  status: "active" | "suspended" | "archived";
  created_at: string;
  updated_at: string;
};

export type CompanyListItem = Pick<
  Company,
  "id" | "name" | "legal_name" | "tax_id" | "industry" | "country" | "status"
>;

export type ProjectSummary = {
  id: string;
  company_id: string;
  name: string;
  code: string;
  description?: string | null;
  location?: string | null;
  client_name?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  status: "planning" | "active" | "on_hold" | "completed" | "cancelled" | "archived";
  baseline_budget: number;
  currency: string;
};

export type ProjectService = {
  id: string;
  company_id: string;
  project_id: string;
  service_key: string;
  service_name: string;
  uds_group?: string | null;
  discipline_name?: string | null;
  status?: "active" | "inactive" | string;
  disciplines?: string[] | null;
};

export type DailyReport = {
  id: string;
  company_id: string;
  project_id: string;
  report_date: string;
  shift: string;
  discipline: string;
  responsible_name: string;
  own_personnel: number;
  contractor_personnel: number;
  total_personnel: number;
  equipment: Array<{
    equipment: string;
    quantity: number;
    observations: string | null;
  }>;
  activities: Array<{
    activity: string;
    progress_percent: number;
    comments: string | null;
  }>;
  restrictions: Array<{
    description: string;
    impact: string | null;
  }>;
  weather: string | null;
  temperature: number | null;
  conditions_observations: string | null;
  general_comments: string | null;
  status: "draft" | "submitted" | "approved" | "rejected";
  created_at: string;
  projects?:
    | {
    id: string;
    name: string;
    code: string;
      }
    | {
        id: string;
        name: string;
        code: string;
      }[]
    | null;
};
