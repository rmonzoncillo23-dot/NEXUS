-- ITO operational module.

create table public.ito_inspections (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  project_id uuid not null,
  service_id uuid references public.project_services(id) on delete set null,
  inspection_date date not null,
  discipline text not null,
  work_front text not null,
  inspected_activity text not null,
  inspector_name text not null,
  result text not null,
  observations text,
  technical_recommendation text,
  status text not null default 'open',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ito_inspections_project_fk foreign key (company_id, project_id)
    references public.projects(company_id, id) on delete cascade,
  constraint ito_inspections_discipline_chk check (discipline in ('Civil', 'Mecánica', 'Eléctrica', 'Instrumentación', 'Obras generales')),
  constraint ito_inspections_result_chk check (result in ('Conforme', 'Observado', 'No conforme')),
  constraint ito_inspections_status_chk check (status in ('Abierta', 'En seguimiento', 'Cerrada', 'open'))
);

create table public.ito_quality_records (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  project_id uuid not null,
  service_id uuid references public.project_services(id) on delete set null,
  record_type text not null,
  reference_code text not null,
  contractor text not null,
  discipline text not null,
  activity text not null,
  result text not null,
  status text not null default 'Abierta',
  responsible_name text not null,
  commitment_date date,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ito_quality_records_project_fk foreign key (company_id, project_id)
    references public.projects(company_id, id) on delete cascade,
  constraint ito_quality_records_type_chk check (record_type in ('Protocolo', 'PIE', 'HP', 'WP', 'PNC', 'NC'))
);

create table public.ito_deviations (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  project_id uuid not null,
  service_id uuid references public.project_services(id) on delete set null,
  detected_date date not null,
  location text not null,
  impact_type text not null,
  description text not null,
  preliminary_cause text,
  potential_impact text,
  recommended_action text,
  responsible_name text not null,
  commitment_date date,
  status text not null default 'Abierta',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ito_deviations_project_fk foreign key (company_id, project_id)
    references public.projects(company_id, id) on delete cascade,
  constraint ito_deviations_impact_chk check (impact_type in ('Plazo', 'Costo', 'Alcance', 'HSE', 'Calidad')),
  constraint ito_deviations_status_chk check (status in ('Abierta', 'Mitigada', 'Cerrada'))
);

create table public.ito_validated_progress (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  project_id uuid not null,
  service_id uuid references public.project_services(id) on delete set null,
  progress_date date not null,
  activity_name text not null,
  contractor_reported_progress numeric(5,2) not null default 0,
  ito_validated_progress numeric(5,2) not null default 0,
  progress_difference numeric(5,2) generated always as (ito_validated_progress - contractor_reported_progress) stored,
  comments text,
  linked_to_payment_status boolean not null default false,
  status text not null default 'Validado',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ito_validated_progress_project_fk foreign key (company_id, project_id)
    references public.projects(company_id, id) on delete cascade,
  constraint ito_validated_progress_pct_chk check (
    contractor_reported_progress between 0 and 100
    and ito_validated_progress between 0 and 100
  )
);

create table public.ito_reports (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  project_id uuid not null,
  service_id uuid references public.project_services(id) on delete set null,
  report_type text not null,
  title text not null,
  status text not null default 'Pendiente',
  issued_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ito_reports_project_fk foreign key (company_id, project_id)
    references public.projects(company_id, id) on delete cascade
);

create index ito_inspections_project_idx on public.ito_inspections(company_id, project_id, inspection_date desc);
create index ito_quality_records_project_idx on public.ito_quality_records(company_id, project_id, created_at desc);
create index ito_deviations_project_idx on public.ito_deviations(company_id, project_id, detected_date desc);
create index ito_validated_progress_project_idx on public.ito_validated_progress(company_id, project_id, progress_date desc);
create index ito_reports_project_idx on public.ito_reports(company_id, project_id, created_at desc);

create trigger set_ito_inspections_updated_at before update on public.ito_inspections
for each row execute function app_private.set_updated_at();
create trigger set_ito_quality_records_updated_at before update on public.ito_quality_records
for each row execute function app_private.set_updated_at();
create trigger set_ito_deviations_updated_at before update on public.ito_deviations
for each row execute function app_private.set_updated_at();
create trigger set_ito_validated_progress_updated_at before update on public.ito_validated_progress
for each row execute function app_private.set_updated_at();
create trigger set_ito_reports_updated_at before update on public.ito_reports
for each row execute function app_private.set_updated_at();

create trigger audit_ito_inspections after insert or update or delete on public.ito_inspections
for each row execute function app_private.audit_row_change();
create trigger audit_ito_quality_records after insert or update or delete on public.ito_quality_records
for each row execute function app_private.audit_row_change();
create trigger audit_ito_deviations after insert or update or delete on public.ito_deviations
for each row execute function app_private.audit_row_change();
create trigger audit_ito_validated_progress after insert or update or delete on public.ito_validated_progress
for each row execute function app_private.audit_row_change();
create trigger audit_ito_reports after insert or update or delete on public.ito_reports
for each row execute function app_private.audit_row_change();

alter table public.ito_inspections enable row level security;
alter table public.ito_quality_records enable row level security;
alter table public.ito_deviations enable row level security;
alter table public.ito_validated_progress enable row level security;
alter table public.ito_reports enable row level security;

create policy ito_inspections_read on public.ito_inspections
for select using (public.has_project_permission(project_id, 'projects.read'));
create policy ito_inspections_manage on public.ito_inspections
for all using (public.has_project_permission(project_id, 'projects.update'))
with check (public.has_project_permission(project_id, 'projects.update'));

create policy ito_quality_records_read on public.ito_quality_records
for select using (public.has_project_permission(project_id, 'projects.read'));
create policy ito_quality_records_manage on public.ito_quality_records
for all using (public.has_project_permission(project_id, 'projects.update'))
with check (public.has_project_permission(project_id, 'projects.update'));

create policy ito_deviations_read on public.ito_deviations
for select using (public.has_project_permission(project_id, 'projects.read'));
create policy ito_deviations_manage on public.ito_deviations
for all using (public.has_project_permission(project_id, 'projects.update'))
with check (public.has_project_permission(project_id, 'projects.update'));

create policy ito_validated_progress_read on public.ito_validated_progress
for select using (public.has_project_permission(project_id, 'projects.read'));
create policy ito_validated_progress_manage on public.ito_validated_progress
for all using (public.has_project_permission(project_id, 'projects.update'))
with check (public.has_project_permission(project_id, 'projects.update'));

create policy ito_reports_read on public.ito_reports
for select using (public.has_project_permission(project_id, 'projects.read'));
create policy ito_reports_manage on public.ito_reports
for all using (public.has_project_permission(project_id, 'projects.update'))
with check (public.has_project_permission(project_id, 'projects.update'));
