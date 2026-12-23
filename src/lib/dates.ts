const BUSINESS_TIME_ZONE = "Africa/Lagos";
const BUSINESS_UTC_OFFSET = "+01:00";
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MILLISECONDS_PER_DAY = 86_400_000;

const isoDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: BUSINESS_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const displayDateFormatter = new Intl.DateTimeFormat("en-NG", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
  year: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat("en-NG", {
  timeZone: BUSINESS_TIME_ZONE,
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

export function toBusinessDate(moment: Date) {
  const parts = Object.fromEntries(
    isoDateFormatter.formatToParts(moment).map(({ type, value }) => [type, value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function businessToday() {
  return toBusinessDate(new Date());
}

export function formatIsoDate(isoDate: string) {
  if (!ISO_DATE_PATTERN.test(isoDate)) return "Unknown date";
  const date = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== isoDate) return "Unknown date";
  return displayDateFormatter.format(date);
}

export function formatBusinessDateTime(moment: Date) {
  return dateTimeFormatter.format(moment);
}

export function parseIsoDate(text: string) {
  if (!ISO_DATE_PATTERN.test(text)) return null;
  const start = businessDayStart(text);
  return Number.isNaN(start.getTime()) || toBusinessDate(start) !== text ? null : text;
}

export function businessDayStart(isoDate: string) {
  return new Date(`${isoDate}T00:00:00${BUSINESS_UTC_OFFSET}`);
}

export function businessDayEnd(isoDate: string) {
  return new Date(businessDayStart(isoDate).getTime() + MILLISECONDS_PER_DAY);
}
