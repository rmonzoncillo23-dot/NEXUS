"use client";

import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import * as XLSX from "xlsx";
import {
  CalendarClock,
  FileSpreadsheet,
  Save,
  TrendingDown,
  TrendingUp,
  Upload,
} from "lucide-react";
import {
  saveOperationalProgressAction,
  type OperationalProgressSaveRow,
  type OperationalProgressStatus,
} from "@/app/actions/operational-progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export type OperationalProgressRow = {
  activityId: string;
  activityName: string;
  actualFinish: string;
  actualStart: string;
  comment: string;
  discipline: string;
  hhActual: number;
  hhPlanned: number;
  id: string;
  inclusion: string[];
  plannedFinish: string;
  plannedStart: string;
  progress: number;
  restriction: string;
  status: OperationalProgressStatus;
  wbsCode: string;
};

export type OperationalSnapshot = {
  actualProgress: number | null;
  controlWeek: string;
  cpi: number | null;
  cutoffDate: string;
  healthScore: number;
  healthStatus: string;
  hhVariance: number;
  id: string;
  spi: number | null;
  trend: "mejorando" | "estable" | "deteriorando" | string;
};

type WorkspaceProps = {
  comparison: {
    actualDelta: number | null;
    healthDelta: number | null;
    hhVarianceDelta: number | null;
    spiDelta: number | null;
  };
  controlWeek: string;
  cutoffDate: string;
  history: OperationalSnapshot[];
  projectId: string;
  rows: OperationalProgressRow[];
};

type RawExcelRow = Record<string, string | number | boolean | Date | null>;

const statuses: OperationalProgressStatus[] = [
  "En curso",
  "Planificada",
  "Atrasada",
  "Completada",
  "Critica",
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

function readString(value: unknown) {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).trim();
}

function readNumber(value: unknown) {
  const parsed = Number(readString(value).replace(",", "."));
  return Number.isFinite(parsed) ? parsed : 0;
}

function normalizeDate(value: unknown) {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  const raw = readString(value);
  if (!raw) return "";
  if (typeof value === "number") {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (parsed) return `${parsed.y}-${String(parsed.m).padStart(2, "0")}-${String(parsed.d).padStart(2, "0")}`;
  }
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? raw : date.toISOString().slice(0, 10);
}

