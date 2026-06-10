import Link from "next/link";
import { Building2, FolderPlus, Settings, ShieldCheck, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const configurationAreas = [
  {
    action: "Crear proyecto",
    description: "Alta administrativa de proyectos, mandante, presupuesto base, fechas y estado.",
    href: "/projects/new",
    icon: FolderPlus,
    title: "Proyectos",
  },
  {
    action: "Administrar proyectos",
    description: "Editar datos base, asociar UDS, revisar servicios y mantener configuracion del proyecto.",
    href: "/projects",
    icon: Settings,
    title: "UDS y configuracion",
  },
  {
    action: "Ver empresas",
    description: "Seleccionar empresa activa y preparar administracion corporativa.",
    href: "/companies",
    icon: Building2,
    title: "Empresa",
  },
  {
    action: "Preparado",
    description: "Base visual para asignacion de usuarios, owner, roles y permisos por proyecto.",
    href: null,
    icon: Users,
    title: "Usuarios",
  },
  {
    action: "Preparado",
    description: "Gobernanza de perfiles admin, owner, project manager e inspectores.",
    href: null,
    icon: ShieldCheck,
    title: "Roles",
  },
];

export default function SettingsPage() {
  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <section className="rounded-lg border border-slate-300/90 bg-[linear-gradient(135deg,#ffffff_0%,#f8fafc_46%,#dbeafe_100%)] p-7 shadow-[0_1px_2px_rgba(15,23,42,0.07),0_22px_58px_rgba(15,23,42,0.1)]">
        <p className="text-xs font-bold uppercase tracking-[0.08em] text-blue-800">
          Configuración
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-normal text-slate-950">
          Administración NEXUS
        </h1>
        <p className="mt-2 max-w-3xl text-sm font-medium text-slate-600">
          Crear y mantener proyectos, UDS asociadas, empresa, usuarios y roles. La operación diaria vive en Torre de Control.
        </p>
      </section>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {configurationAreas.map((area) => {
          const Icon = area.icon;

          return (
            <Card className="nexus-control-card" key={area.title}>
              <CardHeader>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <CardTitle>{area.title}</CardTitle>
                    <CardDescription className="mt-2">{area.description}</CardDescription>
                  </div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-md border border-blue-200 bg-blue-50 text-blue-800 shadow-inner">
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {area.href ? (
                  <Button asChild className="w-full">
                    <Link href={area.href}>{area.action}</Link>
                  </Button>
                ) : (
                  <Button className="w-full" disabled type="button" variant="outline">
                    {area.action}
                  </Button>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
