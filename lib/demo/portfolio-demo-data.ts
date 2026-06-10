export const DEMO_MODE = true;

export type DemoHealth = "Saludable" | "Atencion" | "Critico";

export type DemoCurvePoint = {
  period: string;
  planned: number;
  actual: number;
  forecast: number;
};

export type DemoPortfolioProject = {
  id: string;
  name: string;
  client: string;
  owner: string;
  status: "planning" | "active" | "on_hold" | "completed";
  health: DemoHealth;
  spi: number;
  cpi: number;
  plannedProgress: number;
  actualProgress: number;
  bac: number;
  ac: number;
  ev: number;
  pv: number;
  eac: number;
  vac: number;
  plannedHours: number;
  actualHours: number;
  openIssues: number;
  criticalDeviations: number;
  pendingQc: number;
  openInspections: number;
  curve: DemoCurvePoint[];
};

function curve(values: {
  actual: number[];
  forecast: number[];
  planned: number[];
}): DemoCurvePoint[] {
  const periods = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct"];

  return periods.map((period, index) => ({
    period,
    planned: values.planned[index],
    actual: values.actual[index],
    forecast: values.forecast[index],
  }));
}

export const demoPortfolioProjects: DemoPortfolioProject[] = [
  {
    id: "demo-andes-norte-expansion-mina",
    name: "[DEMO] Andes Norte - Expansion Mina",
    client: "BHP - Escondida",
    owner: "Valentina Rojas",
    status: "active",
    health: "Saludable",
    spi: 1.03,
    cpi: 1.01,
    plannedProgress: 58,
    actualProgress: 60,
    bac: 128000000,
    pv: 74240000,
    ev: 76800000,
    ac: 74200000,
    eac: 126800000,
    vac: 1200000,
    plannedHours: 182000,
    actualHours: 176500,
    openIssues: 4,
    criticalDeviations: 0,
    pendingQc: 6,
    openInspections: 9,
    curve: curve({
      planned: [4, 10, 18, 27, 37, 48, 58, 70, 82, 94],
      actual: [5, 11, 19, 29, 39, 51, 60, 0, 0, 0],
      forecast: [5, 11, 19, 29, 40, 52, 62, 73, 84, 95],
    }),
  },
  {
    id: "demo-pampa-sur-obras-civiles",
    name: "[DEMO] Pampa Sur - Obras Civiles",
    client: "Minera Centinela",
    owner: "Rodrigo Mena",
    status: "active",
    health: "Atencion",
    spi: 0.94,
    cpi: 0.97,
    plannedProgress: 46,
    actualProgress: 43,
    bac: 92000000,
    pv: 42320000,
    ev: 39560000,
    ac: 42300000,
    eac: 94800000,
    vac: -2800000,
    plannedHours: 136000,
    actualHours: 141800,
    openIssues: 11,
    criticalDeviations: 1,
    pendingQc: 14,
    openInspections: 18,
    curve: curve({
      planned: [3, 8, 15, 23, 33, 39, 46, 58, 71, 84],
      actual: [3, 8, 14, 21, 30, 36, 43, 0, 0, 0],
      forecast: [3, 8, 14, 22, 31, 38, 45, 56, 68, 80],
    }),
  },
  {
    id: "demo-oxidos-fase-2-planta",
    name: "[DEMO] Oxidos Fase 2 - Planta",
    client: "Codelco DMH",
    owner: "Camila Soto",
    status: "active",
    health: "Critico",
    spi: 0.86,
    cpi: 0.88,
    plannedProgress: 62,
    actualProgress: 53,
    bac: 156000000,
    pv: 96720000,
    ev: 82680000,
    ac: 94000000,
    eac: 177300000,
    vac: -21300000,
    plannedHours: 244000,
    actualHours: 271500,
    openIssues: 23,
    criticalDeviations: 4,
    pendingQc: 31,
    openInspections: 27,
    curve: curve({
      planned: [5, 12, 21, 32, 43, 53, 62, 72, 84, 96],
      actual: [4, 10, 17, 26, 36, 45, 53, 0, 0, 0],
      forecast: [4, 10, 18, 27, 38, 47, 55, 65, 76, 88],
    }),
  },
  {
    id: "demo-planta-sx-optimizacion",
    name: "[DEMO] Planta SX - Optimizacion",
    client: "SQM Salar",
    owner: "Ignacio Fuentes",
    status: "active",
    health: "Saludable",
    spi: 0.99,
    cpi: 1.04,
    plannedProgress: 74,
    actualProgress: 73,
    bac: 68000000,
    pv: 50320000,
    ev: 49640000,
    ac: 47700000,
    eac: 65300000,
    vac: 2700000,
    plannedHours: 98000,
    actualHours: 95400,
    openIssues: 3,
    criticalDeviations: 0,
    pendingQc: 5,
    openInspections: 6,
    curve: curve({
      planned: [8, 18, 29, 41, 53, 64, 74, 84, 93, 100],
      actual: [8, 18, 30, 41, 52, 63, 73, 0, 0, 0],
      forecast: [8, 18, 30, 42, 54, 65, 75, 85, 94, 100],
    }),
  },
  {
    id: "demo-campamento-norte-infraestructura",
    name: "[DEMO] Campamento Norte - Infraestructura",
    client: "Teck QB",
    owner: "Daniela Pizarro",
    status: "on_hold",
    health: "Atencion",
    spi: 0.91,
    cpi: 0.93,
    plannedProgress: 39,
    actualProgress: 35,
    bac: 54000000,
    pv: 21060000,
    ev: 18900000,
    ac: 20300000,
    eac: 58000000,
    vac: -4000000,
    plannedHours: 76000,
    actualHours: 81500,
    openIssues: 15,
    criticalDeviations: 2,
    pendingQc: 11,
    openInspections: 16,
    curve: curve({
      planned: [2, 6, 12, 19, 27, 34, 39, 49, 61, 74],
      actual: [2, 5, 10, 16, 23, 30, 35, 0, 0, 0],
      forecast: [2, 5, 11, 17, 24, 31, 37, 45, 56, 69],
    }),
  },
  {
    id: "demo-chancado-primario-upgrade",
    name: "[DEMO] Chancado Primario - Upgrade",
    client: "Anglo American Los Bronces",
    owner: "Martina Aguirre",
    status: "active",
    health: "Critico",
    spi: 0.89,
    cpi: 0.91,
    plannedProgress: 52,
    actualProgress: 46,
    bac: 110000000,
    pv: 57200000,
    ev: 50600000,
    ac: 55600000,
    eac: 121000000,
    vac: -11000000,
    plannedHours: 158000,
    actualHours: 174300,
    openIssues: 19,
    criticalDeviations: 3,
    pendingQc: 22,
    openInspections: 21,
    curve: curve({
      planned: [4, 9, 16, 24, 33, 43, 52, 64, 78, 91],
      actual: [3, 8, 13, 20, 28, 37, 46, 0, 0, 0],
      forecast: [3, 8, 14, 21, 30, 39, 49, 59, 71, 84],
    }),
  },
  {
    id: "demo-correas-transportadoras-montaje",
    name: "[DEMO] Correas Transportadoras - Montaje",
    client: "Antofagasta Minerals",
    owner: "Sebastian Leiva",
    status: "active",
    health: "Saludable",
    spi: 1.01,
    cpi: 0.99,
    plannedProgress: 67,
    actualProgress: 68,
    bac: 84000000,
    pv: 56280000,
    ev: 57120000,
    ac: 57700000,
    eac: 84800000,
    vac: -800000,
    plannedHours: 121000,
    actualHours: 122400,
    openIssues: 6,
    criticalDeviations: 0,
    pendingQc: 8,
    openInspections: 12,
    curve: curve({
      planned: [6, 14, 23, 33, 44, 55, 67, 78, 89, 98],
      actual: [6, 15, 24, 34, 45, 56, 68, 0, 0, 0],
      forecast: [6, 15, 24, 35, 46, 58, 69, 80, 91, 99],
    }),
  },
  {
    id: "demo-sistema-agua-industrial-impulsion",
    name: "[DEMO] Sistema Agua Industrial - Impulsion",
    client: "Collahuasi",
    owner: "Francisca Vidal",
    status: "planning",
    health: "Atencion",
    spi: 0.96,
    cpi: 1.02,
    plannedProgress: 28,
    actualProgress: 27,
    bac: 73000000,
    pv: 20440000,
    ev: 19710000,
    ac: 19320000,
    eac: 71600000,
    vac: 1400000,
    plannedHours: 89000,
    actualHours: 90400,
    openIssues: 9,
    criticalDeviations: 1,
    pendingQc: 7,
    openInspections: 10,
    curve: curve({
      planned: [1, 4, 8, 13, 19, 24, 28, 39, 52, 66],
      actual: [1, 4, 8, 12, 18, 23, 27, 0, 0, 0],
      forecast: [1, 4, 8, 13, 19, 25, 29, 40, 53, 68],
    }),
  },
  {
    id: "demo-subestacion-electrica-ampliacion",
    name: "[DEMO] Subestacion Electrica - Ampliacion",
    client: "Glencore Lomas Bayas",
    owner: "Pablo Araya",
    status: "active",
    health: "Saludable",
    spi: 1.05,
    cpi: 1.07,
    plannedProgress: 49,
    actualProgress: 52,
    bac: 46000000,
    pv: 22540000,
    ev: 23920000,
    ac: 22350000,
    eac: 43000000,
    vac: 3000000,
    plannedHours: 64000,
    actualHours: 60200,
    openIssues: 2,
    criticalDeviations: 0,
    pendingQc: 4,
    openInspections: 8,
    curve: curve({
      planned: [3, 7, 13, 20, 28, 38, 49, 61, 74, 88],
      actual: [3, 8, 14, 22, 31, 41, 52, 0, 0, 0],
      forecast: [3, 8, 14, 22, 32, 43, 54, 66, 79, 92],
    }),
  },
  {
    id: "demo-taller-mantencion-construccion",
    name: "[DEMO] Taller Mantencion - Construccion",
    client: "Sierra Gorda SCM",
    owner: "Javiera Morales",
    status: "active",
    health: "Atencion",
    spi: 0.93,
    cpi: 0.95,
    plannedProgress: 57,
    actualProgress: 53,
    bac: 39000000,
    pv: 22230000,
    ev: 20670000,
    ac: 21760000,
    eac: 41000000,
    vac: -2000000,
    plannedHours: 57000,
    actualHours: 60200,
    openIssues: 12,
    criticalDeviations: 1,
    pendingQc: 10,
    openInspections: 14,
    curve: curve({
      planned: [5, 11, 18, 26, 35, 46, 57, 68, 80, 92],
      actual: [5, 10, 17, 24, 32, 42, 53, 0, 0, 0],
      forecast: [5, 10, 17, 25, 34, 44, 55, 65, 77, 89],
    }),
  },
];

export function getDemoProject(projectId: string) {
  return demoPortfolioProjects.find((project) => project.id === projectId) ?? null;
}
