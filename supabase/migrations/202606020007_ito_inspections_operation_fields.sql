-- Sprint 6.1: operational fields for ITO inspections.

alter table public.ito_inspections
add column if not exists area text,
add column if not exists contractor text,
add column if not exists activity_description text,
add column if not exists technical_reference text,
add column if not exists reference_document text,
add column if not exists risks_detected text,
add column if not exists priority text not null default 'Media',
add column if not exists responsible_name text,
add column if not exists commitment_date date;

update public.ito_inspections
set
  status = case status
    when 'open' then 'Abierta'
    else status
  end,
  result = case result
    when 'No conforme' then 'No Conforme'
    else result
  end,
  discipline = case discipline
    when 'MecÃ¡nica' then 'Mecánica'
    when 'ElÃ©ctrica' then 'Eléctrica'
    when 'InstrumentaciÃ³n' then 'Instrumentación'
    else discipline
  end,
  priority = coalesce(priority, 'Media');

alter table public.ito_inspections
alter column status set default 'Abierta';

alter table public.ito_inspections
drop constraint if exists ito_inspections_discipline_chk,
drop constraint if exists ito_inspections_result_chk,
drop constraint if exists ito_inspections_status_chk,
drop constraint if exists ito_inspections_priority_chk;

alter table public.ito_inspections
add constraint ito_inspections_discipline_chk check (discipline in ('Civil', 'Mecánica', 'Eléctrica', 'Instrumentación', 'Obras generales')),
add constraint ito_inspections_result_chk check (result in ('Conforme', 'Observado', 'No Conforme')),
add constraint ito_inspections_status_chk check (status in ('Abierta', 'En seguimiento', 'Cerrada')),
add constraint ito_inspections_priority_chk check (priority in ('Baja', 'Media', 'Alta', 'Crítica'));

create index if not exists ito_inspections_status_priority_idx
on public.ito_inspections(company_id, project_id, status, priority);
