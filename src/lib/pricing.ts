export type WorkScope = "unit" | "order";
export type MaintenanceMode = "percentage" | "fixed";

export interface MultiplierMatrix {
  weightTiers: number[];
  quantityTiers: number[];
  values: number[][];
}

export interface PricingSettings {
  businessName: string;
  electricityRate: number;
  minProfit: number;
  minMultiplier: number;
  minPrice: number;
  maxDiscount: number;
  defaultCommissionPercent: number;
  defaultTaxPercent: number;
  defaultWastePercent: number;
  multiplierMatrix: MultiplierMatrix;
}

export interface MachineInput {
  id?: string;
  name: string;
  voltage: number;
  watts: number;
  purchasePrice: number;
  shippingCost: number;
  taxes: number;
  accessoriesCost: number;
  upgradesCost: number;
  residualValue: number;
  usefulLifeHours: number;
  accumulatedHours: number;
  maintenanceMode: MaintenanceMode;
  maintenancePercent: number;
  maintenanceFixedPerHour: number;
  extraordinaryMaintenancePerHour: number;
}

export interface FilamentInput {
  id?: string;
  filamentId: string | null;
  filamentName: string;
  percentage: number;
  wastePercent: number;
  pricePerKg: number;
}

export interface ComponentInput {
  id?: string;
  componentId: string | null;
  componentName: string;
  quantityPerUnit: number;
  unitCost: number;
}

export interface QuoteItemInput {
  id?: string;
  productName: string;
  quantity: number;
  unitWeightGrams: number;
  printHoursPerUnit: number;
  machine: MachineInput | null;
  filaments: FilamentInput[];
  components: ComponentInput[];
  laborScope: WorkScope;
  laborPreparation: number;
  laborModeling: number;
  laborFinishing: number;
  laborPackaging: number;
  packagingCost: number;
  packagingScope: WorkScope;
  orderExtraCost: number;
  commissionPercent: number;
  taxPercent: number;
}

export interface ItemCalculation {
  materialCost: number;
  electricityCost: number;
  amortizationCost: number;
  maintenanceCost: number;
  laborCost: number;
  componentsCost: number;
  packagingCost: number;
  extraCost: number;
  totalHours: number;
  totalGramsWithWaste: number;
  costTotal: number;
  multiplier: number;
  basePrice: number;
  recommendedPrice: number;
  commissionAmount: number;
  taxAmount: number;
  profit: number;
  margin: number;
  warnings: string[];
}

export interface QuoteCalculation {
  items: ItemCalculation[];
  totalCost: number;
  recommendedPrice: number;
  finalPrice: number;
  commissionAmount: number;
  taxAmount: number;
  profit: number;
  margin: number;
  discountApplied: number;
  warnings: string[];
}

export const DEFAULT_MATRIX: MultiplierMatrix = {
  weightTiers: [15, 100, 500, 1500, 100000],
  quantityTiers: [1, 10, 20, 50, 100000],
  values: [
    [3.5, 3.2, 3, 2.8, 2.6],
    [3.2, 3, 2.8, 2.6, 2.4],
    [3, 2.8, 2.6, 2.4, 2.2],
    [2.8, 2.6, 2.4, 2.2, 2],
    [2.6, 2.4, 2.2, 2, 1.8],
  ],
};

export const DEFAULT_SETTINGS: PricingSettings = {
  businessName: "FORNOVA",
  electricityRate: 0,
  minProfit: 0,
  minMultiplier: 1,
  minPrice: 0,
  maxDiscount: 100,
  defaultCommissionPercent: 0,
  defaultTaxPercent: 0,
  defaultWastePercent: 10,
  multiplierMatrix: DEFAULT_MATRIX,
};

const positive = (value: number) => (Number.isFinite(value) && value > 0 ? value : 0);
export const round2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
export const formatARS = (value: number) =>
  new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 2 }).format(value);

export function getMultiplier(matrix: MultiplierMatrix, grams: number, quantity: number, minimum = 1): number {
  const weightIndex = Math.max(0, matrix.weightTiers.findIndex((tier) => grams <= tier));
  const quantityIndex = Math.max(0, matrix.quantityTiers.findIndex((tier) => quantity <= tier));
  const resolvedWeight = weightIndex === -1 ? matrix.weightTiers.length - 1 : weightIndex;
  const resolvedQuantity = quantityIndex === -1 ? matrix.quantityTiers.length - 1 : quantityIndex;
  const value = matrix.values[resolvedWeight]?.[resolvedQuantity] ?? minimum;
  return Math.max(minimum, positive(value) || minimum);
}

