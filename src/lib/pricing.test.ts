import { describe, expect, it } from "vitest";
import {
  DEFAULT_SETTINGS,
  calculateItem,
  calculateQuote,
  getMultiplier,
  type MachineInput,
  type QuoteItemInput,
} from "./pricing";

const settings = { ...DEFAULT_SETTINGS, electricityRate: 150 };
const baseItem = (): QuoteItemInput => ({
  productName: "Prueba",
  quantity: 1,
  unitWeightGrams: 15,
  printHoursPerUnit: 0,
  machine: null,
  filaments: [{ filamentId: null, filamentName: "PLA", percentage: 100, wastePercent: 10, pricePerKg: 20000 }],
  components: [],
  laborScope: "unit",
  laborPreparation: 0,
  laborModeling: 0,
  laborFinishing: 0,
  laborPackaging: 0,
  packagingCost: 0,
  packagingScope: "unit",
  orderExtraCost: 0,
  commissionPercent: 0,
  taxPercent: 0,
});

const machine: MachineInput = {
  name: "Máquina de prueba",
  voltage: 220,
  watts: 200,
  purchasePrice: 100000,
  shippingCost: 0,
  taxes: 0,
  accessoriesCost: 0,
  upgradesCost: 0,
  residualValue: 20000,
  usefulLifeHours: 2000,
  accumulatedHours: 0,
  maintenanceMode: "percentage",
  maintenancePercent: 25,
  maintenanceFixedPerHour: 999,
  extraordinaryMaintenancePerHour: 5,
};

describe("Cálculos de FORNOVA", () => {
  it("15 g x 1 aplica desperdicio una sola vez", () => {
    expect(calculateItem(baseItem(), settings).materialCost).toBe(330);
  });

  it("15 g x 10 escala material y desperdicio", () => {
    const item = { ...baseItem(), quantity: 10 };
    expect(calculateItem(item, settings).materialCost).toBe(3300);
  });

  it("500 g x 1 calcula el costo por kg", () => {
    const item = { ...baseItem(), unitWeightGrams: 500, filaments: [{ ...baseItem().filaments[0]!, wastePercent: 0 }] };
    expect(calculateItem(item, settings).materialCost).toBe(10000);
  });

  it("500 g x 20 escala por cantidad", () => {
    const item = { ...baseItem(), unitWeightGrams: 500, quantity: 20, filaments: [{ ...baseItem().filaments[0]!, wastePercent: 0 }] };
    expect(calculateItem(item, settings).materialCost).toBe(200000);
  });

  it("1500 g x 1 no pierde precisión", () => {
    const item = { ...baseItem(), unitWeightGrams: 1500, filaments: [{ ...baseItem().filaments[0]!, wastePercent: 0 }] };
    expect(calculateItem(item, settings).materialCost).toBe(30000);
  });

  it("mezcla PLA + PETG sin doble conteo de desperdicio", () => {
    const item = {
      ...baseItem(),
      unitWeightGrams: 100,
      filaments: [
        { filamentId: null, filamentName: "PLA", percentage: 50, wastePercent: 10, pricePerKg: 20000 },
        { filamentId: null, filamentName: "PETG", percentage: 50, wastePercent: 10, pricePerKg: 30000 },
      ],
    };
    expect(calculateItem(item, settings).materialCost).toBe(2750);
  });

  it("mano de obra fija por unidad y por pedido", () => {
    const item = { ...baseItem(), quantity: 3, laborPreparation: 1000, laborModeling: 500, laborFinishing: 200, laborPackaging: 100 };
    expect(calculateItem(item, settings).laborCost).toBe(5400);
    expect(calculateItem({ ...item, laborScope: "order" as const }, settings).laborCost).toBe(1800);
  });

  it("electricidad + amortización + mantenimiento sin duplicar reserva fija", () => {
    const item = { ...baseItem(), printHoursPerUnit: 10, machine, filaments: [] };
    const result = calculateItem(item, settings);
    expect(result.electricityCost).toBe(300);
    expect(result.amortizationCost).toBe(400);
    expect(result.maintenanceCost).toBe(150);
    expect(result.costTotal).toBe(850);
  });

  it("precio manual menor que costo genera advertencia y pérdida", () => {
    const item = { ...baseItem(), unitWeightGrams: 100, filaments: [{ ...baseItem().filaments[0]!, wastePercent: 0 }] };
    const result = calculateQuote([item], settings, 500, 0);
    expect(result.totalCost).toBe(2000);
    expect(result.finalPrice).toBe(500);
    expect(result.profit).toBe(-1500);
    expect(result.warnings).toContain("El precio manual es menor que el costo total.");
  });

  it("comisión se calcula sobre el precio de venta", () => {
    const item = { ...baseItem(), unitWeightGrams: 100, commissionPercent: 10, filaments: [{ ...baseItem().filaments[0]!, wastePercent: 0 }] };
    const testSettings = { ...settings, minMultiplier: 1, multiplierMatrix: { weightTiers: [1000], quantityTiers: [100], values: [[1]] } };
    const result = calculateItem(item, testSettings);
    expect(result.recommendedPrice).toBeCloseTo(2222.22, 2);
    expect(result.commissionAmount).toBeCloseTo(222.22, 2);
    expect(result.profit).toBeCloseTo(0, 2);
  });

  it("la matriz combina gramos por pieza y cantidad", () => {
    expect(getMultiplier(DEFAULT_SETTINGS.multiplierMatrix, 15, 1)).toBe(3.5);
    expect(getMultiplier(DEFAULT_SETTINGS.multiplierMatrix, 500, 20)).toBe(2.6);
  });

  it("el descuento respeta el máximo configurado", () => {
    const result = calculateQuote([baseItem()], { ...settings, maxDiscount: 10 }, null, 40);
    expect(result.discountApplied).toBe(10);
    expect(result.warnings.some((warning) => warning.includes("descuento"))).toBe(true);
  });
});
