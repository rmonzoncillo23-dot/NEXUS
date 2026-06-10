-- Store project service associations as operational rows by UDS group and discipline.

alter table public.project_services
add column if not exists group_uds text,
add column if not exists discipline text,
add column if not exists status text not null default 'active';

update public.project_services
set
  group_uds = coalesce(group_uds, service_name),
  status = coalesce(status, 'active');

alter table public.project_services
drop constraint if exists project_services_unique_service;

create temporary table project_services_expanded_migration on commit drop as
  select distinct
    company_id,
    project_id,
    service_key,
    service_name,
    coalesce(group_uds, service_name) as group_uds,
    expanded_discipline as discipline,
    'active'::text as status,
    created_by
  from public.project_services
  cross join lateral unnest(disciplines) as expanded_discipline
  where cardinality(disciplines) > 0;

delete from public.project_services
where cardinality(disciplines) > 0;

insert into public.project_services (
  company_id,
  project_id,
  service_key,
  service_name,
  group_uds,
  discipline,
  status,
  disciplines,
  created_by
)
select
  company_id,
  project_id,
  service_key,
  service_name,
  group_uds,
  discipline,
  status,
  array[discipline],
  created_by
from project_services_expanded_migration
on conflict do nothing;

update public.project_services
set
  discipline = coalesce(discipline, service_name),
  disciplines = case
    when cardinality(disciplines) = 0 then array[coalesce(discipline, service_name)]
    else disciplines
  end;

alter table public.project_services
alter column group_uds set not null,
alter column discipline set not null;

alter table public.project_services
add constraint project_services_unique_service_discipline unique (project_id, service_key, discipline),
add constraint project_services_group_uds_nonempty_chk check (length(btrim(group_uds)) > 0),
add constraint project_services_discipline_nonempty_chk check (length(btrim(discipline)) > 0),
add constraint project_services_status_chk check (status in ('active', 'inactive'));
