# Sprint Dashboard Portfolio - NEXUS

## Objetivo

Reenfocar el Dashboard General como Portfolio Control Dashboard para proyectos
industriales/mineros.

## Implementado

- Header ejecutivo por empresa activa.
- Regla de visibilidad por empresa, membresia de proyecto y roles company owner/admin.
- KPI de portafolio:
  - Proyectos activos.
  - SPI promedio.
  - CPI promedio.
  - Issues abiertos.
  - Desviaciones criticas.
  - QC pendientes.
  - Inspecciones abiertas.
  - Salud global del portafolio.
- Tabla ejecutiva de salud por proyecto.
- Curvas S del portafolio con datos reales disponibles o placeholder controlado.
- Listado ejecutivo de issues y alertas principales.
- Navegacion hacia proyecto e ITO cuando el servicio existe.

## Criterios de salud

- Critico si SPI < 0.90, CPI < 0.90, desviaciones criticas abiertas,
  riesgos severos o issues vencidos.
- Atencion si SPI/CPI entre 0.90 y 0.98 o existen issues abiertos relevantes.
- Saludable si no hay condiciones criticas o de atencion.

## Notas

- No se crearon migraciones.
- No se modifico base de datos.
- SPI/CPI se muestran como "Sin datos" cuando no existe fuente real suficiente.
