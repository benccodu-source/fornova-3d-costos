import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { ClientRecord, ComponentRecord, FilamentRecord, MachineRecord } from "@/lib/data";
import { formatARS, type MaintenanceMode } from "@/lib/pricing";
import { EmptyState, Panel } from "@/components/fornova-ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

function useRefresh() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ["fornova-data"] });
}

function Field({ label, value, onChange, type = "text", placeholder }: { label: string; value: string | number; onChange: (value: string) => void; type?: string; placeholder?: string }) {
  return <div><Label className="mb-1.5 text-xs">{label}</Label><Input type={type} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} /></div>;
}

function errorMessage(error: unknown) { return error instanceof Error ? error.message : "No se pudo completar la operación"; }

export function ClientsManager({ clients }: { clients: ClientRecord[] }) {
  const refresh = useRefresh();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ClientRecord | null>(null);
  const remove = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("clients").delete().eq("id", id); if (error) throw new Error(error.message); },
    onSuccess: async () => { toast.success("Cliente eliminado"); await refresh(); },
    onError: (error) => toast.error(errorMessage(error)),
  });
  return (
    <Panel title="Clientes" description="Las fichas se pueden vincular a presupuestos sin mezclar el nombre del cliente con el producto." action={<Button size="sm" onClick={() => { setEditing(null); setOpen(true); }}><Plus /> Nuevo cliente</Button>}>
      {clients.length === 0 ? <EmptyState title="No hay clientes cargados" description="Creá una ficha para reutilizar sus datos en futuros presupuestos." action={<Button onClick={() => { setEditing(null); setOpen(true); }}><Plus /> Nuevo cliente</Button>} /> : (
        <div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead><tr className="border-b text-xs text-muted-foreground"><th className="pb-3 font-medium">Nombre</th><th className="pb-3 font-medium">Contacto</th><th className="pb-3 font-medium">Notas</th><th className="pb-3 text-right font-medium">Acciones</th></tr></thead><tbody className="divide-y">{clients.map((client) => <tr key={client.id}><td className="py-4 font-semibold">{client.name}</td><td className="py-4 text-xs text-muted-foreground"><p>{client.email || "Sin email"}</p><p className="mt-1">{client.phone || "Sin teléfono"}</p></td><td className="max-w-64 py-4 text-xs text-muted-foreground"><p className="truncate">{client.notes || "—"}</p></td><td className="py-4"><div className="flex justify-end gap-1"><Button variant="ghost" size="icon-sm" onClick={() => { setEditing(client); setOpen(true); }}><Pencil /></Button><Button variant="ghost" size="icon-sm" onClick={() => { if (window.confirm(`¿Eliminar a ${client.name}? Los presupuestos conservarán el nombre.`)) remove.mutate(client.id); }}><Trash2 /></Button></div></td></tr>)}</tbody></table></div>
      )}
      <Dialog open={open} onOpenChange={setOpen}><DialogContent><DialogHeader><DialogTitle>{editing ? "Editar cliente" : "Nuevo cliente"}</DialogTitle><DialogDescription>Los datos quedan disponibles para todas las personas que usan FORNOVA.</DialogDescription></DialogHeader><ClientForm key={editing?.id ?? "new"} client={editing} onSaved={async () => { setOpen(false); await refresh(); }} /></DialogContent></Dialog>
    </Panel>
  );
}

function ClientForm({ client, onSaved }: { client: ClientRecord | null; onSaved: () => Promise<void> }) {
  const [name, setName] = useState(client?.name ?? "");
  const [email, setEmail] = useState(client?.email ?? "");
  const [phone, setPhone] = useState(client?.phone ?? "");
  const [notes, setNotes] = useState(client?.notes ?? "");
  const save = useMutation({
    mutationFn: async () => {
      const values = { name: name.trim(), email: email.trim(), phone: phone.trim(), notes: notes.trim() };
      const query = client ? supabase.from("clients").update(values).eq("id", client.id) : supabase.from("clients").insert(values);
      const { error } = await query; if (error) throw new Error(error.message);
    },
    onSuccess: async () => { toast.success("Cliente guardado"); await onSaved(); },
    onError: (error) => toast.error(errorMessage(error)),
  });
  return <form onSubmit={(event) => { event.preventDefault(); if (name.trim()) save.mutate(); }} className="space-y-4"><Field label="Nombre" value={name} onChange={setName} placeholder="Nombre y apellido o empresa" /><div className="grid gap-4 sm:grid-cols-2"><Field label="Email" value={email} onChange={setEmail} type="email" /><Field label="Teléfono" value={phone} onChange={setPhone} /></div><Field label="Notas" value={notes} onChange={setNotes} placeholder="Datos útiles para el trabajo" /><DialogFooter><Button type="submit" disabled={save.isPending || !name.trim()}><Save />{save.isPending ? "Guardando…" : "Guardar"}</Button></DialogFooter></form>;
}

