-- Sprint 6.1.1: lifecycle management for ITO inspections.

alter table public.ito_inspections
add column if not exists assigned_to uuid references public.profiles(id) on delete set null,
add column if not exists closed_by uuid references public.profiles(id) on delete set null,
add column if not exists closed_at date,
add column if not exists closure_comment text,
add column if not exists final_result text;

update public.ito_inspections
set assigned_to = coalesce(assigned_to, created_by)
where assigned_to is null;

alter table public.ito_inspections
drop constraint if exists ito_inspections_final_result_chk;

alter table public.ito_inspections
add constraint ito_inspections_final_result_chk check (
  final_result is null
  or final_result in ('Conforme', 'Conforme con observaciones', 'No conforme corregido')
);

create table if not exists public.ito_inspection_actions (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  project_id uuid not null,
  inspection_id uuid not null references public.ito_inspections(id) on delete cascade,
  action_description text not null,
  responsible_name text not null,
  commitment_date date,
  status text not null default 'Pendiente',
  progress_comment text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ito_inspection_actions_project_fk foreign key (company_id, project_id)
    references public.projects(company_id, id) on delete cascade,
  constraint ito_inspection_actions_status_chk check (
    status in ('Pendiente', U&'En ejecuci\00F3n', 'Completada')
  )
);

create index if not exists ito_inspection_actions_inspection_idx
on public.ito_inspection_actions(company_id, project_id, inspection_id, created_at desc);

create index if not exists ito_inspections_assigned_status_idx
on public.ito_inspections(company_id, project_id, assigned_to, status, commitment_date);

drop trigger if exists set_ito_inspection_actions_updated_at on public.ito_inspection_actions;
create trigger set_ito_inspection_actions_updated_at before update on public.ito_inspection_actions
for each row execute function app_private.set_updated_at();

drop trigger if exists audit_ito_inspection_actions on public.ito_inspection_actions;
create trigger audit_ito_inspection_actions after insert or update or delete on public.ito_inspection_actions
for each row execute function app_private.audit_row_change();

alter table public.ito_inspection_actions enable row level security;

drop policy if exists ito_inspection_actions_read on public.ito_inspection_actions;
drop policy if exists ito_inspection_actions_manage on public.ito_inspection_actions;

create policy ito_inspection_actions_read on public.ito_inspection_actions
for select using (public.has_project_permission(project_id, 'projects.read'));

create policy ito_inspection_actions_manage on public.ito_inspection_actions
for all using (public.has_project_permission(project_id, 'projects.update'))
with check (public.has_project_permission(project_id, 'projects.update'));
