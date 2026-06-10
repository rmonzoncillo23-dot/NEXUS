import { Badge } from "@/components/ui/badge";

type DailyReportStatusBadgeProps = {
  status: string;
};

const labels: Record<string, string> = {
  draft: "Borrador",
  submitted: "Enviado",
  approved: "Aprobado",
  rejected: "Rechazado",
};

export function DailyReportStatusBadge({
  status,
}: DailyReportStatusBadgeProps) {
  const tone =
    status === "approved"
      ? "green"
      : status === "submitted"
        ? "blue"
        : status === "rejected"
          ? "red"
          : "slate";

  return <Badge tone={tone}>{labels[status] ?? status}</Badge>;
}
