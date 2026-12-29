import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Copy, Download, FileSpreadsheet, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { appDataQueryOptions, recalculateQuote, saveQuote, type QuoteRecord } from "@/lib/data";
import { supabase } from "@/integrations/supabase/client";
import { exportQuotePdf, exportQuotesCsv } from "@/lib/export";
import { formatARS } from "@/lib/pricing";
import { EmptyState, PageHeader, Panel, StatusBadge } from "@/components/fornova-ui";
import { DataError, DataNotFound } from "@/components/route-error";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const searchSchema = z.object({ q: z.string().optional(), status: z.string().optional() });

export const Route = createFileRoute("/historial")({
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({ q: search.q, status: search.status }),
  loader: ({ context }) => context.queryClient.ensureQueryData(appDataQueryOptions()),
  component: HistoryPage,
  errorComponent: DataError,
  notFoundComponent: DataNotFound,
  head: () => ({ meta: [
    { title: "Historial — FORNOVA 3D" },
    { name: "description", content: "Buscá, filtrá, editá, duplicá y exportá presupuestos de FORNOVA." },
    { property: "og:title", content: "Historial — FORNOVA 3D" },
    { property: "og:description", content: "Historial compartido de presupuestos y pedidos FORNOVA." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
});

function HistoryPage() {
  const { data } = useSuspenseQuery(appDataQueryOptions());
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const query = (search.q ?? "").toLowerCase();
  const filtered = data.quotes.filter((quote) => {
    const matchesText = !query || `${quote.code} ${quote.clientName} ${quote.items.map((item) => item.productName).join(" ")}`.toLowerCase().includes(query);
    const matchesStatus = !search.status || search.status === "todos" || quote.status === search.status;
    return matchesText && matchesStatus;
  });

  const refresh = async () => { await queryClient.invalidateQueries({ queryKey: ["fornova-data"] }); };
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("quotes").delete().eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => { toast.success("Presupuesto eliminado; su código no se reutilizará"); await refresh(); },
    onError: (error) => toast.error(error instanceof Error ? error.message : "No se pudo eliminar"),
  });
  const duplicate = useMutation({
    mutationFn: async (quote: QuoteRecord) => saveQuote({
      clientId: quote.clientId,
      clientName: quote.clientName,
      status: "borrador",
      notes: quote.notes,
      manualPrice: quote.manualPrice,
      discountPercent: quote.discountPercent,
      items: quote.items,
      calculation: recalculateQuote(quote, data.settings),
    }),
    onSuccess: async () => { toast.success("Presupuesto duplicado con un código nuevo"); await refresh(); },
    onError: (error) => toast.error(error instanceof Error ? error.message : "No se pudo duplicar"),
  });
  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from("quotes").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => { toast.success("Estado actualizado"); await refresh(); },
    onError: (error) => toast.error(error instanceof Error ? error.message : "No se pudo actualizar"),
  });

  return (
    <>
      <PageHeader eyebrow="Registro compartido" title="Historial de presupuestos" description="Los códigos son correlativos y no se reutilizan, incluso después de eliminar un registro." actions={<><Button variant="outline" onClick={() => exportQuotesCsv(filtered)} disabled={filtered.length === 0}><FileSpreadsheet /> CSV</Button><Button asChild><Link to="/nuevo"><Plus /> Nuevo</Link></Button></>} />
      <Panel>
        <div className="mb-5 grid gap-3 md:grid-cols-[minmax(0,1fr)_220px]">
          <div className="relative"><Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" /><Input className="pl-9" value={search.q ?? ""} onChange={(event) => navigate({ to: ".", search: (previous) => ({ ...previous, q: event.target.value || undefined }) })} placeholder="Buscar por código, cliente o producto…" /></div>
          <Select value={search.status ?? "todos"} onValueChange={(value) => navigate({ to: ".", search: (previous) => ({ ...previous, status: value === "todos" ? undefined : value }) })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="todos">Todos los estados</SelectItem>{["borrador", "presupuestado", "pedido", "entregado", "cancelado"].map((status) => <SelectItem key={status} value={status} className="capitalize">{status}</SelectItem>)}</SelectContent>
          </Select>
        </div>

        {filtered.length === 0 ? <EmptyState title={data.quotes.length === 0 ? "No hay presupuestos guardados" : "No hay resultados"} description={data.quotes.length === 0 ? "Creá un presupuesto para empezar a construir el historial." : "Probá con otra búsqueda o cambiá el filtro de estado."} action={data.quotes.length === 0 ? <Button asChild><Link to="/nuevo">Crear presupuesto</Link></Button> : undefined} /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-left text-sm">
              <thead><tr className="border-b text-xs text-muted-foreground"><th className="pb-3 font-medium">Código</th><th className="pb-3 font-medium">Cliente / productos</th><th className="pb-3 font-medium">Estado</th><th className="pb-3 text-right font-medium">Costo</th><th className="pb-3 text-right font-medium">Venta</th><th className="pb-3 text-right font-medium">Ganancia</th><th className="pb-3 text-right font-medium">Acciones</th></tr></thead>
              <tbody className="divide-y">
                {filtered.map((quote) => (
                  <tr key={quote.id}>
                    <td className="py-4"><p className="font-mono text-xs font-semibold">{quote.code}</p><p className="mt-1 text-xs text-muted-foreground">{new Date(quote.createdAt).toLocaleDateString("es-AR")}</p></td>
                    <td className="max-w-64 py-4 pr-4"><p className="truncate font-semibold">{quote.clientName}</p><p className="mt-1 truncate text-xs text-muted-foreground">{quote.items.map((item) => `${item.productName} x${item.quantity}`).join(" · ")}</p></td>
                    <td className="py-4 pr-4"><Select value={quote.status} onValueChange={(status) => updateStatus.mutate({ id: quote.id, status })}><SelectTrigger className="w-36 border-0 bg-transparent px-0 shadow-none"><SelectValue><StatusBadge status={quote.status} /></SelectValue></SelectTrigger><SelectContent>{["borrador", "presupuestado", "pedido", "entregado", "cancelado"].map((status) => <SelectItem key={status} value={status} className="capitalize">{status}</SelectItem>)}</SelectContent></Select></td>
                    <td className="py-4 text-right font-mono text-xs">{formatARS(quote.totalCost)}</td>
                    <td className="py-4 text-right font-mono text-xs font-semibold">{formatARS(quote.finalPrice)}</td>
                    <td className={`py-4 text-right font-mono text-xs ${quote.totalProfit < 0 ? "text-destructive" : "text-success"}`}>{formatARS(quote.totalProfit)}</td>
                    <td className="py-4"><div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon-sm" title="Descargar PDF" onClick={() => { void exportQuotePdf(quote); }}><Download /></Button>
                      <Button variant="ghost" size="icon-sm" title="Duplicar" onClick={() => duplicate.mutate(quote)} disabled={duplicate.isPending}><Copy /></Button>
                      <Button variant="ghost" size="icon-sm" title="Editar" asChild><Link to="/presupuestos/$id" params={{ id: quote.id }}><Pencil /></Link></Button>
                      <Button variant="ghost" size="icon-sm" title="Eliminar" onClick={() => { if (window.confirm(`¿Eliminar ${quote.code}? El código no volverá a usarse.`)) remove.mutate(quote.id); }}><Trash2 /></Button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-5 text-xs text-muted-foreground">Mostrando {filtered.length} de {data.quotes.length} presupuestos.</p>
      </Panel>
    </>
  );
}
