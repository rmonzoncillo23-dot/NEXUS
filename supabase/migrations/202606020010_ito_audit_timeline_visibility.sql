-- Sprint 6.1.2: allow project users to see ITO operational audit timeline.

drop policy if exists audit_logs_select_ito_project_members on public.audit_logs;

create policy audit_logs_select_ito_project_members on public.audit_logs
for select using (
  project_id is not null
  and resource_type in ('ito_inspections', 'ito_inspection_actions')
  and public.has_project_permission(project_id, 'projects.read')
);
