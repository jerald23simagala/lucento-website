/**
 * Amounts typed into the calculators, read exactly into integer minor units (never through a floating-point number),
 * by the app's own rules: lucento-android `core/money/MoneyParser.kt` (critic round 2, P1-2). The page writes "." as its
 * decimal mark ("150,000.50"), so "." is trusted as one, the way the app trusts the phone's. A "," or "." is a thousands
 * separator only where it sits in valid groups (1–3 digits, then groups of 3, or Indian 2-digit groups ending in 3);
 * otherwise it is a decimal mark if the currency's decimals allow. A number with two reasonable readings ("1.000") is
 * never guessed: the person is asked. Nothing is ever multiplied by 100 or 1,000 because a separator was dropped.
 * Spaces and apostrophes only group. A currency code or sign is skipped only when it is the chosen currency's own;
 * another currency's is named. A minus is named too: a loan or a pay is never negative.
 */
/** The largest amount the calculators take: 100 billion in whole units (the app takes up to a trillion). */
export const MAX_WHOLE_UNITS = 100_000_000_000n;

/** The page's decimal mark, the same in every example it shows. */
const DECIMAL = '.';

/** Currencies the calculators offer, with the decimals each uses (ISO 4217, as the app's CurrencyRules). */
export const calculatorCurrencies = [
  { code: 'PHP', name: 'Philippine peso', digits: 2 },
  { code: 'USD', name: 'US dollar', digits: 2 },
  { code: 'EUR', name: 'Euro', digits: 2 },
  { code: 'GBP', name: 'British pound', digits: 2 },
  { code: 'AUD', name: 'Australian dollar', digits: 2 },
  { code: 'CAD', name: 'Canadian dollar', digits: 2 },
  { code: 'NZD', name: 'New Zealand dollar', digits: 2 },
  { code: 'SGD', name: 'Singapore dollar', digits: 2 },
  { code: 'HKD', name: 'Hong Kong dollar', digits: 2 },
  { code: 'MYR', name: 'Malaysian ringgit', digits: 2 },
  { code: 'AED', name: 'UAE dirham', digits: 2 },
  { code: 'SAR', name: 'Saudi riyal', digits: 2 },
  { code: 'QAR', name: 'Qatari riyal', digits: 2 },
  { code: 'KWD', name: 'Kuwaiti dinar', digits: 3 },
  { code: 'INR', name: 'Indian rupee', digits: 2 },
  { code: 'JPY', name: 'Japanese yen', digits: 0 },
  { code: 'KRW', name: 'South Korean won', digits: 0 },
] as const;

export type CalculatorCurrency = (typeof calculatorCurrencies)[number]['code'];

export const digitsOf = (code: string): number => calculatorCurrencies.find((c) => c.code === code)?.digits ?? 2;

/**
 * How each currency is written, besides its code (any case): the signs and short forms people type. Signs shorter than
 * three characters match exactly, as in the app ("p120" is not pesos). "P" for the peso is the website's one addition:
 * it's how amounts are often written in the Philippines, and it never changes the value.
 */
const SYMBOLS: Record<string, string[]> = {
  PHP: ['₱', 'Php', 'P'],
  USD: ['$', 'US$'],
  EUR: ['€'],
  GBP: ['£'],
  AUD: ['$', 'A$', 'AU$'],
  CAD: ['$', 'CA$', 'C$'],
  NZD: ['$', 'NZ$'],
  SGD: ['$', 'S$'],
  HKD: ['$', 'HK$'],
  MYR: ['RM'],
  AED: ['د.إ', 'Dhs', 'Dh'],
  SAR: ['ر.س', 'SR'],
  QAR: ['ر.ق', 'QR'],
  KWD: ['د.ك', 'KD'],
  INR: ['₹', 'Rs.', 'Rs'],
  JPY: ['¥', '￥', 'JP¥'],
  KRW: ['₩', '￦'],
};

const ISO_CODES: Set<string> = new Set(
  typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('currency') : calculatorCurrencies.map((c) => c.code),
);

const SPACES = /^[\s    ]+|[\s    ]+$/g;
const MAX_DIGITS = 24;

