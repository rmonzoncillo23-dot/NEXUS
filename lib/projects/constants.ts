export const PROJECT_STATUS_OPTIONS = [
  { value: "active", label: "Activo" },
  { value: "on_hold", label: "Pausado" },
  { value: "completed", label: "Cerrado" },
] as const;

export const BASE_SERVICES = [
  {
    key: "technical_support",
    name: "Soporte Técnico",
    disciplines: [
      "ITO",
      "Calidad de Construcción",
      "Topografía",
      "Control Documental",
    ],
  },
  {
    key: "project_support",
    name: "Soporte de Proyectos",
    disciplines: [
      "Control de Costo y Plazo",
      "Daily Report",
      "Gestión de Cambio",
      "Productividad",
    ],
  },
  {
    key: "hsse_environment_support",
    name: "Soporte HSS+E y Medioambiente",
    disciplines: [
      "HSS+E",
      "Medioambiente",
      "Permisos",
    ],
  },
  {
    key: "specialized_professional_services",
    name: "Servicios Profesionales Especializados",
    disciplines: [
      "Acreditaciones",
      "Soporte Estudios",
      "Soporte Ingeniería",
      "Precomisionamiento",
      "Comisionamiento",
      "RRLL",
      "SME",
      "Soporte TI",
    ],
  },
] as const;

export type ProjectStatus = (typeof PROJECT_STATUS_OPTIONS)[number]["value"];
export type BaseServiceKey = (typeof BASE_SERVICES)[number]["key"];
