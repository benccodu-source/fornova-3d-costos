import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import {
  DEFAULT_MATRIX,
  calculateQuote,
  type ComponentInput,
  type FilamentInput,
  type MachineInput,
  type MultiplierMatrix,
  type PricingSettings,
  type QuoteCalculation,
  type QuoteItemInput,
} from "./pricing";

type SettingsRow = Database["public"]["Tables"]["app_settings"]["Row"];
type ClientRow = Database["public"]["Tables"]["clients"]["Row"];
type FilamentRow = Database["public"]["Tables"]["filaments"]["Row"];
type MachineRow = Database["public"]["Tables"]["machines"]["Row"];
type ComponentRow = Database["public"]["Tables"]["components"]["Row"];
type QuoteRow = Database["public"]["Tables"]["quotes"]["Row"];
type QuoteItemRow = Database["public"]["Tables"]["quote_items"]["Row"];
type QuoteItemFilamentRow = Database["public"]["Tables"]["quote_item_filaments"]["Row"];
type QuoteItemComponentRow = Database["public"]["Tables"]["quote_item_components"]["Row"];

type QuoteWithItems = QuoteRow & {
  quote_items: (QuoteItemRow & {
    quote_item_filaments: QuoteItemFilamentRow[];
    quote_item_components: QuoteItemComponentRow[];
  })[];
};

export interface ClientRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  notes: string;
  createdAt: string;
}

export interface FilamentRecord {
  id: string;
  material: string;
  variant: string;
  brand: string;
  color: string;
  supplier: string;
  pricePerKg: number;
  stockGrams: number;
  active: boolean;
  notes: string;
}

export interface MachineRecord extends MachineInput {
  id: string;
  model: string;
  active: boolean;
}

export interface ComponentRecord {
  id: string;
  name: string;
  unitCost: number;
  supplier: string;
  active: boolean;
}

export interface QuoteRecord {
  id: string;
  code: string;
  clientId: string | null;
  clientName: string;
  status: string;
  notes: string;
  manualPrice: number | null;
  discountPercent: number;
  totalCost: number;
  recommendedPrice: number;
  finalPrice: number;
  totalProfit: number;
  createdAt: string;
  updatedAt: string;
  items: QuoteItemInput[];
}

export interface AppData {
  settings: PricingSettings;
  clients: ClientRecord[];
  filaments: FilamentRecord[];
  machines: MachineRecord[];
  components: ComponentRecord[];
  quotes: QuoteRecord[];
}

const parseMatrix = (value: unknown): MultiplierMatrix => {
  if (!value || typeof value !== "object") return DEFAULT_MATRIX;
  const candidate = value as Partial<MultiplierMatrix>;
  if (!Array.isArray(candidate.weightTiers) || !Array.isArray(candidate.quantityTiers) || !Array.isArray(candidate.values)) {
    return DEFAULT_MATRIX;
  }
  return {
    weightTiers: candidate.weightTiers.map(Number),
    quantityTiers: candidate.quantityTiers.map(Number),
    values: candidate.values.map((row) => Array.isArray(row) ? row.map(Number) : []),
  };
};

const toMachine = (row: MachineRow): MachineRecord => ({
  id: row.id,
  name: row.name,
  model: row.model,
  voltage: row.voltage,
  watts: row.watts,
  purchasePrice: row.purchase_price,
  shippingCost: row.shipping_cost,
  taxes: row.taxes,
  accessoriesCost: row.accessories_cost,
  upgradesCost: row.upgrades_cost,
  residualValue: row.residual_value,
  usefulLifeHours: row.useful_life_hours,
  accumulatedHours: row.accumulated_hours,
  maintenanceMode: row.maintenance_mode === "fixed" ? "fixed" : "percentage",
  maintenancePercent: row.maintenance_percent,
  maintenanceFixedPerHour: row.maintenance_fixed_per_hour,
  extraordinaryMaintenancePerHour: row.extraordinary_maintenance_per_hour,
  active: row.active,
});

