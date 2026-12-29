import type { AppData, QuoteRecord } from "./data";
import { formatARS } from "./pricing";

export function downloadBlob(content: BlobPart, fileName: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function exportQuotesCsv(quotes: QuoteRecord[]) {
  const rows = [
    ["Código", "Fecha", "Cliente", "Estado", "Productos", "Costo", "Recomendado", "Final", "Ganancia"],
    ...quotes.map((quote) => [
      quote.code,
      new Date(quote.createdAt).toLocaleDateString("es-AR"),
      quote.clientName,
      quote.status,
      quote.items.map((item) => `${item.productName} x${item.quantity}`).join(" | "),
      quote.totalCost.toFixed(2),
      quote.recommendedPrice.toFixed(2),
      quote.finalPrice.toFixed(2),
      quote.totalProfit.toFixed(2),
    ]),
  ];
  const csv = rows.map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(",")).join("\n");
  downloadBlob(`\uFEFF${csv}`, `fornova-presupuestos-${new Date().toISOString().slice(0, 10)}.csv`, "text/csv;charset=utf-8");
}

export function exportBackup(data: AppData) {
  downloadBlob(JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), data }, null, 2), `fornova-backup-${new Date().toISOString().slice(0, 10)}.json`, "application/json");
}

export async function exportQuotePdf(quote: QuoteRecord) {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const addText = (text: string, x: number, y: number, size = 10) => {
    pdf.setFontSize(size);
    pdf.text(text, x, y);
  };
  pdf.setTextColor(35, 33, 30);
  addText("FORNOVA 3D", 18, 20, 20);
  addText("Cost & Pricing System", 18, 27, 9);
  addText(`Presupuesto ${quote.code}`, 18, 42, 15);
  addText(`Cliente: ${quote.clientName}`, 18, 52);
  addText(`Fecha: ${new Date(quote.createdAt).toLocaleDateString("es-AR")}`, 18, 59);
  addText(`Estado: ${quote.status}`, 18, 66);
  let y = 80;
  quote.items.forEach((item, index) => {
    if (y > 245) { pdf.addPage(); y = 20; }
    addText(`${index + 1}. ${item.productName} — ${item.quantity} unidad/es`, 18, y, 12);
    y += 7;
    addText(`Peso por unidad: ${item.unitWeightGrams} g · Impresión: ${item.printHoursPerUnit} h/unidad`, 18, y, 9);
    y += 6;
    addText(`Materiales: ${item.filaments.map((filament) => `${filament.filamentName} ${filament.percentage}%`).join(" + ") || "Sin cargar"}`, 18, y, 9);
    y += 10;
  });
  if (y > 240) { pdf.addPage(); y = 25; }
  addText(`Costo total: ${formatARS(quote.totalCost)}`, 18, y, 11);
  addText(`Precio recomendado: ${formatARS(quote.recommendedPrice)}`, 18, y + 8, 11);
  addText(`Precio final: ${formatARS(quote.finalPrice)}`, 18, y + 16, 13);
  addText(`Ganancia estimada: ${formatARS(quote.totalProfit)}`, 18, y + 24, 11);
  if (quote.notes) addText(`Notas: ${quote.notes.slice(0, 180)}`, 18, y + 36, 9);
  pdf.save(`${quote.code}.pdf`);
}
