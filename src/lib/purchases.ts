import { calculateTransport } from "./transport";

type PurchaseTotalsInput = {
  transportRateKobo: number;
  lines: { quantity: number; unitPriceKobo: number }[];
};

export function calculatePurchaseTotals({ transportRateKobo, lines }: PurchaseTotalsInput) {
  const productsKobo = lines.reduce((total, line) => total + line.quantity * line.unitPriceKobo, 0);
  const transportKobo = calculateTransport(transportRateKobo, lines);
  return { productsKobo, transportKobo, totalKobo: productsKobo + transportKobo };
}

export function formatPurchaseReference(purchaseId: number) {
  return `PUR-${String(purchaseId).padStart(6, "0")}`;
}
