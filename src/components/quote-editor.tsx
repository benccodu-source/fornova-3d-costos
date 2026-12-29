import { useMemo, useState, type FormEvent } from "react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Copy, Download, Plus, Save, Trash2, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { appDataQueryOptions, saveQuote, type QuoteRecord } from "@/lib/data";
import { calculateQuote, formatARS, type QuoteItemInput, type WorkScope } from "@/lib/pricing";
import { exportQuotePdf } from "@/lib/export";
import { PageHeader, Panel } from "@/components/fornova-ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const numberValue = (value: string) => value === "" ? 0 : Number(value);

function NumberField({ label, value, onChange, step = "0.01", suffix, min = 0 }: { label: string; value: number; onChange: (value: number) => void; step?: string; suffix?: string; min?: number }) {
  return (
    <div>
      <Label className="mb-1.5 text-xs">{label}</Label>
      <div className="relative">
        <Input type="number" min={min} step={step} value={value} onChange={(event) => onChange(numberValue(event.target.value))} className={suffix ? "pr-12" : undefined} />
        {suffix ? <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted-foreground">{suffix}</span> : null}
      </div>
    </div>
  );
}

function TextField({ label, value, onChange, placeholder, required = false }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string; required?: boolean }) {
  return <div><Label className="mb-1.5 text-xs">{label}</Label><Input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} required={required} /></div>;
}

function ScopeSelect({ value, onChange }: { value: WorkScope; onChange: (value: WorkScope) => void }) {
  return (
    <Select value={value} onValueChange={(next) => onChange(next as WorkScope)}>
      <SelectTrigger><SelectValue /></SelectTrigger>
      <SelectContent><SelectItem value="unit">Por unidad</SelectItem><SelectItem value="order">Por pedido</SelectItem></SelectContent>
    </Select>
  );
}

