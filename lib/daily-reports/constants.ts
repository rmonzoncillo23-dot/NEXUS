export const DAILY_REPORT_STATUS_OPTIONS = [
  { value: "draft", label: "Borrador" },
  { value: "submitted", label: "Enviado" },
  { value: "approved", label: "Aprobado" },
  { value: "rejected", label: "Rechazado" },
] as const;

export const SHIFT_OPTIONS = ["Dia", "Noche", "Mixto"] as const;

export const DISCIPLINE_OPTIONS = [
  "ITO",
  "Calidad de Construccion",
  "Topografia",
  "Control Documental",
  "Control de Costo y Plazo",
  "Daily Report",
  "HSS+E",
  "Medioambiente",
  "Acreditaciones",
  "Soporte Estudios",
  "Soporte Ingenieria",
  "Precomisionamiento",
  "Comisionamiento",
  "Productividad",
  "RRLL",
  "Permisos",
  "SME",
  "Soporte TI",
] as const;

export type DailyReportStatus =
  (typeof DAILY_REPORT_STATUS_OPTIONS)[number]["value"];
