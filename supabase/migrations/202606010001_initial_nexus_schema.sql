-- NEXUS initial Supabase schema
-- PostgreSQL + Supabase Auth + RLS

create extension if not exists pgcrypto;
create extension if not exists citext;

create schema if not exists app_private;

create type public.company_status as enum ('active', 'suspended', 'archived');
create type public.membership_status as enum ('invited', 'active', 'suspended', 'removed');
create type public.project_status as enum ('planning', 'active', 'on_hold', 'completed', 'cancelled', 'archived');
create type public.role_scope as enum ('platform', 'company', 'project');
create type public.document_status as enum ('draft', 'in_review', 'approved', 'rejected', 'superseded', 'archived');
create type public.contract_status as enum ('draft', 'active', 'suspended', 'completed', 'terminated');
create type public.schedule_item_status as enum ('not_started', 'in_progress', 'completed', 'delayed', 'cancelled');
create type public.progress_report_status as enum ('draft', 'submitted', 'approved', 'rejected');
create type public.risk_status as enum ('open', 'monitoring', 'mitigated', 'closed');
create type public.change_request_status as enum ('draft', 'submitted', 'under_review', 'approved', 'rejected', 'implemented', 'cancelled');
create type public.invitation_status as enum ('pending', 'accepted', 'expired', 'revoked');
create type public.audit_operation as enum ('insert', 'update', 'delete');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email citext not null,
  full_name text,
  avatar_url text,
  phone text,
  job_title text,
  locale text not null default 'es-CL',
  timezone text not null default 'America/Santiago',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_email_format_chk check (email ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$')
);

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  legal_name text,
  tax_id text,
  industry text,
  country text not null default 'CL',
  status public.company_status not null default 'active',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint companies_name_nonempty_chk check (length(btrim(name)) > 0)
);

create table public.company_settings (
  company_id uuid primary key references public.companies(id) on delete cascade,
  default_currency char(3) not null default 'USD',
  fiscal_year_start_month smallint not null default 1,
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint company_settings_month_chk check (fiscal_year_start_month between 1 and 12),
  constraint company_settings_currency_chk check (default_currency ~ '^[A-Z]{3}$')
);

create table public.company_memberships (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  status public.membership_status not null default 'active',
  invited_by uuid references public.profiles(id) on delete set null,
  joined_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint company_memberships_unique_user_company unique (company_id, user_id)
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null,
  code text not null,
  description text,
  location text,
  client_name text,
  start_date date,
  end_date date,
  baseline_budget numeric(18,2) not null default 0,
  currency char(3) not null default 'USD',
  status public.project_status not null default 'planning',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint projects_company_id_id_unique unique (company_id, id),
  constraint projects_unique_company_code unique (company_id, code),
  constraint projects_name_nonempty_chk check (length(btrim(name)) > 0),
  constraint projects_code_nonempty_chk check (length(btrim(code)) > 0),
  constraint projects_dates_chk check (end_date is null or start_date is null or end_date >= start_date),
  constraint projects_budget_nonnegative_chk check (baseline_budget >= 0),
  constraint projects_currency_chk check (currency ~ '^[A-Z]{3}$')
);

create table public.project_memberships (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  project_id uuid not null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  status public.membership_status not null default 'active',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint project_memberships_project_fk foreign key (company_id, project_id)
    references public.projects(company_id, id) on delete cascade,
  constraint project_memberships_company_user_fk foreign key (company_id, user_id)
    references public.company_memberships(company_id, user_id) on delete cascade,
  constraint project_memberships_unique_user_project unique (project_id, user_id)
);

create table public.permissions (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  resource text not null,
  action text not null,
  description text,
  created_at timestamptz not null default now(),
  constraint permissions_key_format_chk check (key ~ '^[a-z0-9_]+\.[a-z0-9_]+$')
);

create table public.roles (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references public.companies(id) on delete cascade,
  name text not null,
  key text not null,
  scope public.role_scope not null,
  is_system_role boolean not null default false,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint roles_key_format_chk check (key ~ '^[a-z0-9_]+$'),
  constraint roles_company_scope_chk check (
    (is_system_role = true and company_id is null)
    or (is_system_role = false and company_id is not null and scope in ('company', 'project'))
  ),
  constraint roles_unique_system_key unique nulls not distinct (company_id, key, scope)
);

