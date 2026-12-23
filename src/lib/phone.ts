const PHONE_LENGTH = 11;
const PHONE_SEPARATORS = /[\s\-().\u2010-\u2015\u200e\u200f\u202a-\u202e]/g;
const COUNTRY_CODE = /^(?:\+|00)?234/;
const MOBILE_PREFIX = /^0[789][01]/;
const LIST_SEPARATORS = /[,;/\n]/;
const MIN_SEARCH_DIGITS = 3;

type ParsedPhone = { ok: true; phone: string } | { ok: false; error: string; isTooLong: boolean };

const compactPhone = (text: string) => text.replace(PHONE_SEPARATORS, "");

const toLocalPhone = (compact: string) =>
  COUNTRY_CODE.test(compact) ? `0${compact.replace(COUNTRY_CODE, "").replace(/^0/, "")}` : compact;

export function parsePhone(text: string): ParsedPhone {
  const compact = compactPhone(text);
  if (!/^\+?\d+$/.test(compact)) {
    return { ok: false, error: "Use numbers only, like 0803 123 4567 or +234 803 123 4567.", isTooLong: false };
  }

  const phone = toLocalPhone(compact);
  const isTooLong = phone.length > PHONE_LENGTH;
  if (phone.startsWith("+") || (phone.length >= 3 && !MOBILE_PREFIX.test(phone))) {
    return { ok: false, error: "Start with 070, 071, 080, 081, 090, 091 or +234.", isTooLong };
  }
  if (phone.length !== PHONE_LENGTH) {
    const error = COUNTRY_CODE.test(compact)
      ? `Enter 10 digits after 234. This has ${phone.length - 1}.`
      : `Enter ${PHONE_LENGTH} digits. This has ${phone.length}.`;
    return { ok: false, error, isTooLong };
  }
  return { ok: true, phone };
}

export function findPhoneListProblem(text: string) {
  const entries = text.split(LIST_SEPARATORS).filter((entry) => entry.trim());
  if (entries.length === 0) return "Enter a phone number, or leave this empty.";
  for (const entry of entries) {
    const parsed = parsePhone(entry);
    if (!parsed.ok) return `${entry.trim()}: ${parsed.error}`;
  }
  return undefined;
}

export function toPhoneSearch(text: string) {
  const compact = compactPhone(text);
  if (!/^\+?\d+$/.test(compact)) return null;
  const isInternational = compact.startsWith("+") || parsePhone(compact).ok;
  const digits = isInternational ? toLocalPhone(compact) : compact;
  return digits.length >= MIN_SEARCH_DIGITS ? digits : null;
}
