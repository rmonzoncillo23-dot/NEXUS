import { createProjectAction, updateProjectAction } from "@/app/actions/project";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { PROJECT_STATUS_OPTIONS } from "@/lib/projects/constants";
import type { ProjectSummary } from "@/types/database";

type ProjectFormProps = {
  project?: ProjectSummary;
  error?: string;
};

export function ProjectForm({ project, error }: ProjectFormProps) {
  const action = project ? updateProjectAction : createProjectAction;

  return (
    <form
      action={action}
      className="grid gap-5 rounded-lg border border-slate-300/80 bg-slate-100/70 p-5 shadow-inner md:grid-cols-2"
    >
      {project ? <input name="projectId" type="hidden" value={project.id} /> : null}

      {error ? (
        <div
          className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive md:col-span-2"
          role="alert"
        >
          {error}
        </div>
      ) : null}

      <div className="md:col-span-2">
        <h2 className="text-lg font-semibold text-slate-950">Identificacion del proyecto</h2>
        <p className="mt-1 text-sm font-medium text-muted-foreground">
          Define nombre, codigo y alcance general.
        </p>
      </div>

      <FieldGroup className="space-y-2">
        <Label htmlFor="name">
          Nombre
        </Label>
        <Input
          defaultValue={project?.name}
          id="name"
          name="name"
          placeholder="Expansion Planta Norte"
          required
        />
      </FieldGroup>

      <div className="border-t border-slate-200 pt-4 md:col-span-2">
        <h2 className="text-lg font-semibold text-slate-950">Ubicacion y mandante</h2>
      </div>

      <FieldGroup className="space-y-2">
        <Label htmlFor="code">
          Codigo
        </Label>
        <Input
          defaultValue={project?.code}
          id="code"
          name="code"
          placeholder="NEX-001"
          required
        />
      </FieldGroup>

      <FieldGroup className="space-y-2 md:col-span-2">
        <Label htmlFor="description">
          Descripcion
        </Label>
        <Textarea
          defaultValue={project?.description ?? ""}
          id="description"
          name="description"
          placeholder="Alcance general del proyecto"
        />
      </FieldGroup>

      <div className="border-t border-slate-200 pt-4 md:col-span-2">
        <h2 className="text-lg font-semibold text-slate-950">Planificacion y estado</h2>
      </div>

      <FieldGroup className="space-y-2">
        <Label htmlFor="location">
          Ubicacion
        </Label>
        <Input
          defaultValue={project?.location ?? ""}
          id="location"
          name="location"
          placeholder="Antofagasta, Chile"
        />
      </FieldGroup>

      <FieldGroup className="space-y-2">
        <Label htmlFor="clientName">
          Cliente / Mandante
        </Label>
        <Input
          defaultValue={project?.client_name ?? ""}
          id="clientName"
          name="clientName"
          placeholder="Mandante"
        />
      </FieldGroup>

      <FieldGroup className="space-y-2">
        <Label htmlFor="startDate">
          Fecha inicio
        </Label>
        <Input
          defaultValue={project?.start_date ?? ""}
          id="startDate"
          name="startDate"
          type="date"
        />
      </FieldGroup>

      <FieldGroup className="space-y-2">
        <Label htmlFor="endDate">
          Fecha termino
        </Label>
        <Input
          defaultValue={project?.end_date ?? ""}
          id="endDate"
          name="endDate"
          type="date"
        />
      </FieldGroup>

      <FieldGroup className="space-y-2">
        <Label htmlFor="baselineBudget">
          Presupuesto base
        </Label>
        <Input
          defaultValue={project?.baseline_budget ?? 0}
          id="baselineBudget"
          min="0"
          name="baselineBudget"
          step="0.01"
          type="number"
        />
      </FieldGroup>

      <FieldGroup className="space-y-2">
        <Label htmlFor="status">
          Estado
        </Label>
        <Select defaultValue={project?.status ?? "active"} id="status" name="status">
          {PROJECT_STATUS_OPTIONS.map((status) => (
            <option key={status.value} value={status.value}>
              {status.label}
            </option>
          ))}
        </Select>
      </FieldGroup>

      <div className="flex justify-end md:col-span-2">
        <Button type="submit">{project ? "Guardar cambios" : "Crear proyecto"}</Button>
      </div>
    </form>
  );
}
