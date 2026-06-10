import { LogOut, UserCircle } from "lucide-react";
import { signOutAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { CompanySwitcher } from "@/components/layout/company-switcher";
import type { Company } from "@/types/database";

type HeaderProps = {
  email?: string;
  companies: Pick<Company, "id" | "name">[];
  activeCompanyId?: string;
};

export function Header({ email, companies, activeCompanyId }: HeaderProps) {
  const activeCompany = companies.find((company) => company.id === activeCompanyId);

  return (
    <header className="sticky top-0 z-20 border-b border-slate-300/80 bg-[#EEF3F8]/88 px-4 py-3 backdrop-blur-xl lg:px-6 xl:px-8">
      <div className="flex min-h-14 items-center justify-between gap-4 rounded-lg border border-slate-300/80 bg-white/95 px-4 shadow-[0_1px_2px_rgba(15,23,42,0.06),0_18px_42px_rgba(15,23,42,0.08)]">
        <div className="flex min-w-0 flex-col">
          <span className="text-xs font-bold uppercase tracking-[0.08em] text-blue-800">
            Centro operacional
          </span>
          <span className="truncate text-base font-semibold tracking-normal text-slate-950">
            {activeCompany?.name ?? "Control integrado NEXUS"}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <CompanySwitcher
            activeCompanyId={activeCompanyId}
            companies={companies}
          />
          <div className="hidden items-center gap-2 rounded-md border border-slate-300 bg-slate-100 px-3 py-2 text-sm shadow-inner xl:flex">
            <UserCircle className="h-4 w-4 text-blue-800" />
            <span className="max-w-[220px] truncate font-medium text-slate-700">{email}</span>
          </div>
          <form action={signOutAction}>
            <Button aria-label="Cerrar sesion" size="icon" type="submit" variant="ghost">
              <LogOut className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </div>
    </header>
  );
}