export function QuoteEditor({ quote }: { quote?: QuoteRecord }) {
  const { data } = useSuspenseQuery(appDataQueryOptions());
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [clientId, setClientId] = useState(quote?.clientId ?? "manual");
  const [clientName, setClientName] = useState(quote?.clientName ?? "");
  const [status, setStatus] = useState(quote?.status ?? "presupuestado");
  const [notes, setNotes] = useState(quote?.notes ?? "");
  const [manualPrice, setManualPrice] = useState(quote?.manualPrice?.toString() ?? "");
  const [discountPercent, setDiscountPercent] = useState(quote?.discountPercent ?? 0);

  const createItem = (): QuoteItemInput => {
    const filament = data.filaments.find((item) => item.active);
    return {
      productName: "",
      quantity: 1,
      unitWeightGrams: 0,
      printHoursPerUnit: 0,
      machine: data.machines.find((machine) => machine.active) ?? null,
      filaments: [{
        filamentId: filament?.id ?? null,
        filamentName: filament ? `${filament.material} ${filament.variant}`.trim() : "",
        percentage: 100,
        wastePercent: data.settings.defaultWastePercent,
        pricePerKg: filament?.pricePerKg ?? 0,
      }],
      components: [],
      laborScope: "unit",
      laborPreparation: 0,
      laborModeling: 0,
      laborFinishing: 0,
      laborPackaging: 0,
      packagingCost: 0,
      packagingScope: "unit",
      orderExtraCost: 0,
      commissionPercent: data.settings.defaultCommissionPercent,
      taxPercent: data.settings.defaultTaxPercent,
    };
  };

  const [items, setItems] = useState<QuoteItemInput[]>(quote?.items.length ? quote.items : [createItem()]);
  const calculation = useMemo(
    () => calculateQuote(items, data.settings, manualPrice === "" ? null : Number(manualPrice), discountPercent),
    [items, data.settings, manualPrice, discountPercent],
  );

  const updateItem = (index: number, updater: (item: QuoteItemInput) => QuoteItemInput) => {
    setItems((current) => current.map((item, itemIndex) => itemIndex === index ? updater(item) : item));
  };

  const save = useMutation({
    mutationFn: saveQuote,
    onSuccess: async (id) => {
      toast.success(quote ? "Presupuesto actualizado" : "Presupuesto guardado");
      await queryClient.invalidateQueries({ queryKey: ["fornova-data"] });
      await navigate({ to: "/presupuestos/$id", params: { id } });
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "No se pudo guardar"),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!clientName.trim()) { toast.error("Ingresá el nombre del cliente."); return; }
    if (items.some((item) => !item.productName.trim())) { toast.error("Cada producto necesita un nombre."); return; }
    if (items.some((item) => Math.abs(item.filaments.reduce((sum, filament) => sum + filament.percentage, 0) - 100) > 0.01)) {
      toast.error("Los filamentos de cada producto deben sumar 100%."); return;
    }
    save.mutate({
      ...(quote ? { quoteId: quote.id } : {}),
      clientId: clientId === "manual" ? null : clientId,
      clientName: clientName.trim(),
      status,
      notes,
      manualPrice: manualPrice === "" ? null : Number(manualPrice),
      discountPercent,
      items,
      calculation,
    });
  };

  return (
    <form onSubmit={submit}>
      <PageHeader
        eyebrow={quote ? quote.code : "Nuevo presupuesto"}
        title={quote ? "Editar presupuesto" : "Calculadora de costos y precios"}
        description="El nombre del cliente y el nombre de cada producto se cargan por separado. Todos los importes están en pesos argentinos."
        actions={quote ? <Button type="button" variant="outline" onClick={() => { void exportQuotePdf(quote); }}><Download /> PDF</Button> : null}
      />

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <Panel title="1. Cliente y estado" description="Podés vincular un cliente existente o cargar un nombre sin crear una ficha.">
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <Label className="mb-1.5 text-xs">Cliente guardado</Label>
                <Select value={clientId} onValueChange={(value) => {
                  setClientId(value);
                  const client = data.clients.find((item) => item.id === value);
                  if (client) setClientName(client.name);
                }}>
                  <SelectTrigger><SelectValue placeholder="Carga manual" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="manual">Carga manual / sin ficha</SelectItem>
                    {data.clients.map((client) => <SelectItem key={client.id} value={client.id}>{client.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <TextField label="Nombre del cliente" value={clientName} onChange={setClientName} placeholder="Ej.: Martina Pérez" required />
              <div>
                <Label className="mb-1.5 text-xs">Estado</Label>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["borrador", "presupuestado", "pedido", "entregado", "cancelado"].map((value) => <SelectItem key={value} value={value} className="capitalize">{value}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </Panel>

          {items.map((item, index) => {
            const itemCalculation = calculation.items[index];
            const percentage = item.filaments.reduce((sum, filament) => sum + filament.percentage, 0);
            return (
              <Panel
                key={item.id ?? `new-${index}`}
                title={`2.${index + 1} Producto / trabajo`}
                description="Peso y tiempo se cargan por unidad; la cantidad escala los costos variables."
                action={<div className="flex gap-1">
                  {items.length > 1 ? <Button type="button" variant="ghost" size="icon-sm" onClick={() => setItems((current) => { const { id: _id, ...copy } = current[index]!; return [...current, { ...copy, productName: `${copy.productName} copia` }]; })}><Copy /></Button> : null}
                  {items.length > 1 ? <Button type="button" variant="ghost" size="icon-sm" onClick={() => setItems((current) => current.filter((_, itemIndex) => itemIndex !== index))}><Trash2 /></Button> : null}
                </div>}
              >
                <div className="grid gap-4 md:grid-cols-4">
                  <div className="md:col-span-2"><TextField label="Nombre del producto / trabajo" value={item.productName} onChange={(value) => updateItem(index, (current) => ({ ...current, productName: value }))} placeholder="Ej.: Llavero personalizado" required /></div>
                  <NumberField label="Cantidad" value={item.quantity} onChange={(value) => updateItem(index, (current) => ({ ...current, quantity: Math.max(1, Math.floor(value)) }))} step="1" min={1} />
                  <NumberField label="Peso por unidad" value={item.unitWeightGrams} onChange={(value) => updateItem(index, (current) => ({ ...current, unitWeightGrams: value }))} suffix="g" />
                  <NumberField label="Impresión por unidad" value={item.printHoursPerUnit} onChange={(value) => updateItem(index, (current) => ({ ...current, printHoursPerUnit: value }))} suffix="h" />
                  <div className="md:col-span-2">
                    <Label className="mb-1.5 text-xs">Máquina</Label>
                    <Select value={item.machine?.id ?? "none"} onValueChange={(value) => updateItem(index, (current) => ({ ...current, machine: value === "none" ? null : data.machines.find((machine) => machine.id === value) ?? null }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent><SelectItem value="none">Sin máquina / no computar</SelectItem>{data.machines.map((machine) => <SelectItem key={machine.id} value={machine.id}>{machine.name} · {machine.watts} W</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <NumberField label="Multiplicador aplicado" value={itemCalculation?.multiplier ?? 0} onChange={() => undefined} />
                </div>

                <div className="mt-6 rounded-xl border bg-muted/40 p-4">
                  <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div><h3 className="text-sm font-bold">Filamentos del producto</h3><p className={`mt-1 text-xs ${Math.abs(percentage - 100) > 0.01 ? "text-destructive" : "text-muted-foreground"}`}>Participación total: {percentage}% · debe sumar 100%</p></div>
                    <Button type="button" variant="outline" size="sm" onClick={() => updateItem(index, (current) => {
                      const filament = data.filaments.find((entry) => entry.active);
                      return { ...current, filaments: [...current.filaments, { filamentId: filament?.id ?? null, filamentName: filament ? `${filament.material} ${filament.variant}`.trim() : "", percentage: 0, wastePercent: data.settings.defaultWastePercent, pricePerKg: filament?.pricePerKg ?? 0 }] };
                    })}><Plus /> Agregar filamento</Button>
                  </div>
                  <div className="space-y-3">
                    {item.filaments.map((filament, filamentIndex) => (
                      <div key={filament.id ?? `filament-${filamentIndex}`} className="grid gap-3 rounded-lg bg-card p-3 md:grid-cols-[minmax(0,1.5fr)_100px_120px_140px_auto] md:items-end">
                        <div>
                          <Label className="mb-1.5 text-xs">Material</Label>
                          <Select value={filament.filamentId ?? "none"} onValueChange={(value) => {
                            const selected = data.filaments.find((entry) => entry.id === value);
                            updateItem(index, (current) => ({ ...current, filaments: current.filaments.map((entry, entryIndex) => entryIndex === filamentIndex ? { ...entry, filamentId: value === "none" ? null : value, filamentName: selected ? `${selected.material} ${selected.variant}`.trim() : entry.filamentName, pricePerKg: selected?.pricePerKg ?? entry.pricePerKg } : entry) }));
                          }}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent><SelectItem value="none">Material eliminado / manual</SelectItem>{data.filaments.map((entry) => <SelectItem key={entry.id} value={entry.id}>{entry.material} {entry.variant} · {formatARS(entry.pricePerKg)}/kg</SelectItem>)}</SelectContent>
                          </Select>
                        </div>
                        <NumberField label="%" value={filament.percentage} onChange={(value) => updateItem(index, (current) => ({ ...current, filaments: current.filaments.map((entry, entryIndex) => entryIndex === filamentIndex ? { ...entry, percentage: value } : entry) }))} />
                        <NumberField label="Desperdicio" value={filament.wastePercent} onChange={(value) => updateItem(index, (current) => ({ ...current, filaments: current.filaments.map((entry, entryIndex) => entryIndex === filamentIndex ? { ...entry, wastePercent: value } : entry) }))} suffix="%" />
                        <div><Label className="mb-1.5 text-xs">Precio usado</Label><div className="flex h-9 items-center rounded-md bg-secondary px-3 font-mono text-xs">{formatARS(filament.pricePerKg)}/kg</div></div>
                        <Button type="button" variant="ghost" size="icon" disabled={item.filaments.length === 1} onClick={() => updateItem(index, (current) => ({ ...current, filaments: current.filaments.filter((_, entryIndex) => entryIndex !== filamentIndex) }))}><Trash2 /></Button>
                      </div>
                    ))}
                  </div>
                  <p className="mt-3 text-xs text-muted-foreground">El desperdicio se aplica una sola vez a los gramos de cada material, no al total ya incrementado.</p>
                </div>

                <div className="mt-6 grid gap-6 lg:grid-cols-2">
                  <div className="rounded-xl border p-4">
                    <div className="mb-4 flex items-center justify-between gap-2"><div><h3 className="text-sm font-bold">Mano de obra fija</h3><p className="mt-1 text-xs text-muted-foreground">Sin horas humanas obligatorias</p></div><div className="w-32"><ScopeSelect value={item.laborScope} onChange={(value) => updateItem(index, (current) => ({ ...current, laborScope: value }))} /></div></div>
                    <div className="grid grid-cols-2 gap-3">
                      <NumberField label="Preparación" value={item.laborPreparation} onChange={(value) => updateItem(index, (current) => ({ ...current, laborPreparation: value }))} suffix="$" />
                      <NumberField label="Modelado" value={item.laborModeling} onChange={(value) => updateItem(index, (current) => ({ ...current, laborModeling: value }))} suffix="$" />
                      <NumberField label="Terminación" value={item.laborFinishing} onChange={(value) => updateItem(index, (current) => ({ ...current, laborFinishing: value }))} suffix="$" />
                      <NumberField label="Embalaje (trabajo)" value={item.laborPackaging} onChange={(value) => updateItem(index, (current) => ({ ...current, laborPackaging: value }))} suffix="$" />
                    </div>
                  </div>
                  <div className="rounded-xl border p-4">
                    <h3 className="text-sm font-bold">Embalaje y otros costos</h3>
                    <div className="mt-4 grid grid-cols-2 gap-3">
                      <NumberField label="Embalaje material" value={item.packagingCost} onChange={(value) => updateItem(index, (current) => ({ ...current, packagingCost: value }))} suffix="$" />
                      <div><Label className="mb-1.5 text-xs">Alcance embalaje</Label><ScopeSelect value={item.packagingScope} onChange={(value) => updateItem(index, (current) => ({ ...current, packagingScope: value }))} /></div>
                      <NumberField label="Extra por pedido" value={item.orderExtraCost} onChange={(value) => updateItem(index, (current) => ({ ...current, orderExtraCost: value }))} suffix="$" />
                      <NumberField label="Comisión sobre venta" value={item.commissionPercent} onChange={(value) => updateItem(index, (current) => ({ ...current, commissionPercent: value }))} suffix="%" />
                      <NumberField label="Impuestos / gastos" value={item.taxPercent} onChange={(value) => updateItem(index, (current) => ({ ...current, taxPercent: value }))} suffix="%" />
                    </div>
                  </div>
                </div>

                <div className="mt-6 rounded-xl border bg-muted/40 p-4">
                  <div className="mb-4 flex items-center justify-between gap-2"><div><h3 className="text-sm font-bold">Adicionales por pieza</h3><p className="mt-1 text-xs text-muted-foreground">Argollitas, imanes, cadenas, tornillos y otros componentes</p></div><Button type="button" variant="outline" size="sm" onClick={() => updateItem(index, (current) => {
                    const component = data.components.find((entry) => entry.active);
                    return { ...current, components: [...current.components, { componentId: component?.id ?? null, componentName: component?.name ?? "", quantityPerUnit: 1, unitCost: component?.unitCost ?? 0 }] };
                  })}><Plus /> Agregar</Button></div>
                  {item.components.length === 0 ? <p className="text-sm text-muted-foreground">Sin adicionales en este producto.</p> : (
                    <div className="space-y-3">{item.components.map((component, componentIndex) => (
                      <div key={component.id ?? `component-${componentIndex}`} className="grid gap-3 md:grid-cols-[minmax(0,1fr)_130px_140px_auto] md:items-end">
                        <div><Label className="mb-1.5 text-xs">Componente</Label><Select value={component.componentId ?? "none"} onValueChange={(value) => {
                          const selected = data.components.find((entry) => entry.id === value);
                          updateItem(index, (current) => ({ ...current, components: current.components.map((entry, entryIndex) => entryIndex === componentIndex ? { ...entry, componentId: value === "none" ? null : value, componentName: selected?.name ?? entry.componentName, unitCost: selected?.unitCost ?? entry.unitCost } : entry) }));
                        }}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">Componente manual</SelectItem>{data.components.map((entry) => <SelectItem key={entry.id} value={entry.id}>{entry.name} · {formatARS(entry.unitCost)}</SelectItem>)}</SelectContent></Select></div>
                        <NumberField label="Cant. / unidad" value={component.quantityPerUnit} onChange={(value) => updateItem(index, (current) => ({ ...current, components: current.components.map((entry, entryIndex) => entryIndex === componentIndex ? { ...entry, quantityPerUnit: value } : entry) }))} />
                        <NumberField label="Costo unitario" value={component.unitCost} onChange={(value) => updateItem(index, (current) => ({ ...current, components: current.components.map((entry, entryIndex) => entryIndex === componentIndex ? { ...entry, unitCost: value } : entry) }))} suffix="$" />
                        <Button type="button" variant="ghost" size="icon" onClick={() => updateItem(index, (current) => ({ ...current, components: current.components.filter((_, entryIndex) => entryIndex !== componentIndex) }))}><Trash2 /></Button>
                      </div>
                    ))}</div>
                  )}
                </div>

                {itemCalculation ? <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[["Materiales", itemCalculation.materialCost], ["Electricidad", itemCalculation.electricityCost], ["Amortización", itemCalculation.amortizationCost], ["Mantenimiento", itemCalculation.maintenanceCost], ["Mano de obra", itemCalculation.laborCost], ["Adicionales", itemCalculation.componentsCost], ["Embalaje", itemCalculation.packagingCost], ["Costo del producto", itemCalculation.costTotal]].map(([label, value], costIndex) => (
                    <div key={String(label)} className={`rounded-lg p-3 ${costIndex === 7 ? "bg-primary text-primary-foreground" : "bg-secondary"}`}><p className={`text-[11px] ${costIndex === 7 ? "text-primary-foreground/70" : "text-muted-foreground"}`}>{label}</p><p className="mt-1 font-mono text-sm font-semibold">{formatARS(Number(value))}</p></div>
                  ))}
                </div> : null}
              </Panel>
            );
          })}

          <Button type="button" variant="outline" className="w-full border-dashed py-6" onClick={() => setItems((current) => [...current, createItem()])}><Plus /> Agregar otro producto al presupuesto</Button>

          <Panel title="Notas del presupuesto" description="Condiciones, tiempos de entrega u observaciones para el cliente.">
            <Textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Ej.: Entrega estimada en 7 días hábiles." rows={3} />
          </Panel>
        </div>

        <aside className="surface-card rounded-2xl xl:sticky xl:top-6">
          <div className="border-b p-5"><p className="label-caps">Resumen en vivo</p><p className="mt-2 font-mono text-3xl font-semibold">{formatARS(calculation.finalPrice)}</p><p className="mt-1 text-xs text-muted-foreground">Precio final de venta</p></div>
          <div className="space-y-3 p-5 text-sm">
            <div className="flex justify-between gap-3"><span className="text-muted-foreground">Costo total</span><span className="font-mono">{formatARS(calculation.totalCost)}</span></div>
            <div className="flex justify-between gap-3"><span className="text-muted-foreground">Recomendado sin descuento</span><span className="font-mono">{formatARS(calculation.recommendedPrice)}</span></div>
            <div className="flex justify-between gap-3"><span className="text-muted-foreground">Comisiones sobre venta</span><span className="font-mono">−{formatARS(calculation.commissionAmount)}</span></div>
            <div className="flex justify-between gap-3"><span className="text-muted-foreground">Impuestos / gastos</span><span className="font-mono">−{formatARS(calculation.taxAmount)}</span></div>
            <div className="my-3 border-t" />
            <div className="flex justify-between gap-3"><span className="font-semibold">Ganancia</span><span className={`font-mono font-semibold ${calculation.profit < 0 ? "text-destructive" : "text-success"}`}>{formatARS(calculation.profit)}</span></div>
            <div className="flex justify-between gap-3"><span className="text-muted-foreground">Margen sobre venta</span><span className="font-mono">{calculation.margin.toFixed(1)}%</span></div>
          </div>
          <div className="space-y-4 border-t p-5">
            <NumberField label={`Descuento (máx. ${data.settings.maxDiscount}%)`} value={discountPercent} onChange={setDiscountPercent} suffix="%" />
            <div>
              <Label className="mb-1.5 text-xs">Precio manual total (opcional)</Label>
              <Input type="number" min="0" step="0.01" value={manualPrice} onChange={(event) => setManualPrice(event.target.value)} placeholder="Vacío = usar recomendado" />
              {manualPrice !== "" ? <Button type="button" variant="link" size="sm" className="mt-1 h-auto px-0" onClick={() => setManualPrice("")}>Volver al precio recomendado</Button> : null}
            </div>
            {calculation.warnings.length > 0 ? <div className="rounded-xl bg-warning/15 p-3 text-xs leading-5 text-warning-foreground"><TriangleAlert className="mb-2 size-4" />{calculation.warnings.map((warning) => <p key={warning}>• {warning}</p>)}</div> : null}
            {calculation.items.flatMap((item) => item.warnings).map((warning) => <p key={warning} className="text-xs text-destructive">• {warning}</p>)}
            <Button type="submit" className="w-full" size="lg" disabled={save.isPending}><Save />{save.isPending ? "Guardando…" : quote ? "Guardar cambios" : "Guardar presupuesto"}</Button>
            <p className="text-center text-[11px] leading-4 text-muted-foreground">Al guardar se asigna o conserva un código correlativo que no se reutiliza.</p>
          </div>
        </aside>
      </div>
    </form>
  );
}