export function FilamentsManager({ filaments }: { filaments: FilamentRecord[] }) {
  const refresh = useRefresh();
  const [open, setOpen] = useState(false);
  const remove = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("filaments").delete().eq("id", id); if (error) throw new Error(error.message); },
    onSuccess: async () => { toast.success("Filamento eliminado"); await refresh(); },
    onError: (error) => toast.error(errorMessage(error)),
  });
  return (
    <Panel title="Catálogo e inventario" description="Precios y stock inician en cero para que cargues tus valores reales. El catálogo de materiales ya está disponible." action={<Button size="sm" onClick={() => setOpen(true)}><Plus /> Nuevo filamento</Button>}>
      <div className="overflow-x-auto"><table className="w-full min-w-[1120px] text-left text-sm"><thead><tr className="border-b text-xs text-muted-foreground"><th className="pb-3 font-medium">Material</th><th className="pb-3 font-medium">Marca / color</th><th className="pb-3 font-medium">Proveedor</th><th className="pb-3 text-right font-medium">Precio / kg</th><th className="pb-3 text-right font-medium">Stock (g)</th><th className="pb-3 font-medium">Estado</th><th className="pb-3 text-right font-medium">Acciones</th></tr></thead><tbody className="divide-y">{filaments.map((filament) => <FilamentRow key={`${filament.id}-${filament.pricePerKg}-${filament.stockGrams}-${filament.supplier}`} filament={filament} onDelete={() => { if (window.confirm(`¿Eliminar ${filament.material} ${filament.variant}?`)) remove.mutate(filament.id); }} />)}</tbody></table></div>
      <Dialog open={open} onOpenChange={setOpen}><DialogContent><DialogHeader><DialogTitle>Nuevo filamento</DialogTitle><DialogDescription>Cargá el material y sus valores reales de compra e inventario.</DialogDescription></DialogHeader><FilamentForm onSaved={async () => { setOpen(false); await refresh(); }} /></DialogContent></Dialog>
    </Panel>
  );
}

function FilamentRow({ filament, onDelete }: { filament: FilamentRecord; onDelete: () => void }) {
  const refresh = useRefresh();
  const [brand, setBrand] = useState(filament.brand);
  const [color, setColor] = useState(filament.color);
  const [supplier, setSupplier] = useState(filament.supplier);
  const [price, setPrice] = useState(filament.pricePerKg);
  const [stock, setStock] = useState(filament.stockGrams);
  const [active, setActive] = useState(filament.active);
  const save = useMutation({
    mutationFn: async () => { const { error } = await supabase.from("filaments").update({ brand, color, supplier, price_per_kg: price, stock_grams: stock, active }).eq("id", filament.id); if (error) throw new Error(error.message); },
    onSuccess: async () => { toast.success(`${filament.material} actualizado`); await refresh(); },
    onError: (error) => toast.error(errorMessage(error)),
  });
  return <tr className={!active ? "opacity-55" : undefined}><td className="py-3 pr-4"><p className="font-semibold">{filament.material}</p><p className="text-xs text-muted-foreground">{filament.variant}</p></td><td className="py-3 pr-3"><div className="flex gap-2"><Input className="h-8 w-24 text-xs" value={brand} onChange={(event) => setBrand(event.target.value)} placeholder="Marca" /><Input className="h-8 w-24 text-xs" value={color} onChange={(event) => setColor(event.target.value)} placeholder="Color" /></div></td><td className="py-3 pr-3"><Input className="h-8 w-32 text-xs" value={supplier} onChange={(event) => setSupplier(event.target.value)} placeholder="Proveedor" /></td><td className="py-3 pr-3"><Input className="h-8 w-32 text-right font-mono text-xs" type="number" min="0" value={price} onChange={(event) => setPrice(Number(event.target.value))} /></td><td className="py-3 pr-3"><Input className={`h-8 w-28 text-right font-mono text-xs ${stock < 500 ? "text-warning" : ""}`} type="number" min="0" value={stock} onChange={(event) => setStock(Number(event.target.value))} /></td><td className="py-3 pr-3"><Button variant="ghost" size="sm" onClick={() => setActive(!active)}>{active ? "Activo" : "Inactivo"}</Button></td><td className="py-3"><div className="flex justify-end gap-1"><Button variant="ghost" size="icon-sm" onClick={() => save.mutate()} disabled={save.isPending}><Save /></Button><Button variant="ghost" size="icon-sm" onClick={onDelete}><Trash2 /></Button></div></td></tr>;
}

