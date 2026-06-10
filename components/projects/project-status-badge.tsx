import { Badge } from "@/components/ui/badge";

type ProjectStatusBadgeProps = {
  status: string;
};

const labels: Record<string, string> = {
  active: "Activo",
  on_hold: "Pausado",
  completed: "Cerrado",
  planning: "Planificacion",
  cancelled: "Cancelado",
  archived: "Archivado",
};

export function ProjectStatusBadge({ status }: ProjectStatusBadgeProps) {
  const tone =
    status === "active" ? "green" : status === "on_hold" ? "amber" : "slate";

  return <Badge tone={tone}>{labels[status] ?? status}</Badge>;
}