/** Why an amount can't be read yet. "ambiguous" carries the two readings, smallest first. */
export type AmountResult =
  | { ok: true; value: bigint }
  | { ok: false; reason: 'empty' | 'invalid' | 'range' | 'negative' | 'precision' | 'foreign' }
  | { ok: false; reason: 'ambiguous'; options: [bigint, bigint] };

export function parseAmount(text: string, fractionDigits: number, currencyCode = 'PHP'): AmountResult {
  const trimmed = text.replace(SPACES, '');
  if (trimmed === '') return { ok: false, reason: 'empty' };
  if (/^[-−‑–]/.test(trimmed)) return { ok: false, reason: 'negative' };
  const stripped = stripCurrency(trimmed, currencyCode);
  if (stripped === 'foreign') return { ok: false, reason: 'foreign' };
  if (stripped === null) return { ok: false, reason: 'invalid' };
  if (/^[-−‑–]/.test(stripped)) return { ok: false, reason: 'negative' };

  const toMinor = (n: Num): bigint | null => {
    const s = stripZeros(n);
    if (s.scale > fractionDigits) return null;
    const minor = s.c * 10n ** BigInt(fractionDigits - s.scale);
    return minor > 0n && minor <= MAX_WHOLE_UNITS * 10n ** BigInt(fractionDigits) ? minor : null;
  };
  const reading = readNumber(stripped, DECIMAL, fractionDigits);
  switch (reading.kind) {
    case 'empty':
      return { ok: false, reason: 'empty' };
    case 'invalid':
      return { ok: false, reason: 'invalid' };
    case 'precise':
      return { ok: false, reason: 'precision' };
    case 'large':
      return { ok: false, reason: 'range' };
    case 'value': {
      const minor = toMinor(reading.value);
      return minor === null ? { ok: false, reason: 'range' } : { ok: true, value: minor };
    }
    case 'choice': {
      const valid = reading.values.map(toMinor).filter((m): m is bigint => m !== null);
      if (valid.length === 0) return { ok: false, reason: 'range' };
      if (valid.length === 1) return { ok: true, value: valid[0] };
      return { ok: false, reason: 'ambiguous', options: [valid[0], valid[1]] };
    }
  }
}

/** How to type an amount so it has one reading, as the app suggests: digits only when whole ("1000"), else "1.00". */
export function unambiguous(minor: bigint, fractionDigits: number): string {
  const unit = 10n ** BigInt(fractionDigits);
  if (minor % unit === 0n) return String(minor / unit);
  return `${minor / unit}${DECIMAL}${String(minor % unit).padStart(fractionDigits, '0')}`;
}

// ------------------------------------------------------------------ reading the number (MoneyParser.readNumber)

/** An exact decimal: c ÷ 10^scale. */
type Num = { c: bigint; scale: number };
const num = (whole: string, fraction = ''): Num => ({ c: BigInt((whole || '0') + fraction), scale: fraction.length });

function stripZeros(n: Num): Num {
  let { c, scale } = n;
  while (scale > 0 && c % 10n === 0n) {
    c /= 10n;
    scale--;
  }
  return { c, scale };
}

function compare(a: Num, b: Num): number {
  const s = Math.max(a.scale, b.scale);
  const x = a.c * 10n ** BigInt(s - a.scale);
  const y = b.c * 10n ** BigInt(s - b.scale);
  return x < y ? -1 : x > y ? 1 : 0;
}

type Reading = { kind: 'value'; value: Num } | { kind: 'choice'; values: Num[] } | { kind: 'empty' | 'invalid' | 'precise' | 'large' };
const INVALID: Reading = { kind: 'invalid' };
const value = (n: Num): Reading => ({ kind: 'value', value: n });
const count = (s: string, ch: string) => [...s].filter((c) => c === ch).length;