create table public.role_permissions (
  role_id uuid not null references public.roles(id) on delete cascade,
  permission_id uuid not null references public.permissions(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (role_id, permission_id)
);

create table public.user_company_roles (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role_id uuid not null references public.roles(id) on delete cascade,
  assigned_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint user_company_roles_membership_fk foreign key (company_id, user_id)
    references public.company_memberships(company_id, user_id) on delete cascade,
  constraint user_company_roles_unique unique (company_id, user_id, role_id)
);

create table public.user_project_roles (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  project_id uuid not null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role_id uuid not null references public.roles(id) on delete cascade,
  assigned_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint user_project_roles_project_fk foreign key (company_id, project_id)
    references public.projects(company_id, id) on delete cascade,
  constraint user_project_roles_membership_fk foreign key (project_id, user_id)
    references public.project_memberships(project_id, user_id) on delete cascade,
  constraint user_project_roles_unique unique (project_id, user_id, role_id)
);

create table public.company_invitations (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  email citext not null,
  role_id uuid references public.roles(id) on delete set null,
  invited_by uuid not null references public.profiles(id) on delete cascade,
  token_hash text not null unique,
  status public.invitation_status not null default 'pending',
  expires_at timestamptz not null,
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  constraint company_invitations_email_format_chk check (email ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$')
);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  project_id uuid not null,
  name text not null,
  document_number text,
  type text not null default 'general',
  status public.document_status not null default 'draft',
  current_version integer not null default 1,
  uploaded_by uuid references public.profiles(id) on delete set null,
  approved_by uuid references public.profiles(id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint documents_project_fk foreign key (company_id, project_id)
    references public.projects(company_id, id) on delete cascade,
  constraint documents_company_project_id_unique unique (company_id, project_id, id),
  constraint documents_name_nonempty_chk check (length(btrim(name)) > 0),
  constraint documents_version_positive_chk check (current_version > 0),
  constraint documents_unique_number unique nulls not distinct (company_id, project_id, document_number)
);

create table public.document_versions (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  project_id uuid not null,
  document_id uuid not null references public.documents(id) on delete cascade,
  version integer not null,
  storage_bucket text not null default 'project-documents',
  storage_path text not null,
  file_name text not null,
  mime_type text,
  file_size bigint,
  checksum text,
  notes text,
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint document_versions_project_fk foreign key (company_id, project_id)
    references public.projects(company_id, id) on delete cascade,
  constraint document_versions_document_fk foreign key (company_id, project_id, document_id)
    references public.documents(company_id, project_id, id) on delete cascade,
  constraint document_versions_unique_version unique (document_id, version),
  constraint document_versions_version_positive_chk check (version > 0),
  constraint document_versions_file_size_chk check (file_size is null or file_size >= 0)
);

create table public.contracts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  project_id uuid not null,
  vendor_name text not null,
  contract_number text not null,
  scope text,
  amount numeric(18,2) not null default 0,
  currency char(3) not null default 'USD',
  status public.contract_status not null default 'draft',
  start_date date,
  end_date date,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint contracts_project_fk foreign key (company_id, project_id)
    references public.projects(company_id, id) on delete cascade,
  constraint contracts_unique_number unique (company_id, project_id, contract_number),
  constraint contracts_amount_nonnegative_chk check (amount >= 0),
  constraint contracts_dates_chk check (end_date is null or start_date is null or end_date >= start_date),
  constraint contracts_currency_chk check (currency ~ '^[A-Z]{3}$')
);

create table public.schedule_items (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  project_id uuid not null,
  parent_id uuid,
  wbs_code text not null,
  name text not null,
  planned_start date,
  planned_finish date,
  actual_start date,
  actual_finish date,
  progress_percent numeric(5,2) not null default 0,
  status public.schedule_item_status not null default 'not_started',
  sort_order integer not null default 0,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint schedule_items_project_fk foreign key (company_id, project_id)
    references public.projects(company_id, id) on delete cascade,
  constraint schedule_items_parent_fk foreign key (company_id, project_id, parent_id)
    references public.schedule_items(company_id, project_id, id) on delete set null,
  constraint schedule_items_company_project_id_unique unique (company_id, project_id, id),
  constraint schedule_items_unique_wbs unique (company_id, project_id, wbs_code),
  constraint schedule_items_progress_chk check (progress_percent between 0 and 100),
  constraint schedule_items_planned_dates_chk check (planned_finish is null or planned_start is null or planned_finish >= planned_start),
  constraint schedule_items_actual_dates_chk check (actual_finish is null or actual_start is null or actual_finish >= actual_start)
);

create table public.schedule_dependencies (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  project_id uuid not null,
  predecessor_id uuid not null,
  successor_id uuid not null,
  dependency_type text not null default 'FS',
  lag_days integer not null default 0,
  created_at timestamptz not null default now(),
  constraint schedule_dependencies_project_fk foreign key (company_id, project_id)
    references public.projects(company_id, id) on delete cascade,
  constraint schedule_dependencies_predecessor_fk foreign key (company_id, project_id, predecessor_id)
    references public.schedule_items(company_id, project_id, id) on delete cascade,
  constraint schedule_dependencies_successor_fk foreign key (company_id, project_id, successor_id)
    references public.schedule_items(company_id, project_id, id) on delete cascade,
  constraint schedule_dependencies_no_self_chk check (predecessor_id <> successor_id),
  constraint schedule_dependencies_type_chk check (dependency_type in ('FS', 'SS', 'FF', 'SF')),
  constraint schedule_dependencies_unique unique (predecessor_id, successor_id, dependency_type)
);

create table public.cost_items (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  project_id uuid not null,
  parent_id uuid,
  wbs_code text,
  cost_code text not null,
  description text not null,
  budget_amount numeric(18,2) not null default 0,
  committed_amount numeric(18,2) not null default 0,
  actual_amount numeric(18,2) not null default 0,
  forecast_amount numeric(18,2) not null default 0,
  currency char(3) not null default 'USD',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint cost_items_project_fk foreign key (company_id, project_id)
    references public.projects(company_id, id) on delete cascade,
  constraint cost_items_parent_fk foreign key (company_id, project_id, parent_id)
    references public.cost_items(company_id, project_id, id) on delete set null,
  constraint cost_items_company_project_id_unique unique (company_id, project_id, id),
  constraint cost_items_unique_code unique (company_id, project_id, cost_code),
  constraint cost_items_amounts_chk check (
    budget_amount >= 0 and committed_amount >= 0 and actual_amount >= 0 and forecast_amount >= 0
  ),
  constraint cost_items_currency_chk check (currency ~ '^[A-Z]{3}$')
);

create table public.progress_reports (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  project_id uuid not null,
  report_date date not null,
  submitted_by uuid references public.profiles(id) on delete set null,
  submitted_at timestamptz,
  approved_by uuid references public.profiles(id) on delete set null,
  approved_at timestamptz,
  status public.progress_report_status not null default 'draft',
  summary text,
  physical_progress numeric(5,2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint progress_reports_project_fk foreign key (company_id, project_id)
    references public.projects(company_id, id) on delete cascade,
  constraint progress_reports_company_project_id_unique unique (company_id, project_id, id),
  constraint progress_reports_unique_date unique (company_id, project_id, report_date),
  constraint progress_reports_progress_chk check (physical_progress between 0 and 100)
);

create table public.progress_report_items (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  project_id uuid not null,
  progress_report_id uuid not null,
  schedule_item_id uuid,
  description text not null,
  progress_percent numeric(5,2) not null default 0,
  notes text,
  created_at timestamptz not null default now(),
  constraint progress_report_items_project_fk foreign key (company_id, project_id)
    references public.projects(company_id, id) on delete cascade,
  constraint progress_report_items_report_fk foreign key (company_id, project_id, progress_report_id)
    references public.progress_reports(company_id, project_id, id) on delete cascade,
  constraint progress_report_items_schedule_item_fk foreign key (company_id, project_id, schedule_item_id)
    references public.schedule_items(company_id, project_id, id) on delete set null,
  constraint progress_report_items_progress_chk check (progress_percent between 0 and 100)
);

create table public.risks (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  project_id uuid not null,
  title text not null,
  description text,
  probability smallint not null,
  impact smallint not null,
  severity smallint generated always as (probability * impact) stored,
  owner_id uuid references public.profiles(id) on delete set null,
  status public.risk_status not null default 'open',
  mitigation_plan text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint risks_project_fk foreign key (company_id, project_id)
    references public.projects(company_id, id) on delete cascade,
  constraint risks_probability_chk check (probability between 1 and 5),
  constraint risks_impact_chk check (impact between 1 and 5)
);

create table public.change_requests (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  project_id uuid not null,
  title text not null,
  description text,
  impact_cost numeric(18,2) not null default 0,
  impact_schedule_days integer not null default 0,
  currency char(3) not null default 'USD',
  status public.change_request_status not null default 'draft',
  requested_by uuid references public.profiles(id) on delete set null,
  submitted_at timestamptz,
  approved_by uuid references public.profiles(id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint change_requests_project_fk foreign key (company_id, project_id)
    references public.projects(company_id, id) on delete cascade,
  constraint change_requests_currency_chk check (currency ~ '^[A-Z]{3}$')
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references public.companies(id) on delete set null,
  project_id uuid,
  user_id uuid references public.profiles(id) on delete set null,
  operation public.audit_operation,
  action text not null,
  resource_type text not null,
  resource_id uuid,
  old_data jsonb,
  new_data jsonb,
  metadata jsonb not null default '{}'::jsonb,
  ip_address inet,
  user_agent text,
  created_at timestamptz not null default now()
);

create index profiles_email_idx on public.profiles(email);
create index companies_status_idx on public.companies(status);
create index company_memberships_user_idx on public.company_memberships(user_id, status);
create index company_memberships_company_idx on public.company_memberships(company_id, status);
create index projects_company_status_idx on public.projects(company_id, status);
create index project_memberships_user_idx on public.project_memberships(user_id, status);
create index project_memberships_project_idx on public.project_memberships(project_id, status);
create index roles_company_scope_idx on public.roles(company_id, scope);
create index role_permissions_permission_idx on public.role_permissions(permission_id);
create index user_company_roles_user_idx on public.user_company_roles(user_id, company_id);
create index user_project_roles_user_idx on public.user_project_roles(user_id, project_id);
create index company_invitations_email_status_idx on public.company_invitations(email, status);
create index documents_project_status_idx on public.documents(company_id, project_id, status);
create index document_versions_document_idx on public.document_versions(document_id, version desc);
create index contracts_project_status_idx on public.contracts(company_id, project_id, status);
create index schedule_items_project_wbs_idx on public.schedule_items(company_id, project_id, wbs_code);
create index schedule_items_parent_idx on public.schedule_items(parent_id);
create index schedule_dependencies_successor_idx on public.schedule_dependencies(successor_id);
create index cost_items_project_code_idx on public.cost_items(company_id, project_id, cost_code);
create index progress_reports_project_date_idx on public.progress_reports(company_id, project_id, report_date desc);
create index progress_report_items_report_idx on public.progress_report_items(progress_report_id);
create index risks_project_status_idx on public.risks(company_id, project_id, status);
create index risks_owner_idx on public.risks(owner_id);
create index change_requests_project_status_idx on public.change_requests(company_id, project_id, status);
create index audit_logs_company_created_idx on public.audit_logs(company_id, created_at desc);
create index audit_logs_project_created_idx on public.audit_logs(project_id, created_at desc);
create index audit_logs_user_created_idx on public.audit_logs(user_id, created_at desc);
create index audit_logs_resource_idx on public.audit_logs(resource_type, resource_id);

create or replace function app_private.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_profiles_updated_at before update on public.profiles
for each row execute function app_private.set_updated_at();
create trigger set_companies_updated_at before update on public.companies
for each row execute function app_private.set_updated_at();
create trigger set_company_settings_updated_at before update on public.company_settings
for each row execute function app_private.set_updated_at();
create trigger set_company_memberships_updated_at before update on public.company_memberships
for each row execute function app_private.set_updated_at();
create trigger set_projects_updated_at before update on public.projects
for each row execute function app_private.set_updated_at();
create trigger set_project_memberships_updated_at before update on public.project_memberships
for each row execute function app_private.set_updated_at();
create trigger set_roles_updated_at before update on public.roles
for each row execute function app_private.set_updated_at();
create trigger set_documents_updated_at before update on public.documents
for each row execute function app_private.set_updated_at();
create trigger set_contracts_updated_at before update on public.contracts
for each row execute function app_private.set_updated_at();
create trigger set_schedule_items_updated_at before update on public.schedule_items
for each row execute function app_private.set_updated_at();
create trigger set_cost_items_updated_at before update on public.cost_items
for each row execute function app_private.set_updated_at();
create trigger set_progress_reports_updated_at before update on public.progress_reports
for each row execute function app_private.set_updated_at();
create trigger set_risks_updated_at before update on public.risks
for each row execute function app_private.set_updated_at();
create trigger set_change_requests_updated_at before update on public.change_requests
for each row execute function app_private.set_updated_at();

create or replace function app_private.audit_row_change()
returns trigger
language plpgsql
security definer
set search_path = public, app_private
as $$
declare
  row_company_id uuid;
  row_project_id uuid;
  row_resource_id uuid;
  row_data jsonb;
begin
  if tg_op = 'DELETE' then
    row_data := to_jsonb(old);
  else
    row_data := to_jsonb(new);
  end if;

  row_company_id := (row_data->>'company_id')::uuid;
  row_project_id := (row_data->>'project_id')::uuid;
  row_resource_id := coalesce(
    (row_data->>'id')::uuid,
    (row_data->>'company_id')::uuid,
    (row_data->>'role_id')::uuid,
    (row_data->>'permission_id')::uuid
  );

  if tg_table_name = 'companies' then
    row_company_id := row_resource_id;
  end if;

  insert into public.audit_logs (
    company_id,
    project_id,
    user_id,
    operation,
    action,
    resource_type,
    resource_id,
    old_data,
    new_data
  )
  values (
    row_company_id,
    row_project_id,
    auth.uid(),
    lower(tg_op)::public.audit_operation,
    lower(tg_table_name || '.' || tg_op),
    tg_table_name,
    row_resource_id,
    case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) else null end,
    case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) else null end
  );

  return coalesce(new, old);
end;
$$;

create trigger audit_company_memberships after insert or update or delete on public.company_memberships
for each row execute function app_private.audit_row_change();
create trigger audit_companies after insert or update or delete on public.companies
for each row execute function app_private.audit_row_change();
create trigger audit_company_settings after insert or update or delete on public.company_settings
for each row execute function app_private.audit_row_change();
create trigger audit_project_memberships after insert or update or delete on public.project_memberships
for each row execute function app_private.audit_row_change();
create trigger audit_roles after insert or update or delete on public.roles
for each row execute function app_private.audit_row_change();
create trigger audit_role_permissions after insert or update or delete on public.role_permissions
for each row execute function app_private.audit_row_change();
create trigger audit_user_company_roles after insert or update or delete on public.user_company_roles
for each row execute function app_private.audit_row_change();
create trigger audit_user_project_roles after insert or update or delete on public.user_project_roles
for each row execute function app_private.audit_row_change();
create trigger audit_company_invitations after insert or update or delete on public.company_invitations
for each row execute function app_private.audit_row_change();
create trigger audit_projects after insert or update or delete on public.projects
for each row execute function app_private.audit_row_change();
create trigger audit_documents after insert or update or delete on public.documents
for each row execute function app_private.audit_row_change();
create trigger audit_document_versions after insert or update or delete on public.document_versions
for each row execute function app_private.audit_row_change();
create trigger audit_contracts after insert or update or delete on public.contracts
for each row execute function app_private.audit_row_change();
create trigger audit_schedule_items after insert or update or delete on public.schedule_items
for each row execute function app_private.audit_row_change();
create trigger audit_cost_items after insert or update or delete on public.cost_items
for each row execute function app_private.audit_row_change();
create trigger audit_progress_reports after insert or update or delete on public.progress_reports
for each row execute function app_private.audit_row_change();
create trigger audit_risks after insert or update or delete on public.risks
for each row execute function app_private.audit_row_change();
create trigger audit_change_requests after insert or update or delete on public.change_requests
for each row execute function app_private.audit_row_change();

create or replace function public.is_company_member(target_company_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.company_memberships cm
    where cm.company_id = target_company_id
      and cm.user_id = auth.uid()
      and cm.status = 'active'
  );
$$;

create or replace function public.is_project_member(target_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.project_memberships pm
    where pm.project_id = target_project_id
      and pm.user_id = auth.uid()
      and pm.status = 'active'
  );
$$;

create or replace function public.has_company_permission(target_company_id uuid, permission_key text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_company_roles ucr
    join public.roles r on r.id = ucr.role_id
    join public.role_permissions rp on rp.role_id = r.id
    join public.permissions p on p.id = rp.permission_id
    join public.company_memberships cm on cm.company_id = ucr.company_id and cm.user_id = ucr.user_id
    where ucr.company_id = target_company_id
      and ucr.user_id = auth.uid()
      and cm.status = 'active'
      and p.key = permission_key
      and r.scope in ('company', 'platform')
  );
$$;

create or replace function public.has_project_permission(target_project_id uuid, permission_key text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.projects pr
    join public.user_project_roles upr on upr.project_id = pr.id
    join public.roles r on r.id = upr.role_id
    join public.role_permissions rp on rp.role_id = r.id
    join public.permissions p on p.id = rp.permission_id
    join public.project_memberships pm on pm.project_id = upr.project_id and pm.user_id = upr.user_id
    where pr.id = target_project_id
      and upr.user_id = auth.uid()
      and pm.status = 'active'
      and p.key = permission_key
      and r.scope = 'project'
  )
  or exists (
    select 1
    from public.projects pr
    where pr.id = target_project_id
      and public.has_company_permission(pr.company_id, permission_key)
  );
$$;

alter table public.profiles enable row level security;
alter table public.companies enable row level security;
alter table public.company_settings enable row level security;
alter table public.company_memberships enable row level security;
alter table public.projects enable row level security;
alter table public.project_memberships enable row level security;
alter table public.permissions enable row level security;
alter table public.roles enable row level security;
alter table public.role_permissions enable row level security;
alter table public.user_company_roles enable row level security;
alter table public.user_project_roles enable row level security;
alter table public.company_invitations enable row level security;
alter table public.documents enable row level security;
alter table public.document_versions enable row level security;
alter table public.contracts enable row level security;
alter table public.schedule_items enable row level security;
alter table public.schedule_dependencies enable row level security;
alter table public.cost_items enable row level security;
alter table public.progress_reports enable row level security;
alter table public.progress_report_items enable row level security;
alter table public.risks enable row level security;
alter table public.change_requests enable row level security;
alter table public.audit_logs enable row level security;

create policy profiles_select_own_or_shared_company on public.profiles
for select using (
  id = auth.uid()
  or exists (
    select 1
    from public.company_memberships me
    join public.company_memberships other_user on other_user.company_id = me.company_id
    where me.user_id = auth.uid()
      and me.status = 'active'
      and other_user.user_id = profiles.id
      and other_user.status = 'active'
  )
);
create policy profiles_update_own on public.profiles
for update using (id = auth.uid()) with check (id = auth.uid());

create policy companies_select_members on public.companies
for select using (public.is_company_member(id));
create policy companies_insert_authenticated on public.companies
for insert with check (auth.uid() is not null and created_by = auth.uid());
create policy companies_update_admin on public.companies
for update using (public.has_company_permission(id, 'companies.update'))
with check (public.has_company_permission(id, 'companies.update'));

create policy company_settings_select_members on public.company_settings
for select using (public.is_company_member(company_id));
create policy company_settings_manage_admin on public.company_settings
for all using (public.has_company_permission(company_id, 'settings.manage'))
with check (public.has_company_permission(company_id, 'settings.manage'));

create policy company_memberships_select_members on public.company_memberships
for select using (public.is_company_member(company_id));
create policy company_memberships_manage_admin on public.company_memberships
for all using (public.has_company_permission(company_id, 'users.manage'))
with check (public.has_company_permission(company_id, 'users.manage'));

create policy projects_select_members on public.projects
for select using (public.is_company_member(company_id) or public.is_project_member(id));
create policy projects_insert_admin on public.projects
for insert with check (public.has_company_permission(company_id, 'projects.create'));
create policy projects_update_admin on public.projects
for update using (public.has_project_permission(id, 'projects.update'))
with check (public.has_project_permission(id, 'projects.update'));
create policy projects_delete_admin on public.projects
for delete using (public.has_company_permission(company_id, 'projects.delete'));

create policy project_memberships_select_members on public.project_memberships
for select using (public.is_company_member(company_id) or user_id = auth.uid());
create policy project_memberships_manage_admin on public.project_memberships
for all using (public.has_project_permission(project_id, 'users.manage'))
with check (public.has_project_permission(project_id, 'users.manage'));

create policy permissions_select_authenticated on public.permissions
for select using (auth.uid() is not null);

create policy roles_select_company_members on public.roles
for select using (company_id is null or public.is_company_member(company_id));
create policy roles_manage_admin on public.roles
for all using (company_id is not null and public.has_company_permission(company_id, 'roles.manage'))
with check (company_id is not null and public.has_company_permission(company_id, 'roles.manage'));

create policy role_permissions_select_company_members on public.role_permissions
for select using (
  exists (
    select 1 from public.roles r
    where r.id = role_permissions.role_id
      and (r.company_id is null or public.is_company_member(r.company_id))
  )
);
create policy role_permissions_manage_admin on public.role_permissions
for all using (
  exists (
    select 1 from public.roles r
    where r.id = role_permissions.role_id
      and r.company_id is not null
      and public.has_company_permission(r.company_id, 'roles.manage')
  )
) with check (
  exists (
    select 1 from public.roles r
    where r.id = role_permissions.role_id
      and r.company_id is not null
      and public.has_company_permission(r.company_id, 'roles.manage')
  )
);

create policy user_company_roles_select_members on public.user_company_roles
for select using (public.is_company_member(company_id));
create policy user_company_roles_manage_admin on public.user_company_roles
for all using (public.has_company_permission(company_id, 'roles.assign'))
with check (public.has_company_permission(company_id, 'roles.assign'));

create policy user_project_roles_select_members on public.user_project_roles
for select using (public.is_company_member(company_id) or public.is_project_member(project_id));
create policy user_project_roles_manage_admin on public.user_project_roles
for all using (public.has_project_permission(project_id, 'roles.assign'))
with check (public.has_project_permission(project_id, 'roles.assign'));

create policy company_invitations_select_admin on public.company_invitations
for select using (public.has_company_permission(company_id, 'users.invite'));
create policy company_invitations_manage_admin on public.company_invitations
for all using (public.has_company_permission(company_id, 'users.invite'))
with check (public.has_company_permission(company_id, 'users.invite'));

create policy documents_select_project_members on public.documents
for select using (public.has_project_permission(project_id, 'documents.read'));
create policy documents_insert_project_members on public.documents
for insert with check (public.has_project_permission(project_id, 'documents.create'));
create policy documents_update_project_members on public.documents
for update using (public.has_project_permission(project_id, 'documents.update') or public.has_project_permission(project_id, 'documents.approve'))
with check (public.has_project_permission(project_id, 'documents.update') or public.has_project_permission(project_id, 'documents.approve'));
create policy documents_delete_project_admin on public.documents
for delete using (public.has_project_permission(project_id, 'documents.delete'));

create policy document_versions_select_project_members on public.document_versions
for select using (public.has_project_permission(project_id, 'documents.read'));
create policy document_versions_insert_project_members on public.document_versions
for insert with check (public.has_project_permission(project_id, 'documents.create'));
create policy document_versions_delete_project_admin on public.document_versions
for delete using (public.has_project_permission(project_id, 'documents.delete'));

create policy contracts_read on public.contracts
for select using (public.has_project_permission(project_id, 'contracts.read'));
create policy contracts_manage on public.contracts
for all using (public.has_project_permission(project_id, 'contracts.manage'))
with check (public.has_project_permission(project_id, 'contracts.manage'));

create policy schedule_items_read on public.schedule_items
for select using (public.has_project_permission(project_id, 'schedule.read'));
create policy schedule_items_manage on public.schedule_items
for all using (public.has_project_permission(project_id, 'schedule.update'))
with check (public.has_project_permission(project_id, 'schedule.update'));

create policy schedule_dependencies_read on public.schedule_dependencies
for select using (public.has_project_permission(project_id, 'schedule.read'));
create policy schedule_dependencies_manage on public.schedule_dependencies
for all using (public.has_project_permission(project_id, 'schedule.update'))
with check (public.has_project_permission(project_id, 'schedule.update'));

create policy cost_items_read on public.cost_items
for select using (public.has_project_permission(project_id, 'costs.read'));
create policy cost_items_manage on public.cost_items
for all using (public.has_project_permission(project_id, 'costs.update'))
with check (public.has_project_permission(project_id, 'costs.update'));

create policy progress_reports_read on public.progress_reports
for select using (public.has_project_permission(project_id, 'progress.read'));
create policy progress_reports_create on public.progress_reports
for insert with check (public.has_project_permission(project_id, 'progress.submit'));
create policy progress_reports_update on public.progress_reports
for update using (public.has_project_permission(project_id, 'progress.submit') or public.has_project_permission(project_id, 'progress.approve'))
with check (public.has_project_permission(project_id, 'progress.submit') or public.has_project_permission(project_id, 'progress.approve'));
create policy progress_reports_delete on public.progress_reports
for delete using (public.has_project_permission(project_id, 'progress.delete'));

create policy progress_report_items_read on public.progress_report_items
for select using (public.has_project_permission(project_id, 'progress.read'));
create policy progress_report_items_manage on public.progress_report_items
for all using (public.has_project_permission(project_id, 'progress.submit'))
with check (public.has_project_permission(project_id, 'progress.submit'));

create policy risks_read on public.risks
for select using (public.has_project_permission(project_id, 'risks.read'));
create policy risks_manage on public.risks
for all using (public.has_project_permission(project_id, 'risks.manage'))
with check (public.has_project_permission(project_id, 'risks.manage'));

create policy change_requests_read on public.change_requests
for select using (public.has_project_permission(project_id, 'changes.read'));
create policy change_requests_create on public.change_requests
for insert with check (public.has_project_permission(project_id, 'changes.create'));
create policy change_requests_update on public.change_requests
for update using (public.has_project_permission(project_id, 'changes.update') or public.has_project_permission(project_id, 'changes.approve'))
with check (public.has_project_permission(project_id, 'changes.update') or public.has_project_permission(project_id, 'changes.approve'));
create policy change_requests_delete on public.change_requests
for delete using (public.has_project_permission(project_id, 'changes.delete'));

create policy audit_logs_select_company_admin on public.audit_logs
for select using (company_id is not null and public.has_company_permission(company_id, 'audit.read'));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'project-documents',
  'project-documents',
  false,
  104857600,
  array[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'image/jpeg',
    'image/png',
    'text/plain'
  ]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy project_documents_storage_select on storage.objects
for select using (
  bucket_id = 'project-documents'
  and public.has_project_permission(((storage.foldername(name))[2])::uuid, 'documents.read')
);

create policy project_documents_storage_insert on storage.objects
for insert with check (
  bucket_id = 'project-documents'
  and public.has_project_permission(((storage.foldername(name))[2])::uuid, 'documents.create')
);

create policy project_documents_storage_update on storage.objects
for update using (
  bucket_id = 'project-documents'
  and public.has_project_permission(((storage.foldername(name))[2])::uuid, 'documents.update')
) with check (
  bucket_id = 'project-documents'
  and public.has_project_permission(((storage.foldername(name))[2])::uuid, 'documents.update')
);

create policy project_documents_storage_delete on storage.objects
for delete using (
  bucket_id = 'project-documents'
  and public.has_project_permission(((storage.foldername(name))[2])::uuid, 'documents.delete')
);
