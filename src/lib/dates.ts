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

const longDateFormatter = new Intl.DateTimeFormat("en-NG", {
  timeZone: "UTC",
  day: "numeric",
  month: "long",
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

const timeFormatter = new Intl.DateTimeFormat("en-NG", {
  timeZone: BUSINESS_TIME_ZONE,
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

export function toBusinessDate(moment: Date) {
  return isoDateFormatter.format(moment);
}

export function businessToday() {
  return toBusinessDate(new Date());
}

export function formatIsoDate(isoDate: string) {
  return displayDateFormatter.format(new Date(`${isoDate}T00:00:00Z`));
}

export function formatLongDate(isoDate: string) {
  return longDateFormatter.format(new Date(`${isoDate}T00:00:00Z`));
}

export function formatNumericDate(isoDate: string) {
  return isoDate.split("-").reverse().join("/");
}

export function formatBusinessDateTime(moment: Date) {
  return dateTimeFormatter.format(moment);
}

export function formatBusinessTime(moment: Date) {
  return timeFormatter.format(moment);
}

export function parseIsoDate(text: string) {
  if (!ISO_DATE_PATTERN.test(text)) return null;
  const start = businessDayStart(text);
  return Number.isNaN(start.getTime()) || toBusinessDate(start) !== text ? null : text;
}

export function startOfWeek(isoDate: string) {
  const date = new Date(`${isoDate}T00:00:00Z`);
  const daysSinceMonday = (date.getUTCDay() + 6) % 7;
  return new Date(date.getTime() - daysSinceMonday * MILLISECONDS_PER_DAY).toISOString().slice(0, 10);
}

export function startOfQuarter(isoDate: string) {
  const [year, month] = isoDate.split("-");
  const firstMonth = Math.floor((Number(month) - 1) / 3) * 3 + 1;
  return `${year}-${String(firstMonth).padStart(2, "0")}-01`;
}

export function businessDayStart(isoDate: string) {
  return new Date(`${isoDate}T00:00:00${BUSINESS_UTC_OFFSET}`);
}

export function businessDayEnd(isoDate: string) {
  return new Date(businessDayStart(isoDate).getTime() + MILLISECONDS_PER_DAY);
}