function normalizeStatus(value: unknown, progress: number): OperationalProgressStatus {
  const raw = readString(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  if (raw.includes("critic")) return "Critica";
  if (raw.includes("atras")) return "Atrasada";
  if (raw.includes("complet") || progress >= 100) return "Completada";
  if (raw.includes("curso") || raw.includes("progress")) return "En curso";
  return progress > 0 ? "En curso" : "Planificada";
}

function clampPercent(value: number) {
  return Math.min(Math.max(Number(value) || 0, 0), 100);
}

function statusTone(status: OperationalProgressStatus) {
  if (status === "Critica") return "red";
  if (status === "Atrasada") return "amber";
  if (status === "Completada") return "green";
  if (status === "En curso") return "blue";
  return "slate";
}

function trendTone(trend: string) {
  if (trend === "mejorando") return "green";
  if (trend === "deteriorando") return "red";
  return "blue";
}

function formatIndex(value: number | null) {
  return value === null || value === undefined ? "S/I" : value.toFixed(2);
}

function formatDelta(value: number | null, suffix = "") {
  if (value === null || value === undefined) return "S/I";
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(2)}${suffix}`;
}

function numberValue(value: string) {
  return Number(value.replace(",", "."));
}

export function OperationalProgressWorkspace({
  comparison,
  controlWeek,
  cutoffDate,
  history,
  projectId,
  rows,
}: WorkspaceProps) {
  const [editableRows, setEditableRows] = useState(rows);
  const [fileName, setFileName] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const latestSnapshot = history[0] ?? null;

  useEffect(() => {
    setEditableRows(rows);
    setErrors([]);
    setMessage("");
  }, [rows]);

  const summary = useMemo(() => {
    const hhPlanned = editableRows.reduce((sum, row) => sum + row.hhPlanned, 0);
    const hhActual = editableRows.reduce((sum, row) => sum + row.hhActual, 0);
    const averageProgress =
      editableRows.reduce((sum, row) => sum + row.progress, 0) / Math.max(editableRows.length, 1);

    return {
      averageProgress,
      critical: editableRows.filter((row) => row.status === "Critica" || row.inclusion.includes("critica")).length,
      delayed: editableRows.filter((row) => row.status === "Atrasada" || row.inclusion.includes("atrasada")).length,
      hhActual,
      hhPlanned,
      hhVariance: hhActual - hhPlanned,
    };
  }, [editableRows]);

  function updateRow(id: string, patch: Partial<OperationalProgressRow>) {
    setEditableRows((current) =>
      current.map((row) => (row.id === id ? { ...row, ...patch } : row)),
    );
  }

  async function handleExcelChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setErrors([]);
    setMessage("");

    if (!file) return;

    setFileName(file.name);

    try {
      const workbook = XLSX.read(await file.arrayBuffer(), { cellDates: true, type: "array" });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];

      if (!firstSheet) {
        setErrors(["El archivo no contiene hojas legibles."]);
        return;
      }

      const jsonRows = XLSX.utils.sheet_to_json<RawExcelRow>(firstSheet, { defval: "" });
      const updates = new Map<string, Partial<OperationalProgressRow>>();

      jsonRows.forEach((raw) => {
        const row = Object.fromEntries(
          Object.entries(raw).map(([key, value]) => [normalizeColumn(key), value] as const),
        );
        const activityId = readString(row.activity_id || row.id_actividad || row.actividad_id);

        if (!activityId) return;

        const progress = readNumber(row.physical_progress_percent || row.avance_fisico || row.avance);

        updates.set(activityId, {
          actualFinish: normalizeDate(row.actual_finish || row.fecha_real_termino),
          actualStart: normalizeDate(row.actual_start || row.fecha_real_inicio),
          comment: readString(row.comment || row.comentario),
          hhActual: readNumber(row.hh_actual || row.hh_reales),
          progress: clampPercent(progress),
          restriction: readString(row.restriction || row.restriccion),
          status: normalizeStatus(row.status || row.estado, progress),
        });
      });

      if (updates.size === 0) {
        setErrors(["No se encontraron filas con activity_id para cruzar contra la WBS."]);
        return;
      }

      setEditableRows((current) =>
        current.map((row) => {
          const update = updates.get(row.activityId);
          return update ? { ...row, ...update } : row;
        }),
      );
      setMessage(`${updates.size} actividades del Excel fueron cruzadas por activity_id.`);
    } catch (error) {
      setErrors([error instanceof Error ? error.message : "No fue posible leer el Excel."]);
    }
  }

  async function handleSave() {
    setIsSaving(true);
    setErrors([]);
    setMessage("");

    const payload: OperationalProgressSaveRow[] = editableRows.map((row) => ({
      actualFinish: row.actualFinish,
      actualStart: row.actualStart,
      comment: row.comment,
      hhActual: row.hhActual,
      id: row.id,
      progress: row.progress,
      restriction: row.restriction,
      status: row.status,
    }));
    const result = await saveOperationalProgressAction({
      controlWeek,
      cutoffDate,
      projectId,
      rows: payload,
    });

    setIsSaving(false);

    if (!result.ok) {
      setErrors([result.error ?? "No fue posible guardar el corte."]);
      return;
    }

    setMessage(`Corte guardado. ${result.updated} actividades actualizadas, Health ${result.healthScore}/100, tendencia ${result.trend}.`);
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_330px]">
      <div className="flex flex-col gap-6">
        <Card className="nexus-control-card overflow-hidden">
          <CardHeader className="border-b border-slate-200 bg-slate-950 text-white">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="blue">Centro operacional</Badge>
                  <Badge tone="slate">{controlWeek}</Badge>
                  <Badge tone="slate">Corte {cutoffDate}</Badge>
                </div>
                <CardTitle className="mt-3 text-white">Carga de Avance Operacional</CardTitle>
                <CardDescription className="text-slate-300">
                  Actividades activas, atrasadas, proximas 14 dias, criticas, float bajo y avance pendiente.
                </CardDescription>
              </div>
              <Button disabled={isSaving || editableRows.length === 0} onClick={() => void handleSave()} type="button">
                <Save className="h-4 w-4" />
                {isSaving ? "Guardando..." : "Guardar corte"}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
              {[
                { label: "Actividades foco", value: editableRows.length },
                { label: "Avance foco", value: `${summary.averageProgress.toFixed(1)}%` },
                { label: "Atrasadas", value: summary.delayed },
                { label: "Criticas", value: summary.critical },
                { label: "HH reales", value: summary.hhActual.toLocaleString("es-CL") },
                { label: "Var HH foco", value: summary.hhVariance.toLocaleString("es-CL") },
              ].map((item) => (
                <div className="rounded-md border border-slate-300 bg-white p-4 shadow-sm" key={item.label}>
                  <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">{item.label}</div>
                  <div className="mt-2 truncate text-2xl font-bold text-slate-950">{item.value}</div>
                </div>
              ))}
            </div>

            <div className="mt-5 grid gap-4 rounded-lg border border-blue-200 bg-blue-50 p-4 lg:grid-cols-[1fr_auto] lg:items-center">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-md border border-blue-200 bg-white text-blue-800">
                  <Upload className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-blue-950">Carga Excel masiva</div>
                  <div className="text-xs font-semibold text-blue-800">
                    Cruce por activity_id: avance, hh reales, estado, comentario, restriccion y fechas reales.
                  </div>
                </div>
              </div>
              <Input accept=".xlsx,.xls,.csv" className="max-w-md bg-white" onChange={handleExcelChange} type="file" />
              {fileName ? (
                <div className="lg:col-span-2 text-xs font-bold uppercase tracking-[0.08em] text-blue-800">
                  Archivo cargado: {fileName}
                </div>
              ) : null}
            </div>

            {message ? (
              <div className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-800">
                {message}
              </div>
            ) : null}
            {errors.length > 0 ? (
              <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-800">
                {errors.join(" ")}
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card className="nexus-control-card overflow-hidden">
          <CardHeader>
            <CardTitle>Grilla de carga</CardTitle>
            <CardDescription>Edicion manual directa sobre el set operacional del corte.</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1320px] text-sm">
                <thead>
                  <tr>
                    <th className="px-4 py-3 text-left">Actividad</th>
                    <th className="px-4 py-3 text-left">Motivo</th>
                    <th className="px-4 py-3 text-left">Avance %</th>
                    <th className="px-4 py-3 text-left">HH reales</th>
                    <th className="px-4 py-3 text-left">Estado</th>
                    <th className="px-4 py-3 text-left">Inicio real</th>
                    <th className="px-4 py-3 text-left">Termino real</th>
                    <th className="px-4 py-3 text-left">Comentario</th>
                    <th className="px-4 py-3 text-left">Restriccion</th>
                  </tr>
                </thead>
                <tbody>
                  {editableRows.map((row) => (
                    <tr className="border-t border-slate-200 bg-white align-top hover:bg-blue-50/60" key={row.id}>
                      <td className="w-[290px] px-4 py-3">
                        <div className="flex flex-wrap gap-2">
                          <Badge tone={statusTone(row.status)}>{row.status}</Badge>
                          <Badge tone="slate">{row.wbsCode}</Badge>
                        </div>
                        <div className="mt-2 font-bold text-slate-950">{row.activityName}</div>
                        <div className="mt-1 text-xs font-semibold text-slate-500">
                          {row.activityId} · {row.discipline} · Plan {row.plannedStart || "S/I"} / {row.plannedFinish || "S/I"}
                        </div>
                      </td>
                      <td className="w-[170px] px-4 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          {row.inclusion.map((item) => (
                            <Badge key={`${row.id}-${item}`} tone={item === "critica" ? "red" : item === "atrasada" ? "amber" : "blue"}>
                              {item}
                            </Badge>
                          ))}
                        </div>
                      </td>
                      <td className="w-32 px-4 py-3">
                        <Input
                          max={100}
                          min={0}
                          onChange={(event) => updateRow(row.id, { progress: clampPercent(numberValue(event.target.value)) })}
                          step="0.1"
                          type="number"
                          value={row.progress}
                        />
                      </td>
                      <td className="w-36 px-4 py-3">
                        <Input
                          min={0}
                          onChange={(event) => updateRow(row.id, { hhActual: Math.max(numberValue(event.target.value), 0) })}
                          step="0.5"
                          type="number"
                          value={row.hhActual}
                        />
                        <div className="mt-1 text-xs font-semibold text-slate-500">Plan {row.hhPlanned.toLocaleString("es-CL")}</div>
                      </td>
                      <td className="w-40 px-4 py-3">
                        <Select
                          onChange={(event) => updateRow(row.id, { status: event.target.value as OperationalProgressStatus })}
                          value={row.status}
                        >
                          {statuses.map((status) => (
                            <option key={status} value={status}>{status}</option>
                          ))}
                        </Select>
                      </td>
                      <td className="w-40 px-4 py-3">
                        <Input onChange={(event) => updateRow(row.id, { actualStart: event.target.value })} type="date" value={row.actualStart} />
                      </td>
                      <td className="w-40 px-4 py-3">
                        <Input onChange={(event) => updateRow(row.id, { actualFinish: event.target.value })} type="date" value={row.actualFinish} />
                      </td>
                      <td className="w-[230px] px-4 py-3">
                        <Textarea
                          className="min-h-20"
                          onChange={(event) => updateRow(row.id, { comment: event.target.value })}
                          value={row.comment}
                        />
                      </td>
                      <td className="w-[230px] px-4 py-3">
                        <Textarea
                          className="min-h-20"
                          onChange={(event) => updateRow(row.id, { restriction: event.target.value })}
                          value={row.restriction}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {editableRows.length === 0 ? (
              <div className="p-10 text-center">
                <div className="text-lg font-bold text-slate-950">
                  No existen actividades activas para el corte seleccionado
                </div>
                <p className="mx-auto mt-2 max-w-xl text-sm font-semibold leading-6 text-slate-600">
                  Cambia la fecha de corte o revisa que la WBS del proyecto tenga actividades con avance menor a 100%, fechas planificadas, criticidad o float bajo.
                </p>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <aside className="flex flex-col gap-6">
        <Card className="nexus-control-card">
          <CardHeader>
            <div className="flex items-center gap-2">
              <CalendarClock className="h-5 w-5 text-blue-800" />
              <CardTitle>Ultimo corte</CardTitle>
            </div>
            <CardDescription>Comparacion ultimo corte vs actual.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {latestSnapshot ? (
              <>
                <div className="rounded-md border border-slate-300 bg-white p-4">
                  <div className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">{latestSnapshot.cutoffDate}</div>
                  <div className="mt-1 text-2xl font-bold text-slate-950">{latestSnapshot.healthScore}/100</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Badge tone={trendTone(latestSnapshot.trend)}>{latestSnapshot.trend}</Badge>
                    <Badge tone="slate">{latestSnapshot.healthStatus}</Badge>
                  </div>
                </div>
                {[
                  { label: "Delta Health", value: formatDelta(comparison.healthDelta) },
                  { label: "Delta SPI", value: formatDelta(comparison.spiDelta) },
                  { label: "Delta avance", value: formatDelta(comparison.actualDelta, "%") },
                  { label: "Delta var HH", value: formatDelta(comparison.hhVarianceDelta) },
                ].map((item) => (
                  <div className="flex items-center justify-between rounded-md border border-slate-200 bg-slate-50 px-3 py-2" key={item.label}>
                    <span className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">{item.label}</span>
                    <span className="text-sm font-bold text-slate-950">{item.value}</span>
                  </div>
                ))}
              </>
            ) : (
              <div className="rounded-md border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm font-semibold text-slate-600">
                Este sera el primer corte historico del proyecto.
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="nexus-control-card">
          <CardHeader>
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-blue-800" />
              <CardTitle>Historial</CardTitle>
            </div>
            <CardDescription>Cortes por fecha de control.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {history.map((snapshot) => (
              <div className="rounded-md border border-slate-300 bg-white p-3 shadow-sm" key={snapshot.id}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-bold text-slate-950">{snapshot.cutoffDate}</div>
                    <div className="mt-1 text-xs font-semibold text-slate-500">{snapshot.controlWeek}</div>
                  </div>
                  <Badge tone={trendTone(snapshot.trend)}>
                    {snapshot.trend === "mejorando" ? <TrendingUp className="mr-1 h-3 w-3" /> : snapshot.trend === "deteriorando" ? <TrendingDown className="mr-1 h-3 w-3" /> : null}
                    {snapshot.trend}
                  </Badge>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <div className="font-bold text-slate-950">{formatIndex(snapshot.spi)}</div>
                    <div className="font-semibold text-slate-500">SPI</div>
                  </div>
                  <div>
                    <div className="font-bold text-slate-950">{formatIndex(snapshot.cpi)}</div>
                    <div className="font-semibold text-slate-500">CPI</div>
                  </div>
                  <div>
                    <div className="font-bold text-slate-950">{snapshot.healthScore}</div>
                    <div className="font-semibold text-slate-500">Health</div>
                  </div>
                </div>
              </div>
            ))}
            {history.length === 0 ? (
              <div className="rounded-md border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm font-semibold text-slate-600">
                Sin cortes guardados.
              </div>
            ) : null}
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}
