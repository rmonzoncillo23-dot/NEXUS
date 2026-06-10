"use client";

import Link from "next/link";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import { Badge } from "@/components/ui/badge";
import type { DemoPortfolioProject } from "@/lib/demo/portfolio-demo-data";
import type { VisibleProject } from "@/lib/projects/visible-projects";

type Health = "Saludable" | "Atencion" | "Critico";

type MapProject = {
  altitude: number;
  client: string;
  cpi: string;
  health: Health;
  href: string;
  id: string;
  lat: number;
  lng: number;
  location: string;
  name: string;
  spi: string;
  type: "real" | "demo";
};

const northChileLocations = [
  { altitude: 40, lat: -23.6509, lng: -70.3975, location: "Antofagasta" },
  { altitude: 2260, lat: -22.4544, lng: -68.9294, location: "Calama" },
  { altitude: 1615, lat: -22.8902, lng: -69.3208, location: "Sierra Gorda" },
  { altitude: 12, lat: -23.1001, lng: -70.4497, location: "Mejillones" },
  { altitude: 808, lat: -22.0919, lng: -70.1979, location: "Tocopilla" },
  { altitude: 3050, lat: -24.2706, lng: -69.0707, location: "Minera Escondida" },
  { altitude: 2870, lat: -22.3159, lng: -68.9004, location: "Chuquicamata" },
  { altitude: 1700, lat: -22.8655, lng: -69.2554, location: "Spence" },
  { altitude: 2300, lat: -22.9704, lng: -69.2136, location: "Centinela" },
  { altitude: 1600, lat: -23.3974, lng: -69.5102, location: "Lomas Bayas" },
];

function healthLabel(health: Health) {
  if (health === "Atencion") return "Atención";
  if (health === "Critico") return "Crítico";
  return "Saludable";
}

function healthTone(health: Health) {
  if (health === "Critico") return "red";
  if (health === "Atencion") return "amber";
  return "green";
}

function iconForHealth(health: Health) {
  const color =
    health === "Critico" ? "#EF4444" : health === "Atencion" ? "#F59E0B" : "#22C55E";

  return L.divIcon({
    className: "nexus-leaflet-marker",
    html: `<span style="display:block;width:18px;height:18px;border-radius:9999px;background:${color};border:3px solid white;box-shadow:0 0 0 6px ${color}33,0 10px 24px rgba(15,23,42,.32);"></span>`,
    iconAnchor: [9, 9],
    iconSize: [18, 18],
    popupAnchor: [0, -12],
  });
}

function buildMapProjects({
  demoProjects,
  projects,
}: {
  demoProjects: DemoPortfolioProject[];
  projects: VisibleProject[];
}) {
  const realItems: MapProject[] = projects.map((project, index) => {
    const location = northChileLocations[index % northChileLocations.length];

    return {
      altitude: location.altitude,
      client: project.client_name ?? "Mandante sin registrar",
      cpi: "S/I",
      health: "Saludable",
      href: `/projects/${project.id}/control-tower`,
      id: project.id,
      lat: location.lat,
      lng: location.lng,
      location: location.location,
      name: project.name,
      spi: "S/I",
      type: "real",
    };
  });
  const demoItems: MapProject[] = demoProjects.map((project, index) => {
    const location = northChileLocations[(index + realItems.length) % northChileLocations.length];

    return {
      altitude: location.altitude,
      client: project.client,
      cpi: project.cpi.toFixed(2),
      health: project.health,
      href: `/projects/${project.id}/control-tower`,
      id: project.id,
      lat: location.lat,
      lng: location.lng,
      location: location.location,
      name: project.name,
      spi: project.spi.toFixed(2),
      type: "demo",
    };
  });

  return [...realItems, ...demoItems];
}

export function ProjectOsmMap({
  demoProjects,
  projects,
}: {
  demoProjects: DemoPortfolioProject[];
  projects: VisibleProject[];
}) {
  const mapProjects = buildMapProjects({ demoProjects, projects });

  if (mapProjects.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-slate-300 bg-white/70 p-8 text-center text-sm font-medium text-slate-600">
        No hay proyectos para ubicar en el mapa.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-slate-300 bg-white shadow-inner">
      <MapContainer
        center={[-22.95, -69.55]}
        className="h-[520px] w-full"
        scrollWheelZoom={false}
        zoom={7}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {mapProjects.map((project) => (
          <Marker
            icon={iconForHealth(project.health)}
            key={project.id}
            position={[project.lat, project.lng]}
          >
            <Popup minWidth={260}>
              <div className="space-y-3">
                <div>
                  <div className="text-base font-bold text-slate-950">{project.name}</div>
                  <div className="text-sm font-medium text-slate-600">{project.client}</div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge tone={healthTone(project.health)}>{healthLabel(project.health)}</Badge>
                  {project.type === "demo" ? <Badge tone="blue">DEMO DATA</Badge> : <Badge tone="slate">REAL</Badge>}
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div><strong>SPI:</strong> {project.spi}</div>
                  <div><strong>CPI:</strong> {project.cpi}</div>
                  <div><strong>Altitud:</strong> {project.altitude} msnm</div>
                  <div><strong>Ubicación:</strong> {project.location}</div>
                </div>
                <Link
                  className="inline-flex w-full items-center justify-center rounded-md bg-blue-800 px-3 py-2 text-sm font-bold text-white transition-colors hover:bg-blue-900"
                  href={project.href}
                >
                  Abrir Torre de Control
                </Link>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