function FilamentForm({ onSaved }: { onSaved: () => Promise<void> }) {
  const [material, setMaterial] = useState("PLA");
  const [variant, setVariant] = useState("Estándar");
  const [price, setPrice] = useState(0);
  const [stock, setStock] = useState(0);
  const [supplier, setSupplier] = useState("");
  const save = useMutation({
    mutationFn: async () => { const { error } = await supabase.from("filaments").insert({ material: material.trim(), variant: variant.trim(), price_per_kg: price, stock_grams: stock, supplier }); if (error) throw new Error(error.message); },
    onSuccess: async () => { toast.success("Filamento creado"); await onSaved(); },
    onError: (error) => toast.error(errorMessage(error)),
  });
  return <form onSubmit={(event) => { event.preventDefault(); save.mutate(); }} className="space-y-4"><div className="grid gap-4 sm:grid-cols-2"><Field label="Material" value={material} onChange={setMaterial} /><Field label="Variante" value={variant} onChange={setVariant} /><Field label="Precio por kg" value={price} onChange={(value) => setPrice(Number(value))} type="number" /><Field label="Stock en gramos" value={stock} onChange={(value) => setStock(Number(value))} type="number" /></div><Field label="Proveedor" value={supplier} onChange={setSupplier} /><DialogFooter><Button type="submit" disabled={save.isPending || !material.trim()}><Save /> Guardar</Button></DialogFooter></form>;
}

const emptyMachine = (): Omit<MachineRecord, "id"> => ({
  name: "", model: "", voltage: 220, watts: 100, purchasePrice: 0, shippingCost: 0, taxes: 0, accessoriesCost: 0, upgradesCost: 0,
  residualValue: 0, usefulLifeHours: 2000, accumulatedHours: 0, maintenanceMode: "percentage", maintenancePercent: 10,
  maintenanceFixedPerHour: 0, extraordinaryMaintenancePerHour: 0, active: true,
});

export function MachinesManager({ machines }: { machines: MachineRecord[] }) {
  const refresh = useRefresh();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<MachineRecord | null>(null);
  const remove = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("machines").delete().eq("id", id); if (error) throw new Error(error.message); },
    onSuccess: async () => { toast.success("Máquina eliminada"); await refresh(); },
    onError: (error) => toast.error(errorMessage(error)),
  });
  return <><div className="mb-5 flex justify-end"><Button onClick={() => { setEditing(null); setOpen(true); }}><Plus /> Nueva máquina</Button></div>{machines.length === 0 ? <EmptyState title="No hay máquinas configuradas" description="Agregá tus impresoras para calcular electricidad, amortización y mantenimiento." action={<Button onClick={() => { setEditing(null); setOpen(true); }}><Plus /> Nueva máquina</Button>} /> : <div className="grid gap-5 lg:grid-cols-2">{machines.map((machine) => {
    const investment = machine.purchasePrice + machine.shippingCost + machine.taxes + machine.accessoriesCost + machine.upgradesCost;
    const hourly = Math.max(0, investment - machine.residualValue) / Math.max(1, machine.usefulLifeHours);
    return <Panel key={machine.id} title={machine.name} description={machine.model || "Impresora 3D"} action={<div className="flex gap-1"><Button variant="ghost" size="icon-sm" onClick={() => { setEditing(machine); setOpen(true); }}><Pencil /></Button><Button variant="ghost" size="icon-sm" onClick={() => { if (window.confirm(`¿Eliminar ${machine.name}?`)) remove.mutate(machine.id); }}><Trash2 /></Button></div>}><div className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-3"><div><p className="label-caps">Consumo</p><p className="mt-2 font-mono font-semibold">{machine.watts} W</p><p className="text-xs text-muted-foreground">{machine.voltage} V · tensión inicial</p></div><div><p className="label-caps">Amortización</p><p className="mt-2 font-mono font-semibold">{formatARS(hourly)}/h</p><p className="text-xs text-muted-foreground">{machine.usefulLifeHours} h útiles</p></div><div><p className="label-caps">Acumuladas</p><p className="mt-2 font-mono font-semibold">{machine.accumulatedHours} h</p><p className="text-xs text-muted-foreground">{machine.active ? "Máquina activa" : "Inactiva"}</p></div></div><div className="mt-4 rounded-xl bg-secondary p-3 text-xs text-muted-foreground">Mantenimiento: {machine.maintenanceMode === "percentage" ? `${machine.maintenancePercent}% de la amortización` : `${formatARS(machine.maintenanceFixedPerHour)}/h fijo`} + {formatARS(machine.extraordinaryMaintenancePerHour)}/h extraordinario. No se suman ambas reservas ordinarias.</div></Panel>;
  })}</div>}<Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto"><DialogHeader><DialogTitle>{editing ? "Editar máquina" : "Nueva máquina"}</DialogTitle><DialogDescription>La tensión inicial es 220 V. El consumo promedio en W se puede reemplazar por el valor medido.</DialogDescription></DialogHeader><MachineForm key={editing?.id ?? "new"} machine={editing} onSaved={async () => { setOpen(false); await refresh(); }} /></DialogContent></Dialog></>;
}

