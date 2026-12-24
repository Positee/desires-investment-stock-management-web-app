import { calculateTransport } from "./transport";

type PurchaseTotalsInput = {
  productsTotalKobo: number;
  transportRateKobo: number;
  lines: { quantity: number }[];
};

export function calculatePurchaseTotals({ productsTotalKobo, transportRateKobo, lines }: PurchaseTotalsInput) {
  const transportKobo = calculateTransport(transportRateKobo, lines);
  return { transportKobo, totalKobo: productsTotalKobo + transportKobo };
}

export function formatPurchaseReference(purchaseId: number) {
  return `PUR-${String(purchaseId).padStart(6, "0")}`;
}
