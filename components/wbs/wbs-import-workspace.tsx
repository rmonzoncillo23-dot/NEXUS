"use client";

import { useState, type ChangeEvent, type ReactNode } from "react";
import * as XLSX from "xlsx";
import {
  CheckCircle2,
  Download,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  WbsExecutiveCurve,
  type WbsCurvePoint,
} from "@/components/wbs/wbs-executive-curve";
import { saveWbsImportAction } from "@/app/actions/wbs";
import {
  calculateProjectSCurve,
  getProjectSCurveMetrics,
} from "@/lib/project-controls/s-curve";
import { calculateProjectHealth } from "@/lib/project-controls/health";

type WbsStatus = "En curso" | "Planificada" | "Atrasada" | "Completada" | "Critica";
type WbsView = "executive" | "tree" | "table";
type WbsSource = "demo" | "excel" | "persisted";

export type WbsImportRow = {
  activity: string;
  activityId: string;
  actualFinish: string;
  actualStart: string;
  area?: string;
  baselineFinish?: string;
  baselineStart?: string;
  discipline: string;
  durationDays: number;
  earlyFinish?: string;
  earlyStart?: string;
  forecastFinish?: string;
  forecastStart?: string;
  front?: string;
  hhActual: number;
  hhPlanned: number;
  lateFinish?: string;
  lateStart?: string;
  owner: string;
  plannedFinish: string;
  plannedStart: string;
  predecessor: string;
  progress: number;
  status: WbsStatus;
  wbsCode: string;
};

type RawPreviewRow = Record<string, string | number | boolean | Date | null>;

const requiredColumns = [
  "wbs_code",
  "activity_id",
  "activity_name",
  "physical_progress_percent",
];

function normalizeColumn(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function valueAsString(value: unknown) {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).trim();
}

function valueAsNumber(value: unknown) {
  const parsed = Number(valueAsString(value).replace(",", "."));
  return Number.isFinite(parsed) ? parsed : 0;
}

