import { createDailyReportAction } from "@/app/actions/daily-report";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  DAILY_REPORT_STATUS_OPTIONS,
  DISCIPLINE_OPTIONS,
  SHIFT_OPTIONS,
} from "@/lib/daily-reports/constants";
import type { ProjectSummary } from "@/types/database";

type DailyReportFormProps = {
  projects: Pick<ProjectSummary, "id" | "name" | "code">[];
  error?: string;
};

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-lg border border-slate-300/80 bg-slate-100/70 p-5 shadow-inner">
      <div className="mb-5 border-b border-slate-200 pb-4">
        <h2 className="text-lg font-semibold text-slate-950">{title}</h2>
        <p className="mt-1 text-sm font-medium text-muted-foreground">{description}</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">{children}</div>
    </section>
  );
}

export function DailyReportForm({ projects, error }: DailyReportFormProps) {
  return (
    <form action={createDailyReportAction} className="space-y-5">
      {error ? (
        <div
          className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          role="alert"
        >
          {error}
        </div>
      ) : null}

      <Section
        description="Define proyecto, fecha, turno, disciplina y responsable."
        title="Informacion General"
      >
        <FieldGroup className="space-y-2">
          <Label htmlFor="projectId">Proyecto</Label>
          <Select id="projectId" name="projectId" required>
            <option value="">Seleccionar proyecto</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.code} - {project.name}
              </option>
            ))}
          </Select>
        </FieldGroup>
        <FieldGroup className="space-y-2">
          <Label htmlFor="reportDate">Fecha</Label>
          <Input id="reportDate" name="reportDate" required type="date" />
        </FieldGroup>
        <FieldGroup className="space-y-2">
          <Label htmlFor="shift">Turno</Label>
          <Select id="shift" name="shift" required>
            {SHIFT_OPTIONS.map((shift) => (
              <option key={shift} value={shift}>
                {shift}
              </option>
            ))}
          </Select>
        </FieldGroup>
        <FieldGroup className="space-y-2">
          <Label htmlFor="discipline">Disciplina</Label>
          <Select id="discipline" name="discipline" required>
            {DISCIPLINE_OPTIONS.map((discipline) => (
              <option key={discipline} value={discipline}>
                {discipline}
              </option>
            ))}
          </Select>
        </FieldGroup>
        <FieldGroup className="space-y-2">
          <Label htmlFor="responsibleName">Responsable</Label>
          <Input
            id="responsibleName"
            name="responsibleName"
            placeholder="Nombre responsable"
            required
          />
        </FieldGroup>
        <FieldGroup className="space-y-2">
          <Label htmlFor="status">Estado</Label>
          <Select defaultValue="draft" id="status" name="status">
            {DAILY_REPORT_STATUS_OPTIONS.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </Select>
        </FieldGroup>
      </Section>

      <Section
        description="Registra dotacion propia, contratista y total calculado por el sistema."
        title="Dotacion"
      >
        <FieldGroup className="space-y-2">
          <Label htmlFor="ownPersonnel">Personal propio</Label>
          <Input
            defaultValue={0}
            id="ownPersonnel"
            min="0"
            name="ownPersonnel"
            type="number"
          />
        </FieldGroup>
        <FieldGroup className="space-y-2">
          <Label htmlFor="contractorPersonnel">Personal contratista</Label>
          <Input
            defaultValue={0}
            id="contractorPersonnel"
            min="0"
            name="contractorPersonnel"
            type="number"
          />
        </FieldGroup>
      </Section>

      <Section
        description="Agrega hasta tres lineas de equipos utilizados durante el turno."
        title="Equipos"
      >
        {[0, 1, 2].map((index) => (
          <FieldGroup className="space-y-3 md:col-span-2" key={`equipment-${index}`}>
            <div className="grid gap-3 md:grid-cols-[1fr_120px_1.4fr]">
              <Input name="equipmentName" placeholder="Equipo" />
              <Input min="0" name="equipmentQuantity" placeholder="Cantidad" type="number" />
              <Input name="equipmentObservations" placeholder="Observaciones" />
            </div>
          </FieldGroup>
        ))}
      </Section>

      <Section
        description="Registra actividades principales y avance porcentual informado."
        title="Actividades"
      >
        {[0, 1, 2, 3].map((index) => (
          <FieldGroup className="space-y-3 md:col-span-2" key={`activity-${index}`}>
            <div className="grid gap-3 md:grid-cols-[1fr_120px_1.4fr]">
              <Input name="activityName" placeholder="Actividad" />
              <Input
                max="100"
                min="0"
                name="activityProgress"
                placeholder="Avance %"
                type="number"
              />
              <Input name="activityComments" placeholder="Comentarios" />
            </div>
          </FieldGroup>
        ))}
      </Section>

      <Section
        description="Documenta restricciones relevantes y su impacto operacional."
        title="Restricciones"
      >
        {[0, 1, 2].map((index) => (
          <FieldGroup className="space-y-3 md:col-span-2" key={`restriction-${index}`}>
            <div className="grid gap-3 md:grid-cols-[1fr_1fr]">
              <Input name="restrictionDescription" placeholder="Descripcion" />
              <Input name="restrictionImpact" placeholder="Impacto" />
              <input name="restrictionUnused" type="hidden" value="" />
            </div>
          </FieldGroup>
        ))}
      </Section>

      <Section
        description="Registra condiciones generales del turno."
        title="Condiciones"
      >
        <FieldGroup className="space-y-2">
          <Label htmlFor="weather">Clima</Label>
          <Input id="weather" name="weather" placeholder="Despejado, nublado, lluvia" />
        </FieldGroup>
        <FieldGroup className="space-y-2">
          <Label htmlFor="temperature">Temperatura</Label>
          <Input id="temperature" name="temperature" placeholder="18" step="0.1" type="number" />
        </FieldGroup>
        <FieldGroup className="space-y-2 md:col-span-2">
          <Label htmlFor="conditionsObservations">Observaciones</Label>
          <Textarea
            id="conditionsObservations"
            name="conditionsObservations"
            placeholder="Observaciones de condiciones del dia"
          />
        </FieldGroup>
      </Section>

      <Section
        description="Comentarios adicionales del responsable del reporte."
        title="Comentarios"
      >
        <FieldGroup className="space-y-2 md:col-span-2">
          <Label htmlFor="generalComments">Comentarios generales</Label>
          <Textarea
            id="generalComments"
            name="generalComments"
            placeholder="Comentarios generales del reporte diario"
          />
        </FieldGroup>
      </Section>

      <div className="flex justify-end">
        <Button disabled={projects.length === 0} type="submit">
          Crear Daily Report
        </Button>
      </div>
    </form>
  );
}
