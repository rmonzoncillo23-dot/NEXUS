"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Gauge,
  Network,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: Gauge },
  { href: "/portfolio", label: "Portfolio", icon: BarChart3 },
  { href: "/control", label: "Torre de Control", icon: Network },
  { href: "/settings", label: "Configuracion", icon: Settings },
];

type SidebarProps = {
  activePath?: string;
};

export function Sidebar({ activePath = "/dashboard" }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside className="hidden min-h-screen w-64 border-r border-slate-900 bg-[#07111F] shadow-[8px_0_40px_rgba(15,23,42,0.18)] lg:block">
      <div className="flex h-16 items-center border-b border-white/10 px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-blue-700 text-sm font-bold text-white shadow-[0_10px_28px_rgba(30,64,175,0.35)]">
            NX
          </div>
          <div>
            <div className="text-base font-bold tracking-normal text-white">NEXUS</div>
            <div className="text-xs font-medium text-slate-400">Project Control</div>
          </div>
        </div>
      </div>
      <nav className="space-y-1 p-3">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = (pathname ?? activePath).startsWith(item.href);

          return (
            <Link
              className={cn(
                "flex h-10 items-center gap-3 rounded-md px-3 text-sm font-semibold text-slate-300 transition-all hover:bg-white/10 hover:text-white",
                isActive &&
                  "bg-white text-slate-950 shadow-[0_10px_30px_rgba(0,0,0,0.25)] hover:bg-white hover:text-slate-950",
              )}
              href={item.href}
              key={item.href}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
