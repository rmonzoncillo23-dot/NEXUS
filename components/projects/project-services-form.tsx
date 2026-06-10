import { updateProjectServicesAction } from "@/app/actions/project";
import { Button } from "@/components/ui/button";
import { BASE_SERVICES } from "@/lib/projects/constants";
import type { ProjectService } from "@/types/database";

type ProjectServicesFormProps = {
  projectId: string;
  services: ProjectService[];
};

export function ProjectServicesForm({
  projectId,
  services,
}: ProjectServicesFormProps) {
  const disciplinesByServiceKey = new Map<string, Set<string>>();

  services.forEach((service) => {
    const selectedDisciplines = disciplinesByServiceKey.get(service.service_key) ?? new Set<string>();

    if (service.discipline_name) {
      selectedDisciplines.add(service.discipline_name);
    }

    (service.disciplines ?? []).forEach((discipline) => {
      selectedDisciplines.add(discipline);
    });

    disciplinesByServiceKey.set(service.service_key, selectedDisciplines);
  });

  return (
    <form action={updateProjectServicesAction} className="space-y-4">
      <input name="projectId" type="hidden" value={projectId} />
      {BASE_SERVICES.map((service) => {
        const selectedDisciplines = disciplinesByServiceKey.get(service.key) ?? new Set<string>();
        const hasSelectedDisciplines = selectedDisciplines.size > 0;

        return (
          <div
            className="rounded-lg border border-slate-300/80 bg-slate-100/70 p-5 shadow-inner"
            key={service.key}
          >
            <label className="flex items-start gap-3 rounded-md border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.05),0_8px_20px_rgba(15,23,42,0.035)]">
              <input
                className="mt-1 h-4 w-4 rounded border-slate-400 accent-blue-600"
                defaultChecked={hasSelectedDisciplines}
                name="serviceKey"
                type="checkbox"
                value={service.key}
              />
              <span>
                <span className="block text-base font-semibold text-slate-950">
                  {service.name}
                </span>
                <span className="block text-sm font-medium text-muted-foreground">
                  Asociar grupo UDS y sus disciplinas al proyecto.
                </span>
              </span>
            </label>
            <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {service.disciplines.map((discipline) => (
                <label
                  className="flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors hover:border-blue-200 hover:bg-blue-50/50"
                  key={`${service.key}:${discipline}`}
                >
                  <input
                    className="h-4 w-4 rounded border-slate-400 accent-blue-600"
                    defaultChecked={selectedDisciplines.has(discipline)}
                    name={`disciplines:${service.key}`}
                    type="checkbox"
                    value={discipline}
                  />
                  {discipline}
                </label>
              ))}
            </div>
          </div>
        );
      })}
      <div className="flex justify-end">
        <Button type="submit">Guardar servicios</Button>
      </div>
    </form>
  );
}