export function calculateItem(item: QuoteItemInput, settings: PricingSettings): ItemCalculation {
  const quantity = Math.max(1, Math.floor(positive(item.quantity) || 1));
  const hours = positive(item.printHoursPerUnit) * quantity;
  const warnings: string[] = [];
  let materialCost = 0;
  let totalGramsWithWaste = 0;
  const percentageTotal = item.filaments.reduce((sum, filament) => sum + positive(filament.percentage), 0);

  for (const filament of item.filaments) {
    const netGrams = positive(item.unitWeightGrams) * positive(filament.percentage) / 100;
    const grossGrams = netGrams * (1 + positive(filament.wastePercent) / 100);
    totalGramsWithWaste += grossGrams * quantity;
    materialCost += grossGrams * quantity * positive(filament.pricePerKg) / 1000;
  }

  if (item.filaments.length === 0) warnings.push("Agregá al menos un filamento.");
  if (item.filaments.length > 0 && Math.abs(percentageTotal - 100) > 0.01) {
    warnings.push(`Los filamentos suman ${round2(percentageTotal)}%; deben sumar 100%.`);
  }

  const machine = item.machine;
  const electricityCost = machine ? positive(machine.watts) / 1000 * hours * positive(settings.electricityRate) : 0;
  const investment = machine
    ? positive(machine.purchasePrice) + positive(machine.shippingCost) + positive(machine.taxes) +
      positive(machine.accessoriesCost) + positive(machine.upgradesCost)
    : 0;
  const amortizationPerHour = machine
    ? Math.max(0, investment - positive(machine.residualValue)) / Math.max(1, positive(machine.usefulLifeHours))
    : 0;
  const amortizationCost = amortizationPerHour * hours;
  const maintenanceCost = machine
    ? (machine.maintenanceMode === "percentage"
        ? amortizationCost * positive(machine.maintenancePercent) / 100
        : positive(machine.maintenanceFixedPerHour) * hours) +
      positive(machine.extraordinaryMaintenancePerHour) * hours
    : 0;

  const laborPerScope = positive(item.laborPreparation) + positive(item.laborModeling) +
    positive(item.laborFinishing) + positive(item.laborPackaging);
  const laborCost = laborPerScope * (item.laborScope === "unit" ? quantity : 1);
  const componentsCost = item.components.reduce(
    (sum, component) => sum + positive(component.quantityPerUnit) * positive(component.unitCost) * quantity,
    0,
  );
  const packagingCost = positive(item.packagingCost) * (item.packagingScope === "unit" ? quantity : 1);
  const extraCost = positive(item.orderExtraCost);
  const costTotal = materialCost + electricityCost + amortizationCost + maintenanceCost + laborCost + componentsCost + packagingCost + extraCost;
  const multiplier = getMultiplier(settings.multiplierMatrix, positive(item.unitWeightGrams), quantity, positive(settings.minMultiplier) || 1);
  const basePrice = Math.max(costTotal * multiplier, costTotal + positive(settings.minProfit), positive(settings.minPrice));
  const salePercentage = positive(item.commissionPercent) + positive(item.taxPercent);
  const divisor = 1 - salePercentage / 100;
  const recommendedPrice = divisor > 0 ? basePrice / divisor : basePrice;
  if (divisor <= 0) warnings.push("Comisión e impuestos no pueden sumar 100% o más.");
  const commissionAmount = recommendedPrice * positive(item.commissionPercent) / 100;
  const taxAmount = recommendedPrice * positive(item.taxPercent) / 100;
  const profit = recommendedPrice - costTotal - commissionAmount - taxAmount;
  const margin = recommendedPrice > 0 ? profit / recommendedPrice * 100 : 0;

  return {
    materialCost: round2(materialCost),
    electricityCost: round2(electricityCost),
    amortizationCost: round2(amortizationCost),
    maintenanceCost: round2(maintenanceCost),
    laborCost: round2(laborCost),
    componentsCost: round2(componentsCost),
    packagingCost: round2(packagingCost),
    extraCost: round2(extraCost),
    totalHours: round2(hours),
    totalGramsWithWaste: round2(totalGramsWithWaste),
    costTotal: round2(costTotal),
    multiplier: round2(multiplier),
    basePrice: round2(basePrice),
    recommendedPrice: round2(recommendedPrice),
    commissionAmount: round2(commissionAmount),
    taxAmount: round2(taxAmount),
    profit: round2(profit),
    margin: round2(margin),
    warnings,
  };
}

export function calculateQuote(
  items: QuoteItemInput[],
  settings: PricingSettings,
  manualPrice: number | null,
  discountPercent: number,
): QuoteCalculation {
  const calculations = items.map((item) => calculateItem(item, settings));
  const totalCost = calculations.reduce((sum, item) => sum + item.costTotal, 0);
  const recommendedPrice = calculations.reduce((sum, item) => sum + item.recommendedPrice, 0);
  const discountApplied = Math.min(positive(discountPercent), positive(settings.maxDiscount));
  const discountedPrice = recommendedPrice * (1 - discountApplied / 100);
  const finalPrice = manualPrice === null ? discountedPrice : positive(manualPrice);
  let commissionAmount = 0;
  let taxAmount = 0;

  calculations.forEach((calculation, index) => {
    const item = items[index];
    if (!item) return;
    const weight = recommendedPrice > 0
      ? calculation.recommendedPrice / recommendedPrice
      : totalCost > 0 ? calculation.costTotal / totalCost : 1 / Math.max(1, calculations.length);
    const allocatedSale = finalPrice * weight;
    commissionAmount += allocatedSale * positive(item.commissionPercent) / 100;
    taxAmount += allocatedSale * positive(item.taxPercent) / 100;
  });

  const profit = finalPrice - totalCost - commissionAmount - taxAmount;
  const warnings: string[] = [];
  if (manualPrice !== null && finalPrice < totalCost) warnings.push("El precio manual es menor que el costo total.");
  if (manualPrice !== null && profit < 0) warnings.push("El precio manual genera una pérdida después de comisiones e impuestos.");
  if (profit < positive(settings.minProfit)) warnings.push(`La ganancia no alcanza el mínimo de ${formatARS(settings.minProfit)}.`);
  if (positive(discountPercent) > positive(settings.maxDiscount)) {
    warnings.push(`El descuento se limitó al máximo de ${settings.maxDiscount}%.`);
  }
  if (items.length === 0) warnings.push("Agregá al menos un producto al presupuesto.");

  return {
    items: calculations,
    totalCost: round2(totalCost),
    recommendedPrice: round2(recommendedPrice),
    finalPrice: round2(finalPrice),
    commissionAmount: round2(commissionAmount),
    taxAmount: round2(taxAmount),
    profit: round2(profit),
    margin: round2(finalPrice > 0 ? profit / finalPrice * 100 : 0),
    discountApplied: round2(discountApplied),
    warnings,
  };
}
