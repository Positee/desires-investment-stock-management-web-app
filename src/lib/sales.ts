type SaleLine = {
  unitPriceKobo: number;
  quantity: number;
};

type SaleTotalsInput = {
  lines: SaleLine[];
  discountBasisPoints: number;
  amountPaidKobo: number;
};

const BASIS_POINTS_DENOMINATOR = BigInt(10_000);
const HALF_BASIS_POINTS_DENOMINATOR = BigInt(5_000);

export function calculateSaleTotals({ lines, discountBasisPoints, amountPaidKobo }: SaleTotalsInput) {
  const subtotalKobo = lines.reduce((sum, line) => sum + line.unitPriceKobo * line.quantity, 0);
  const discountKobo = Number(
    (BigInt(subtotalKobo) * BigInt(discountBasisPoints) + HALF_BASIS_POINTS_DENOMINATOR) /
      BASIS_POINTS_DENOMINATOR,
  );
  const totalKobo = subtotalKobo - discountKobo;

  return {
    subtotalKobo,
    discountKobo,
    totalKobo,
    amountDueKobo: totalKobo - amountPaidKobo,
  };
}

export function formatSaleNumber(saleId: number) {
  return `SAL-${String(saleId).padStart(6, "0")}`;
}

export function formatReceiptNumber(saleDate: string, dailySequence: number) {
  return `DR${saleDate.replaceAll("-", "").slice(2)}${dailySequence}`;
}
