export const RECEIPT_PAPERS = ["a4", "80mm", "58mm"] as const;

export type ReceiptPaper = (typeof RECEIPT_PAPERS)[number];

export type ThermalPaperSize = Exclude<ReceiptPaper, "a4">;

export const RECEIPT_PAPER_LABELS: Record<ReceiptPaper, string> = {
  a4: "A4",
  "80mm": "80 mm roll",
  "58mm": "58 mm roll",
};

export function readReceiptPaper(value: string | string[] | undefined): ReceiptPaper {
  return RECEIPT_PAPERS.find((paper) => paper === value) ?? "a4";
}

export function receiptUrl(saleId: number, paper: ReceiptPaper, printNow = false) {
  return `/sales/${saleId}/receipt?paper=${paper}${printNow ? "&print=1" : ""}`;
}

type ReceiptBalance = {
  totalKobo: number;
  amountPaidKobo: number;
  writtenOffKobo: number;
  amountDueKobo: number;
  creditKobo: number;
  creditClearedKobo: number;
};

export function listReceiptTotals(sale: ReceiptBalance) {
  return [
    { label: "Total", amountKobo: sale.totalKobo },
    { label: "Amount paid", amountKobo: sale.amountPaidKobo },
    ...(sale.writtenOffKobo > 0 ? [{ label: "Written off", amountKobo: sale.writtenOffKobo }] : []),
    { label: "Amount due", amountKobo: sale.amountDueKobo },
    ...(sale.creditKobo > 0 ? [{ label: "Your credit", amountKobo: sale.creditKobo }] : []),
    ...(sale.creditClearedKobo > 0 ? [{ label: "Credit settled", amountKobo: sale.creditClearedKobo }] : []),
  ];
}
