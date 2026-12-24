import { splitBalance } from "./balances";
import { calculateTransport } from "./transport";

type SaleLine = {
  unitPriceKobo: number;
  quantity: number;
};

type SaleTotalsInput = {
  lines: SaleLine[];
  discountBasisPoints: number;
  transportRateKobo: number;
  amountPaidKobo: number;
};

const BASIS_POINTS_DENOMINATOR = BigInt(10_000);
const HALF_BASIS_POINTS_DENOMINATOR = BigInt(5_000);

export function calculateSaleTotals({
  lines,
  discountBasisPoints,
  transportRateKobo,
  amountPaidKobo,
}: SaleTotalsInput) {
  const subtotalKobo = lines.reduce((sum, line) => sum + line.unitPriceKobo * line.quantity, 0);
  const discountKobo = Number(
    (BigInt(subtotalKobo) * BigInt(discountBasisPoints) + HALF_BASIS_POINTS_DENOMINATOR) /
      BASIS_POINTS_DENOMINATOR,
  );
  const transportKobo = calculateTransport(transportRateKobo, lines);
  const totalKobo = subtotalKobo - discountKobo + transportKobo;

  return {
    subtotalKobo,
    discountKobo,
    transportKobo,
    totalKobo,
    ...splitBalance(totalKobo, amountPaidKobo),
  };
}

export function formatSaleNumber(saleId: number) {
  return `SAL-${String(saleId).padStart(6, "0")}`;
}

export function formatReceiptNumber(saleDate: string, dailySequence: number) {
  return `DR${saleDate.replaceAll("-", "").slice(2)}${dailySequence}`;
}
