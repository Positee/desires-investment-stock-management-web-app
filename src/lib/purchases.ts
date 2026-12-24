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

type CostLine = { quantity: number; purchasePriceKobo: number | undefined };

export function sumCostPrices(lines: CostLine[]) {
  let totalKobo = 0;
  for (const { quantity, purchasePriceKobo } of lines) {
    if (purchasePriceKobo === undefined || !Number.isSafeInteger(quantity) || quantity <= 0) return null;
    totalKobo += quantity * purchasePriceKobo;
  }
  return totalKobo > 0 ? totalKobo : null;
}

export function formatPurchaseReference(purchaseId: number) {
  return `PUR-${String(purchaseId).padStart(6, "0")}`;
}