function MachineForm({ machine, onSaved }: { machine: MachineRecord | null; onSaved: () => Promise<void> }) {
  const [form, setForm] = useState<Omit<MachineRecord, "id">>(machine ? {
    name: machine.name, model: machine.model, voltage: machine.voltage, watts: machine.watts, purchasePrice: machine.purchasePrice,
    shippingCost: machine.shippingCost, taxes: machine.taxes, accessoriesCost: machine.accessoriesCost, upgradesCost: machine.upgradesCost,
    residualValue: machine.residualValue, usefulLifeHours: machine.usefulLifeHours, accumulatedHours: machine.accumulatedHours,
    maintenanceMode: machine.maintenanceMode, maintenancePercent: machine.maintenancePercent, maintenanceFixedPerHour: machine.maintenanceFixedPerHour,
    extraordinaryMaintenancePerHour: machine.extraordinaryMaintenancePerHour, active: machine.active,
  } : emptyMachine());
  const set = <K extends keyof Omit<MachineRecord, "id">>(key: K, value: Omit<MachineRecord, "id">[K]) => setForm((current) => ({ ...current, [key]: value }));
  const save = useMutation({
    mutationFn: async () => {
      const values = { name: form.name.trim(), model: form.model, voltage: form.voltage, watts: form.watts, purchase_price: form.purchasePrice, shipping_cost: form.shippingCost, taxes: form.taxes, accessories_cost: form.accessoriesCost, upgrades_cost: form.upgradesCost, residual_value: form.residualValue, useful_life_hours: form.usefulLifeHours, accumulated_hours: form.accumulatedHours, maintenance_mode: form.maintenanceMode, maintenance_percent: form.maintenancePercent, maintenance_fixed_per_hour: form.maintenanceFixedPerHour, extraordinary_maintenance_per_hour: form.extraordinaryMaintenancePerHour, active: form.active };
      const query = machine ? supabase.from("machines").update(values).eq("id", machine.id) : supabase.from("machines").insert(values);
      const { error } = await query; if (error) throw new Error(error.message);
    },
    onSuccess: async () => { toast.success("Máquina guardada"); await onSaved(); },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const numeric = (label: string, key: keyof Omit<MachineRecord, "id">) => <Field label={label} value={String(form[key])} onChange={(value) => set(key, Number(value) as never)} type="number" />;
  return <form onSubmit={(event) => { event.preventDefault(); if (form.name.trim()) save.mutate(); }} className="space-y-5"><div className="grid gap-4 sm:grid-cols-2"><Field label="Nombre" value={form.name} onChange={(value) => set("name", value)} placeholder="Ej.: Impresora taller 1" /><Field label="Modelo" value={form.model} onChange={(value) => set("model", value)} /></div><div className="grid grid-cols-2 gap-4 sm:grid-cols-4">{numeric("Tensión (V)", "voltage")}{numeric("Consumo promedio (W)", "watts")}{numeric("Vida útil (h)", "usefulLifeHours")}{numeric("Horas acumuladas", "accumulatedHours")}</div><div className="grid grid-cols-2 gap-4 sm:grid-cols-3">{numeric("Precio de compra", "purchasePrice")}{numeric("Envío", "shippingCost")}{numeric("Impuestos", "taxes")}{numeric("Accesorios", "accessoriesCost")}{numeric("Mejoras", "upgradesCost")}{numeric("Valor residual", "residualValue")}</div><div className="grid gap-4 sm:grid-cols-2"><div><Label className="mb-1.5 text-xs">Mantenimiento ordinario</Label><Select value={form.maintenanceMode} onValueChange={(value) => set("maintenanceMode", value as MaintenanceMode)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="percentage">Porcentaje de amortización</SelectItem><SelectItem value="fixed">Importe fijo por hora</SelectItem></SelectContent></Select></div>{form.maintenanceMode === "percentage" ? numeric("Porcentaje (%)", "maintenancePercent") : numeric("Fijo por hora ($)", "maintenanceFixedPerHour")}</div>{numeric("Mantenimiento extraordinario ($/h)", "extraordinaryMaintenancePerHour")}<DialogFooter><Button type="submit" disabled={save.isPending || !form.name.trim()}><Save />{save.isPending ? "Guardando…" : "Guardar máquina"}</Button></DialogFooter></form>;
}

export function ComponentsManager({ components }: { components: ComponentRecord[] }) {
  const refresh = useRefresh();
  const [name, setName] = useState("");
  const [cost, setCost] = useState(0);
  const add = useMutation({
    mutationFn: async () => { const { error } = await supabase.from("components").insert({ name: name.trim(), unit_cost: cost }); if (error) throw new Error(error.message); },
    onSuccess: async () => { setName(""); setCost(0); toast.success("Componente agregado"); await refresh(); },
    onError: (error) => toast.error(errorMessage(error)),
  });
  return <Panel title="Adicionales y componentes" description="Costos unitarios reutilizables en cada producto: argollitas, imanes, cadenas, tornillos y más."><div className="mb-5 grid gap-3 rounded-xl bg-secondary p-4 sm:grid-cols-[minmax(0,1fr)_160px_auto] sm:items-end"><Field label="Nuevo componente" value={name} onChange={setName} placeholder="Ej.: Caja kraft" /><Field label="Costo unitario" value={cost} onChange={(value) => setCost(Number(value))} type="number" /><Button onClick={() => add.mutate()} disabled={!name.trim() || add.isPending}><Plus /> Agregar</Button></div><div className="divide-y">{components.map((component) => <ComponentRow key={`${component.id}-${component.unitCost}`} component={component} />)}</div></Panel>;
}

function ComponentRow({ component }: { component: ComponentRecord }) {
  const refresh = useRefresh();
  const [cost, setCost] = useState(component.unitCost);
  const [supplier, setSupplier] = useState(component.supplier);
  const save = useMutation({
    mutationFn: async () => { const { error } = await supabase.from("components").update({ unit_cost: cost, supplier }).eq("id", component.id); if (error) throw new Error(error.message); },
    onSuccess: async () => { toast.success("Componente actualizado"); await refresh(); },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const remove = useMutation({
    mutationFn: async () => { const { error } = await supabase.from("components").delete().eq("id", component.id); if (error) throw new Error(error.message); },
    onSuccess: async () => { toast.success("Componente eliminado"); await refresh(); },
    onError: (error) => toast.error(errorMessage(error)),
  });
  return <div className="grid gap-3 py-3 sm:grid-cols-[minmax(0,1fr)_180px_180px_auto] sm:items-center"><div><p className="text-sm font-semibold">{component.name}</p><p className="text-xs text-muted-foreground">{component.active ? "Disponible" : "Inactivo"}</p></div><Input type="number" min="0" value={cost} onChange={(event) => setCost(Number(event.target.value))} className="h-8 font-mono text-xs" /><Input value={supplier} onChange={(event) => setSupplier(event.target.value)} placeholder="Proveedor" className="h-8 text-xs" /><div className="flex justify-end gap-1"><Button variant="ghost" size="icon-sm" onClick={() => save.mutate()}><Save /></Button><Button variant="ghost" size="icon-sm" onClick={() => { if (window.confirm(`¿Eliminar ${component.name}?`)) remove.mutate(); }}><Trash2 /></Button></div></div>;
}