function readNumber(input: string, decimalSeparator: string, fractionDigits: number): Reading {
  const s = canonical(input, decimalSeparator);
  if (s === null) return INVALID;
  if (s === '') return { kind: 'empty' };
  const digitCount = (s.match(/\d/g) ?? []).length;
  if (digitCount === 0) return INVALID;
  if (digitCount > MAX_DIGITS) return { kind: 'large' };

  const hard = new Set([...s].filter((c) => c === ' ' || c === "'"));
  if (hard.size > 1) return INVALID;
  const dots = count(s, '.');
  const commas = count(s, ',');

  if (hard.size === 1) {
    // "1 234,56", "1'234.50": the space or apostrophe groups; a single '.' or ',' is the decimal mark.
    const group = [...hard][0];
    if (dots + commas === 0) {
      const g = grouped(s, group);
      return g === null ? INVALID : value(num(g));
    }
    if (dots + commas === 1) {
      const at = s.search(/[.,]/);
      const whole = s.slice(0, at);
      const fraction = s.slice(at + 1);
      if (/\D/.test(fraction)) return INVALID;
      const digits = whole.includes(group) ? grouped(whole, group) : /^\d*$/.test(whole) ? whole : null;
      if (digits === null) return INVALID;
      return decimal(digits, fraction, fractionDigits, s[at] === decimalSeparator);
    }
    return INVALID;
  }

  if (dots + commas === 0) return value(num(s));
  if (dots > 0 && commas > 0) {
    // Both marks: the last one is the decimal and must appear once; the other groups the whole part.
    const mark = s[Math.max(s.lastIndexOf('.'), s.lastIndexOf(','))];
    if (count(s, mark) !== 1) return INVALID;
    const at = s.lastIndexOf(mark);
    const whole = grouped(s.slice(0, at), mark === '.' ? ',' : '.');
    if (whole === null) return INVALID;
    return decimal(whole, s.slice(at + 1), fractionDigits, true);
  }
  const mark = dots > 0 ? '.' : ',';
  if (count(s, mark) > 1) {
    // Repeated: only a thousands separator can repeat, and never the decimal mark.
    if (mark === decimalSeparator) return INVALID;
    const g = grouped(s, mark);
    return g === null ? INVALID : value(num(g));
  }
  return single(s, mark, decimalSeparator, fractionDigits);
}

/** One '.' or ',' and no other separator. */
function single(s: string, mark: string, decimalSeparator: string, fractionDigits: number): Reading {
  const at = s.indexOf(mark);
  const whole = s.slice(0, at);
  const fraction = s.slice(at + 1);
  // A thousands group never follows a leading zero: "0,500" is not 500.
  const groupingOk = fraction.length === 3 && whole.length >= 1 && whole.length <= 3 && whole[0] !== '0';
  const groupedValue = num(whole + fraction);
  if (mark === decimalSeparator) {
    if (fraction.length <= fractionDigits) return decimal(whole, fraction, fractionDigits, false);
    const asDecimal = decimal(whole, fraction, fractionDigits, true);
    if (asDecimal.kind !== 'value') return asDecimal; // too precise: never re-read as a thousands separator
    // "1.000" for a 2-digit currency: 1.00 only by dropping zeros, or 1,000. Ask.
    return groupingOk ? choice(asDecimal.value, groupedValue) : asDecimal;
  }
  const decimalOk = fraction.length <= fractionDigits;
  if (groupingOk && decimalOk) return choice(num(whole, fraction), groupedValue);
  if (groupingOk) return value(groupedValue);
  if (decimalOk) return decimal(whole, fraction, fractionDigits, false);
  return { kind: 'precise' };
}

function choice(a: Num, b: Num): Reading {
  const order = compare(a, b);
  return order === 0 ? value(a) : { kind: 'choice', values: order < 0 ? [a, b] : [b, a] };
}

function decimal(whole: string, fraction: string, fractionDigits: number, allowZeros: boolean): Reading {
  const v = num(whole, fraction);
  const fits = fraction.length <= fractionDigits || (allowZeros && stripZeros(v).scale <= fractionDigits);
  return fits ? value(v) : { kind: 'precise' };
}

