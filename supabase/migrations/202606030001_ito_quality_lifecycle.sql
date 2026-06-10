-- Sprint 6.2.1: lifecycle management for QC / Protocolos ITO.

alter table public.ito_quality_records
add column if not exists closed_by uuid references public.profiles(id) on delete set null,
add column if not exists closed_at date,
add column if not exists closure_comment text,
add column if not exists final_result text;

alter table public.ito_quality_records
drop constraint if exists ito_quality_records_final_result_chk;

alter table public.ito_quality_records
add constraint ito_quality_records_final_result_chk check (
  final_result is null
  or final_result in ('Conforme', 'Conforme con observaciones', 'No Conforme', 'No conforme corregido')
);

create table if not exists public.ito_quality_actions (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  project_id uuid not null,
  quality_record_id uuid not null references public.ito_quality_records(id) on delete cascade,
  action_description text not null,
  responsible text not null,
  due_date date,
  status text not null default 'Pendiente',
  progress_comment text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ito_quality_actions_project_fk foreign key (company_id, project_id)
    references public.projects(company_id, id) on delete cascade,
  constraint ito_quality_actions_status_chk check (
    status in ('Pendiente', U&'En ejecuci\00F3n', 'Completada')
  )
);

create index if not exists ito_quality_actions_record_idx
on public.ito_quality_actions(company_id, project_id, quality_record_id, created_at desc);

drop trigger if exists set_ito_quality_actions_updated_at on public.ito_quality_actions;
create trigger set_ito_quality_actions_updated_at before update on public.ito_quality_actions
for each row execute function app_private.set_updated_at();

drop trigger if exists audit_ito_quality_actions on public.ito_quality_actions;
create trigger audit_ito_quality_actions after insert or update or delete on public.ito_quality_actions
for each row execute function app_private.audit_row_change();

alter table public.ito_quality_actions enable row level security;

drop policy if exists ito_quality_actions_read on public.ito_quality_actions;
drop policy if exists ito_quality_actions_manage on public.ito_quality_actions;

create policy ito_quality_actions_read on public.ito_quality_actions
for select using (public.has_project_permission(project_id, 'projects.read'));

create policy ito_quality_actions_manage on public.ito_quality_actions
for all using (public.has_project_permission(project_id, 'projects.update'))
with check (public.has_project_permission(project_id, 'projects.update'));

drop policy if exists audit_logs_select_ito_quality_project_members on public.audit_logs;

create policy audit_logs_select_ito_quality_project_members on public.audit_logs
for select using (
  project_id is not null
  and resource_type in ('ito_quality_records', 'ito_quality_actions')
  and public.has_project_permission(project_id, 'projects.read')
);
