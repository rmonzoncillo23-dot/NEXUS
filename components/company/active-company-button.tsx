import { setActiveCompanyAction } from "@/app/actions/company";
import { Button } from "@/components/ui/button";

type ActiveCompanyButtonProps = {
  companyId: string;
  isActive: boolean;
};

export function ActiveCompanyButton({
  companyId,
  isActive,
}: ActiveCompanyButtonProps) {
  return (
    <form action={setActiveCompanyAction}>
      <input name="companyId" type="hidden" value={companyId} />
      <Button disabled={isActive} size="sm" type="submit" variant="outline">
        {isActive ? "Activa" : "Seleccionar"}
      </Button>
    </form>
  );
}