function normalizeStatus(value: unknown, progress: number): WbsStatus {
  const raw = valueAsString(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  if (raw.includes("critic")) return "Critica";
  if (raw.includes("atras")) return "Atrasada";
  if (raw.includes("complet") || progress >= 100) return "Completada";
  if (raw.includes("curso") || raw.includes("progress")) return "En curso";
  return progress > 0 ? "En curso" : "Planificada";
}

function normalizeDate(value: unknown) {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  const raw = valueAsString(value);
  if (!raw) return "-";

  if (typeof value === "number") {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (parsed) {
      return `${parsed.y}-${String(parsed.m).padStart(2, "0")}-${String(parsed.d).padStart(2, "0")}`;
    }
  }

  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? raw : date.toISOString().slice(0, 10);
}

function isValidDateValue(value: string) {
  if (!value || value === "-") return true;
  return !Number.isNaN(new Date(value).getTime());
}

function wbsStatusTone(status: WbsStatus) {
  if (status === "Critica") return "red";
  if (status === "Atrasada") return "amber";
  if (status === "En curso") return "blue";
  if (status === "Completada") return "green";
  return "slate";
}

function progressColor(status: WbsStatus) {
  if (status === "Critica") return "bg-red-500";
  if (status === "Atrasada") return "bg-amber-500";
  if (status === "Completada") return "bg-emerald-500";
  return "bg-blue-700";
}

function buildRowsFromJson(jsonRows: RawPreviewRow[]) {
  return jsonRows.map((raw) => {
    const normalizedEntries = Object.entries(raw).map(([key, value]) => [normalizeColumn(key), value] as const);
    const row = Object.fromEntries(normalizedEntries);
    const progress = Math.min(Math.max(valueAsNumber(row.physical_progress_percent), 0), 100);
    const baselineStart = normalizeDate(row.baseline_start);
    const baselineFinish = normalizeDate(row.baseline_finish);
    const earlyStart = normalizeDate(row.early_start);
    const earlyFinish = normalizeDate(row.early_finish);
    const lateStart = normalizeDate(row.late_start);
    const lateFinish = normalizeDate(row.late_finish);
    const forecastStart = normalizeDate(row.forecast_start);
    const forecastFinish = normalizeDate(row.forecast_finish);
    const plannedStart = normalizeDate(row.planned_start || row.baseline_start || row.early_start);
    const plannedFinish = normalizeDate(row.planned_finish || row.baseline_finish || row.early_finish);

    return {
      activity: valueAsString(row.activity_name) || "Actividad sin nombre",
      activityId: valueAsString(row.activity_id),
      actualFinish: normalizeDate(row.actual_finish),
      actualStart: normalizeDate(row.actual_start),
      area: valueAsString(row.area),
      baselineFinish,
      baselineStart,
      discipline: valueAsString(row.discipline) || "Sin disciplina",
      durationDays: valueAsNumber(row.planned_duration_days),
      earlyFinish,
      earlyStart,
      forecastFinish,
      forecastStart,
      front: valueAsString(row.front),
      hhActual: valueAsNumber(row.hh_actual),
      hhPlanned: valueAsNumber(row.hh_planned),
      lateFinish,
      lateStart,
      owner: valueAsString(row.responsible) || "Sin responsable",
      plannedFinish,
      plannedStart,
      predecessor: valueAsString(row.predecessors) || "-",
      progress,
      status: normalizeStatus(row.status, progress),
      wbsCode: valueAsString(row.wbs_code),
    } satisfies WbsImportRow;
  });
}

function findValidationErrors(rows: WbsImportRow[], missingColumns: string[]) {
  const errors: string[] = [];
  const activityIds = new Set<string>();

  if (rows.length === 0) errors.push("El archivo no contiene actividades.");
  if (missingColumns.length > 0) errors.push(`Columnas faltantes: ${missingColumns.join(", ")}`);

  rows.forEach((row, index) => {
    const rowNumber = index + 2;

    if (!row.wbsCode) errors.push(`Fila ${rowNumber}: actividad sin WBS.`);
    if (!row.activityId) errors.push(`Fila ${rowNumber}: activity_id vacio.`);
    if (row.activityId && activityIds.has(row.activityId)) errors.push(`Fila ${rowNumber}: activity_id duplicado (${row.activityId}).`);
    if (
      !isValidDateValue(row.plannedStart) ||
      !isValidDateValue(row.plannedFinish) ||
      !isValidDateValue(row.baselineStart ?? "") ||
      !isValidDateValue(row.baselineFinish ?? "") ||
      !isValidDateValue(row.earlyStart ?? "") ||
      !isValidDateValue(row.earlyFinish ?? "") ||
      !isValidDateValue(row.lateStart ?? "") ||
      !isValidDateValue(row.lateFinish ?? "") ||
      !isValidDateValue(row.forecastStart ?? "") ||
      !isValidDateValue(row.forecastFinish ?? "")
    ) errors.push(`Fila ${rowNumber}: fecha planificada invalida.`);
    if (row.progress < 0 || row.progress > 100) errors.push(`Fila ${rowNumber}: avance fuera de 0-100.`);

    if (row.activityId) activityIds.add(row.activityId);
  });

  return errors;
}

function formatDateTime(value: Date | null) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("es-CL", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(value);
}

function groupRows(rows: WbsImportRow[]) {
  const groups = new Map<string, WbsImportRow[]>();

  rows.forEach((row) => {
    const wbsRoot = row.wbsCode?.split(".")[0] || "WBS";
    const place = row.area || row.front || "Area sin registrar";
    const key = `${wbsRoot} · ${place} · ${row.discipline}`;
    groups.set(key, [...(groups.get(key) ?? []), row]);
  });

  return Array.from(groups.entries());
}

export function WbsImportWorkspace({
  demoCurveData,
  demoRows,
  importColumns,
  persistedRows = [],
  projectId,
  templateHref,
}: {
  demoCurveData: WbsCurvePoint[];
  demoRows: WbsImportRow[];
  importColumns: string[];
  persistedRows?: WbsImportRow[];
  projectId?: string;
  templateHref: string;
}) {
  const [activeView, setActiveView] = useState<WbsView>("executive");
  const [fileName, setFileName] = useState("");
  const [importedAt, setImportedAt] = useState<Date | null>(null);
  const [importedRows, setImportedRows] = useState<WbsImportRow[]>([]);
  const [detectedColumns, setDetectedColumns] = useState<string[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [successMessage, setSuccessMessage] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isPersisted, setIsPersisted] = useState(persistedRows.length > 0);
  const [isSaving, setIsSaving] = useState(false);
  const [hasSelectedFile, setHasSelectedFile] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [persistedWbsData, setPersistedWbsData] = useState<WbsImportRow[]>(persistedRows);

  const isImported = importedRows.length > 0;
  const importSource: WbsSource = isImported ? "excel" : persistedWbsData.length > 0 ? "persisted" : "demo";
  const activeRows =
    importSource === "excel"
      ? importedRows
      : importSource === "persisted"
        ? persistedWbsData
        : demoRows;
  const activeCurve = importSource === "demo" ? demoCurveData : calculateProjectSCurve(activeRows);
  const canSave =
    importedRows.length > 0 &&
    importSource === "excel" &&
    !isPersisted &&
    !isSaving &&
    Boolean(projectId);
  const saveDisabledReason =
    importSource === "demo"
      ? "Sube un Excel real para habilitar guardado"
      : importSource === "persisted" || isPersisted
        ? "La planificacion ya esta guardada"
        : isSaving
          ? "Guardando importacion"
          : !projectId
            ? "Proyecto real no disponible"
            : "Importacion lista para guardar";
  const hhPlan = activeRows.reduce((sum, row) => sum + row.hhPlanned, 0);
  const hhReal = activeRows.reduce((sum, row) => sum + row.hhActual, 0);
  const averageProgress = activeRows.reduce((sum, row) => sum + row.progress, 0) / Math.max(activeRows.length, 1);
  const curveMetrics = getProjectSCurveMetrics(activeRows, activeCurve);
  const spi = curveMetrics.spi ?? 0;
  const cpi = curveMetrics.cpi ?? 0;
  const completedRows = activeRows.filter((row) => row.status === "Completada").length;
  const inProgressRows = activeRows.filter((row) => row.status === "En curso").length;
  const criticalRows = activeRows.filter((row) => row.status === "Critica").length;
  const delayedRows = activeRows.filter((row) => row.status === "Atrasada").length;
  const healthScore = calculateProjectHealth({
    actualProgress: curveMetrics.actualProgress,
    cpi,
    delayedActivities: delayedRows + criticalRows,
    forecastCompletion: curveMetrics.forecast,
    hhActual: hhReal,
    hhPlanned: hhPlan,
    plannedProgress: curveMetrics.plannedProgress,
    spi,
    totalActivities: activeRows.length,
  });
  const hhVariance = hhReal - hhPlan;
  const criticalActivities = activeRows
    .filter((row) => row.status === "Critica" || row.status === "Atrasada")
    .slice(0, 6);
  const upcomingMilestones = [...activeRows]
    .filter((row) => row.plannedFinish && row.plannedFinish !== "-" && row.status !== "Completada")
    .sort((first, second) => new Date(first.plannedFinish).getTime() - new Date(second.plannedFinish).getTime())
    .slice(0, 5);
  const disciplineRadar = Array.from(
    activeRows.reduce((map, row) => {
      const current = map.get(row.discipline) ?? { count: 0, progress: 0 };
      map.set(row.discipline, {
        count: current.count + 1,
        progress: current.progress + row.progress,
      });
      return map;
    }, new Map<string, { count: number; progress: number }>()),
  ).map(([discipline, data]) => ({
    count: data.count,
    discipline,
    progress: data.progress / Math.max(data.count, 1),
  }));
  const validationSummary = [
    { label: "Actividades", value: activeRows.length },
    { label: "Errores", value: errors.length },
    { label: "Duplicados", value: errors.filter((error) => error.includes("duplicado")).length },
    { label: "Fechas invalidas", value: errors.filter((error) => error.includes("fecha")).length },
  ];

  async function processFile(file: File) {
    setSuccessMessage("");
    setSaveMessage("");
    setErrors([]);
    setImportedAt(null);
    setIsPersisted(false);
    setIsLoading(true);

    try {
      const workbook = XLSX.read(await file.arrayBuffer(), { cellDates: true, type: "array" });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];

      if (!firstSheet) {
        setErrors(["El archivo no contiene hojas legibles."]);
        setImportedRows([]);
        return;
      }

      const jsonRows = XLSX.utils.sheet_to_json<RawPreviewRow>(firstSheet, { defval: "" });
      const columns = jsonRows[0] ? Object.keys(jsonRows[0]).map(normalizeColumn) : [];
      const missingRequired = requiredColumns.filter((column) => !columns.includes(column));
      const parsedRows = buildRowsFromJson(jsonRows);
      const validationErrors = findValidationErrors(parsedRows, missingRequired);

      setDetectedColumns(columns);
      setErrors(validationErrors);

      if (validationErrors.length === 0) {
        setImportedRows(parsedRows);
        setImportedAt(new Date());
        setActiveView("executive");
        setSuccessMessage("Planificacion importada correctamente");
      } else {
        setImportedRows([]);
      }
    } catch (error) {
      setErrors([error instanceof Error ? error.message : "No fue posible leer el archivo."]);
      setImportedRows([]);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setSuccessMessage("");
    setSaveMessage("");
    setErrors([]);

    if (!file) {
      setHasSelectedFile(false);
      setSelectedFile(null);
      setFileName("");
      setImportedRows([]);
      setDetectedColumns([]);
      setImportedAt(null);
      setIsPersisted(persistedWbsData.length > 0);
      return;
    }

    setHasSelectedFile(true);
    setSelectedFile(file);
    setFileName(file.name);
    await processFile(file);
  }

  async function handleSaveImport() {
    if (!canSave || !projectId) return;

    setIsSaving(true);
    setSaveMessage("");
    setErrors([]);

    const result = await saveWbsImportAction({
      projectId,
      rows: importedRows,
      sourceFileName: fileName,
    });

    setIsSaving(false);

    if (!result.ok) {
      setErrors([result.error ?? "No fue posible guardar la importacion WBS."]);
      return;
    }

    setPersistedWbsData(importedRows);
    setImportedRows([]);
    setHasSelectedFile(false);
    setSelectedFile(null);
    setIsPersisted(true);
    setSaveMessage(`${result.inserted} actividades guardadas correctamente`);
  }

  return (
    <Card className="nexus-control-card nexus-motion-in overflow-hidden" id="wbs">
      <CardHeader className="border-b border-slate-200 bg-[linear-gradient(135deg,#ffffff_0%,#f8fafc_52%,#dbeafe_100%)]">
        <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle>Carta Gantt / WBS</CardTitle>
              <Badge tone="blue">Dimension fija</Badge>
              <Badge tone={importSource === "excel" ? "amber" : importSource === "persisted" ? "green" : "slate"}>
                {importSource === "excel" ? "Importacion pendiente de guardar" : importSource === "persisted" ? "Datos guardados" : "Demo"}
              </Badge>
            </div>
            <CardDescription className="mt-2">
              Project Controls compatible con Primavera P6, MS Project y Plantilla NEXUS.
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <a download="plantilla-nexus-wbs.csv" href={templateHref}>
                <Download className="h-4 w-4" />
                Descargar Plantilla NEXUS
              </a>
            </Button>
            <Button disabled={!canSave} onClick={() => void handleSaveImport()} title={saveDisabledReason} type="button">
              {isSaving ? "Guardando..." : "Guardar importacion"}
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        <section className="overflow-hidden rounded-xl border border-slate-300 bg-white shadow-sm">
          <div className="grid gap-0 xl:grid-cols-[360px_1fr]">
            <div className="border-b border-slate-200 bg-blue-50 p-5 xl:border-b-0 xl:border-r">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-blue-200 bg-white text-blue-800 shadow-sm">
                  <Upload className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-950">Importar planificacion</div>
                  <div className="text-xs font-semibold text-slate-500">XLS, XLSX o CSV</div>
                </div>
              </div>
              <input
                accept=".xlsx,.xls,.csv"
                className="mt-4 w-full rounded-md border border-blue-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 file:mr-3 file:rounded-md file:border-0 file:bg-blue-800 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-white"
                onChange={handleFileChange}
                type="file"
              />
              <Button
                className="mt-3 w-full"
                disabled={!hasSelectedFile || isLoading || !selectedFile}
                onClick={() => {
                  if (selectedFile) void processFile(selectedFile);
                }}
                type="button"
              >
                {isLoading ? "Procesando..." : "Subir Excel"}
              </Button>
              <details className="mt-4 rounded-lg border border-blue-200 bg-white/80 p-3">
                <summary className="cursor-pointer text-xs font-bold uppercase tracking-[0.08em] text-blue-800">
                  Ver formato esperado
                </summary>
                <div className="mt-3 flex flex-wrap gap-2">
                  {importColumns.map((column) => (
                    <span
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                        detectedColumns.length === 0 || detectedColumns.includes(column)
                          ? "border-slate-300 bg-white text-slate-700"
                          : "border-red-200 bg-red-50 text-red-700"
                      }`}
                      key={column}
                    >
                      {column}
                    </span>
                  ))}
                </div>
              </details>
            </div>

            <div className="p-5">
              {importSource === "excel" ? (
                <div className="rounded-xl border border-amber-200 bg-[linear-gradient(135deg,#fffbeb_0%,#ffffff_70%)] p-5 shadow-sm">
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                    <div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-5 w-5 text-amber-700" />
                        <h3 className="text-xl font-bold text-amber-950">{successMessage}</h3>
                      </div>
                      <p className="mt-2 text-sm font-semibold text-amber-800">
                        Importacion temporal pendiente de guardar en Supabase.
                      </p>
                    </div>
                    <Badge tone="amber">Excel importado</Badge>
                  </div>
                  <div className="mt-5 grid gap-3 md:grid-cols-3 xl:grid-cols-6">
                    {[
                      { label: "Archivo", value: fileName },
                      { label: "Actividades", value: importedRows.length.toLocaleString("es-CL") },
                      { label: "Errores", value: errors.length.toString() },
                      { label: "HH plan", value: hhPlan.toLocaleString("es-CL") },
                      { label: "HH real", value: hhReal.toLocaleString("es-CL") },
                      { label: "Avance promedio", value: `${averageProgress.toFixed(0)}%` },
                    ].map((item) => (
                      <div className="rounded-lg border border-amber-200 bg-white/85 p-3" key={item.label}>
                        <div className="truncate text-[11px] font-bold uppercase tracking-[0.08em] text-amber-700">
                          {item.label}
                        </div>
                        <div className="mt-1 truncate text-lg font-bold text-slate-950" title={item.value}>
                          {item.value}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 text-xs font-bold uppercase tracking-[0.08em] text-amber-700">
                    Fecha importacion: {formatDateTime(importedAt)}
                  </div>
                </div>
              ) : importSource === "persisted" ? (
                <div className="rounded-xl border border-emerald-200 bg-[linear-gradient(135deg,#ecfdf5_0%,#ffffff_70%)] p-5 shadow-sm">
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                    <div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                        <h3 className="text-xl font-bold text-emerald-950">
                          Planificacion guardada
                        </h3>
                      </div>
                      <p className="mt-2 text-sm font-semibold text-emerald-800">
                        La vista esta usando WBS persistida en Supabase.
                      </p>
                    </div>
                    <Badge tone="green">Datos guardados</Badge>
                  </div>
                  {saveMessage ? (
                    <div className="mt-4 rounded-lg border border-emerald-200 bg-white/85 px-4 py-3 text-sm font-bold text-emerald-800">
                      {saveMessage}
                    </div>
                  ) : null}
                </div>
              ) : (
                <div className="rounded-xl border border-slate-300 bg-slate-50 p-5">
                  <div className="text-lg font-bold text-slate-950">Esperando planificacion</div>
                  <p className="mt-2 text-sm font-semibold text-slate-600">
                    Mientras no exista archivo cargado, NEXUS muestra una demo controlada de WBS.
                  </p>
                </div>
              )}

              {errors.length > 0 ? (
                <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4">
                  <div className="text-sm font-bold text-red-800">Errores de validacion</div>
                  <ul className="mt-2 space-y-1 text-sm font-medium text-red-700">
                    {errors.slice(0, 8).map((error) => (
                      <li key={error}>{error}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div className="mt-4 grid gap-3 md:grid-cols-4">
                {validationSummary.map((item) => (
                  <div className="rounded-lg border border-slate-300 bg-white p-3 shadow-sm" key={item.label}>
                    <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">{item.label}</div>
                    <div className="mt-1 text-2xl font-bold text-slate-950">{item.value}</div>
                  </div>
                ))}
              </div>

              {process.env.NODE_ENV === "development" ? (
                <div className="mt-4 rounded-lg border border-slate-300 bg-slate-50 px-4 py-3 text-xs font-bold text-slate-600">
                  Estado WBS: source: {importSource} · imported rows: {importedRows.length} · persisted rows: {persistedWbsData.length} · canSave: {String(canSave)}
                </div>
              ) : null}
            </div>
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border border-slate-300 bg-white shadow-[0_22px_70px_rgba(15,23,42,0.10)]">
          <div className="border-b border-slate-200 bg-[linear-gradient(135deg,#ffffff_0%,#f8fafc_48%,#e0f2fe_100%)] p-5">
            <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="blue">Control WBS</Badge>
                  <Badge tone={importSource === "excel" ? "amber" : importSource === "persisted" ? "green" : "slate"}>
                    {importSource === "excel" ? "Excel importado" : importSource === "persisted" ? "Datos guardados" : "Demo"}
                  </Badge>
                </div>
                <h3 className="mt-2 text-2xl font-bold text-slate-950">Centro de control de planificacion</h3>
                <p className="mt-1 text-sm font-semibold text-slate-600">
                  Una sola experiencia para curva S, lectura ejecutiva, arbol operativo y revision tecnica.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {[
                  { key: "executive", label: "Vista Ejecutiva" },
                  { key: "tree", label: "Arbol WBS" },
                  { key: "table", label: "Tabla Detallada" },
                ].map((tab) => (
                  <button
                    className={`rounded-md border px-3 py-2 text-xs font-bold uppercase tracking-[0.08em] transition ${
                      activeView === tab.key
                        ? "border-blue-800 bg-blue-800 text-white shadow-sm"
                        : "border-slate-300 bg-white text-slate-700 hover:border-blue-300 hover:bg-blue-50"
                    }`}
                    key={tab.key}
                    onClick={() => setActiveView(tab.key as WbsView)}
                    type="button"
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="p-5">
            {activeView === "executive" ? (
              <div className="space-y-5">
                <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
                  <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-inner">
                    <WbsExecutiveCurve data={activeCurve} />
                  </div>
                  <aside className="rounded-xl border border-slate-900 bg-slate-950 p-5 text-white">
                    <div className="text-xs font-bold uppercase tracking-[0.08em] text-blue-200">Lectura Curva S</div>
                    <div className="mt-4 grid gap-3">
                      {[
                        { label: "SPI", value: spi.toFixed(2), detail: "Actual / Planned a fecha de corte" },
                        { label: "CPI", value: cpi.toFixed(2), detail: "HH plan ganada / HH real" },
                        { label: "Variacion HH", value: hhVariance.toLocaleString("es-CL"), detail: "HH real - HH plan" },
                        { label: "Health Score", value: `${healthScore.score}/100`, detail: `${healthScore.health} · ${healthScore.trend}` },
                      ].map((item) => (
                        <div className="rounded-lg border border-white/10 bg-white/[0.06] p-4" key={item.label}>
                          <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-300">{item.label}</div>
                          <div className="mt-1 text-2xl font-bold text-white">{item.value}</div>
                          <div className="mt-1 text-xs font-semibold text-slate-300">{item.detail}</div>
                        </div>
                      ))}
                    </div>
                  </aside>
                </div>

                <div className="grid gap-3 md:grid-cols-4 xl:grid-cols-8">
                  {[
                    { label: "Actividades", value: activeRows.length },
                    { label: "Completadas", value: completedRows },
                    { label: "En curso", value: inProgressRows },
                    { label: "Atrasadas", value: delayedRows + criticalRows },
                    { label: "HH plan", value: hhPlan.toLocaleString("es-CL") },
                    { label: "HH real", value: hhReal.toLocaleString("es-CL") },
                    { label: "Var HH", value: hhVariance.toLocaleString("es-CL") },
                    { label: "Avance", value: `${averageProgress.toFixed(0)}%` },
                  ].map((kpi) => (
                    <div className="rounded-xl border border-slate-300 bg-white p-4 shadow-sm" key={kpi.label}>
                      <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">{kpi.label}</div>
                      <div className="mt-2 truncate text-2xl font-bold text-slate-950" title={String(kpi.value)}>{kpi.value}</div>
                    </div>
                  ))}
                </div>

                <div className={`rounded-xl border p-5 shadow-sm ${
                  healthScore.health === "Critico"
                    ? "border-red-200 bg-red-50"
                    : healthScore.health === "Atencion"
                      ? "border-amber-200 bg-amber-50"
                      : "border-emerald-200 bg-emerald-50"
                }`}>
                  <div className="flex flex-col justify-between gap-3 md:flex-row md:items-start">
                    <div>
                      <div className="text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
                        Salud Project Controls
                      </div>
                      <div className="mt-2 text-3xl font-bold text-slate-950">
                        {healthScore.health} · {healthScore.score}/100
                      </div>
                      <p className="mt-2 max-w-4xl text-sm font-semibold leading-6 text-slate-700">
                        {healthScore.summary}
                      </p>
                    </div>
                    <Badge tone={healthScore.health === "Critico" ? "red" : healthScore.health === "Atencion" ? "amber" : "green"}>
                      Tendencia {healthScore.trend}
                    </Badge>
                  </div>
                </div>

                <div className="grid gap-5 xl:grid-cols-3">
                  <Panel title="Top actividades criticas">
                    {(criticalActivities.length > 0 ? criticalActivities : activeRows.slice(0, 4)).map((row) => (
                      <ActivityLine key={`critical-${row.activityId}-${row.wbsCode}`} row={row} />
                    ))}
                  </Panel>
                  <Panel title="Proximos hitos">
                    {(upcomingMilestones.length > 0 ? upcomingMilestones : activeRows.slice(0, 4)).map((row) => (
                      <ActivityLine key={`milestone-${row.activityId}-${row.wbsCode}`} row={row} compact />
                    ))}
                  </Panel>
                  <Panel title="Radar por disciplina">
                    {disciplineRadar.slice(0, 7).map((item) => (
                      <div className="rounded-lg border border-slate-200 bg-slate-50 p-3" key={item.discipline}>
                        <div className="flex items-center justify-between gap-3">
                          <div className="truncate text-sm font-bold text-slate-950">{item.discipline}</div>
                          <div className="text-xs font-bold text-slate-500">{item.count} act.</div>
                        </div>
                        <div className="mt-2 h-2 rounded-full bg-slate-200">
                          <div className="h-2 rounded-full bg-blue-800" style={{ width: `${Math.min(item.progress, 100)}%` }} />
                        </div>
                        <div className="mt-1 text-xs font-semibold text-slate-500">{item.progress.toFixed(0)}% avance promedio</div>
                      </div>
                    ))}
                  </Panel>
                </div>

                <div className="flex flex-wrap gap-2 rounded-xl border border-slate-300 bg-slate-50 p-4">
                  <Button disabled={!canSave} onClick={() => void handleSaveImport()} title={saveDisabledReason} type="button">
                    {isSaving ? "Guardando..." : "Guardar importacion"}
                  </Button>
                  <Button variant="outline" type="button">Cargar avance</Button>
                  <Button variant="outline" type="button">Cargar HH</Button>
                  <Button variant="outline" type="button">Exportar resumen</Button>
                </div>
              </div>
            ) : null}

            {activeView === "tree" ? (
              <div className="space-y-5">
                {groupRows(activeRows).map(([group, rows]) => (
                  <div className="rounded-xl border border-slate-300 bg-slate-50 p-4" key={group}>
                    <div className="flex flex-col justify-between gap-2 md:flex-row md:items-center">
                      <div className="text-lg font-bold text-slate-950">{group}</div>
                      <Badge tone="blue">{rows.length} actividades</Badge>
                    </div>
                    <div className="mt-4 grid gap-3">
                      {rows.map((row) => (
                        <ActivityBlock key={`tree-${row.activityId}-${row.wbsCode}`} row={row} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : null}

            {activeView === "table" ? (
              <div className="overflow-x-auto rounded-lg border border-slate-300 bg-white shadow-sm">
                <table className="w-full text-sm">
                  <thead>
                    <tr>
                      <th className="px-4 py-3 text-left">WBS</th>
                      <th className="px-4 py-3 text-left">ID</th>
                      <th className="px-4 py-3 text-left">Actividad</th>
                      <th className="px-4 py-3 text-left">Disciplina</th>
                      <th className="px-4 py-3 text-left">Inicio plan</th>
                      <th className="px-4 py-3 text-left">Fin plan</th>
                      <th className="px-4 py-3 text-left">Duracion</th>
                      <th className="px-4 py-3 text-left">Avance</th>
                      <th className="px-4 py-3 text-left">HH</th>
                      <th className="px-4 py-3 text-left">Estado</th>
                      <th className="px-4 py-3 text-left">Responsable</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeRows.map((row) => (
                      <tr className="bg-white transition-colors hover:bg-blue-50/70" key={`${row.wbsCode}-${row.activityId}`}>
                        <td className="px-4 py-3 font-bold text-slate-700">{row.wbsCode}</td>
                        <td className="px-4 py-3 font-semibold text-slate-600">{row.activityId}</td>
                        <td className="max-w-[320px] px-4 py-3">
                          <div className="truncate font-semibold text-slate-950">{row.activity}</div>
                          <div className="text-xs font-medium text-slate-500">Real: {row.actualStart} / {row.actualFinish}</div>
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-700">{row.discipline}</td>
                        <td className="px-4 py-3 font-medium text-slate-700">{row.plannedStart}</td>
                        <td className="px-4 py-3 font-medium text-slate-700">{row.plannedFinish}</td>
                        <td className="px-4 py-3 font-medium text-slate-700">{row.durationDays || "S/I"} dias</td>
                        <td className="px-4 py-3">
                          <ProgressMini row={row} />
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-xs font-bold text-slate-950">Plan {row.hhPlanned.toLocaleString("es-CL")}</div>
                          <div className="text-xs font-semibold text-slate-500">Real {row.hhActual.toLocaleString("es-CL")}</div>
                        </td>
                        <td className="px-4 py-3"><Badge tone={wbsStatusTone(row.status)}>{row.status}</Badge></td>
                        <td className="px-4 py-3 font-medium text-slate-700">{row.owner}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </div>
        </section>
      </CardContent>
    </Card>
  );
}

function Panel({ children, title }: { children: ReactNode; title: string }) {
  return (
    <div className="rounded-xl border border-slate-300 bg-white p-4 shadow-sm">
      <h4 className="text-sm font-bold uppercase tracking-[0.08em] text-slate-600">{title}</h4>
      <div className="mt-4 space-y-3">{children}</div>
    </div>
  );
}

function ActivityLine({ compact, row }: { compact?: boolean; row: WbsImportRow }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate text-sm font-bold text-slate-950">{row.activity}</div>
          <div className="mt-1 text-xs font-semibold text-slate-500">
            {compact ? row.plannedFinish : `${row.discipline} · ${row.owner}`}
          </div>
        </div>
        <Badge tone={wbsStatusTone(row.status)}>{row.status}</Badge>
      </div>
      <div className="mt-3">
        <ProgressMini row={row} />
      </div>
    </div>
  );
}

function ActivityBlock({ row }: { row: WbsImportRow }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-[0_18px_46px_rgba(15,23,42,0.10)]">
      <div className="grid gap-4 xl:grid-cols-[1fr_300px] xl:items-center">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={wbsStatusTone(row.status)}>{row.status}</Badge>
            <span className="rounded-full border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
              WBS {row.wbsCode || "S/I"}
            </span>
            <span className="rounded-full border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
              {row.activityId || "Sin ID"}
            </span>
          </div>
          <div className="mt-3 truncate text-lg font-bold text-slate-950" title={row.activity}>{row.activity}</div>
          <div className="mt-2 flex flex-wrap gap-2 text-xs font-bold text-slate-600">
            <span className="rounded-md border border-blue-200 bg-blue-50 px-2 py-1 text-blue-800">{row.discipline}</span>
            <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1">Responsable: {row.owner}</span>
            <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1">{row.plannedStart} a {row.plannedFinish}</span>
          </div>
        </div>
        <div>
          <div className="flex items-end justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">Avance fisico</div>
              <div className="mt-1 text-3xl font-bold text-slate-950">{row.progress}%</div>
            </div>
            <div className="text-right text-xs font-bold text-slate-500">
              <div>HH plan {row.hhPlanned.toLocaleString("es-CL")}</div>
              <div>HH real {row.hhActual.toLocaleString("es-CL")}</div>
            </div>
          </div>
          <div className="mt-3">
            <ProgressMini row={row} />
          </div>
        </div>
      </div>
    </div>
  );
}

function ProgressMini({ row }: { row: WbsImportRow }) {
  return (
    <div className="flex min-w-[120px] items-center gap-2">
      <div className="h-2 flex-1 rounded-full bg-slate-200">
        <div className={`h-2 rounded-full ${progressColor(row.status)}`} style={{ width: `${row.progress}%` }} />
      </div>
      <span className="text-xs font-bold text-slate-700">{row.progress}%</span>
    </div>
  );
}
