import type { ProjectService } from "@/types/database";

export type OperationalProjectService = {
  id: string;
  companyId: string;
  projectId: string;
  serviceKey: string;
  groupUds: string;
  discipline: string;
  status: string;
};

export function normalizeProjectServices(
  services: ProjectService[],
): OperationalProjectService[] {
  return services.flatMap((service) => {
    const groupUds = service.uds_group ?? service.service_name;
    const status = service.status ?? "active";

    if (service.discipline_name) {
      return [
        {
          id: service.id,
          companyId: service.company_id,
          projectId: service.project_id,
          serviceKey: service.service_key,
          groupUds,
          discipline: service.discipline_name,
          status,
        },
      ];
    }

    return (service.disciplines ?? []).map((discipline) => ({
      id: `${service.id}:${discipline}`,
      companyId: service.company_id,
      projectId: service.project_id,
      serviceKey: service.service_key,
      groupUds,
      discipline,
      status,
    }));
  });
}
