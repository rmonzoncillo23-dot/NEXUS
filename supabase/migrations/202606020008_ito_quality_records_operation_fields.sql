-- Sprint 6.2: operational fields and constraints for QC / Protocolos.

alter table public.ito_quality_records
add column if not exists work_front text,
add column if not exists observations text,
add column if not exists technical_recommendation text;

update public.ito_quality_records
set
  status = case status
    when 'Abierta' then 'Abierto'
    when 'En revision' then U&'En revisi\00F3n'
    when 'En revisiÃ³n' then U&'En revisi\00F3n'
    else status
  end,
  result = case result
    when 'No conforme' then 'No Conforme'
    when 'Aprobado' then 'Conforme'
    when 'Rechazado' then 'No Conforme'
    else result
  end,
  discipline = case discipline
    when 'MecÃ¡nica' then U&'Mec\00E1nica'
    when 'ElÃ©ctrica' then U&'El\00E9ctrica'
    when 'InstrumentaciÃ³n' then U&'Instrumentaci\00F3n'
    else discipline
  end;

alter table public.ito_quality_records
alter column status set default 'Abierto';

alter table public.ito_quality_records
drop constraint if exists ito_quality_records_result_chk,
drop constraint if exists ito_quality_records_status_chk,
drop constraint if exists ito_quality_records_discipline_chk;

alter table public.ito_quality_records
add constraint ito_quality_records_result_chk check (result in ('Conforme', 'Observado', 'No Conforme')),
add constraint ito_quality_records_status_chk check (status in ('Abierto', U&'En revisi\00F3n', 'Aprobado', 'Rechazado', 'Cerrado')),
add constraint ito_quality_records_discipline_chk check (discipline in ('Civil', U&'Mec\00E1nica', U&'El\00E9ctrica', U&'Instrumentaci\00F3n', 'Obras generales'));

create index if not exists ito_quality_records_type_status_idx
on public.ito_quality_records(company_id, project_id, record_type, status);