async function required<T>(query: PromiseLike<{ data: T | null; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  if (data === null) throw new Error("No se encontraron datos.");
  return data;
}

export async function loadAppData(): Promise<AppData> {
  const [settingsRow, clientRows, filamentRows, machineRows, componentRows, quoteRows] = await Promise.all([
    required<SettingsRow>(supabase.from("app_settings").select("*").eq("id", 1).single()),
    required<ClientRow[]>(supabase.from("clients").select("*").order("name")),
    required<FilamentRow[]>(supabase.from("filaments").select("*").order("material").order("variant")),
    required<MachineRow[]>(supabase.from("machines").select("*").order("name")),
    required<ComponentRow[]>(supabase.from("components").select("*").order("name")),
    required<QuoteWithItems[]>(supabase.from("quotes").select("*, quote_items(*, quote_item_filaments(*), quote_item_components(*))").order("created_at", { ascending: false })),
  ]);

  const machines = machineRows.map(toMachine);
  const machineById = new Map(machines.map((machine) => [machine.id, machine]));
  const settings: PricingSettings = {
    businessName: settingsRow.business_name,
    electricityRate: settingsRow.electricity_rate,
    minProfit: settingsRow.min_profit,
    minMultiplier: settingsRow.min_multiplier,
    minPrice: settingsRow.min_price,
    maxDiscount: settingsRow.max_discount,
    defaultCommissionPercent: settingsRow.default_commission_percent,
    defaultTaxPercent: settingsRow.default_tax_percent,
    defaultWastePercent: settingsRow.default_waste_percent,
    multiplierMatrix: parseMatrix(settingsRow.multiplier_matrix),
  };

  const quotes = quoteRows.map((row): QuoteRecord => ({
    id: row.id,
    code: row.code,
    clientId: row.client_id,
    clientName: row.client_name,
    status: row.status,
    notes: row.notes,
    manualPrice: row.manual_price,
    discountPercent: row.discount_percent,
    totalCost: row.total_cost,
    recommendedPrice: row.recommended_price,
    finalPrice: row.final_price,
    totalProfit: row.total_profit,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    items: row.quote_items.map((item): QuoteItemInput => ({
      id: item.id,
      productName: item.product_name,
      quantity: item.quantity,
      unitWeightGrams: item.unit_weight_grams,
      printHoursPerUnit: item.print_hours_per_unit,
      machine: item.machine_id ? machineById.get(item.machine_id) ?? null : null,
      filaments: item.quote_item_filaments.map((filament): FilamentInput => ({
        id: filament.id,
        filamentId: filament.filament_id,
        filamentName: filament.filament_name,
        percentage: filament.percentage,
        wastePercent: filament.waste_percent,
        pricePerKg: filament.price_per_kg,
      })),
      components: item.quote_item_components.map((component): ComponentInput => ({
        id: component.id,
        componentId: component.component_id,
        componentName: component.component_name,
        quantityPerUnit: component.quantity_per_unit,
        unitCost: component.unit_cost,
      })),
      laborScope: item.labor_scope === "order" ? "order" : "unit",
      laborPreparation: item.labor_preparation,
      laborModeling: item.labor_modeling,
      laborFinishing: item.labor_finishing,
      laborPackaging: item.labor_packaging,
      packagingCost: item.packaging_cost,
      packagingScope: item.packaging_scope === "order" ? "order" : "unit",
      orderExtraCost: item.order_extra_cost,
      commissionPercent: item.commission_percent,
      taxPercent: item.tax_percent,
    })),
  }));

  return {
    settings,
    clients: clientRows.map((row) => ({ id: row.id, name: row.name, email: row.email, phone: row.phone, notes: row.notes, createdAt: row.created_at })),
    filaments: filamentRows.map((row) => ({
      id: row.id, material: row.material, variant: row.variant, brand: row.brand, color: row.color,
      supplier: row.supplier, pricePerKg: row.price_per_kg, stockGrams: row.stock_grams, active: row.active, notes: row.notes,
    })),
    machines,
    components: componentRows.map((row) => ({ id: row.id, name: row.name, unitCost: row.unit_cost, supplier: row.supplier, active: row.active })),
    quotes,
  };
}

export const appDataQueryOptions = () => queryOptions({
  queryKey: ["fornova-data"],
  queryFn: loadAppData,
  staleTime: 5000,
});

export interface SaveQuoteInput {
  quoteId?: string;
  clientId: string | null;
  clientName: string;
  status: string;
  notes: string;
  manualPrice: number | null;
  discountPercent: number;
  items: QuoteItemInput[];
  calculation: QuoteCalculation;
}

export async function saveQuote(input: SaveQuoteInput): Promise<string> {
  const values = {
    client_id: input.clientId,
    client_name: input.clientName,
    status: input.status,
    notes: input.notes,
    manual_price: input.manualPrice,
    discount_percent: input.discountPercent,
    total_cost: input.calculation.totalCost,
    recommended_price: input.calculation.recommendedPrice,
    final_price: input.calculation.finalPrice,
    total_profit: input.calculation.profit,
    updated_at: new Date().toISOString(),
  };

  let quoteId = input.quoteId;
  if (quoteId) {
    const { error } = await supabase.from("quotes").update(values).eq("id", quoteId);
    if (error) throw new Error(error.message);
    const { error: deleteError } = await supabase.from("quote_items").delete().eq("quote_id", quoteId);
    if (deleteError) throw new Error(deleteError.message);
  } else {
    const { data, error } = await supabase.from("quotes").insert(values).select("id").single();
    if (error) throw new Error(error.message);
    quoteId = data.id;
  }

  for (let index = 0; index < input.items.length; index += 1) {
    const item = input.items[index];
    const calculation = input.calculation.items[index];
    if (!item || !calculation) continue;
    const { data: savedItem, error: itemError } = await supabase.from("quote_items").insert({
      quote_id: quoteId,
      product_name: item.productName,
      quantity: item.quantity,
      unit_weight_grams: item.unitWeightGrams,
      print_hours_per_unit: item.printHoursPerUnit,
      machine_id: item.machine?.id ?? null,
      machine_name: item.machine?.name ?? "",
      labor_scope: item.laborScope,
      labor_preparation: item.laborPreparation,
      labor_modeling: item.laborModeling,
      labor_finishing: item.laborFinishing,
      labor_packaging: item.laborPackaging,
      packaging_cost: item.packagingCost,
      packaging_scope: item.packagingScope,
      order_extra_cost: item.orderExtraCost,
      commission_percent: item.commissionPercent,
      tax_percent: item.taxPercent,
      cost_total: calculation.costTotal,
      recommended_price: calculation.recommendedPrice,
    }).select("id").single();
    if (itemError) throw new Error(itemError.message);

    if (item.filaments.length > 0) {
      const { error } = await supabase.from("quote_item_filaments").insert(item.filaments.map((filament) => ({
        quote_item_id: savedItem.id,
        filament_id: filament.filamentId,
        filament_name: filament.filamentName,
        percentage: filament.percentage,
        waste_percent: filament.wastePercent,
        price_per_kg: filament.pricePerKg,
      })));
      if (error) throw new Error(error.message);
    }

    if (item.components.length > 0) {
      const { error } = await supabase.from("quote_item_components").insert(item.components.map((component) => ({
        quote_item_id: savedItem.id,
        component_id: component.componentId,
        component_name: component.componentName,
        quantity_per_unit: component.quantityPerUnit,
        unit_cost: component.unitCost,
      })));
      if (error) throw new Error(error.message);
    }
  }
  return quoteId;
}

export function recalculateQuote(quote: QuoteRecord, settings: PricingSettings): QuoteCalculation {
  return calculateQuote(quote.items, settings, quote.manualPrice, quote.discountPercent);
}
