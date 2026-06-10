import Link from "next/link";
import { ProjectForm } from "@/components/projects/project-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";

type NewProjectPageProps = {
  searchParams: Promise<{
    error?: string;
  }>;
};

export default async function NewProjectPage({
  searchParams,
}: NewProjectPageProps) {
  const params = await searchParams;

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <section className="rounded-lg border border-slate-300/90 bg-[linear-gradient(135deg,#ffffff_0%,#f8fafc_46%,#dbeafe_100%)] p-7 shadow-[0_1px_2px_rgba(15,23,42,0.07),0_22px_58px_rgba(15,23,42,0.1)]">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">
              Nuevo proyecto
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-normal text-slate-950">
              Crear proyecto
            </h1>
          </div>
          <Button asChild variant="outline">
            <Link href="/projects">Volver</Link>
          </Button>
        </div>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Datos base</CardTitle>
          <CardDescription>
            Estos campos definen el proyecto dentro de la empresa activa.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProjectForm error={params.error} />
        </CardContent>
      </Card>
    </div>
  );
}
