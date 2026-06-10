import { createCompanyAction } from "@/app/actions/company";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function CreateCompanyForm() {
  return (
    <form
      action={createCompanyAction}
      className="grid gap-5 rounded-lg border border-slate-300/80 bg-slate-100/70 p-5 shadow-inner md:grid-cols-2"
    >
      <div className="md:col-span-2">
        <h2 className="text-lg font-semibold text-slate-950">Identificacion empresa</h2>
        <p className="mt-1 text-sm font-medium text-muted-foreground">
          Datos principales para activar la operacion corporativa.
        </p>
      </div>
      <FieldGroup className="space-y-2 md:col-span-2">
        <Label htmlFor="name">
          Nombre empresa
        </Label>
        <Input
          id="name"
          name="name"
          placeholder="NEXUS Mining SpA"
          required
        />
      </FieldGroup>
      <div className="border-t border-slate-200 pt-4 md:col-span-2">
        <h2 className="text-lg font-semibold text-slate-950">Datos legales y alcance</h2>
      </div>
      <FieldGroup className="space-y-2">
        <Label htmlFor="legalName">
          Razon social
        </Label>
        <Input id="legalName" name="legalName" placeholder="Opcional" />
      </FieldGroup>
      <FieldGroup className="space-y-2">
        <Label htmlFor="taxId">
          Tax ID / RUT
        </Label>
        <Input id="taxId" name="taxId" placeholder="Opcional" />
      </FieldGroup>
      <FieldGroup className="space-y-2">
        <Label htmlFor="industry">
          Industria
        </Label>
        <Input
          id="industry"
          name="industry"
          placeholder="Mineria, Construccion, Energia"
        />
      </FieldGroup>
      <FieldGroup className="space-y-2">
        <Label htmlFor="country">
          Pais
        </Label>
        <Input id="country" maxLength={2} name="country" placeholder="CL" />
      </FieldGroup>
      <div className="md:col-span-2">
        <Button type="submit">Crear empresa</Button>
      </div>
    </form>
  );
}
