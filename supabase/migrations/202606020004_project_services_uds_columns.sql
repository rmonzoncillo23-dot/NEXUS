-- Align project service associations with operational UDS/service columns.

alter table public.project_services
add column if not exists uds_group text,
add column if not exists discipline_name text,
add column if not exists status text not null default 'active';

update public.project_services
set
  uds_group = coalesce(uds_group, service_name),
  status = coalesce(status, 'active');

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'project_services'
      and column_name = 'group_uds'
  ) then
    execute 'update public.project_services set uds_group = coalesce(uds_group, group_uds)';
  end if;

  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'project_services'
      and column_name = 'discipline'
  ) then
    execute 'update public.project_services set discipline_name = coalesce(discipline_name, discipline)';
  end if;
end $$;

alter table public.project_services
drop constraint if exists project_services_unique_service;

alter table public.project_services
drop constraint if exists project_services_unique_service_discipline;

create temporary table project_services_expanded_uds_migration on commit drop as
select distinct
  company_id,
  project_id,
  service_key,
  service_name,
  coalesce(uds_group, service_name) as uds_group,
  expanded_discipline as discipline_name,
  coalesce(status, 'active') as status,
  created_by
from public.project_services
cross join lateral unnest(disciplines) as expanded_discipline
where discipline_name is null
  and cardinality(disciplines) > 0;

delete from public.project_services
where discipline_name is null
  and cardinality(disciplines) > 0;

insert into public.project_services (
  company_id,
  project_id,
  service_key,
  service_name,
  uds_group,
  discipline_name,
  status,
  disciplines,
  created_by
)
select
  company_id,
  project_id,
  service_key,
  service_name,
  uds_group,
  discipline_name,
  status,
  array[discipline_name],
  created_by
from project_services_expanded_uds_migration
on conflict do nothing;

update public.project_services
set
  uds_group = coalesce(uds_group, service_name),
  discipline_name = coalesce(discipline_name, service_name),
  disciplines = case
    when cardinality(disciplines) = 0 then array[coalesce(discipline_name, service_name)]
    else disciplines
  end,
  status = coalesce(status, 'active');

with duplicates as (
  select
    id,
    row_number() over (
      partition by project_id, service_key, discipline_name
      order by updated_at desc, created_at desc, id
    ) as row_number
  from public.project_services
)
delete from public.project_services
using duplicates
where project_services.id = duplicates.id
  and duplicates.row_number > 1;

alter table public.project_services
alter column uds_group set not null,
alter column discipline_name set not null;

alter table public.project_services
drop constraint if exists project_services_group_uds_nonempty_chk,
drop constraint if exists project_services_discipline_nonempty_chk,
drop constraint if exists project_services_status_chk;

alter table public.project_services
add constraint project_services_unique_uds_discipline unique (project_id, service_key, discipline_name),
add constraint project_services_uds_group_nonempty_chk check (length(btrim(uds_group)) > 0),
add constraint project_services_discipline_name_nonempty_chk check (length(btrim(discipline_name)) > 0),
add constraint project_services_status_chk check (status in ('active', 'inactive'));

create index if not exists project_services_uds_group_idx on public.project_services(company_id, project_id, uds_group);
