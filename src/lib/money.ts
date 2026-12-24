const NAIRA_AMOUNT_PATTERN = /^\d+(\.\d{1,2})?$/;
const PERCENT_PATTERN = /^\d{1,3}(\.\d{1,2})?$/;
const KOBO_PER_NAIRA = 100;
const MAX_BASIS_POINTS = 10_000;

const nairaFormatter = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
});

const documentAmountFormatter = new Intl.NumberFormat("en-NG", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const documentPriceFormatter = new Intl.NumberFormat("en-NG", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  trailingZeroDisplay: "stripIfInteger",
});

export function parseNairaToKobo(input: string): number | null {
  const amount = input.replaceAll(",", "").trim();
  if (!NAIRA_AMOUNT_PATTERN.test(amount)) return null;

  const [whole, fraction = ""] = amount.split(".");
  const kobo = Number(whole) * KOBO_PER_NAIRA + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(kobo) ? kobo : null;
}

export function formatMoneyInput(input: string) {
  const [whole, ...fraction] = input.replaceAll(",", "").split(".");
  return [whole.replace(/\B(?=(\d{3})+(?!\d))/g, ","), ...fraction].join(".");
}

export function parsePercentToBasisPoints(input: string): number | null {
  const percent = input.trim();
  if (!PERCENT_PATTERN.test(percent)) return null;

  const [whole, fraction = ""] = percent.split(".");
  const basisPoints = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return basisPoints <= MAX_BASIS_POINTS ? basisPoints : null;
}

export function formatKobo(kobo: number) {
  return nairaFormatter.format(koboToNaira(kobo));
}

export function formatDocumentAmount(kobo: number) {
  return documentAmountFormatter.format(koboToNaira(kobo));
}

export function formatDocumentPrice(kobo: number) {
  return documentPriceFormatter.format(koboToNaira(kobo));
}

export function koboToNaira(kobo: number) {
  return kobo / KOBO_PER_NAIRA;
}

export function formatNairaInput(kobo: number) {
  return koboToNaira(kobo).toFixed(2);
}

export function formatBasisPoints(basisPoints: number) {
  return `${basisPoints / 100}%`;
}
