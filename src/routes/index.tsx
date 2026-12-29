import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, Box, CircleDollarSign, Clock3, Plus, TrendingUp, Users } from "lucide-react";
import { appDataQueryOptions } from "@/lib/data";
import { formatARS } from "@/lib/pricing";
import { EmptyState, PageHeader, Panel, StatusBadge } from "@/components/fornova-ui";
import { DataError, DataNotFound } from "@/components/route-error";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(appDataQueryOptions()),
  component: Dashboard,
  errorComponent: DataError,
  notFoundComponent: DataNotFound,
  head: () => ({
    meta: [
      { title: "Panel — FORNOVA 3D" },
      { name: "description", content: "Panel con métricas reales de presupuestos, clientes, filamentos y máquinas de FORNOVA." },
      { property: "og:title", content: "Panel — FORNOVA 3D" },
      { property: "og:description", content: "Métricas reales del sistema de costos y presupuestos FORNOVA." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

function Dashboard() {
  const { data } = useSuspenseQuery(appDataQueryOptions());
  const orders = data.quotes.filter((quote) => quote.status === "pedido" || quote.status === "entregado");
  const revenue = orders.reduce((sum, quote) => sum + quote.finalPrice, 0);
  const profit = orders.reduce((sum, quote) => sum + quote.totalProfit, 0);
  const stock = data.filaments.reduce((sum, filament) => sum + filament.stockGrams, 0);
  const lowStock = data.filaments.filter((filament) => filament.active && filament.stockGrams < 500);
  const machineHours = data.machines.reduce((sum, machine) => sum + machine.accumulatedHours, 0);
  const statusCounts = ["borrador", "presupuestado", "pedido", "entregado", "cancelado"].map((status) => ({
    status,
    count: data.quotes.filter((quote) => quote.status === status).length,
  }));
  const maxStatus = Math.max(1, ...statusCounts.map((item) => item.count));

  return (
    <>
      <PageHeader
        eyebrow="Sistema operativo"
        title="Panel de FORNOVA"
        description="Indicadores calculados únicamente con los presupuestos, clientes, materiales y máquinas guardados en la base compartida."
        actions={<Button asChild><Link to="/nuevo"><Plus /> Nuevo presupuesto</Link></Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Ventas de pedidos", value: formatARS(revenue), detail: `${orders.length} pedido/s confirmado/s`, icon: CircleDollarSign },
          { label: "Ganancia estimada", value: formatARS(profit), detail: "Pedidos y entregados", icon: TrendingUp },
          { label: "Presupuestos", value: String(data.quotes.length), detail: `${data.clients.length} cliente/s cargado/s`, icon: Users },
          { label: "Stock de filamento", value: `${(stock / 1000).toLocaleString("es-AR", { maximumFractionDigits: 2 })} kg`, detail: `${lowStock.length} material/es con stock bajo`, icon: Box },
        ].map((stat) => (
          <div key={stat.label} className="surface-card rounded-2xl p-5">
            <div className="flex items-start justify-between gap-3">
              <p className="label-caps">{stat.label}</p>
              <span className="grid size-9 place-items-center rounded-xl bg-secondary"><stat.icon className="size-4 text-muted-foreground" /></span>
            </div>
            <p className="mt-5 font-mono text-2xl font-semibold tracking-tight">{stat.value}</p>
            <p className="mt-2 text-xs text-muted-foreground">{stat.detail}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Panel title="Actividad reciente" description="Últimos presupuestos guardados" action={<Button variant="ghost" size="sm" asChild><Link to="/historial">Ver historial <ArrowRight /></Link></Button>}>
          {data.quotes.length === 0 ? (
            <EmptyState icon="calculator" title="Todavía no hay presupuestos" description="Creá el primero con costos reales de materiales, máquina, mano de obra y adicionales." action={<Button asChild><Link to="/nuevo">Crear presupuesto</Link></Button>} />
          ) : (
            <div className="divide-y">
              {data.quotes.slice(0, 6).map((quote) => (
                <Link key={quote.id} to="/presupuestos/$id" params={{ id: quote.id }} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-4 first:pt-0 last:pb-0 hover:opacity-75">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2"><span className="font-mono text-xs font-semibold">{quote.code}</span><StatusBadge status={quote.status} /></div>
                    <p className="mt-1 truncate text-sm font-semibold">{quote.clientName}</p>
                    <p className="mt-1 truncate text-xs text-muted-foreground">{quote.items.map((item) => item.productName).join(", ") || "Sin productos"}</p>
                  </div>
                  <div className="text-right"><p className="font-mono text-sm font-semibold">{formatARS(quote.finalPrice)}</p><p className="mt-1 text-xs text-muted-foreground">{new Date(quote.createdAt).toLocaleDateString("es-AR")}</p></div>
                </Link>
              ))}
            </div>
          )}
        </Panel>

        <div className="space-y-6">
          <Panel title="Estado de presupuestos" description="Distribución actual">
            <div className="space-y-4">
              {statusCounts.map((item) => (
                <div key={item.status}>
                  <div className="mb-1.5 flex justify-between text-xs"><span className="capitalize">{item.status}</span><span className="font-mono">{item.count}</span></div>
                  <div className="h-2 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-brand" style={{ width: `${item.count / maxStatus * 100}%` }} /></div>
                </div>
              ))}
            </div>
          </Panel>
          <Panel title="Operación" description="Horas y alertas de recursos">
            <div className="flex items-center gap-3 rounded-xl bg-secondary p-4"><Clock3 className="size-5 text-muted-foreground" /><div><p className="font-mono text-lg font-semibold">{machineHours.toLocaleString("es-AR")} h</p><p className="text-xs text-muted-foreground">Horas acumuladas entre todas las máquinas</p></div></div>
            <p className="mt-4 text-sm text-muted-foreground">{lowStock.length === 0 ? "No hay filamentos activos por debajo de 500 g." : `Revisá el stock de ${lowStock.slice(0, 3).map((filament) => `${filament.material} ${filament.variant}`).join(", ")}.`}</p>
            <Button variant="outline" size="sm" className="mt-4" asChild><Link to="/filamentos">Revisar inventario</Link></Button>
          </Panel>
        </div>
      </div>
    </>
  );
}
