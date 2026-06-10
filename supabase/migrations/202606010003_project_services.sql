-- NEXUS project base services

create table public.project_services (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  project_id uuid not null,
  service_key text not null,
  service_name text not null,
  disciplines text[] not null default '{}'::text[],
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint project_services_project_fk foreign key (company_id, project_id)
    references public.projects(company_id, id) on delete cascade,
  constraint project_services_unique_service unique (project_id, service_key),
  constraint project_services_key_chk check (service_key ~ '^[a-z0-9_]+$'),
  constraint project_services_name_nonempty_chk check (length(btrim(service_name)) > 0)
);

create index project_services_project_idx on public.project_services(company_id, project_id);
create index project_services_key_idx on public.project_services(service_key);

create trigger set_project_services_updated_at before update on public.project_services
for each row execute function app_private.set_updated_at();

create trigger audit_project_services after insert or update or delete on public.project_services
for each row execute function app_private.audit_row_change();

alter table public.project_services enable row level security;

create policy project_services_read on public.project_services
for select using (public.has_project_permission(project_id, 'projects.read'));

create policy project_services_manage on public.project_services
for all using (public.has_project_permission(project_id, 'projects.update'))
with check (public.has_project_permission(project_id, 'projects.update'));
