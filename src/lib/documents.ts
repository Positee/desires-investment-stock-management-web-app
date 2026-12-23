import { parseNairaToKobo } from "./money";

export function formatFeedOrderNumber(isoDate: string) {
  const [year, month, day] = isoDate.split("-");
  if (!year || !month || !day) return "DN";
  return `DN${day}${month}${year.slice(-2)}`;
}

export function calculateTransportTotal(rateNaira: string, quantity: number) {
  const rateKobo = parseNairaToKobo(rateNaira);
  return rateKobo === null ? null : rateKobo * quantity;
}

export function calculateOrderDocumentTotal(saleTotalKobo: number, transportTotalKobo: number) {
  return saleTotalKobo + transportTotalKobo;
}

export function formatDocumentNaira(kobo: number, fractionDigits: 0 | 2 = 0) {
  return new Intl.NumberFormat("en-NG", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(kobo / 100);
}
