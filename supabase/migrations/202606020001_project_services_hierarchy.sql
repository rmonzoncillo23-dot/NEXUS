-- Keep project service disciplines scoped to their correct UDS group.

update public.project_services
set
  service_name = 'Soporte Técnico',
  disciplines = array(
    select discipline
    from unnest(array_replace(array_replace(disciplines, 'Calidad de Construccion', 'Calidad de Construcción'), 'Topografia', 'Topografía')) as discipline
    where discipline = any(array[
      'ITO',
      'Calidad de Construcción',
      'Topografía',
      'Control Documental'
    ])
  )
where service_key = 'technical_support';

update public.project_services
set
  service_name = 'Soporte de Proyectos',
  disciplines = array(
    select discipline
    from unnest(disciplines) as discipline
    where discipline = any(array[
      'Control de Costo y Plazo',
      'Daily Report',
      'Gestión de Cambio',
      'Productividad'
    ])
  )
where service_key = 'project_support';

update public.project_services
set
  service_name = 'Soporte HSS+E y Medioambiente',
  disciplines = array(
    select discipline
    from unnest(disciplines) as discipline
    where discipline = any(array[
      'HSS+E',
      'Medioambiente',
      'Permisos'
    ])
  )
where service_key = 'hsse_environment_support';

update public.project_services
set
  service_name = 'Servicios Profesionales Especializados',
  disciplines = array(
    select discipline
    from unnest(array_replace(disciplines, 'Soporte Ingenieria', 'Soporte Ingeniería')) as discipline
    where discipline = any(array[
      'Acreditaciones',
      'Soporte Estudios',
      'Soporte Ingeniería',
      'Precomisionamiento',
      'Comisionamiento',
      'RRLL',
      'SME',
      'Soporte TI'
    ])
  )
where service_key = 'specialized_professional_services';
