import { setActiveCompanyAction } from "@/app/actions/company";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import type { Company } from "@/types/database";

type CompanySwitcherProps = {
  companies: Pick<Company, "id" | "name">[];
  activeCompanyId?: string;
};

export function CompanySwitcher({
  companies,
  activeCompanyId,
}: CompanySwitcherProps) {
  const activeCompany = companies.find((company) => company.id === activeCompanyId);

  if (companies.length === 0) {
    return (
      <div className="rounded-md border border-slate-300 bg-slate-100 px-3 py-2 text-sm font-medium text-slate-600">
        Sin empresa
      </div>
    );
  }

  return (
    <form action={setActiveCompanyAction} className="flex items-center gap-2">
      <Select
        aria-label="Empresa activa"
        className="w-[220px] bg-white"
        defaultValue={activeCompany?.id ?? companies[0]?.id}
        name="companyId"
      >
        {companies.map((company) => (
          <option key={company.id} value={company.id}>
            {company.name}
          </option>
        ))}
      </Select>
      <Button type="submit" variant="outline">
        Cambiar
      </Button>
    </form>
  );
}
