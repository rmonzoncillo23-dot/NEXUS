-- Project services should be visible to users who can already see the project.

drop policy if exists project_services_read on public.project_services;

create policy project_services_read on public.project_services
for select using (
  public.is_company_member(company_id)
  or public.has_project_permission(project_id, 'projects.read')
);