/** The digits grouped by [separator] in Western groups (1–3, then 3s) or Indian groups (1–2, then 2s, ending in 3). */
function grouped(text: string, separator: string): string | null {
  const groups = text.split(separator);
  if (groups.length < 2 || groups.some((g) => !/^\d+$/.test(g))) return null;
  if (groups[0][0] === '0') return null; // "0,000,500" is not 500
  const western = groups[0].length <= 3 && groups.slice(1).every((g) => g.length === 3);
  const indian =
    groups.length >= 3 && groups[0].length <= 2 && groups.at(-1)!.length === 3 && groups.slice(1, -1).every((g) => g.length === 2);
  return western || indian ? groups.join('') : null;
}

/** ASCII digits (other scripts' digits converted), '.', ',', ' ' for any space and "'" for any apostrophe; a leading
 * '+' is dropped. Null for anything else. The Arabic decimal separator is a decimal mark only. */
function canonical(input: string, decimalSeparator: string): string | null {
  let out = '';
  let arabicDecimal = false;
  let plus = false;
  for (const ch of input.replace(SPACES, '')) {
    const digit = digitOf(ch);
    if (digit !== null) out += digit;
    else if (ch === '.' || ch === ',') {
      if (arabicDecimal) return null;
      out += ch;
    } else if (ch === '٫') {
      if (arabicDecimal || /[.,]/.test(out)) return null;
      arabicDecimal = true;
      out += decimalSeparator;
    } else if (/[\s    ٬]/.test(ch)) out += ' ';
    else if (ch === "'" || ch === '’' || ch === 'ʼ') out += "'";
    else if (ch === '+' && out === '' && !plus) plus = true;
    else return null;
  }
  if (plus && out === '') return null;
  return out;
}

/** A decimal digit in ASCII, Arabic-Indic, Extended Arabic-Indic, Devanagari or full-width form. */
function digitOf(ch: string): string | null {
  const code = ch.codePointAt(0)!;
  for (const base of [0x30, 0x660, 0x6f0, 0x966, 0xff10]) {
    if (code >= base && code <= base + 9) return String(code - base);
  }
  return null;
}

// ------------------------------------------------------------------ currency marks (MoneyParser.stripCurrency)

/** The number with one leading or trailing mark of [currencyCode] removed; 'foreign' for another currency's mark. */
function stripCurrency(text: string, currencyCode: string): string | 'foreign' | null {
  const own = [...(SYMBOLS[currencyCode] ?? []), currencyCode].sort((a, b) => b.length - a.length);
  for (const symbol of own) {
    // Short signs match exactly: "p120" is not pesos.
    const same = (a: string) => (symbol.length >= 3 ? a.toLowerCase() === symbol.toLowerCase() : a === symbol);
    if (same(text)) return ''; // the sign alone: nothing typed yet
    if (text.length > symbol.length && same(text.slice(-symbol.length))) return text.slice(0, -symbol.length).replace(SPACES, '');
    if (text.length > symbol.length && same(text.slice(0, symbol.length))) return text.slice(symbol.length).replace(SPACES, '');
  }
  const chars = [...text];
  let lead = 0;
  while (lead < chars.length && isMark(chars[lead])) lead++;
  let trail = 0;
  if (lead < chars.length) while (trail < chars.length && isMark(chars[chars.length - 1 - trail])) trail++;
  if (lead > 0 && trail > 0) return null;
  const mark = (lead > 0 ? chars.slice(0, lead) : chars.slice(chars.length - trail)).join('').replace(SPACES, '');
  if (mark === '') return text;
  const rest = (lead > 0 ? chars.slice(lead) : chars.slice(0, chars.length - trail)).join('');
  if (mark.toUpperCase() === currencyCode) return rest;
  return looksLikeCurrency(mark) ? 'foreign' : null;
}

/** Part of a leading or trailing currency mark: anything that can't be in the number itself (spaces included). */
const isMark = (ch: string) => !(/\p{Nd}/u.test(ch) || '.,+-−()\'’ʼ٫٬'.includes(ch));

const looksLikeCurrency = (mark: string) => /\p{Sc}/u.test(mark) || (/^\p{L}{3}$/u.test(mark) && ISO_CODES.has(mark.toUpperCase()));
