-- Remove legacy project service columns after migrating to uds_group and discipline_name.

alter table public.project_services
drop column if exists group_uds,
drop column if exists discipline;
