import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Download, Save } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { appDataQueryOptions } from "@/lib/data";
import { exportBackup } from "@/lib/export";
import type { MultiplierMatrix } from "@/lib/pricing";
import { ComponentsManager } from "@/components/managers";
import { PageHeader, Panel } from "@/components/fornova-ui";
import { DataError, DataNotFound } from "@/components/route-error";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/configuracion")({
  loader: ({ context }) => context.queryClient.ensureQueryData(appDataQueryOptions()),
  component: SettingsPage,
  errorComponent: DataError,
  notFoundComponent: DataNotFound,
  head: () => ({ meta: [
    { title: "Configuración — FORNOVA 3D" }, { name: "description", content: "Tarifa eléctrica, protecciones de precio, matriz de multiplicadores y componentes." },
    { property: "og:title", content: "Configuración — FORNOVA 3D" }, { property: "og:description", content: "Configuración general del sistema de costos FORNOVA." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
});

function SettingsPage() {
  const { data } = useSuspenseQuery(appDataQueryOptions());
  const queryClient = useQueryClient();
  const settings = data.settings;
  const [electricityRate, setElectricityRate] = useState(settings.electricityRate);
  const [minProfit, setMinProfit] = useState(settings.minProfit);
  const [minMultiplier, setMinMultiplier] = useState(settings.minMultiplier);
  const [minPrice, setMinPrice] = useState(settings.minPrice);
  const [maxDiscount, setMaxDiscount] = useState(settings.maxDiscount);
  const [commission, setCommission] = useState(settings.defaultCommissionPercent);
  const [tax, setTax] = useState(settings.defaultTaxPercent);
  const [waste, setWaste] = useState(settings.defaultWastePercent);
  const [matrix, setMatrix] = useState<MultiplierMatrix>(settings.multiplierMatrix);
  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("app_settings").update({
        electricity_rate: electricityRate, min_profit: minProfit, min_multiplier: minMultiplier, min_price: minPrice,
        max_discount: maxDiscount, default_commission_percent: commission, default_tax_percent: tax,
        default_waste_percent: waste, multiplier_matrix: matrix, updated_at: new Date().toISOString(),
      }).eq("id", 1);
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => { toast.success("Configuración guardada"); await queryClient.invalidateQueries({ queryKey: ["fornova-data"] }); },
    onError: (error) => toast.error(error instanceof Error ? error.message : "No se pudo guardar"),
  });
  const updateCell = (row: number, column: number, value: number) => setMatrix((current) => ({ ...current, values: current.values.map((cells, rowIndex) => rowIndex === row ? cells.map((cell, columnIndex) => columnIndex === column ? value : cell) : cells) }));
  return <>
    <PageHeader eyebrow="Reglas del negocio" title="Configuración general" description="Estos valores se aplican a los nuevos cálculos. Los totales ya guardados en el historial se conservan." actions={<Button variant="outline" onClick={() => exportBackup(data)}><Download /> Exportar respaldo JSON</Button>} />
    <div className="space-y-6">
      <Panel title="Electricidad y protecciones" description="La tarifa se expresa en ARS/kWh. El multiplicador mínimo y el precio mínimo protegen la recomendación." action={<Button size="sm" onClick={() => save.mutate()} disabled={save.isPending}><Save />{save.isPending ? "Guardando…" : "Guardar configuración"}</Button>}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[ ["Tarifa electricidad (ARS/kWh)", electricityRate, setElectricityRate], ["Ganancia mínima ($)", minProfit, setMinProfit], ["Multiplicador mínimo", minMultiplier, setMinMultiplier], ["Precio mínimo por producto ($)", minPrice, setMinPrice], ["Descuento máximo (%)", maxDiscount, setMaxDiscount], ["Comisión inicial (%)", commission, setCommission], ["Impuestos iniciales (%)", tax, setTax], ["Desperdicio inicial (%)", waste, setWaste] ].map(([label, value, setter]) => <div key={String(label)}><Label className="mb-1.5 text-xs">{String(label)}</Label><Input type="number" min="0" step="0.01" value={Number(value)} onChange={(event) => (setter as (value: number) => void)(Number(event.target.value))} /></div>)}
        </div>
      </Panel>
      <Panel title="Matriz de multiplicadores" description="Cada fila es el peso por pieza y cada columna la cantidad. Se usa el primer límite que alcanza al valor cargado." action={<Button size="sm" variant="outline" onClick={() => save.mutate()}><Save /> Guardar matriz</Button>}>
        <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-center text-sm"><thead><tr className="border-b"><th className="p-2 text-left text-xs font-medium">Peso ≤ / Cantidad ≤</th>{matrix.quantityTiers.map((tier) => <th key={tier} className="p-2 font-mono text-xs">{tier >= 100000 ? "Más" : tier}</th>)}</tr></thead><tbody className="divide-y">{matrix.weightTiers.map((tier, row) => <tr key={tier}><td className="p-2 text-left font-mono text-xs">{tier >= 100000 ? "Más de 1500 g" : `${tier} g`}</td>{matrix.quantityTiers.map((_, column) => <td key={column} className="p-2"><Input className="mx-auto h-8 w-20 text-center font-mono text-xs" type="number" min="0" step="0.1" value={matrix.values[row]?.[column] ?? 1} onChange={(event) => updateCell(row, column, Number(event.target.value))} /></td>)}</tr>)}</tbody></table></div>
        <p className="mt-4 text-xs text-muted-foreground">Los límites de peso y cantidad son editables en una próxima ampliación; los multiplicadores ya se pueden cambiar y guardar.</p>
      </Panel>
      <ComponentsManager components={data.components} />
    </div>
  </>;
}
