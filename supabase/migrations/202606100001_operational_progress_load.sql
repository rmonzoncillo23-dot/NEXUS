-- Operational progress load: WBS live control and cutoff snapshots.

create table if not exists public.project_wbs_activities (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  project_id uuid not null,
  wbs_code text not null,
  activity_id text not null,
  activity_name text not null,
  baseline_start date,
  baseline_finish date,
  early_start date,
  early_finish date,
  late_start date,
  late_finish date,
  forecast_start date,
  forecast_finish date,
  discipline text,
  planned_start date,
  planned_finish date,
  actual_start date,
  actual_finish date,
  planned_duration_days integer,
  physical_progress_percent numeric(5,2) not null default 0,
  hh_planned numeric(14,2) not null default 0,
  hh_actual numeric(14,2) not null default 0,
  responsible text,
  status text not null default 'Planificada',
  predecessors text,
  successors text,
  total_float numeric(10,2),
  constraint_type text,
  area text,
  front text,
  operational_comment text,
  operational_restriction text,
  import_batch_id uuid,
  source_file_name text,
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint project_wbs_activities_project_fk foreign key (company_id, project_id)
    references public.projects(company_id, id) on delete cascade,
  constraint project_wbs_activities_unique_activity unique (company_id, project_id, activity_id),
  constraint project_wbs_activities_progress_chk check (physical_progress_percent between 0 and 100),
  constraint project_wbs_activities_hh_chk check (hh_planned >= 0 and hh_actual >= 0),
  constraint project_wbs_activities_planned_dates_chk check (planned_finish is null or planned_start is null or planned_finish >= planned_start),
  constraint project_wbs_activities_actual_dates_chk check (actual_finish is null or actual_start is null or actual_finish >= actual_start)
);

alter table public.project_wbs_activities
  add column if not exists baseline_start date,
  add column if not exists baseline_finish date,
  add column if not exists early_start date,
  add column if not exists early_finish date,
  add column if not exists late_start date,
  add column if not exists late_finish date,
  add column if not exists forecast_start date,
  add column if not exists forecast_finish date,
  add column if not exists operational_comment text,
  add column if not exists operational_restriction text,
  add column if not exists updated_by uuid references public.profiles(id) on delete set null;

create table if not exists public.project_operational_progress_snapshots (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  project_id uuid not null,
  cutoff_date date not null,
  control_week text not null,
  activities_count integer not null default 0,
  active_count integer not null default 0,
  delayed_count integer not null default 0,
  critical_count integer not null default 0,
  upcoming_count integer not null default 0,
  planned_progress numeric(6,2),
  actual_progress numeric(6,2),
  forecast_progress numeric(6,2),
  spi numeric(8,4),
  cpi numeric(8,4),
  hh_planned numeric(14,2) not null default 0,
  hh_actual numeric(14,2) not null default 0,
  hh_variance numeric(14,2) not null default 0,
  hh_variance_percent numeric(8,2) not null default 0,
  health_score integer not null default 0,
  health_status text not null default 'Sin datos',
  trend text not null default 'estable',
  metrics jsonb not null default '{}'::jsonb,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint project_operational_progress_snapshots_project_fk foreign key (company_id, project_id)
    references public.projects(company_id, id) on delete cascade,
  constraint project_operational_progress_snapshots_unique_cutoff unique (company_id, project_id, cutoff_date)
);

create table if not exists public.project_operational_progress_snapshot_items (
  id uuid primary key default gen_random_uuid(),
  snapshot_id uuid not null references public.project_operational_progress_snapshots(id) on delete cascade,
  company_id uuid not null,
  project_id uuid not null,
  wbs_activity_id uuid references public.project_wbs_activities(id) on delete set null,
  activity_id text not null,
  wbs_code text,
  activity_name text not null,
  physical_progress_percent numeric(5,2) not null default 0,
  hh_actual numeric(14,2) not null default 0,
  status text not null,
  operational_comment text,
  operational_restriction text,
  actual_start date,
  actual_finish date,
  created_at timestamptz not null default now()
);

create index if not exists project_wbs_activities_project_idx
  on public.project_wbs_activities(company_id, project_id, planned_finish);

create index if not exists project_operational_progress_snapshots_project_idx
  on public.project_operational_progress_snapshots(company_id, project_id, cutoff_date desc);

create trigger set_project_wbs_activities_updated_at before update on public.project_wbs_activities
for each row execute function app_private.set_updated_at();

create trigger set_project_operational_progress_snapshots_updated_at before update on public.project_operational_progress_snapshots
for each row execute function app_private.set_updated_at();

alter table public.project_wbs_activities enable row level security;
alter table public.project_operational_progress_snapshots enable row level security;
alter table public.project_operational_progress_snapshot_items enable row level security;

create policy project_wbs_activities_read on public.project_wbs_activities
for select using (public.has_project_permission(project_id, 'schedule.read'));
create policy project_wbs_activities_manage on public.project_wbs_activities
for all using (public.has_project_permission(project_id, 'schedule.update'))
with check (public.has_project_permission(project_id, 'schedule.update'));

create policy project_operational_progress_snapshots_read on public.project_operational_progress_snapshots
for select using (public.has_project_permission(project_id, 'progress.read') or public.has_project_permission(project_id, 'schedule.read'));
create policy project_operational_progress_snapshots_manage on public.project_operational_progress_snapshots
for all using (public.has_project_permission(project_id, 'progress.submit') or public.has_project_permission(project_id, 'schedule.update'))
with check (public.has_project_permission(project_id, 'progress.submit') or public.has_project_permission(project_id, 'schedule.update'));

create policy project_operational_progress_snapshot_items_read on public.project_operational_progress_snapshot_items
for select using (public.has_project_permission(project_id, 'progress.read') or public.has_project_permission(project_id, 'schedule.read'));
create policy project_operational_progress_snapshot_items_manage on public.project_operational_progress_snapshot_items
for all using (public.has_project_permission(project_id, 'progress.submit') or public.has_project_permission(project_id, 'schedule.update'))
with check (public.has_project_permission(project_id, 'progress.submit') or public.has_project_permission(project_id, 'schedule.update'));
