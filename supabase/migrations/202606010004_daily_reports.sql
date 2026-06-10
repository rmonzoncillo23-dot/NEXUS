-- NEXUS Daily Report Engine

create type public.daily_report_status as enum ('draft', 'submitted', 'approved', 'rejected');

create table public.daily_reports (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  project_id uuid not null,
  report_date date not null,
  shift text not null,
  discipline text not null,
  responsible_name text not null,
  own_personnel integer not null default 0,
  contractor_personnel integer not null default 0,
  total_personnel integer generated always as (own_personnel + contractor_personnel) stored,
  equipment jsonb not null default '[]'::jsonb,
  activities jsonb not null default '[]'::jsonb,
  restrictions jsonb not null default '[]'::jsonb,
  weather text,
  temperature numeric(5,2),
  conditions_observations text,
  general_comments text,
  status public.daily_report_status not null default 'draft',
  submitted_by uuid references public.profiles(id) on delete set null,
  submitted_at timestamptz,
  approved_by uuid references public.profiles(id) on delete set null,
  approved_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint daily_reports_project_fk foreign key (company_id, project_id)
    references public.projects(company_id, id) on delete cascade,
  constraint daily_reports_unique_project_date_shift_discipline unique (project_id, report_date, shift, discipline),
  constraint daily_reports_shift_nonempty_chk check (length(btrim(shift)) > 0),
  constraint daily_reports_discipline_nonempty_chk check (length(btrim(discipline)) > 0),
  constraint daily_reports_responsible_nonempty_chk check (length(btrim(responsible_name)) > 0),
  constraint daily_reports_personnel_nonnegative_chk check (own_personnel >= 0 and contractor_personnel >= 0),
  constraint daily_reports_equipment_array_chk check (jsonb_typeof(equipment) = 'array'),
  constraint daily_reports_activities_array_chk check (jsonb_typeof(activities) = 'array'),
  constraint daily_reports_restrictions_array_chk check (jsonb_typeof(restrictions) = 'array')
);

create index daily_reports_company_date_idx on public.daily_reports(company_id, report_date desc);
create index daily_reports_project_date_idx on public.daily_reports(project_id, report_date desc);
create index daily_reports_status_idx on public.daily_reports(company_id, status);
create index daily_reports_discipline_idx on public.daily_reports(company_id, discipline);

create trigger set_daily_reports_updated_at before update on public.daily_reports
for each row execute function app_private.set_updated_at();

create trigger audit_daily_reports after insert or update or delete on public.daily_reports
for each row execute function app_private.audit_row_change();

alter table public.daily_reports enable row level security;

insert into public.permissions (key, resource, action, description) values
('daily_reports.read', 'daily_reports', 'read', 'Read daily reports'),
('daily_reports.create', 'daily_reports', 'create', 'Create daily reports'),
('daily_reports.update', 'daily_reports', 'update', 'Update daily reports'),
('daily_reports.submit', 'daily_reports', 'submit', 'Submit daily reports'),
('daily_reports.approve', 'daily_reports', 'approve', 'Approve daily reports'),
('daily_reports.delete', 'daily_reports', 'delete', 'Delete daily reports')
on conflict (key) do update set
  resource = excluded.resource,
  action = excluded.action,
  description = excluded.description;

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.key in ('company_owner', 'company_admin', 'project_manager')
  and p.key in (
    'daily_reports.read',
    'daily_reports.create',
    'daily_reports.update',
    'daily_reports.submit',
    'daily_reports.approve',
    'daily_reports.delete'
  )
on conflict do nothing;

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.key in ('project_controls_manager', 'field_engineer', 'contractor')
  and p.key in (
    'daily_reports.read',
    'daily_reports.create',
    'daily_reports.update',
    'daily_reports.submit'
  )
on conflict do nothing;

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.key in ('portfolio_manager', 'company_viewer', 'project_viewer')
  and p.key = 'daily_reports.read'
on conflict do nothing;

create policy daily_reports_read on public.daily_reports
for select using (public.has_project_permission(project_id, 'daily_reports.read'));

create policy daily_reports_create on public.daily_reports
for insert with check (public.has_project_permission(project_id, 'daily_reports.create'));

create policy daily_reports_update on public.daily_reports
for update using (
  public.has_project_permission(project_id, 'daily_reports.update')
  or public.has_project_permission(project_id, 'daily_reports.submit')
  or public.has_project_permission(project_id, 'daily_reports.approve')
) with check (
  public.has_project_permission(project_id, 'daily_reports.update')
  or public.has_project_permission(project_id, 'daily_reports.submit')
  or public.has_project_permission(project_id, 'daily_reports.approve')
);

create policy daily_reports_delete on public.daily_reports
for delete using (public.has_project_permission(project_id, 'daily_reports.delete'));
