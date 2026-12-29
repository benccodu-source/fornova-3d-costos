import { Link } from "@tanstack/react-router";
import {
  Box,
  Cable,
  Calculator,
  ClipboardList,
  Cog,
  LayoutDashboard,
  Plus,
  Printer,
  TriangleAlert,
  Users,
} from "lucide-react";
import type { ReactNode } from "react";
import { Toaster } from "@/components/ui/sonner";

const navigation = [
  { to: "/", label: "Panel", icon: LayoutDashboard, exact: true },
  { to: "/nuevo", label: "Nuevo presupuesto", icon: Plus },
  { to: "/historial", label: "Historial", icon: ClipboardList },
  { to: "/clientes", label: "Clientes", icon: Users },
  { to: "/filamentos", label: "Filamentos", icon: Cable },
  { to: "/maquinas", label: "Máquinas", icon: Printer },
  { to: "/configuracion", label: "Configuración", icon: Cog },
] as const;

function Brand() {
  return (
    <Link to="/" className="flex items-center gap-3">
      <span className="grid size-10 place-items-center rounded-xl bg-sidebar-primary font-mono text-lg font-bold text-sidebar-primary-foreground">F</span>
      <span>
        <span className="block text-sm font-extrabold tracking-[0.2em] text-sidebar-foreground">FORNOVA</span>
        <span className="block text-[10px] tracking-[0.16em] text-sidebar-foreground/60">3D · COST & PRICING</span>
      </span>
    </Link>
  );
}

function Navigation() {
  return (
    <nav className="space-y-1" aria-label="Navegación principal">
      {navigation.map((item) => (
        <Link
          key={item.to}
          to={item.to}
          activeOptions={{ exact: "exact" in item && item.exact }}
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          activeProps={{ className: "bg-sidebar-accent text-sidebar-accent-foreground" }}
        >
          <item.icon className="size-4" />
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-sidebar-border bg-sidebar p-5 lg:flex">
        <Brand />
        <div className="my-7 h-px bg-sidebar-border" />
        <Navigation />
        <div className="mt-auto rounded-xl border border-sidebar-border bg-sidebar-accent/50 p-4">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-sidebar-foreground">
            <Box className="size-4 text-sidebar-primary" /> Sistema compartido
          </div>
          <p className="text-xs leading-5 text-sidebar-foreground/60">Una sola base de datos para todo el equipo FORNOVA.</p>
        </div>
      </aside>

      <div className="lg:pl-64">
        <div className="border-b border-warning/30 bg-warning/15 px-4 py-2.5 text-center text-xs font-medium text-warning-foreground sm:px-6">
          <TriangleAlert className="mr-2 inline size-4" />
          Acceso compartido por enlace: cualquiera que lo conozca puede ver y modificar todos los datos. No cargues información sensible.
        </div>
        <header className="border-b bg-sidebar px-4 py-4 lg:hidden">
          <Brand />
          <div className="mt-4 overflow-x-auto pb-1">
            <div className="flex min-w-max gap-2">
              {navigation.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  activeOptions={{ exact: "exact" in item && item.exact }}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-sidebar-foreground/70"
                  activeProps={{ className: "bg-sidebar-accent text-sidebar-accent-foreground" }}
                >
                  <item.icon className="size-4" /> {item.label}
                </Link>
              ))}
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1600px] p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
      <Toaster richColors position="bottom-right" />
    </div>
  );
}
